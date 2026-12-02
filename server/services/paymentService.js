import Razorpay from 'razorpay';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import appDB from '../db/subsyncDB.js';
import { getSubscriptionById } from '../models/subscriptionModel.js';
import { getCustomerById } from '../models/customerModel.js';
import { getSubscriptionItems, sendReminderEmail } from './emailService.js';
import { renewSubscription } from './reminderService.js';
import { generateID } from '../middlewares/generateID.js';

// Secret for signing payment tokens
const PAYMENT_SECRET = process.env.PAYMENT_TOKEN_SECRET || process.env.JWT_SECRET || 'subsync_pay_secret_default_key_2026';

/**
 * Initialize Razorpay instance
 */
export function getRazorpayClient() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        return null;
    }

    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
    });
}

/**
 * Generate a secure, tamper-proof, time-bound token for loginless renewal payments
 * @param {string} subscriptionId
 * @param {Object} options
 * @returns {string} Signed JWT token
 */
export function generatePaymentToken(subscriptionId, options = {}) {
    const expiresIn = options.expiresIn || '45d'; // Default 45 days validity (covers reminder + grace period)
    const payload = {
        sub_id: subscriptionId,
        purpose: 'subsync_renewal_payment',
        created_at: Date.now()
    };
    return jwt.sign(payload, PAYMENT_SECRET, { expiresIn });
}

/**
 * Verify and decode a payment token
 * @param {string} token
 * @returns {Object} Decoded payload { sub_id }
 */
export function verifyPaymentToken(token) {
    try {
        const decoded = jwt.verify(token, PAYMENT_SECRET);
        if (decoded.purpose !== 'subsync_renewal_payment' || !decoded.sub_id) {
            throw new Error('Invalid token purpose');
        }
        return decoded;
    } catch (err) {
        throw new Error('Payment link is invalid or has expired: ' + err.message);
    }
}

/**
 * Build the public payment URL
 * @param {string} subscriptionId
 * @returns {string}
 */
export function getPublicPaymentUrl(subscriptionId) {
    const token = generatePaymentToken(subscriptionId);
    const basePortalUrl = process.env.PAYMENT_PORTAL_URL || 'https://pay.ocs365.in';
    return `${basePortalUrl}/renew/${token}`;
}

/**
 * Find or create a billing cycle for the subscription's upcoming/current renewal
 * @param {Object} subscription
 * @returns {Promise<Object>}
 */
export async function getOrCreateBillingCycle(subscription) {
    const subId = subscription.sub_id;
    const totalAmount = parseFloat(subscription.total || 0);
    const taxAmount = parseFloat(subscription.tax_total || 0);
    const amount = parseFloat(subscription.subtotal || 0);

    // Look for an existing pending cycle
    const [existingCycles] = await appDB.query(
        `SELECT * FROM subscription_billing_cycles 
         WHERE sub_id = ? AND status IN ('pending', 'overdue') 
         ORDER BY due_date DESC LIMIT 1`,
        [subId]
    );

    if (existingCycles.length > 0) {
        return existingCycles[0];
    }

    // Determine cycle dates
    const startDate = subscription.start_date ? new Date(subscription.start_date) : new Date();
    const endDate = subscription.end_date ? new Date(subscription.end_date) : new Date();
    const dueDate = endDate; // Due date corresponds to expiry/renewal date

    // Count past cycles to set cycle_number
    const [[{ cycleCount }]] = await appDB.query(
        `SELECT COUNT(*) as cycleCount FROM subscription_billing_cycles WHERE sub_id = ?`,
        [subId]
    );

    const cycleId = `CYC_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const cycleNumber = (cycleCount || 0) + 1;

    await appDB.query(
        `INSERT INTO subscription_billing_cycles 
         (cycle_id, sub_id, cycle_number, start_date, end_date, due_date, amount, tax_amount, total_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [cycleId, subId, cycleNumber, startDate, endDate, dueDate, amount, taxAmount, totalAmount]
    );

    const [newCycle] = await appDB.query(
        `SELECT * FROM subscription_billing_cycles WHERE cycle_id = ?`,
        [cycleId]
    );

    return newCycle[0];
}

/**
 * Calculate grossed-up convenience fee so the full invoice total settles to the merchant bank
 * Formula: totalCharge = baseAmount / (1 - feeRate)
 * @param {number} baseAmount
 * @returns {{ baseAmount: number, convenienceFee: number, feePercent: number, totalPayable: number }}
 */
export function calculateConvenienceFee(baseAmount) {
    const passFee = process.env.RAZORPAY_PASS_FEE_TO_CUSTOMER !== 'false';
    const feePercent = parseFloat(process.env.RAZORPAY_FEE_PERCENT || '2.36');

    if (!passFee || !feePercent || feePercent <= 0 || feePercent >= 100 || baseAmount <= 0) {
        return {
            baseAmount,
            convenienceFee: 0,
            feePercent: 0,
            totalPayable: baseAmount
        };
    }

    const rate = feePercent / 100;
    const totalPayable = Math.round((baseAmount / (1 - rate)) * 100) / 100;
    const convenienceFee = Math.round((totalPayable - baseAmount) * 100) / 100;

    return {
        baseAmount,
        convenienceFee,
        feePercent,
        totalPayable
    };
}

/**
 * Lazy "On-Demand" Order Generation:
 * Fetches subscription details and creates or reuses an active Razorpay Order
 * @param {string} subscriptionId
 * @returns {Promise<Object>}
 */
export async function getOrCreatePaymentOrder(subscriptionId) {
    const subscription = await getSubscriptionById(subscriptionId);
    if (!subscription) {
        throw new Error(`Subscription not found: ${subscriptionId}`);
    }

    const customer = await getCustomerById(subscription.customer_id);
    const items = await getSubscriptionItems(subscriptionId);

    const baseAmount = parseFloat(subscription.total || 0);
    const { convenienceFee, feePercent, totalPayable } = calculateConvenienceFee(baseAmount);
    const currency = subscription.currency || 'INR';
    const amountInPaise = Math.round(totalPayable * 100);

    // Check if subscription is already paid / renewed BEFORE creating a new billing cycle
    const isSubAlreadyPaid = subscription.payment_status === 'paid' || subscription.status === 'renewed';
    let capturedPayment = null;
    let cycle = null;

    if (isSubAlreadyPaid) {
        const [paidRows] = await appDB.query(
            `SELECT payment_id, gateway_payment_id, gateway_order_id, amount, payment_method, updated_at
             FROM payments
             WHERE sub_id = ? AND status = 'captured'
             ORDER BY updated_at DESC LIMIT 1`,
            [subscriptionId]
        );
        if (paidRows.length > 0) {
            capturedPayment = paidRows[0];
        }

        const [paidCycles] = await appDB.query(
            `SELECT * FROM subscription_billing_cycles
             WHERE sub_id = ? AND status = 'paid'
             ORDER BY paid_at DESC, cycle_number DESC LIMIT 1`,
            [subscriptionId]
        );
        if (paidCycles.length > 0) {
            cycle = paidCycles[0];
        }
    }

    if (!cycle) {
        cycle = await getOrCreateBillingCycle(subscription);
    }

    // If cycle itself is paid (even if subscription flag wasn't updated), fetch captured payment
    if (!capturedPayment && cycle.status === 'paid') {
        const [paidRows] = await appDB.query(
            `SELECT payment_id, gateway_payment_id, gateway_order_id, amount, payment_method, updated_at
             FROM payments
             WHERE sub_id = ? AND status = 'captured'
             ORDER BY updated_at DESC LIMIT 1`,
            [subscriptionId]
        );
        if (paidRows.length > 0) {
            capturedPayment = paidRows[0];
        }
    }

    const isPaid = Boolean(capturedPayment || isSubAlreadyPaid || cycle.status === 'paid');

    // Check if an active 'created' order with matching amount already exists for this cycle (less than 24 hours old)
    const [existingPayments] = !isPaid
        ? await appDB.query(
            `SELECT * FROM payments 
             WHERE sub_id = ? AND cycle_id = ? AND status = 'created' AND gateway_order_id IS NOT NULL 
             AND ABS(amount - ?) < 0.01
             AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
             ORDER BY created_at DESC LIMIT 1`,
            [subscriptionId, cycle.cycle_id, totalPayable]
        )
        : [[]];

    let razorpayOrderId = null;
    let paymentId = null;

    if (capturedPayment) {
        razorpayOrderId = capturedPayment.gateway_order_id;
        paymentId = capturedPayment.gateway_payment_id || capturedPayment.payment_id;
    } else if (isPaid) {
        paymentId = 'Renewed';
    } else if (existingPayments.length > 0) {
        razorpayOrderId = existingPayments[0].gateway_order_id;
        paymentId = existingPayments[0].payment_id;
    } else {
        paymentId = `PAY_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const rzp = getRazorpayClient();

        if (rzp) {
            const shortReceipt = `rcpt_${cycle.cycle_id.slice(-10)}`;
            const order = await rzp.orders.create({
                amount: amountInPaise,
                currency: currency,
                receipt: shortReceipt,
                notes: {
                    sub_id: subscription.sub_id,
                    cycle_id: cycle.cycle_id,
                    customer_id: subscription.customer_id,
                    domain_name: subscription.domain_name || 'N/A',
                    base_amount: baseAmount.toFixed(2),
                    convenience_fee: convenienceFee.toFixed(2)
                }
            });
            razorpayOrderId = order.id;
        } else {
            // Mock order ID if Razorpay keys are not yet configured in environment
            razorpayOrderId = `order_mock_${Date.now()}`;
        }

        await appDB.query(
            `INSERT INTO payments 
             (payment_id, sub_id, cycle_id, customer_id, amount, currency, gateway, gateway_order_id, status, metadata)
             VALUES (?, ?, ?, ?, ?, ?, 'razorpay', ?, 'created', ?)`,
            [
                paymentId,
                subscriptionId,
                cycle.cycle_id,
                subscription.customer_id,
                totalPayable,
                currency,
                razorpayOrderId,
                JSON.stringify({ base_amount: baseAmount, convenience_fee: convenienceFee, fee_percent: feePercent })
            ]
        );
    }

    const effectivePaidAmount = capturedPayment ? parseFloat(capturedPayment.amount) : totalPayable;
    const effectiveFee = capturedPayment
        ? Math.max(0, Math.round((effectivePaidAmount - baseAmount) * 100) / 100)
        : convenienceFee;

    return {
        is_paid: isPaid,
        payment_id: paymentId,
        order_id: razorpayOrderId,
        base_amount: baseAmount,
        convenience_fee: effectiveFee,
        convenience_fee_percent: feePercent,
        amount: effectivePaidAmount,
        amount_in_paise: amountInPaise,
        currency: currency,
        paid_at: capturedPayment?.updated_at || cycle.paid_at || null,
        payment_method: capturedPayment?.payment_method || null,
        razorpay_key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
        subscription: {
            sub_id: subscription.sub_id,
            domain_name: subscription.domain_name,
            start_date: subscription.start_date,
            end_date: subscription.end_date,
            status: subscription.status,
            payment_status: subscription.payment_status,
            total: subscription.total,
            subtotal: subscription.subtotal,
            tax_total: subscription.tax_total,
            currency: subscription.currency || 'INR',
            notes: subscription.notes
        },
        cycle: {
            cycle_id: cycle.cycle_id,
            cycle_number: cycle.cycle_number,
            due_date: cycle.due_date,
            status: cycle.status
        },
        customer: {
            customer_id: customer?.customer_id,
            display_name: customer?.display_name || customer?.first_name || 'Customer',
            email: customer?.primary_email,
            phone: customer?.primary_phone,
            gstin: customer?.gstin
        },
        items: items || [],
        company: {
            name: process.env.COMPANY_NAME || 'Online Consultancy Services',
            support_email: process.env.SUPPORT_EMAIL || 'support@ocsindia.net',
            support_phone: process.env.SUPPORT_PHONE || '+91 98400 00000',
            logo_url: process.env.COMPANY_LOGO_URL || '/logo.png'
        }
    };
}

/**
 * Verify Razorpay payment signature and execute fulfillment (idempotent)
 * @param {Object} verificationData
 * @returns {Promise<Object>}
 */
export async function verifyAndFulfillPayment({
    sub_id,
    cycle_id,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    payment_method = 'unknown',
    isWebhookVerified = false
}) {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // Verify HMAC SHA256 signature for client callbacks (webhooks verify rawBody separately)
    if (keySecret && !isWebhookVerified) {
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            throw new Error('Payment signature verification failed');
        }
    }

    // 1. Check if already marked as captured (idempotency guard)
    const [existing] = await appDB.query(
        `SELECT * FROM payments WHERE gateway_payment_id = ? AND status = 'captured'`,
        [razorpay_payment_id]
    );

    if (existing.length > 0) {
        return {
            success: true,
            message: 'Payment already processed and captured',
            payment_id: existing[0].payment_id,
            already_processed: true
        };
    }

    // 2. Fetch subscription
    const subscription = await getSubscriptionById(sub_id);
    if (!subscription) {
        throw new Error(`Subscription not found: ${sub_id}`);
    }

    const oldEndDateFormatted = subscription.end_date
        ? new Date(subscription.end_date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' })
        : null;

    // 3. Update payment record
    await appDB.query(
        `UPDATE payments 
         SET status = 'captured', 
             gateway_payment_id = ?, 
             gateway_signature = ?, 
             payment_method = ?,
             updated_at = NOW()
         WHERE gateway_order_id = ? OR (sub_id = ? AND cycle_id = ? AND status = 'created')`,
        [razorpay_payment_id, razorpay_signature, payment_method, razorpay_order_id, sub_id, cycle_id]
    );

    // 4. Update billing cycle to paid
    if (cycle_id) {
        await appDB.query(
            `UPDATE subscription_billing_cycles 
             SET status = 'paid', 
                 paid_at = NOW() 
             WHERE cycle_id = ?`,
            [cycle_id]
        );
    }

    // 5. Roll over subscription cycle & dates using existing robust renewSubscription()
    const renewalResult = await renewSubscription(sub_id, null, 'SYSTEM_PAYMENT_GATEWAY');

    // 6. Update payment_status on subscription
    await appDB.query(
        `UPDATE subscriptions 
         SET payment_status = 'paid' 
         WHERE sub_id = ?`,
        [sub_id]
    );

    // 7. Send Renewal Confirmation Receipt Email
    try {
        await sendReminderEmail(sub_id, 'renewal_confirmation', new Date(), {
            isManual: true,
            old_end_date: oldEndDateFormatted
        });
    } catch (emailErr) {
        console.error('Failed to send renewal confirmation email:', emailErr);
    }

    return {
        success: true,
        message: 'Payment verified and subscription renewed successfully',
        payment_id: razorpay_payment_id,
        new_end_date: renewalResult.newEndDate
    };
}

/**
 * Handle incoming Razorpay Webhook
 * @param {Buffer|string} rawBody
 * @param {string} signature
 * @returns {Promise<Object>}
 */
export async function processRazorpayWebhook(rawBody, signature) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

    if (webhookSecret) {
        if (!signature) {
            throw new Error('Missing Razorpay webhook signature');
        }
        const expectedSignature = crypto
            .createHmac('sha256', webhookSecret)
            .update(typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8'))
            .digest('hex');

        if (expectedSignature !== signature) {
            throw new Error('Invalid Razorpay webhook signature');
        }
    }

    const payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : JSON.parse(rawBody.toString('utf8'));
    const event = payload.event;

    if (event === 'payment.captured' || event === 'order.paid') {
        const paymentEntity = payload.payload?.payment?.entity || {};
        const orderEntity = payload.payload?.order?.entity || {};
        const notes = paymentEntity.notes || orderEntity.notes || {};

        const subId = notes.sub_id;
        const cycleId = notes.cycle_id;

        if (subId) {
            return await verifyAndFulfillPayment({
                sub_id: subId,
                cycle_id: cycleId,
                razorpay_order_id: paymentEntity.order_id || orderEntity.id,
                razorpay_payment_id: paymentEntity.id,
                razorpay_signature: signature,
                payment_method: paymentEntity.method || 'unknown',
                isWebhookVerified: true
            });
        }
    } else if (event === 'payment.failed') {
        const paymentEntity = payload.payload?.payment?.entity || {};
        const orderId = paymentEntity.order_id;
        if (orderId) {
            await appDB.query(
                `UPDATE payments 
                 SET status = 'failed', 
                     error_code = ?, 
                     error_description = ?, 
                     updated_at = NOW() 
                 WHERE gateway_order_id = ?`,
                [paymentEntity.error_code, paymentEntity.error_description, orderId]
            );
        }
    }

    return { received: true, event };
}
