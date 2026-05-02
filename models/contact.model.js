import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  name:    { type: String, required: true, trim: true },
  email:   { type: String, required: true, trim: true, lowercase: true },
  phone:   { type: String, trim: true, default: "" },
  topic:   { type: String, default: "General Inquiry" },
  message: { type: String, required: true, trim: true },
  status:  { type: String, enum: ["unread", "read", "resolved"], default: "unread" },
}, { timestamps: true });

contactSchema.index({ status: 1 });
contactSchema.index({ createdAt: -1 });

export default mongoose.model("Contact", contactSchema);
