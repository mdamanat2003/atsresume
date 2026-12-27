/**
 * POST /api/verify-payment (Vercel / Node Serverless Template)
 * ------------------------------------------------------------------
 * Verifies Razorpay checkout signature using HMAC-SHA256 + timingSafeEqual.
 * Never trust frontend success callbacks without this check!
 */
const crypto = require('crypto');

const PLAN_BENEFITS = {
  single: { credits: 1, durationDays: 0, label: 'Single Resume Pass' },
  weekly: { credits: 0, durationDays: 7, label: '1 Week Unlimited' },
  monthly: { credits: 0, durationDays: 30, label: '1 Month Unlimited' },
  yearly: { credits: 0, durationDays: 365, label: '1 Year Unlimited' }
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId, userId } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: 'Missing payment verification fields' });
  }
  const benefit = PLAN_BENEFITS[planId];
  if (!benefit) {
    return res.status(400).json({ error: 'Invalid planId' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(500).json({ error: 'RAZORPAY_KEY_SECRET not configured' });
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
  const valid = expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!valid) {
    return res.status(400).json({ ok: false, error: 'Invalid payment signature' });
  }

  // TODO: Update your database (Firestore / Supabase / Postgres) using SERVER time:
  //   - Check idempotency: if payments/{razorpay_payment_id} already exists, return 200.
  //   - If single: users/{userId}.credits += 1
  //   - Else: users/{userId}.subscriptionExpiry = serverNow + benefit.durationDays * 86400000
  return res.status(200).json({
    ok: true,
    verified: true,
    paymentId: razorpay_payment_id,
    userId: userId || null,
    benefit: benefit
  });
};
