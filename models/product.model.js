import mongoose from "mongoose";


const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    sizes:{
      type: [String], // e.g., ["Small", "Medium", "Large"]
      default: [],
    },
    // [["Red","#e53e3e"],["Pink","#ed64a6"],["White","#e2e8f0"],["Mixed","linear-gradient(135deg,#e53e3e,#ed64a6,#e2e8f0)"]]
    colors:{
      type: [[String]], // e.g., [["Red","#e53e3e"],["Pink","#ed64a6"]]
      default: [],
    },
    delivery_time: {
      type: String, // e.g., "2-3 days"
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
    },

    originalPrice: {
      type: Number,
    },

    badge: {
      type: String, // "Sale", "New"
    },

    images: {
      type: [String],
      required: true,
    },

    tags: {
      type: [String],
      default: [],
    },
    quantity: {
      type: Number,
      default: 0,
    },
    totalSold: {
      type: Number,
      default: 0,
    },

    // 🔗 Category relation (IMPORTANT)
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    // ⭐ Rating (nested object)
    rating: {
      average: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
      },
      total: {
        type: Number,
        default: 0,
      },
    },

    reviews: {
      type: Number,
      default: 0,
    },

    active: {
      type: Boolean,
      default: true,
    },

    care_instructions: {
      type: [String],
      default: [],
    },

    what_included: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);


// 🔥 Indexes (production optimization)
productSchema.index({ name: "text" });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });

export default mongoose.model("Product", productSchema);