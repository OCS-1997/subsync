import appDB from '../db/subsyncDB.js';
import {
  generatePaymentToken,
  verifyPaymentToken,
  getPublicPaymentUrl,
  getOrCreatePaymentOrder
} from '../services/paymentService.js';

async function test() {
  try {
    console.log('--- 1. Testing Token Generation and Verification ---');
    const [subs] = await appDB.query(`SELECT sub_id FROM subscriptions LIMIT 1`);
    if (subs.length === 0) {
      console.log('No subscriptions found in DB to test with.');
      process.exit(0);
    }

    const testSubId = subs[0].sub_id;
    console.log(`Using subscription: ${testSubId}`);

    const token = generatePaymentToken(testSubId);
    console.log(`Generated Token: ${token.substring(0, 30)}...`);

    const decoded = verifyPaymentToken(token);
    console.log(`Decoded sub_id: ${decoded.sub_id}`);
    if (decoded.sub_id !== testSubId) {
      throw new Error('Token verification sub_id mismatch!');
    }

    const payUrl = getPublicPaymentUrl(testSubId);
    console.log(`Public Payment URL: ${payUrl}`);

    console.log('\n--- 2. Testing Lazy On-Demand Order Creation ---');
    const orderData = await getOrCreatePaymentOrder(testSubId);
    console.log('Order created/retrieved successfully:');
    console.log({
      payment_id: orderData.payment_id,
      order_id: orderData.order_id,
      amount: orderData.amount,
      currency: orderData.currency,
      cycle_id: orderData.cycle?.cycle_id,
      customer: orderData.customer?.display_name
    });

    console.log('\n✅ All Payment Gateway Unit & Integration checks passed!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

test();
