import {
    verifyPaymentToken,
    getOrCreatePaymentOrder,
    verifyAndFulfillPayment,
    processRazorpayWebhook,
    getPublicPaymentUrl
} from '../services/paymentService.js';
import { getSubscriptionById } from '../models/subscriptionModel.js';

/**
 * GET /api/public/pay/details/:token
 * Public endpoint to fetch subscription breakdown and active Razorpay order
 */
export async function getPublicCheckoutDetailsController(req, res) {
    try {
        const { token } = req.params;
        if (!token) {
            return res.status(400).json({ success: false, error: 'Payment token is required' });
        }

        // 1. Verify token
        const decoded = verifyPaymentToken(token);
        const subId = decoded.sub_id;

        // 2. Fetch on-demand order and details
        const checkoutData = await getOrCreatePaymentOrder(subId);

        return res.status(200).json({
            success: true,
            data: checkoutData
        });
    } catch (error) {
        console.error('Error fetching public checkout details:', error);
        return res.status(400).json({
            success: false,
            error: error.message || 'Invalid or expired renewal link'
        });
    }
}

/**
 * POST /api/public/pay/verify
 * Public callback endpoint to verify payment after Razorpay modal completes
 */
export async function verifyPublicPaymentController(req, res) {
    try {
        const { token, razorpay_order_id, razorpay_payment_id, razorpay_signature, cycle_id, payment_method } = req.body;

        if (!token || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                success: false,
                error: 'Missing required payment verification parameters'
            });
        }

        // Verify token
        const decoded = verifyPaymentToken(token);
        const subId = decoded.sub_id;

        // Verify signature and fulfill renewal
        const result = await verifyAndFulfillPayment({
            sub_id: subId,
            cycle_id: cycle_id || null,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            payment_method: payment_method || 'unknown'
        });

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error verifying payment:', error);
        return res.status(400).json({
            success: false,
            error: error.message || 'Payment verification failed'
        });
    }
}

/**
 * POST /api/public/pay/webhook
 * Razorpay webhook receiver endpoint
 */
export async function razorpayWebhookController(req, res) {
    try {
        const signature = req.headers['x-razorpay-signature'];
        const rawBody = req.rawBody || JSON.stringify(req.body);

        const result = await processRazorpayWebhook(rawBody, signature);
        return res.status(200).json({ status: 'ok', result });
    } catch (error) {
        if (error.message?.startsWith('Subscription not found:')) {
            console.warn('[Razorpay Webhook] Ignored event for unknown subscription:', error.message);
            return res.status(200).json({ status: 'ignored', message: error.message });
        }
        console.error('Error processing Razorpay webhook:', error);
        return res.status(400).json({ status: 'error', message: error.message });
    }
}

/**
 * GET /api/subscriptions/:id/payment-link
 * Authenticated endpoint for internal dashboard staff to get or copy a payment link
 */
export async function getSubscriptionPaymentLinkController(req, res) {
    try {
        const { id } = req.params;
        const subscription = await getSubscriptionById(id);
        if (!subscription) {
            return res.status(404).json({ success: false, error: 'Subscription not found' });
        }

        const paymentUrl = getPublicPaymentUrl(id);
        return res.status(200).json({
            success: true,
            payment_url: paymentUrl,
            sub_id: id,
            total: subscription.total,
            currency: subscription.currency || 'INR'
        });
    } catch (error) {
        console.error('Error generating payment link:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
}
