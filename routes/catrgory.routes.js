import express from "express";
import { createCategory,
    deleteCategory, getAllCategories, getCategoryById, updateCategory 
} from "../controllers/category.controllers.js";

const router = express.Router();

router.post("/createcategory", createCategory);    // 🌐 Public
router.get("/categories", getAllCategories);       // 🌐 Public
router.get("/categories/:id", getCategoryById);    // 🌐 Public
router.delete("/categories/:id", deleteCategory);  // 🔒 Admin
router.put("/categories/:id", updateCategory);     // 🔒 Admin

export default router;