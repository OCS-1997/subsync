import crypto from 'crypto';
import assert from 'assert';
import appDB from '../db/subsyncDB.js';
import {
  generatePaymentToken,
  verifyPaymentToken,
  getOrCreatePaymentOrder,
  verifyAndFulfillPayment,
  processRazorpayWebhook
} from '../services/paymentService.js';

function signCheckoutPayload(orderId, paymentId, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function signWebhookPayload(rawBody, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
}

async function runTests() {
  // Ensure test secrets exist for deterministic local testing even if .env is not configured
  if (!process.env.RAZORPAY_KEY_SECRET) {
    process.env.RAZORPAY_KEY_SECRET = 'local_test_key_secret';
  }
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
    process.env.RAZORPAY_WEBHOOK_SECRET = 'local_test_webhook_secret';
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  const [subs] = await appDB.query(
    `SELECT sub_id, end_date, status, payment_status, archived_at
     FROM subscriptions
     WHERE archived_at IS NULL
     LIMIT 1`
  );

  if (subs.length === 0) {
    console.log('No active subscription found in DB. Skipping tests.');
    process.exit(0);
  }

  const originalSub = subs[0];
  const subId = originalSub.sub_id;
  const createdPaymentIds = [];
  const createdCycleIds = [];

  console.log(`\n🧪 Running Razorpay local test suite against subscription: ${subId}`);

  try {
    // 1. Token Tampering Test
    const validToken = generatePaymentToken(subId);
    const decoded = verifyPaymentToken(validToken);
    assert.strictEqual(decoded.sub_id, subId);

    const tamperedToken = validToken.slice(0, -1) + (validToken.endsWith('a') ? 'b' : 'a');
    let tamperedRejected = false;
    try {
      verifyPaymentToken(tamperedToken);
    } catch {
      tamperedRejected = true;
    }
    assert.strictEqual(tamperedRejected, true, 'Tampered token must be rejected');
    console.log('✅ Case 1 Passed: Valid token accepted & tampered token rejected');

    // 2. Lazy On-Demand Order Creation & Reuse
    const order1 = await getOrCreatePaymentOrder(subId);
    createdPaymentIds.push(order1.payment_id);
    if (order1.cycle?.cycle_id) createdCycleIds.push(order1.cycle.cycle_id);

    const order2 = await getOrCreatePaymentOrder(subId);
    assert.strictEqual(order2.order_id, order1.order_id, 'Subsequent calls within 24h must reuse active order');
    console.log(`✅ Case 2 Passed: Lazy order created & reused (${order1.order_id})`);

    // 3. Invalid Checkout Signature Rejection
    const fakePaymentId = `pay_test_${Date.now()}`;
    let badSigRejected = false;
    try {
      await verifyAndFulfillPayment({
        sub_id: subId,
        cycle_id: order1.cycle.cycle_id,
        razorpay_order_id: order1.order_id,
        razorpay_payment_id: fakePaymentId,
        razorpay_signature: 'invalid_signature_hex',
        payment_method: 'upi'
      });
    } catch (err) {
      badSigRejected = err.message.includes('signature verification failed');
    }
    assert.strictEqual(badSigRejected, true, 'Invalid checkout signature must be rejected');
    console.log('✅ Case 3 Passed: Invalid Razorpay checkout signature rejected');

    // 4. Valid Checkout Signature & Fulfillment
    const validSig = signCheckoutPayload(order1.order_id, fakePaymentId, keySecret);
    const fulfillResult = await verifyAndFulfillPayment({
      sub_id: subId,
      cycle_id: order1.cycle.cycle_id,
      razorpay_order_id: order1.order_id,
      razorpay_payment_id: fakePaymentId,
      razorpay_signature: validSig,
      payment_method: 'upi'
    });
    assert.strictEqual(fulfillResult.success, true);
    assert.ok(fulfillResult.new_end_date, 'Subscription end_date should roll over');
    console.log('✅ Case 4 Passed: Valid signature verified, payment captured, subscription renewed');

    // 5. Idempotency Guard (Duplicate Callback / Replay)
    const replayResult = await verifyAndFulfillPayment({
      sub_id: subId,
      cycle_id: order1.cycle.cycle_id,
      razorpay_order_id: order1.order_id,
      razorpay_payment_id: fakePaymentId,
      razorpay_signature: validSig,
      payment_method: 'upi'
    });
    assert.strictEqual(replayResult.already_processed, true, 'Replay must return already_processed=true');
    console.log('✅ Case 5 Passed: Duplicate payment replay blocked by idempotency guard');

    // 6. Webhook Signature Rejection & Valid Webhook Events (payment.failed & payment.captured)
    const failedOrderId = `order_fail_${Date.now()}`;
    const failedPayRowId = `PAY_FAIL_${Date.now()}`;
    createdPaymentIds.push(failedPayRowId);
    await appDB.query(
      `INSERT INTO payments (payment_id, sub_id, cycle_id, customer_id, amount, currency, gateway, gateway_order_id, status)
       VALUES (?, ?, ?, ?, ?, 'INR', 'razorpay', ?, 'created')`,
      [failedPayRowId, subId, order1.cycle.cycle_id, order1.customer.customer_id, order1.amount, failedOrderId]
    );

    const failWebhookBody = JSON.stringify({
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: `pay_fail_${Date.now()}`,
            order_id: failedOrderId,
            error_code: 'BAD_REQUEST_ERROR',
            error_description: 'Payment failed due to insufficient funds'
          }
        }
      }
    });

    let badWebhookRejected = false;
    try {
      await processRazorpayWebhook(failWebhookBody, 'bad_webhook_sig');
    } catch {
      badWebhookRejected = true;
    }
    assert.strictEqual(badWebhookRejected, true, 'Invalid webhook signature must be rejected');

    const failWebhookSig = signWebhookPayload(failWebhookBody, webhookSecret);
    await processRazorpayWebhook(failWebhookBody, failWebhookSig);
    const [[failedRow]] = await appDB.query(`SELECT status, error_code FROM payments WHERE payment_id = ?`, [failedPayRowId]);
    assert.strictEqual(failedRow.status, 'failed');
    assert.strictEqual(failedRow.error_code, 'BAD_REQUEST_ERROR');
    console.log('✅ Case 6 Passed: Invalid webhook rejected & payment.failed webhook recorded');

    // 7. Valid payment.captured Webhook (when user closes browser tab before /verify)
    const captureOrderId = `order_wh_${Date.now()}`;
    const capturePayRowId = `PAY_WH_${Date.now()}`;
    const captureGatewayPayId = `pay_wh_${Date.now()}`;
    createdPaymentIds.push(capturePayRowId);
    await appDB.query(
      `INSERT INTO payments (payment_id, sub_id, cycle_id, customer_id, amount, currency, gateway, gateway_order_id, status)
       VALUES (?, ?, ?, ?, ?, 'INR', 'razorpay', ?, 'created')`,
      [capturePayRowId, subId, order1.cycle.cycle_id, order1.customer.customer_id, order1.amount, captureOrderId]
    );

    const captureWebhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: captureGatewayPayId,
            order_id: captureOrderId,
            method: 'card',
            notes: {
              sub_id: subId,
              cycle_id: order1.cycle.cycle_id
            }
          }
        }
      }
    });
    const captureWebhookSig = signWebhookPayload(captureWebhookBody, webhookSecret);
    const whResult = await processRazorpayWebhook(captureWebhookBody, captureWebhookSig);
    assert.strictEqual(whResult.success, true);
    const [[capturedRow]] = await appDB.query(`SELECT status, gateway_payment_id FROM payments WHERE payment_id = ?`, [capturePayRowId]);
    assert.strictEqual(capturedRow.status, 'captured');
    assert.strictEqual(capturedRow.gateway_payment_id, captureGatewayPayId);
    console.log('✅ Case 7 Passed: payment.captured webhook verified & fulfilled');

    console.log('\n🎉 All 7 Razorpay local test cases passed!');
  } finally {
    // Restore original subscription state and remove synthetic test rows
    await appDB.query(
      `UPDATE subscriptions SET end_date = ?, status = ?, payment_status = ?, archived_at = ? WHERE sub_id = ?`,
      [originalSub.end_date, originalSub.status, originalSub.payment_status, originalSub.archived_at, subId]
    );
    if (createdPaymentIds.length > 0) {
      await appDB.query(`DELETE FROM payments WHERE payment_id IN (?)`, [createdPaymentIds]);
    }
    if (createdCycleIds.length > 0) {
      await appDB.query(`DELETE FROM subscription_billing_cycles WHERE cycle_id IN (?)`, [createdCycleIds]);
    }
    console.log('🧹 Cleaned up synthetic test records and restored subscription state.');
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
