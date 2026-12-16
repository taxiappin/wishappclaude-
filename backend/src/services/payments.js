import crypto from 'node:crypto';
import { config } from '../config.js';

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/**
 * Gateway interface: { mode, keyId, createOrder, verifyCheckout, verifyWebhook }.
 * - razorpay: real Orders API (needs RAZORPAY_* env).
 * - mock: dev/test only; same shapes, no network. Refused in production.
 * - disabled: production without keys -> donations return 503 instead of faking money.
 */
export function createGateway({ fetchImpl = fetch, rz = config.razorpay, isProd = config.isProd } = {}) {
  if (rz.keyId && rz.keySecret) {
    const auth = `Basic ${Buffer.from(`${rz.keyId}:${rz.keySecret}`).toString('base64')}`;
    return {
      mode: 'razorpay', keyId: rz.keyId,
      async createOrder({ amountPaise, receipt }) {
        const res = await fetchImpl('https://api.razorpay.com/v1/orders', {
          method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, payment_capture: 1 }),
        });
        if (!res.ok) throw new Error(`Razorpay order failed (${res.status})`);
        return (await res.json()).id;
      },
      // Checkout callback signature: HMAC(order_id|payment_id) with the KEY SECRET.
      verifyCheckout: ({ orderId, paymentId, signature }) => safeEqual(signature, hmac(rz.keySecret, `${orderId}|${paymentId}`)),
      // Webhook signature: HMAC(raw body) with the WEBHOOK SECRET.
      verifyWebhook: (raw, signature) => !!rz.webhookSecret && safeEqual(signature ?? '', hmac(rz.webhookSecret, raw)),
    };
  }
  if (isProd) return { mode: 'disabled' };
  const secret = 'mock-secret';
  return {
    mode: 'mock', keyId: 'mock',
    async createOrder() { return `order_mock_${crypto.randomUUID()}`; },
    verifyCheckout: ({ orderId, paymentId, signature }) => safeEqual(signature, hmac(secret, `${orderId}|${paymentId}`)),
    verifyWebhook: (raw, signature) => safeEqual(signature ?? '', hmac(secret, raw)),
    sign: (orderId, paymentId) => hmac(secret, `${orderId}|${paymentId}`), // used by the dev "test pay" button + tests
  };
}
