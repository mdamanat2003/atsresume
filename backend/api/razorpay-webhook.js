/**
 * POST /api/razorpay-webhook (Vercel / Node Serverless Template)
 * ------------------------------------------------------------------
 * Backup server-to-server handler for `payment.captured` events in case
 * a user pays via UPI and closes their browser tab before verify returns.
 */
const crypto = require('crypto');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sig = req.headers['x-razorpay-signature'];
  if (!secret || !sig) {
    return res.status(400).json({ error: 'Missing webhook secret or signature' });
  }

  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(sig), 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ error: 'Invalid webhook signature' });
  }

  const event = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  if (event.event === 'payment.captured') {
    const payment = event.payload && event.payload.payment && event.payload.payment.entity;
    if (payment) {
      // TODO: Idempotently credit user identified by payment.notes.userId
      // using payment.notes.planId and payment.id as unique transaction key.
    }
  }

  return res.status(200).json({ received: true });
};
