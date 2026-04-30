  import Category from "../models/category.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";
//   {
//     id:"bouquets",
//     name:"Fresh Bouquets",
    // emoji:"💐",
    // count:24,
//     desc:"Handcrafted fresh flower bouquets for every occasion",
//     img:"https://images.unsplash.com/photo-1490750967868-88df5691cc3f?w=800&q=85",
//     color:"#e8a598",
//     tags:["Birthday","Anniversary","Romance","Congratulations"],
//   },
export const createCategory = asyncHandler(async (req, res) => {
    try {
        const { name,emoji,desc,img,color,tags } = req.body;
        if(!name || !name.trim() || !desc || !desc.trim() || !img || !color || !tags || !Array.isArray(tags) || tags.length === 0){
            return res.status(400).json({ message: "Name, description, image, color and at least one tag are required", success: false });
        }
        const category = await Category.create({ name,emoji,desc,img,color,tags });
        res.status(201).json({data:category,success:true,message:"Category created successfully"});
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});
export const getAllCategories = asyncHandler(async (req, res) => {
    try {
        const categories = await Category.find();
        res.status(200).json({data:categories,success:true,message:"Categories fetched successfully"});
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});
export const getCategoryById = asyncHandler(async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ message: "Category not found", success: false });
        }
        res.status(200).json({data:category,success:true,message:"Category fetched successfully"});
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});
export const deleteCategory = asyncHandler(async (req, res) => {
    try {
        const category = await Category.findByIdAndDelete(req.params.id);
        if (!category) {
            return res.status(404).json({ message: "Category not found", success: false });
        }
        res.status(200).json({ success: true, message: "Category deleted successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});
export const updateCategory = asyncHandler(async (req, res) => {
    try {  
        const { name,emoji,desc,img,color,tags } = req.body;
        if(!name || !name.trim() || !desc || !desc.trim() || !img || !color || !tags || !Array.isArray(tags) || tags.length === 0){
            return res.status(400).json({ message: "Name, description, image, color and at least one tag are required", success: false });
        }
        const category = await Category.findByIdAndUpdate(req.params.id, { name,emoji,desc,img,color,tags }, { new: true });
        if (!category) {
            return res.status(404).json({ message: "Category not found", success: false });
        }   
        res.status(200).json({data:category,success:true,message:"Category updated successfully"});
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});