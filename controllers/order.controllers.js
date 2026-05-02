import crypto from "crypto";
import mongoose from "mongoose";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import razorpay from "../utils/razorpay.js";

// ─── USER: Initiate Razorpay payment (Step 1) ─────────────────────────────────
export const initiatePayment = asyncHandler(async (req, res) => {
    const { items } = req.body;

    if (!items?.length) {
        return res.status(400).json({ message: "Order must have at least one item", success: false });
    }

    let totalAmount = 0;

    for (const item of items) {
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
            return res.status(400).json({ message: "Item quantity must be a positive integer", success: false });
        }
        const product = await Product.findById(item.product);
        if (!product || product.active === false) {
            return res.status(404).json({ message: `Product not found: ${item.product}`, success: false });
        }
        if (product.quantity < item.quantity) {
            return res.status(400).json({
                message: `Insufficient stock for "${product.name}". Available: ${product.quantity}`,
                success: false,
            });
        }
        totalAmount += product.price * item.quantity;
    }

    const razorpayOrder = await razorpay.orders.create({
        amount:   Math.round(totalAmount * 100), // paise
        currency: "INR",
        receipt:  req.user._id.toString(),
    });

    return res.status(200).json({
        success:         true,
        razorpayOrderId: razorpayOrder.id,
        amount:          totalAmount,
        currency:        "INR",
        keyId:           process.env.RAZORPAY_KEY_ID,
    });
});

// ─── USER: Confirm Razorpay payment (Step 3 — after modal) ───────────────────
export const confirmPayment = asyncHandler(async (req, res) => {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, items, shippingAddress } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({ message: "Payment details missing", success: false });
    }
    if (!items?.length || !shippingAddress) {
        return res.status(400).json({ message: "Order details missing", success: false });
    }

    // 1. Verify HMAC-SHA256 signature
    const expected = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

    const expectedBuf = Buffer.from(expected, "hex");
    const signatureBuf = Buffer.from(razorpaySignature, "hex");

    if (expectedBuf.length !== signatureBuf.length || !crypto.timingSafeEqual(expectedBuf, signatureBuf)) {
        return res.status(400).json({ message: "Invalid payment signature", success: false });
    }

    // 2. Idempotency: reject duplicate razorpayOrderId
    const existing = await Order.findOne({ razorpayOrderId });
    if (existing) {
        return res.status(409).json({ message: "Order already placed for this payment", success: false });
    }

    // 3. Re-validate items and build order (prices always from DB)
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        let totalAmount = 0;
        const orderItems = [];

        for (const item of items) {
            if (!Number.isInteger(item.quantity) || item.quantity < 1) {
                await session.abortTransaction();
                return res.status(400).json({ message: "Item quantity must be a positive integer", success: false });
            }
            const product = await Product.findById(item.product).session(session);
            if (!product || product.active === false) {
                await session.abortTransaction();
                return res.status(400).json({ message: `Product not found: ${item.product}`, success: false });
            }
            if (product.quantity < item.quantity) {
                await session.abortTransaction();
                return res.status(400).json({
                    message: `Insufficient stock for "${product.name}". Available: ${product.quantity}`,
                    success: false,
                });
            }

            product.quantity  -= item.quantity;
            product.totalSold += item.quantity;
            await product.save({ session });

            totalAmount += product.price * item.quantity;

            orderItems.push({
                product:  product._id,
                name:     product.name,
                image:    product.images?.[0] || "",
                price:    product.price,
                quantity: item.quantity,
                size:     item.size  || "",
                color:    item.color || [],
            });
        }

        const [order] = await Order.create(
            [{
                user:              req.user._id,
                items:             orderItems,
                shippingAddress,
                totalAmount,
                paymentStatus:     "paid",
                paymentMethod:     "razorpay",
                razorpayOrderId,
                razorpayPaymentId,
            }],
            { session }
        );

        await session.commitTransaction();

        return res.status(201).json({ success: true, orderId: order._id });
    } catch (error) {
        await session.abortTransaction();
        if (error.code === 11000 && error.keyPattern?.razorpayOrderId) {
            return res.status(409).json({ message: "Order already placed for this payment", success: false });
        }
        throw error;
    } finally {
        session.endSession();
    }
});

// ─── USER: Place a new order (COD) ───────────────────────────────────────────
export const placeOrder = asyncHandler(async (req, res) => {
    const { items, shippingAddress, paymentMethod } = req.body;

    if (paymentMethod !== "cod") {
        return res.status(400).json({ message: "Use /orders/initiate for online payment", success: false });
    }
    if (!items?.length) {
        return res.status(400).json({ message: "Order must have at least one item", success: false });
    }
    if (!shippingAddress) {
        return res.status(400).json({ message: "Shipping address is required", success: false });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        let totalAmount = 0;
        const orderItems = [];

        for (const item of items) {
            if (!Number.isInteger(item.quantity) || item.quantity < 1) {
                await session.abortTransaction();
                return res.status(400).json({ message: "Item quantity must be a positive integer", success: false });
            }
            const product = await Product.findById(item.product).session(session);

            if (!product || product.active === false) {
                await session.abortTransaction();
                return res.status(404).json({ message: `Product not found: ${item.product}`, success: false });
            }
            if (product.quantity < item.quantity) {
                await session.abortTransaction();
                return res.status(400).json({
                    message: `Insufficient stock for "${product.name}". Available: ${product.quantity}`,
                    success: false,
                });
            }

            product.quantity  -= item.quantity;
            product.totalSold += item.quantity;
            await product.save({ session });

            totalAmount += product.price * item.quantity;

            orderItems.push({
                product:  product._id,
                name:     product.name,
                image:    product.images?.[0] || "",
                price:    product.price,
                quantity: item.quantity,
                size:     item.size  || "",
                color:    item.color || [],
            });
        }

        const [order] = await Order.create(
            [{
                user:          req.user._id,
                items:         orderItems,
                shippingAddress,
                totalAmount,
                paymentStatus: "cod_pending",
                paymentMethod: "cod",
            }],
            { session }
        );

        await session.commitTransaction();

        return res.status(201).json({ message: "Order placed successfully", success: true, orderId: order._id });
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
});

// ─── USER: Get own orders ─────────────────────────────────────────────────────
export const getMyOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({ user: req.user._id })
        .populate("items.product", "name images price")
        .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: orders.length, orders });
});

// ─── USER / ADMIN: Get single order by ID ────────────────────────────────────
export const getOrderById = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate("items.product", "name images price");

    if (!order) {
        return res.status(404).json({ message: "Order not found", success: false });
    }

    // User can only view their own order; admin can view any
    if (req.user.role !== "admin" && order.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Forbidden", success: false });
    }

    return res.status(200).json({ success: true, order });
});

// ─── USER: Cancel own order (only if pending/confirmed) ──────────────────────
export const cancelMyOrder = asyncHandler(async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

    if (!order) {
        return res.status(404).json({ message: "Order not found", success: false });
    }
    if (!["pending", "confirmed"].includes(order.status)) {
        return res.status(400).json({ message: `Cannot cancel order with status "${order.status}"`, success: false });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Restore stock, decrement sold count
        for (const item of order.items) {
            await Product.findByIdAndUpdate(
                item.product,
                { $inc: { quantity: item.quantity, totalSold: -item.quantity } },
                { session }
            );
        }

        order.status = "cancelled";
        await order.save({ session });
        await session.commitTransaction();

        return res.status(200).json({ message: "Order cancelled", success: true, order });
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
});

// ─── ADMIN: Get all orders ────────────────────────────────────────────────────
export const getAllOrders = asyncHandler(async (req, res) => {
    const { status, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;

    const orders = await Order.find(filter)
        .populate("user", "name email contactNumber")
        .populate("items.product", "name images price")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit));

    const total = await Order.countDocuments(filter);

    return res.status(200).json({ success: true, total, page: Number(page), orders });
});

// ─── ADMIN: Update order status ───────────────────────────────────────────────
export const updateOrderStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;

    const validStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status value", success: false });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
        return res.status(404).json({ message: "Order not found", success: false });
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        // cancelled → active: stock deduct, totalSold increment
        if (order.status === "cancelled" && status !== "cancelled") {
            for (const item of order.items) {
                const product = await Product.findById(item.product).session(session);
                if (!product || product.quantity < item.quantity) {
                    await session.abortTransaction();
                    return res.status(400).json({
                        message: `Insufficient stock to re-activate order for "${item.name}"`,
                        success: false,
                    });
                }
                product.quantity  -= item.quantity;
                product.totalSold += item.quantity;
                await product.save({ session });
            }
        }
        // active → cancelled: stock restore, totalSold decrement
        else if (status === "cancelled" && order.status !== "cancelled") {
            for (const item of order.items) {
                await Product.findByIdAndUpdate(
                    item.product,
                    { $inc: { quantity: item.quantity, totalSold: -item.quantity } },
                    { session }
                );
            }
        }
        // baki status changes (confirmed→processing→shipped etc): stock touch nahi karo

        order.status = status;
        await order.save({ session });
        await session.commitTransaction();
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }

    return res.status(200).json({ message: "Order status updated", success: true, order });
});
