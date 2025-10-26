import express from 'express';
import * as productController from '../controllers/productController.js';

const router = express.Router();

// CRUD routes
router.get('/', productController.getAllProducts);
router.get('/stock', productController.getStockLevels);

// Top-selling products (must be defined before the param route)
router.get('/top-selling', productController.getTopSelling);

router.get('/:id', productController.getProductById);
router.post('/', productController.addProduct);
router.put('/:id', productController.updateProduct);
router.delete('/:id', productController.deleteProduct);

export default router;