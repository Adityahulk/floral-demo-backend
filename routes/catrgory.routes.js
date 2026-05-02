import express from "express";
import { createCategory,
    deleteCategory, getAllCategories, getCategoryById, updateCategory
} from "../controllers/category.controllers.js";
import { protect, isAdmin } from "../middlewares/authHandler.js";

const router = express.Router();

router.post("/createcategory", protect, isAdmin, createCategory);  // 🔒 Admin
router.get("/categories", getAllCategories);                        // 🌐 Public
router.get("/categories/:id", getCategoryById);                    // 🌐 Public
router.delete("/categories/:id", protect, isAdmin, deleteCategory); // 🔒 Admin
router.put("/categories/:id", protect, isAdmin, updateCategory);   // 🔒 Admin

export default router;
