import { Router } from 'express';
import { HttpError, requireAuth, wrap } from '../middleware/common.js';

export default function blockRoutes({ db }) {
  const r = Router();

  r.post('/blocks/:userId', requireAuth, wrap(async (req) => {
    const uid = Number(req.params.userId);
    if (uid === req.userId) throw new HttpError(400, 'Cannot block yourself');
    if (!db.prepare('SELECT 1 FROM users WHERE id=?').get(uid)) throw new HttpError(404, 'User not found');
    db.prepare('INSERT OR IGNORE INTO blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?)').run(req.userId, uid, Date.now());
    return { ok: true };
  }));

  r.delete('/blocks/:userId', requireAuth, wrap(async (req) => {
    db.prepare('DELETE FROM blocks WHERE blocker_id=? AND blocked_id=?').run(req.userId, Number(req.params.userId));
    return { ok: true };
  }));

  r.get('/blocks', requireAuth, wrap(async (req) => {
    const rows = db.prepare('SELECT u.id,u.name,u.area_label FROM blocks b JOIN users u ON u.id=b.blocked_id WHERE b.blocker_id=? ORDER BY b.created_at DESC').all(req.userId);
    return { blocked: rows };
  }));

  return r;
}
