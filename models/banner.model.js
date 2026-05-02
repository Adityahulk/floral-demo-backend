import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema({
  configType: { type: String, default: "banners" },
  banners: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    validate: {
      validator: v => v.length === 2,
      message: "Exactly 2 banner categories are required",
    },
  },
}, { timestamps: true });

export default mongoose.model("BannerConfig", bannerSchema);
