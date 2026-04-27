import { asyncHandler } from "./asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Header check — "Bearer <token>" format mein hona chahiye
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Unauthorized: Token not found", success: false });
    }

    const token = authHeader.split(" ")[1]; // "Bearer abc123" → "abc123"

    // Token verify karo — galat ya expire hone par automatically error throw hoga
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Database se user dhundo (password minus karke)
    const user = await Auth.findById(decoded._id).select("-password");
    if (!user) {
        return res.status(401).json({ message: "Unauthorized: User does not exist", success: false });
    }

    req.user = user; // ✅ User ko request object mein attach kar do
    next();          // Agle middleware ya controller mein jaao
});
