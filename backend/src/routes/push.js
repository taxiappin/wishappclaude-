import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, validate } from '../middleware/common.js';

const subSchema = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith('https://'), 'must be https'),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(10).max(100) }),
});

export default function pushRoutes({ db, pusher }) {
  const r = Router();
  r.get('/key', (_req, res) => res.json({ publicKey: pusher.publicKey })); // null => push not configured
  r.use(requireAuth);

  r.post('/subscribe', validate(subSchema), (req, res) => {
    if (!pusher.enabled) throw new HttpError(503, 'Push notifications are not configured');
    const { endpoint, keys } = req.body;
    // Re-subscribing on a shared browser moves the endpoint to the current user.
    db.prepare(`INSERT INTO push_subscriptions(user_id,endpoint,p256dh,auth,created_at) VALUES(?,?,?,?,?)
      ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id, p256dh=excluded.p256dh, auth=excluded.auth`)
      .run(req.userId, endpoint, keys.p256dh, keys.auth, Date.now());
    res.status(201).json({ ok: true });
  });

  r.post('/unsubscribe', validate(z.object({ endpoint: z.string().url() })), (req, res) => {
    db.prepare('DELETE FROM push_subscriptions WHERE endpoint=? AND user_id=?').run(req.body.endpoint, req.userId);
    res.status(204).end();
  });
  return r;
}
