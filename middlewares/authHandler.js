import jwt from "jsonwebtoken";
import Auth from "../models/auth.model.js";
import { asyncHandler } from "./asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Header check — "Bearer <token>" format mein hona chahiye
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Unauthorized: Token not found", success: false });
    }

    const token = authHeader.split(" ")[1]; // "Bearer abc123" → "abc123"

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        const message = err.name === "TokenExpiredError"
            ? "Session expired. Please log in again."
            : "Invalid token";
        return res.status(401).json({ message, success: false });
    }

    const user = await Auth.findById(decoded._id).select("-password");
    if (!user) {
        return res.status(401).json({ message: "Unauthorized: User does not exist", success: false });
    }

    req.user = user;
    next();
});

export const isAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required", success: false });
    }
    next();
};
