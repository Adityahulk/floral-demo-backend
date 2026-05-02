import AnnouncementConfig from "../models/announcement.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

const DEFAULT = {
  messages: [
    { text: "🌸 Free delivery on orders above ₹999", active: true },
    { text: "🌺 Fresh flowers, same-day delivery available", active: true },
    { text: "💐 Use code BLOOM15 for 15% off your first order", active: true },
  ],
  bgColor: "#4a3728",
  textColor: "#f5e6d3",
  interval: 3,
  enabled: true,
};

export const getAnnouncement = asyncHandler(async (req, res) => {
  let config = await AnnouncementConfig.findOne({ configType: "announcement" });
  if (!config) config = DEFAULT;
  res.json({ success: true, data: config });
});

export const updateAnnouncement = asyncHandler(async (req, res) => {
  const { messages, bgColor, textColor, interval, enabled } = req.body;
  const config = await AnnouncementConfig.findOneAndUpdate(
    { configType: "announcement" },
    { messages, bgColor, textColor, interval, enabled },
    { upsert: true, new: true, runValidators: true }
  );
  res.json({ success: true, data: config });
});
