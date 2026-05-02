import Product  from "../models/product.model.js";
import Category from "../models/category.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const globalSearch = asyncHandler(async (req, res) => {
  const q     = (req.query.q ?? "").trim();
  const limit = Math.min(parseInt(req.query.limit ?? "8"), 20);

  if (!q) return res.json({ success: true, data: [] });

  const regex = new RegExp(q, "i");

  // Find category IDs whose names match
  const matchedCats = await Category.find({ name: regex }).select("_id").lean();
  const catIds = matchedCats.map(c => c._id);

  const products = await Product.find({
    active: { $ne: false },
    $or: [
      { name:     regex   },
      { tags:     regex   },
      { category: { $in: catIds } },
    ],
  })
    .populate("category", "name")
    .select("_id name price originalPrice images category tags badge rating")
    .limit(limit)
    .lean();

  res.json({ success: true, data: products });
});
