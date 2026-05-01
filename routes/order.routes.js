import express from "express";
import { protect, isAdmin } from "../middlewares/authHandler.js";
import {
    placeOrder,
    getMyOrders,
    getOrderById,
    cancelMyOrder,
    getAllOrders,
    updateOrderStatus,
} from "../controllers/order.controllers.js";

const router = express.Router();

// ─── USER routes (login required) ────────────────────────────────────────────
router.post("/orders",              protect, placeOrder);       // place order
router.get("/orders/user",           protect, getMyOrders);      // apne orders
router.get("/orders/:id",          protect, getOrderById);     // single order
router.patch("/orders/:id/cancel", protect, cancelMyOrder);    // cancel apna order

// ─── ADMIN routes (login + admin role required) ───────────────────────────────
router.get("/admin/orders",              protect, isAdmin, getAllOrders);       // sab orders
router.patch("/admin/orders/:id/status", protect, isAdmin, updateOrderStatus); // status update

export default router;
