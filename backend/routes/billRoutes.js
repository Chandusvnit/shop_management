import express from 'express';
import * as billController from '../controllers/billController.js';

const router = express.Router();

// Bill routes
router.post('/', billController.generateBill);
router.get('/', billController.getAllBills);
router.get('/summary/daily', billController.getDailySales);
router.get('/summary/monthly', billController.getMonthlySales);
router.get('/:id', billController.getBillById);

export default router;