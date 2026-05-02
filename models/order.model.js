import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        name: { type: String, required: true },   // snapshot at order time
        image: { type: String },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        size: { type: String, default: "" },
        color: { type: [String], default: [] },
    },
    { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
    {
        street:  { type: String, required: true },
        city:    { type: String, required: true },
        state:   { type: String, required: true },
        pincode: { type: String, required: true },
        phone:   { type: String, required: true },
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Auth",
            required: true,
        },
        items: {
            type: [orderItemSchema],
            required: true,
            validate: [(arr) => arr.length > 0, "Order must have at least one item"],
        },
        shippingAddress: {
            type: shippingAddressSchema,
            required: true,
        },
        totalAmount: {
            type: Number,
            required: true,
        },
        status: {
            type: String,
            enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
            default: "pending",
        },
        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "cod_pending"],
            default: "pending",
        },
        paymentMethod: {
            type: String,
            enum: ["razorpay", "cod"],
            required: true,
        },
        razorpayOrderId: {
            type: String,
            default: null,
            unique: true,
            sparse: true,
        },
        razorpayPaymentId: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

orderSchema.index({ user: 1 });
orderSchema.index({ status: 1 });

export default mongoose.model("Order", orderSchema);
