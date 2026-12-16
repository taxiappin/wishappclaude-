import { Router } from 'express';
import { HttpError, requireAuth, wrap } from '../middleware/common.js';

export default function notificationRoutes({ db }) {
  const r = Router();
  r.use(requireAuth);

  r.get('/', (req, res) => {
    const rows = db.prepare(`SELECT id,type,title,body,link,read_at AS readAt,created_at AS createdAt
      FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50`).all(req.userId);
    const unread = db.prepare('SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read_at IS NULL').get(req.userId).c;
    res.json({ notifications: rows.map((n) => ({ ...n, read: n.readAt != null })), unread });
  });

  r.post('/read-all', (req, res) => {
    db.prepare('UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL').run(Date.now(), req.userId);
    res.json({ ok: true });
  });

  r.post('/:id/read', (req, res) => {
    const info = db.prepare('UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE id=? AND user_id=?').run(Date.now(), req.params.id, req.userId);
    if (!info.changes) throw new HttpError(404, 'Notification not found');
    res.json({ ok: true });
  });

  r.post('/mark-all-read', requireAuth, wrap(async (req) => {
    db.prepare('UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL').run(Date.now(), req.userId);
    return { ok: true };
  }));

  r.get('/unread-count', requireAuth, wrap(async (req) => {
    const { c } = db.prepare('SELECT COUNT(*) as c FROM notifications WHERE user_id=? AND read_at IS NULL').get(req.userId);
    return { count: c };
  }));

  return r;
}
