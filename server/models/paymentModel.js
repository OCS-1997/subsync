import appDB from '../db/subsyncDB.js';
import { getSubscriptionById } from './subscriptionModel.js';
import { getOrCreateBillingCycle } from '../services/paymentService.js';
import { renewSubscription } from '../services/reminderService.js';
import { sendReminderEmail } from '../services/emailService.js';

/**
 * Fetch paginated payments ledger with filters and summary totals
 */
export async function getPaymentsLedger({
    search = '',
    status = '',
    gateway = '',
    startDate = '',
    endDate = '',
    subId = '',
    customerId = '',
    page = 1,
    limit = 20
} = {}) {
    const whereClauses = [];
    const params = [];

    if (status && status !== 'all') {
        whereClauses.push('p.status = ?');
        params.push(status);
    }
    if (gateway && gateway !== 'all') {
        whereClauses.push('p.gateway = ?');
        params.push(gateway);
    }
    if (subId) {
        whereClauses.push('p.sub_id = ?');
        params.push(subId);
    }
    if (customerId) {
        whereClauses.push('p.customer_id = ?');
        params.push(customerId);
    }
    if (startDate) {
        whereClauses.push('DATE(p.created_at) >= ?');
        params.push(startDate);
    }
    if (endDate) {
        whereClauses.push('DATE(p.created_at) <= ?');
        params.push(endDate);
    }
    if (search && search.trim()) {
        const term = `%${search.trim()}%`;
        whereClauses.push(`(
            p.payment_id LIKE ? OR
            p.gateway_payment_id LIKE ? OR
            p.gateway_order_id LIKE ? OR
            p.sub_id LIKE ? OR
            s.domain_name LIKE ? OR
            c.display_name LIKE ?
        )`);
        params.push(term, term, term, term, term, term);
    }

    const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(5000, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const baseFrom = `
        FROM payments p
        LEFT JOIN subscriptions s ON p.sub_id = s.sub_id
        LEFT JOIN customers c ON p.customer_id = c.customer_id
        LEFT JOIN subscription_billing_cycles bc ON p.cycle_id = bc.cycle_id
        ${whereSql}
    `;

    const [[countRow]] = await appDB.query(`SELECT COUNT(*) AS total ${baseFrom}`, params);
    const total = countRow?.total || 0;

    const [rows] = await appDB.query(
        `SELECT
            p.payment_id,
            p.sub_id,
            p.cycle_id,
            p.customer_id,
            p.amount,
            p.currency,
            p.gateway,
            p.gateway_order_id,
            p.gateway_payment_id,
            p.payment_method,
            p.status,
            p.error_code,
            p.error_description,
            p.metadata,
            p.created_at,
            p.updated_at,
            s.domain_name,
            s.total AS subscription_total,
            c.display_name AS customer_name,
            c.primary_email AS customer_email,
            bc.cycle_number,
            bc.due_date
         ${baseFrom}
         ORDER BY p.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limitNum, offset]
    );

    // Summary stats across matching records
    const [[summaryRow]] = await appDB.query(
        `SELECT
            COALESCE(SUM(CASE WHEN p.status = 'captured' THEN p.amount ELSE 0 END), 0) AS total_captured_amount,
            SUM(CASE WHEN p.status = 'captured' THEN 1 ELSE 0 END) AS captured_count,
            SUM(CASE WHEN p.status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
            SUM(CASE WHEN p.status IN ('created', 'authorized') THEN 1 ELSE 0 END) AS pending_count
         ${baseFrom}`,
        params
    );

    return {
        payments: rows.map((row) => {
            let parsedMeta = null;
            if (row.metadata) {
                try {
                    parsedMeta = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata;
                } catch {
                    parsedMeta = null;
                }
            }
            return { ...row, metadata: parsedMeta };
        }),
        pagination: {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.max(1, Math.ceil(total / limitNum))
        },
        summary: {
            total_captured_amount: parseFloat(summaryRow?.total_captured_amount || 0),
            captured_count: Number(summaryRow?.captured_count || 0),
            failed_count: Number(summaryRow?.failed_count || 0),
            pending_count: Number(summaryRow?.pending_count || 0)
        }
    };
}

/**
 * Fetch billing cycles history for a subscription
 */
export async function getSubscriptionBillingCycles(subId) {
    const [cycles] = await appDB.query(
        `SELECT
            bc.*,
            p.payment_id AS linked_payment_id,
            p.gateway,
            p.gateway_payment_id,
            p.payment_method,
            p.amount AS paid_amount,
            p.metadata AS payment_metadata
         FROM subscription_billing_cycles bc
         LEFT JOIN payments p ON p.cycle_id = bc.cycle_id AND p.status = 'captured'
         WHERE bc.sub_id = ?
         ORDER BY bc.cycle_number DESC, bc.created_at DESC`,
        [subId]
    );

    return cycles.map((c) => {
        let parsedMeta = null;
        if (c.payment_metadata) {
            try {
                parsedMeta = typeof c.payment_metadata === 'string' ? JSON.parse(c.payment_metadata) : c.payment_metadata;
            } catch {
                parsedMeta = null;
            }
        }
        return { ...c, payment_metadata: parsedMeta };
    });
}

/**
 * Record an offline / bank transfer payment, mark cycle paid, and roll over subscription
 */
export async function recordOfflinePayment({
    subId,
    amount,
    gateway = 'bank_transfer',
    paymentMethod = 'neft',
    referenceNumber = '',
    paidAt = null,
    notes = '',
    sendEmail = true,
    userId = null
}) {
    const subscription = await getSubscriptionById(subId);
    if (!subscription) {
        throw new Error(`Subscription not found: ${subId}`);
    }

    const cycle = await getOrCreateBillingCycle(subscription);
    const paidAmount = parseFloat(amount || subscription.total || 0);
    if (isNaN(paidAmount) || paidAmount <= 0) {
        throw new Error('Payment amount must be greater than zero');
    }

    const validGateway = gateway === 'offline' ? 'offline' : 'bank_transfer';
    const paymentId = `PAY_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const paidTimestamp = paidAt ? new Date(paidAt) : new Date();

    const oldEndDateFormatted = subscription.end_date
        ? new Date(subscription.end_date).toLocaleDateString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
        : null;

    await appDB.query(
        `INSERT INTO payments
         (payment_id, sub_id, cycle_id, customer_id, amount, currency, gateway, gateway_payment_id, payment_method, status, metadata, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'captured', ?, ?, ?)`,
        [
            paymentId,
            subId,
            cycle.cycle_id,
            subscription.customer_id,
            paidAmount,
            subscription.currency || 'INR',
            validGateway,
            referenceNumber || null,
            paymentMethod || 'bank_transfer',
            JSON.stringify({
                offline_notes: notes || null,
                recorded_by: userId || 'admin'
            }),
            paidTimestamp,
            paidTimestamp
        ]
    );

    await appDB.query(
        `UPDATE subscription_billing_cycles
         SET status = 'paid',
             paid_at = ?,
             payment_id = ?
         WHERE cycle_id = ?`,
        [paidTimestamp, paymentId, cycle.cycle_id]
    );

    const renewalResult = await renewSubscription(subId, null, userId || 'ADMIN_OFFLINE_PAYMENT');

    await appDB.query(
        `UPDATE subscriptions
         SET payment_status = 'paid'
         WHERE sub_id = ?`,
        [subId]
    );

    let emailSent = false;
    if (sendEmail) {
        try {
            const emailRes = await sendReminderEmail(subId, 'renewal_confirmation', new Date(), {
                isManual: true,
                old_end_date: oldEndDateFormatted
            });
            emailSent = Boolean(emailRes?.success);
        } catch (emailErr) {
            console.error('Failed to send offline renewal confirmation email:', emailErr);
        }
    }

    return {
        success: true,
        payment_id: paymentId,
        cycle_id: cycle.cycle_id,
        new_end_date: renewalResult.newEndDate,
        email_sent: emailSent
    };
}
