import { asyncHandler } from "../middlewares/asyncHandler.js";
import Review from "../models/review.model.js";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";

// ─── Add Review ───────────────────────────────────────────────────────────────
// POST /api/products/:productId/reviews   (protected)
export const addReview = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const { rating, comment } = req.body;

    if (!rating) {
        return res.status(400).json({ message: "Rating is required", success: false });
    }

    const product = await Product.findById(productId);
    if (!product || !product.active) {
        return res.status(404).json({ message: "Product not found", success: false });
    }

    // Duplicate review check
    const existing = await Review.findOne({ user: req.user._id, product: productId });
    if (existing) {
        return res.status(400).json({ message: "You have already reviewed this product", success: false });
    }

    // Auto-mark verified purchase if user has a delivered order with this product
    const verifiedOrder = await Order.findOne({
        user:   req.user._id,
        status: "delivered",
        "items.product": productId,
    });

    const review = await Review.create({
        user:             req.user._id,
        product:          productId,
        rating:           Number(rating),
        comment:          comment?.trim() || "",
        verifiedPurchase: !!verifiedOrder,
    });

    // Recalculate product rating
    await Review.recalcProductRating(product._id);

    await review.populate("user", "name profileImage");

    return res.status(201).json({ message: "Review added", success: true, review });
});

// ─── Get Product Reviews ──────────────────────────────────────────────────────
// GET /api/products/:productId/reviews   (public)
export const getProductReviews = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const product = await Product.findById(productId).select("rating reviews");
    if (!product) {
        return res.status(404).json({ message: "Product not found", success: false });
    }

    const reviews = await Review.find({ product: productId })
        .populate("user", "name profileImage")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit));

    // Rating breakdown (1★ to 5★ count)
    const breakdown = await Review.aggregate([
        { $match: { product: product._id } },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
    ]);

    const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const b of breakdown) ratingBreakdown[b._id] = b.count;

    return res.status(200).json({
        success: true,
        total:   product.reviews,
        average: product.rating.average,
        page:    Number(page),
        ratingBreakdown,
        reviews,
    });
});

// ─── Update Review ───────────────────────────────────────────────────────────
// PUT /api/reviews/:id   (protected — user: own review, admin: any)
export const updateReview = asyncHandler(async (req, res) => {
    const { rating, comment } = req.body;

    const filter = req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, user: req.user._id };

    const review = await Review.findOne(filter);
    if (!review) {
        return res.status(404).json({ message: "Review not found", success: false });
    }

    if (rating) review.rating  = Number(rating);
    if (comment !== undefined) review.comment = comment.trim();

    await review.save();
    await Review.recalcProductRating(review.product);
    await review.populate("user", "name profileImage");

    return res.status(200).json({ message: "Review updated", success: true, review });
});

// ─── Delete Review ────────────────────────────────────────────────────────────
// DELETE /api/reviews/:id   (protected — user: own review, admin: any)
export const deleteReview = asyncHandler(async (req, res) => {
    const filter = req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, user: req.user._id };

    const review = await Review.findOneAndDelete(filter);
    if (!review) {
        return res.status(404).json({ message: "Review not found", success: false });
    }

    await Review.recalcProductRating(review.product);

    return res.status(200).json({ message: "Review deleted", success: true });
});
