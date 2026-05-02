import mongoose from "mongoose";
import PickConfig from "../models/pick.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const getTodaysPick = asyncHandler(async (req, res) => {
  const config = await PickConfig.findOne({ configType: "todayspick" })
    .populate("product", "_id name price images rating category");
  if (!config || !config.product || config.product.active === false) {
    return res.status(200).json({ success: true, data: null });
  }
  res.status(200).json({ success: true, data: config.product });
});

export const updateTodaysPick = asyncHandler(async (req, res) => {
  const { product } = req.body;
  if (!product || !mongoose.isValidObjectId(product)) {
    return res.status(400).json({ success: false, message: "A valid product ID is required" });
  }
  const config = await PickConfig.findOneAndUpdate(
    { configType: "todayspick" },
    { product },
    { upsert: true, new: true, runValidators: true }
  ).populate("product", "_id name price images rating category");
  res.status(200).json({ success: true, data: config.product });
});
