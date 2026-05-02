import mongoose from "mongoose";
import RecommendationsConfig from "../models/recommendations.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const getRecommendations = asyncHandler(async (req, res) => {
  const config = await RecommendationsConfig.findOne({ configType: "recommendations" })
    .populate("products", "_id name price images rating category");
  if (!config || config.products.length === 0) {
    return res.status(200).json({ success: true, data: [] });
  }
  const activeProducts = config.products.filter(p => p.active !== false);
  res.status(200).json({ success: true, data: activeProducts });
});

export const updateRecommendations = asyncHandler(async (req, res) => {
  const { products } = req.body;
  if (!Array.isArray(products) || products.length === 0 || products.length > 4) {
    return res.status(400).json({ success: false, message: "1 to 4 product IDs are required" });
  }
  if (products.some(id => !mongoose.isValidObjectId(id))) {
    return res.status(400).json({ success: false, message: "All product IDs must be valid" });
  }
  const unique = new Set(products);
  if (unique.size !== products.length) {
    return res.status(400).json({ success: false, message: "Duplicate product IDs are not allowed" });
  }
  const config = await RecommendationsConfig.findOneAndUpdate(
    { configType: "recommendations" },
    { products },
    { upsert: true, new: true, runValidators: true }
  ).populate("products", "_id name price images rating category");
  res.status(200).json({ success: true, data: config.products });
});
