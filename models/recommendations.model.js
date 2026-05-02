import mongoose from "mongoose";

const recommendationsSchema = new mongoose.Schema({
  configType: { type: String, default: "recommendations" },
  products: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    validate: {
      validator: v => v.length <= 4,
      message: "Maximum 4 recommended products allowed",
    },
  },
}, { timestamps: true });

export default mongoose.model("RecommendationsConfig", recommendationsSchema);
