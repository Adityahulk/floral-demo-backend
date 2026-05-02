import express from "express";
import { protect, isAdmin } from "../middlewares/authHandler.js";
import {
    initiatePayment,
    confirmPayment,
    placeOrder,
    getMyOrders,
    getOrderById,
    cancelMyOrder,
    getAllOrders,
    updateOrderStatus,
} from "../controllers/order.controllers.js";

const router = express.Router();

// ─── RAZORPAY routes (must be before /:id) ───────────────────────────────────
router.post("/orders/initiate", protect, initiatePayment);  // Step 1: create Razorpay order
router.post("/orders/confirm",  protect, confirmPayment);   // Step 3: verify + save order

// ─── USER routes (login required) ────────────────────────────────────────────
router.post("/orders",              protect, placeOrder);       // COD order
router.get("/orders/user",          protect, getMyOrders);      // apne orders
router.get("/orders/:id",           protect, getOrderById);     // single order
router.patch("/orders/:id/cancel",  protect, cancelMyOrder);    // cancel apna order

// ─── ADMIN routes (login + admin role required) ───────────────────────────────
router.get("/admin/orders",              protect, isAdmin, getAllOrders);
router.patch("/admin/orders/:id/status", protect, isAdmin, updateOrderStatus);

export default router;
