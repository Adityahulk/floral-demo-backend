export const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;

    if (statusCode >= 500) {
        console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.error("ERROR:", err.message);
        console.error("Route:", req.method, req.originalUrl);
        console.error("Body:", req.body);
        console.error("Stack:", err.stack);
        console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    } else {
        console.warn(`${statusCode} ${req.method} ${req.originalUrl}: ${err.message}`);
    }

    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
};
