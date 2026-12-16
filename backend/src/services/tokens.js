import crypto from 'node:crypto';

const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
export const TTL = { verify: 48 * 3600e3, reset: 60 * 60e3 };

/** Returns the raw token (only ever emailed; we store its hash). Older unused tokens of the type are voided. */
export function createToken(db, userId, type) {
  const raw = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  db.prepare('UPDATE email_tokens SET used_at=? WHERE user_id=? AND type=? AND used_at IS NULL').run(now, userId, type);
  db.prepare('INSERT INTO email_tokens(user_id,type,token_hash,expires_at,created_at) VALUES(?,?,?,?,?)')
    .run(userId, type, hash(raw), now + TTL[type], now);
  return raw;
}

/** Atomically burns a valid token; returns its user id or null. Single-use. */
export function consumeToken(db, raw, type) {
  const row = db.prepare(`UPDATE email_tokens SET used_at=? WHERE token_hash=? AND type=? AND used_at IS NULL AND expires_at>?
    RETURNING user_id`).get(Date.now(), hash(String(raw)), type, Date.now());
  return row?.user_id ?? null;
}
