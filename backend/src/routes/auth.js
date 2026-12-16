import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { COOKIE, HttpError, requireAuth, setAuthCookie, validate, wrap } from '../middleware/common.js';
import { privateUser } from '../services/serialize.js';
import { config } from '../config.js';
import { consumeToken, createToken } from '../services/tokens.js';
import { sendOTP, verifyOTP } from '../services/otp.js';
import crypto from 'node:crypto';

const creds = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(128),
});
const registerSchema = creds.extend({ name: z.string().trim().min(2).max(80) });

export default function authRoutes({ db, mailer }) {
  const r = Router();
  const mail = (to, subject, text) => mailer.send({ to, subject, text }).catch((e) => console.error('mail failed', e.message));
  const sendVerification = (user) => mail(user.email, 'Verify your Wishapp email',
    `Hi ${user.name},\n\nConfirm your email to start posting wishes:\n${config.appUrl}/verify?token=${createToken(db, user.id, 'verify')}\n\nThis link works for 48 hours.`);
  const tokenSchema = z.object({ token: z.string().min(20).max(100) });
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.AUTH_RATE_LIMIT) || 50, standardHeaders: true, legacyHeaders: false });

  r.post('/register', limiter, validate(registerSchema), wrap(async (req, res) => {
    const { email, password, name } = req.body;
    if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) throw new HttpError(409, 'Email already registered');
    const hash = await bcrypt.hash(password, 12);
    const { lastInsertRowid } = db.prepare('INSERT INTO users(email,password_hash,name,created_at) VALUES(?,?,?,?)')
      .run(email, hash, name, Date.now());
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(lastInsertRowid);
    sendVerification(user);
    setAuthCookie(res, user);
    res.status(201).json({ user: privateUser(user) });
  }));

  r.post('/login', limiter, validate(creds), wrap(async (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE email=?').get(req.body.email);
    const ok = user && (await bcrypt.compare(req.body.password, user.password_hash));
    if (!ok) throw new HttpError(401, 'Invalid email or password');
    setAuthCookie(res, user);
    res.json({ user: privateUser(user) });
  }));

  r.post('/verify-email', limiter, validate(tokenSchema), (req, res) => {
    const uid = consumeToken(db, req.body.token, 'verify');
    if (!uid) throw new HttpError(400, 'This link is invalid or has expired');
    db.prepare('UPDATE users SET email_verified=1 WHERE id=?').run(uid);
    res.json({ ok: true });
  });

  r.post('/resend-verification', requireAuth, rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 }), (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    if (!user.email_verified) sendVerification(user);
    res.status(202).json({ ok: true });
  });

  // Always 202 so the endpoint can't be used to discover which emails have accounts.
  r.post('/forgot-password', limiter, validate(z.object({ email: z.string().email().toLowerCase() })), (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE email=?').get(req.body.email);
    if (user) mail(user.email, 'Reset your Wishapp password',
      `Someone (hopefully you) asked to reset your password:\n${config.appUrl}/reset?token=${createToken(db, user.id, 'reset')}\n\nThis link works for 1 hour. If it wasn't you, ignore this email.`);
    res.status(202).json({ ok: true });
  });

  r.post('/reset-password', limiter, validate(tokenSchema.extend({ password: z.string().min(8).max(128) })), wrap(async (req, res) => {
    const uid = consumeToken(db, req.body.token, 'reset');
    if (!uid) throw new HttpError(400, 'This link is invalid or has expired');
    const hash = await bcrypt.hash(req.body.password, 12);
    // Clicking the emailed link also proves email ownership. pwd_changed_at revokes all older sessions.
    db.prepare('UPDATE users SET password_hash=?, email_verified=1, pwd_changed_at=? WHERE id=?')
      .run(hash, Math.floor(Date.now() / 1000) * 1000, uid);
    res.json({ ok: true });
  }));

  r.post('/logout', (_req, res) => { res.clearCookie(COOKIE); res.status(204).end(); });

  r.get('/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    if (!user) throw new HttpError(401, 'Not authenticated');
    res.json({ user: privateUser(user) });
  });

  // --- Phone OTP ---
  const phoneSchema = z.object({ phone: z.string().regex(/^\+?[1-9]\d{6,14}$/) });
  const otpVerifySchema = phoneSchema.extend({ code: z.string().length(6), name: z.string().trim().min(2).max(80).optional() });

  r.post('/otp/send', limiter, validate(phoneSchema), wrap(async (req) => {
    const { phone } = req.body;
    const recent = db.prepare('SELECT COUNT(*) as c FROM otp_codes WHERE phone=? AND created_at>?').get(phone, Date.now() - 60000);
    if (recent.c >= 3) throw new HttpError(429, 'Too many OTP requests');
    const result = sendOTP(db, phone);
    return { ok: true, provider: result.provider };
  }));

  r.post('/otp/verify', limiter, validate(otpVerifySchema), wrap(async (req, res) => {
    const { phone, code, name } = req.body;
    if (!verifyOTP(db, phone, code)) throw new HttpError(401, 'Invalid or expired OTP');
    let user = db.prepare('SELECT * FROM users WHERE phone=?').get(phone);
    if (!user) {
      const refCode = crypto.randomBytes(4).toString('hex');
      db.prepare('INSERT INTO users(phone,phone_verified,name,referral_code,created_at) VALUES(?,1,?,?,?)')
        .run(phone, name || 'User', refCode, Date.now());
      user = db.prepare('SELECT * FROM users WHERE phone=?').get(phone);
    } else {
      db.prepare('UPDATE users SET phone_verified=1 WHERE id=?').run(user.id);
    }
    setAuthCookie(res, user);
    return { user: privateUser(user) };
  }));

  return r;
}
