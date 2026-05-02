import mongoose from "mongoose";

const pickSchema = new mongoose.Schema({
  configType: { type: String, default: "todayspick" },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
}, { timestamps: true });

export default mongoose.model("PickConfig", pickSchema);
