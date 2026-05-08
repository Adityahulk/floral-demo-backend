import jwt from "jsonwebtoken";
import Auth from "../models/auth.model.js";
import { asyncHandler } from "./asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Unauthorized: Token not found", success: false, code: "NO_TOKEN" });
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({ message: "Session expired. Please log in again.", success: false, code: "TOKEN_EXPIRED" });
        }
        return res.status(401).json({ message: "Invalid token", success: false, code: "INVALID_TOKEN" });
    }

    const user = await Auth.findById(decoded._id).select("-password");
    if (!user) {
        return res.status(401).json({ message: "Unauthorized: User does not exist", success: false, code: "USER_NOT_FOUND" });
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
