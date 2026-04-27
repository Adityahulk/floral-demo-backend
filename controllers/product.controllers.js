import Product from "../models/product.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const createProduct = asyncHandler(async (req, res) => {
    try {
        const { title, description, price, quantity, image, category } = req.body;
        if (!title || !title.trim() || !description || !description.trim()
             || !price || quantity === undefined || !image || !category) {
            return res.status(400).json({ message: "Title, description, price, quantity, image and category are required", success: false });
        }
        const product = new Product({ title, description, price, quantity, image, category });
        await product.save();
        res.status(201).json({ message: "Product created successfully", success: true, product });
    } catch (error) {
        console.error("Error creating product:", error);
        res.status(500).json({ message: "Error creating product", success: false, error: error.message });
    }
});

export const getProducts = asyncHandler(async (req, res) => {
    try {
        const products = await Product.find();
        res.status(200).json({ message: "Products retrieved successfully", success: true, products });
    } catch (error) {
        console.error("Error retrieving products:", error);
        res.status(500).json({ message: "Error retrieving products", success: false, error: error.message });
    }
});

export const getProductById = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found", success: false });
        }
        res.status(200).json({ message: "Product retrieved successfully", success: true, product });
    } catch (error) {
        console.error("Error retrieving product:", error);
        res.status(500).json({ message: "Error retrieving product", success: false, error: error.message });
    }
});

export const updateProduct = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, price, quantity, image, category } = req.body;
        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found", success: false });
        }
        product.title = title || product.title;
        product.description = description || product.description;
        product.price = price || product.price;
        product.quantity = quantity !== undefined ? quantity : product.quantity;
        product.image = image || product.image;
        product.category = category || product.category;
        await product.save();
        res.status(200).json({ message: "Product updated successfully", success: true, product });
    } catch (error) {
        console.error("Error updating product:", error);
        res.status(500).json({ message: "Error updating product", success: false, error: error.message });
    }
});

export const deleteProduct = asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
        return res.status(404).json({ message: "Product not found", success: false });
    }

    res.status(200).json({ message: "Product deleted successfully", success: true });
});