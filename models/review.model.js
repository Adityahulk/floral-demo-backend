import mongoose from "mongoose";
import Product from "./product.model.js";

const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Auth",
            required: true,
        },
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        rating: {
            type: Number,
            required: [true, "Rating is required"],
            min: 1,
            max: 5,
        },
        comment: {
            type: String,
            trim: true,
            maxlength: [1000, "Review cannot exceed 1000 characters"],
        },
        verifiedPurchase: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

// Ek user ek product ko sirf ek baar review kar sakta hai
reviewSchema.index({ user: 1, product: 1 }, { unique: true });
reviewSchema.index({ product: 1 });

// Product ka rating.average, rating.total aur reviews count recalculate karo
reviewSchema.statics.recalcProductRating = async function (productId) {
    const [stats] = await this.aggregate([
        { $match: { product: productId } },
        {
            $group: {
                _id:     null,
                average: { $avg: "$rating" },
                total:   { $sum: "$rating" },
                count:   { $sum: 1 },
            },
        },
    ]);

    await Product.findByIdAndUpdate(productId, {
        "rating.average": stats ? Math.round(stats.average * 10) / 10 : 0,
        "rating.total":   stats?.total   || 0,
        reviews:          stats?.count   || 0,
    });
};

export default mongoose.model("Review", reviewSchema);
