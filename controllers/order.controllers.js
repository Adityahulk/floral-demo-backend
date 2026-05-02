import mongoose from "mongoose";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";

// ─── USER: Place a new order ──────────────────────────────────────────────────
export const placeOrder = asyncHandler(async (req, res) => {
    const { items, shippingAddress } = req.body;

    if (!items?.length) {
        return res.status(400).json({ message: "Order must have at least one item", success: false });
    }
    if (!shippingAddress) {
        return res.status(400).json({ message: "Shipping address is required", success: false });
    }

    // Validate stock and build order items inside a session for atomicity
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        let totalAmount = 0;
        const orderItems = [];

        for (const item of items) {
            const product = await Product.findById(item.product).session(session);

            if (!product || !product.active) {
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

            // Deduct stock, increment sold count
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
            [{ user: req.user._id, items: orderItems, shippingAddress, totalAmount }],
            { session }
        );

        await session.commitTransaction();

        return res.status(201).json({ message: "Order placed successfully", success: true, order });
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
