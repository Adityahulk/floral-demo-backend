import express from "express";
import { protect } from "../middlewares/authHandler.js";
import {
    addReview,
    getProductReviews,
    updateReview,
    deleteReview,
} from "../controllers/review.controllers.js";

const router = express.Router();

// Product ke reviews
router.post("/products/:productId/reviews",   protect, addReview);          // login required
router.get("/products/:productId/reviews",             getProductReviews);   // public

// Single review operations
router.put("/reviews/:id",    protect, updateReview);  // apna review update karo
router.delete("/reviews/:id", protect, deleteReview);  // apna ya admin: koi bhi

export default router;
