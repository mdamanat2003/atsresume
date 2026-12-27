/**
 * POST /api/create-order (Vercel / Node Serverless Template)
 * ------------------------------------------------------------------
 * Creates a Razorpay order with SERVER-SIDE locked prices so users
 * can never tamper with plan prices from browser DevTools.
 * Requires env vars: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
 */

const PLAN_PRICES_PAISE = {
  single: 1900,   // ₹19  -> 1 resume PDF credit
  weekly: 4900,   // ₹49  -> 7 days unlimited
  monthly: 9900,  // ₹99  -> 30 days unlimited
  yearly: 39900   // ₹399 -> 365 days unlimited
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { planId, userId } = req.body || {};
  const amount = PLAN_PRICES_PAISE[planId];
  if (!amount) {
    return res.status(400).json({ error: 'Invalid planId' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(500).json({ error: 'Razorpay env vars not configured' });
  }

  const authHeader = 'Basic ' + Buffer.from(keyId + ':' + keySecret).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: amount,
      currency: 'INR',
      receipt: 'rc_' + planId + '_' + Date.now(),
      notes: { planId: planId, userId: String(userId || '') }
    })
  });

  const order = await response.json();
  if (!response.ok) {
    return res.status(response.status).json({ error: order.error || 'Order creation failed' });
  }

  return res.status(200).json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: keyId
  });
};
