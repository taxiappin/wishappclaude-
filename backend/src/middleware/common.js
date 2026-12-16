import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { config } from '../config.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export const COOKIE = 'wishapp_token';

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token) {
  try { return jwt.verify(token, config.jwtSecret); } catch { return null; }
}

export function setAuthCookie(res, user) {
  res.cookie(COOKIE, signToken(user), {
    httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: 7 * 24 * 3600 * 1000,
  });
}

export const requireAuth = (req, _res, next) => {
  const p = verifyToken(req.cookies?.[COOKIE]);
  if (!p) return next(new HttpError(401, 'Not authenticated'));
  // Sessions issued before a password reset are revoked; deleted users are rejected.
  const u = req.app.locals.db.prepare('SELECT role, email_verified, pwd_changed_at FROM users WHERE id=?').get(p.sub);
  if (!u || p.iat * 1000 < u.pwd_changed_at) return next(new HttpError(401, 'Session expired, please log in again'));
  req.userId = p.sub; req.userRole = u.role; req.emailVerified = !!u.email_verified;
  next();
};

export const requireVerified = (req, _res, next) =>
  req.emailVerified ? next() : next(new HttpError(403, 'Please verify your email address first'));

export const requireAdmin = (req, _res, next) =>
  req.userRole === 'admin' ? next() : next(new HttpError(403, 'Admin only'));

export const validate = (schema, src = 'body') => (req, _res, next) => {
  const r = schema.safeParse(req[src]);
  if (!r.success) return next(r.error);
  // Express 5 makes req.query a getter, so redefine instead of assigning.
  Object.defineProperty(req, src, { value: r.data, writable: true, configurable: true, enumerable: true });
  next();
};

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).then(v => { if (v !== undefined && !res.headersSent) res.json(v); }).catch(next);

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError)
    return res.status(400).json({ error: 'Validation failed', details: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  req.log?.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
