import express from 'express';
import { createProduct, getProducts, getProductsAdmin, getProductById, updateProduct, deleteProduct, getProductsByCategory } from '../controllers/product.controllers.js';
import { protect, isAdmin } from '../middlewares/authHandler.js';

const router = express.Router();

router.post('/product',                          createProduct);
router.get('/products',                          getProducts);
router.get('/products/admin/all', protect, isAdmin, getProductsAdmin);
router.get('/products/category/:categoryId',     getProductsByCategory);
router.get('/products/:id',                      getProductById);
router.put('/products/:id',                      updateProduct);
router.delete('/products/:id',                   deleteProduct);

export default router;