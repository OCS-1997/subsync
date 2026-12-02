import express from 'express';
import {
    getPublicCheckoutDetailsController,
    verifyPublicPaymentController,
    razorpayWebhookController,
    getSubscriptionPaymentLinkController
} from '../controllers/paymentController.js';
import { isAuthenticated } from '../middlewares/auth.js';

const router = express.Router();

// ==========================================
// Public Routes (Used by pay.ocs365.in)
// ==========================================
// 1. Fetch on-demand order and invoice details for checkout page
router.get('/public/pay/details/:token', getPublicCheckoutDetailsController);

// 2. Verify payment signature after checkout modal
router.post('/public/pay/verify', verifyPublicPaymentController);

// 3. Razorpay Webhook receiver
router.post('/public/pay/webhook', razorpayWebhookController);

// ==========================================
// Authenticated Internal Routes (Subsync CRM)
// ==========================================
// Staff can view or copy payment link for any subscription
router.get('/subscriptions/:id/payment-link', isAuthenticated, getSubscriptionPaymentLinkController);

export default router;
