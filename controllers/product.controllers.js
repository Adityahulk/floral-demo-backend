import Product from "../models/product.model.js";
import Order from "../models/order.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import Category from "../models/category.model.js";
export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    price,
    originalPrice,
    badge,
    images,
    tags,
    category,
    care_instructions,
    what_included,
    description,
    sizes,
    colors,
    delivery_time,
    rating,
    reviews
  } = req.body;

try{
      // 🔍 Basic validation
  if (!name || !price || !description || !images || !category) {
    return res.status(400).json({
      success: false,
      message: "name, price, description, images, category are required",
    });
  }

  // 🔍 Check if category exists (VERY IMPORTANT)
//   const categoryExists = await Category.findById(category);
//   if (!categoryExists) {
//     return res.status(400).json({
//       success: false,
//       message: "Invalid category ID",
//     });
//   }

  // 🟢 Create product
  const product = await Product.create({
    name,
    price,
    originalPrice,
    badge,
    images,
    tags,
    category,
    care_instructions,
    what_included,
    description,
    sizes,
    colors,
    delivery_time,
    rating,
    reviews,
  });

  // 🔥 Populate category before sending response
//   await product.populate("category");

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    data: product,
  });
} catch(error){
  res.status(400).json({
    success: false,
    message: error.message,
  });
}
});

export const getProducts = asyncHandler(async (req, res) => {
    try {
        const products = await Product.find({ active: { $ne: false } }).populate("category").sort({ createdAt: -1 });

        // Trend: sold in last 7 days vs previous 7 days — single query for all products
        const now = new Date();
        const sevenDaysAgo     = new Date(now.getTime() - 7  * 24 * 60 * 60 * 1000);
        const fourteenDaysAgo  = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

        const trendData = await Order.aggregate([
            { $match: { createdAt: { $gte: fourteenDaysAgo }, status: { $ne: "cancelled" } } },
            { $unwind: "$items" },
            {
                $group: {
                    _id: {
                        product: "$items.product",
                        period: { $cond: [{ $gte: ["$createdAt", sevenDaysAgo] }, "recent", "previous"] },
                    },
                    sold: { $sum: "$items.quantity" },
                },
            },
        ]);

        // Map: productId → { recent, previous }
        const trendMap = {};
        for (const entry of trendData) {
            const id = entry._id.product.toString();
            if (!trendMap[id]) trendMap[id] = { recent: 0, previous: 0 };
            trendMap[id][entry._id.period] = entry.sold;
        }

        const data = products.map((p) => {
            const obj      = p.toObject();
            const stats    = trendMap[p._id.toString()] || { recent: 0, previous: 0 };
            obj.revenue    = p.price * p.totalSold;
            obj.recentSold = stats.recent;
            obj.trend      = stats.recent > stats.previous ? "up"
                           : stats.recent < stats.previous ? "down"
                           : "stable";
            return obj;
        });

        res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
export const getProductsAdmin = asyncHandler(async (req, res) => {
  try {
    const products = await Product.find().populate("category").sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: products.length, data: products });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export const getProductsByCategory = asyncHandler(async (req, res) => {
    try {
  const categoryId = req.params.categoryId;
    const products = await Product.find({ category: categoryId, active: { $ne: false } })
    // .populate("category")
    .sort({ createdAt: -1 });
    res.status(200).json({
    success: true,
    count: products.length,
    data: products,
  });
    } catch (error) {  res.status(400).json({
    success: false,
    message: error.message,
  });}  
});
export const getProductById = asyncHandler(async (req, res) => {
    try{
  const product = await Product.findById(req.params.id);

  if (!product || product.active === false) {
    return res.status(404).json({
      success: false,
      message: "Product not found",
    });
  }

  res.status(200).json({
    success: true,
    data: product,
  });
} catch(error){  res.status(400).json({
    success: false,
    message: error.message,
  });}
});

export const updateProduct = asyncHandler(async (req, res) => {
    try {
  const updates = req.body;

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    updates,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Product not found",
    });
  }

  res.status(200).json({
    success: true,
    message: "Product updated successfully",
    data: product,
  });}
    catch (error) {  res.status(400).json({
    success: false,
    message: error.message,
  });}
});

export const deleteProduct = asyncHandler(async (req, res) => {
    try {
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Product not found",
    });
  }

  res.status(200).json({
    success: true,
    message: "Product deleted successfully",
  });
} catch (error) {  res.status(400).json({
    success: false,
    message: error.message,
  });}
});