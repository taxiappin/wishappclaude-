import { Router } from 'express';
import { HttpError, requireAuth, wrap } from '../middleware/common.js';

export default function sosRoutes({ db, notifier }) {
  const r = Router();

  r.post('/sos', requireAuth, wrap(async (req) => {
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    if (!user.lat || !user.lng) throw new HttpError(400, 'Location required for SOS');
    const { lastInsertRowid } = db.prepare(
      `INSERT INTO posts(user_id,category,title,body,lat,lng,radius_km,status,intent,area_label,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(user.id, 'emergency', 'Emergency SOS', req.body?.message || 'I need immediate help!', user.lat, user.lng, 1, 'active', 'request', user.area_label || '', Date.now(), Date.now() + 3600000);
    const nearby = db.prepare('SELECT id FROM users WHERE id!=? AND lat IS NOT NULL AND ABS(lat-?)<0.01 AND ABS(lng-?)<0.01').all(req.userId, user.lat, user.lng);
    for (const n of nearby) {
      if (notifier) notifier.notify(n.id, { type: 'sos', title: 'Emergency nearby!', body: `${user.name} needs immediate help!`, link: `/posts/${lastInsertRowid}` });
    }
    return { ok: true, postId: Number(lastInsertRowid) };
  }));

  return r;
}
