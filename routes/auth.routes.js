import express from "express";
import {
    getMe,
    loginUser,
    registerUser,
    updateProfile,
    getAllUsers,
    updateUserByAdmin,
    toggleUserActive,
} from "../controllers/auth.controllers.js";
import { protect, isAdmin } from "../middlewares/authHandler.js";

const router = express.Router();

// ─── Public ───────────────────────────────────────────────────────────────────
router.post("/register", registerUser);
router.post("/login",    loginUser);

// ─── User (protected) ─────────────────────────────────────────────────────────
router.get("/me",             protect, getMe);
router.put("/profile",        protect, updateProfile);

// ─── Admin (protected + admin role) ──────────────────────────────────────────
router.get("/admin/users",              protect, isAdmin, getAllUsers);
router.put("/admin/users/:id",          protect, isAdmin, updateUserByAdmin);
router.patch("/admin/users/:id/status", protect, isAdmin, toggleUserActive);

export default router;
