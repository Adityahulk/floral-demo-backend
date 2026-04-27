
import express from "express";
import { getMe, loginUser, registerUser } from "../controllers/auth.controllers.js";
import { protect } from "../middlewares/authHandler.js";
const router = express.Router();

router.post("/register", registerUser);          // 🌐 Public 
router.post("/login",    loginUser);             // 🌐 Public
router.get("/userinfo", protect, getMe);       // 🔒 Protected

export default router;