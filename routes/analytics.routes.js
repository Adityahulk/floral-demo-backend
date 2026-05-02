import express from "express";
import { protect, isAdmin } from "../middlewares/authHandler.js";
import { getDashboard, getProductAnalytics, getKPI } from "../controllers/analytics.controllers.js";

const router = express.Router();

// Sab admin-only routes
router.get("/admin/analytics/dashboard", protect, isAdmin, getDashboard);
router.get("/admin/analytics/products",  protect, isAdmin, getProductAnalytics);
router.get("/admin/analytics/kpi",       protect, isAdmin, getKPI);

export default router;
