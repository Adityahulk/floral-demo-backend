import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema({
  banners: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
}, { timestamps: true });

export default mongoose.model("BannerConfig", bannerSchema);
