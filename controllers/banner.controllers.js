import BannerConfig from "../models/banner.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const getBanners = asyncHandler(async (req, res) => {
  const config = await BannerConfig.findOne().populate("banners", "_id name img desc color");
  if (!config || config.banners.length === 0) {
    return res.status(200).json({ success: true, data: [] });
  }
  res.status(200).json({ success: true, data: config.banners });
});

export const updateBanners = asyncHandler(async (req, res) => {
  const { banners } = req.body;
  if (!Array.isArray(banners) || banners.length !== 2 || banners.some(id => !id)) {
    return res.status(400).json({ success: false, message: "Exactly 2 category IDs are required" });
  }
  const config = await BannerConfig.findOneAndUpdate(
    {},
    { banners },
    { upsert: true, new: true }
  ).populate("banners", "_id name img desc color");
  res.status(200).json({ success: true, data: config.banners });
});
