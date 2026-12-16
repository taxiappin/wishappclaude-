import { Router } from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import { HttpError, requireAuth, validate, wrap } from '../middleware/common.js';

export default function referralRoutes({ db, notifier }) {
  const r = Router();

  r.get('/referral', requireAuth, wrap(async (req) => {
    const user = db.prepare('SELECT referral_code FROM users WHERE id=?').get(req.userId);
    let code = user.referral_code;
    if (!code) {
      code = crypto.randomBytes(4).toString('hex');
      db.prepare('UPDATE users SET referral_code=? WHERE id=?').run(code, req.userId);
    }
    const count = db.prepare('SELECT COUNT(*) as c FROM referrals WHERE referrer_id=?').get(req.userId).c;
    return { code, count };
  }));

  r.post('/referral/apply', requireAuth, validate(z.object({ code: z.string().min(4).max(20) })), wrap(async (req) => {
    const existing = db.prepare('SELECT 1 FROM referrals WHERE referred_id=?').get(req.userId);
    if (existing) throw new HttpError(409, 'Already used a referral');
    const referrer = db.prepare('SELECT id FROM users WHERE referral_code=?').get(req.body.code);
    if (!referrer) throw new HttpError(404, 'Invalid referral code');
    if (referrer.id === req.userId) throw new HttpError(400, 'Cannot refer yourself');
    db.prepare('INSERT INTO referrals(referrer_id,referred_id,created_at) VALUES(?,?,?)').run(referrer.id, req.userId, Date.now());
    const user = db.prepare('SELECT name FROM users WHERE id=?').get(req.userId);
    if (notifier) notifier.notify(referrer.id, { type: 'referral', title: 'New referral', body: `${user.name} joined using your referral code!`, link: '/profile' });
    return { ok: true };
  }));

  return r;
}
