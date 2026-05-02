import mongoose from "mongoose";
import BannerConfig from "../models/banner.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const getBanners = asyncHandler(async (req, res) => {
  const config = await BannerConfig.findOne({ configType: "banners" }).populate("banners", "_id name img desc color");
  if (!config || config.banners.length === 0) {
    return res.status(200).json({ success: true, data: [] });
  }
  res.status(200).json({ success: true, data: config.banners });
});

export const updateBanners = asyncHandler(async (req, res) => {
  const { banners } = req.body;
  if (!Array.isArray(banners) || banners.length !== 2 || banners.some(id => !mongoose.isValidObjectId(id))) {
    return res.status(400).json({ success: false, message: "Exactly 2 valid category IDs are required" });
  }
  const config = await BannerConfig.findOneAndUpdate(
    { configType: "banners" },
    { banners },
    { upsert: true, new: true, runValidators: true }
  ).populate("banners", "_id name img desc color");
  res.status(200).json({ success: true, data: config.banners });
});
