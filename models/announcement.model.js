import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema({
  configType: { type: String, default: "announcement" },
  messages: [{
    text:   { type: String, required: true, trim: true },
    active: { type: Boolean, default: true },
  }],
  bgColor:   { type: String, default: "#4a3728" },
  textColor: { type: String, default: "#f5e6d3" },
  interval:  { type: Number, default: 3 },
  enabled:   { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model("AnnouncementConfig", announcementSchema);
