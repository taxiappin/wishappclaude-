import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, requireVerified, validate, wrap } from '../middleware/common.js';

const donateSchema = z.object({ amount: z.number().int().min(10).max(500_000) }); // whole rupees
const verifySchema = z.object({ paymentId: z.string().min(5).max(100), signature: z.string().min(10).max(200) });

/**
 * Money only moves via settle(), reached from (a) the signed checkout callback verified server-side or
 * (b) the signed gateway webhook. The browser can never credit funds. settle() is idempotent.
 */
export default function donationRoutes({ db, notifier, gateway }) {
  const r = Router();

  function settle(orderId, paymentId, ok, paidPaise) {
    return db.transaction(() => {
      const d = db.prepare('SELECT * FROM donations WHERE gateway_ref=?').get(orderId);
      if (!d || d.status !== 'pending') return d ?? null;
      if (ok && paidPaise != null && paidPaise !== Math.round(d.amount * 100)) return d; // amount mismatch: never credit
      db.prepare('UPDATE donations SET status=?, payment_id=? WHERE id=?').run(ok ? 'paid' : 'failed', paymentId ?? null, d.id);
      if (ok) {
        db.prepare('UPDATE posts SET raised_amount=raised_amount+? WHERE id=?').run(d.amount, d.post_id);
        const p = db.prepare('SELECT user_id,title FROM posts WHERE id=?').get(d.post_id);
        notifier.notify(p.user_id, { type: 'donation', title: `₹${d.amount} donated to "${p.title}"`, link: `/posts/${d.post_id}`, email: 'always' });
      }
      return { ...d, status: ok ? 'paid' : 'failed' };
    })();
  }

  r.post('/posts/:id/donations', requireAuth, requireVerified, validate(donateSchema), wrap(async (req, res) => {
    if (gateway.mode === 'disabled') throw new HttpError(503, 'Donations are not available right now');
    const post = db.prepare(`SELECT * FROM posts WHERE id=? AND category='donation' AND status='active' AND expires_at>?`)
      .get(req.params.id, Date.now());
    if (!post) throw new HttpError(404, 'Donation request not found');
    if (post.user_id === req.userId) throw new HttpError(400, 'You cannot donate to your own request');
    const { lastInsertRowid: id } = db.prepare('INSERT INTO donations(post_id,user_id,amount,gateway_ref,created_at) VALUES(?,?,?,?,?)')
      .run(post.id, req.userId, req.body.amount, `tmp_${Date.now()}_${Math.random()}`, Date.now());
    let orderId;
    try { orderId = await gateway.createOrder({ amountPaise: req.body.amount * 100, receipt: `don_${id}` }); }
    catch (e) { db.prepare('DELETE FROM donations WHERE id=?').run(id); req.log?.error(e); throw new HttpError(502, 'Payment provider unavailable, try again'); }
    db.prepare('UPDATE donations SET gateway_ref=? WHERE id=?').run(orderId, id);
    res.status(201).json({ donationId: id, orderId, amountPaise: req.body.amount * 100, keyId: gateway.keyId, mode: gateway.mode });
  }));

  // Browser reports a finished payment; we trust only the signature check.
  // Everything I have given, newest first, for My Activity.
  r.get('/donations/mine', requireAuth, (req, res) => {
    res.json({ donations: db.prepare(`SELECT d.id, d.amount, d.status, d.created_at AS createdAt, p.id AS postId, p.title, p.goal_amount AS goalAmount, p.raised_amount AS raisedAmount, p.status AS postStatus, u.name AS beneficiary
      FROM donations d JOIN posts p ON p.id=d.post_id JOIN users u ON u.id=p.user_id WHERE d.user_id=? ORDER BY d.id DESC LIMIT 100`).all(req.userId) });
  });

  r.post('/donations/:id/verify', requireAuth, validate(verifySchema), (req, res) => {
    const d = db.prepare('SELECT * FROM donations WHERE id=? AND user_id=?').get(req.params.id, req.userId);
    if (!d) throw new HttpError(404, 'Donation not found');
    if (!gateway.verifyCheckout({ orderId: d.gateway_ref, paymentId: req.body.paymentId, signature: req.body.signature }))
      throw new HttpError(400, 'Payment signature invalid');
    settle(d.gateway_ref, req.body.paymentId, true, null);
    res.json({ status: 'paid' });
  });

  // Dev-only: simulate a successful payment when running in mock mode.
  r.post('/donations/:id/mock-pay', requireAuth, (req, res) => {
    if (gateway.mode !== 'mock') throw new HttpError(404, 'Not found');
    const d = db.prepare('SELECT * FROM donations WHERE id=? AND user_id=?').get(req.params.id, req.userId);
    if (!d) throw new HttpError(404, 'Donation not found');
    settle(d.gateway_ref, `pay_mock_${d.id}`, true, null);
    res.json({ status: 'paid' });
  });

  // Razorpay webhook (payment.captured / payment.failed). Authenticated by signature over the raw body.
  r.post('/payments/webhook', (req, res) => {
    if (!gateway.verifyWebhook?.(req.rawBody?.toString('utf8') ?? '', req.headers['x-razorpay-signature'])) throw new HttpError(401, 'Bad signature');
    const pay = req.body?.payload?.payment?.entity;
    if (pay?.order_id && req.body.event === 'payment.captured') settle(pay.order_id, pay.id, true, pay.amount);
    else if (pay?.order_id && req.body.event === 'payment.failed') settle(pay.order_id, pay.id, false, null);
    res.json({ ok: true }); // always 200 for validly-signed events so the gateway stops retrying
  });
  return r;
}
