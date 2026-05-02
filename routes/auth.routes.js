import express from "express";
import {
    getMe,
    loginUser,
    registerUser,
    updateProfile,
    getAllUsers,
    updateUserByAdmin,
    toggleUserActive,
    forgotPassword,
    verifyOtp,
    resetPassword,
    sendSignupOtp,
    verifySignupOtp,
} from "../controllers/auth.controllers.js";
import { protect, isAdmin } from "../middlewares/authHandler.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = express.Router();

// ─── Public ───────────────────────────────────────────────────────────────────
router.post("/register",       registerUser);
router.post("/login",          loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp",      verifyOtp);
router.post("/reset-password",  resetPassword);
router.post("/send-signup-otp",   sendSignupOtp);
router.post("/verify-signup-otp", verifySignupOtp);

// ─── User (protected) ─────────────────────────────────────────────────────────
router.get("/me",             protect, getMe);
router.put("/profile",        protect, upload.single("image"), updateProfile);

// ─── Admin (protected + admin role) ──────────────────────────────────────────
router.get("/admin/users",              protect, isAdmin, getAllUsers);
router.put("/admin/users/:id",          protect, isAdmin, updateUserByAdmin);
router.patch("/admin/users/:id/status", protect, isAdmin, toggleUserActive);

export default router;
