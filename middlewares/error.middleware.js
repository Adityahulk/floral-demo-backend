// export const errorHandler = (err, req, res, next) => {
//     return res.status(err.statusCode || 500)
//     .json({ 
//         message: err.message || "An unexpected error occurred",
//         success: false, 
//         error: err 
//     });
// };
export const errorHandler = (err, req, res, next) => {
    // ✅ Console mein poori detail dikhega
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error("❌ ERROR:", err.message);
    console.error("📍 Route:", req.method, req.originalUrl);
    console.error("📦 Body:", req.body);
    console.error("🔥 Stack:", err.stack);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
};