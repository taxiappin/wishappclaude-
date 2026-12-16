import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, validate, wrap } from '../middleware/common.js';

export default function savedSearchRoutes({ db }) {
  const r = Router();

  const searchSchema = z.object({
    query: z.string().max(200).default(''),
    category: z.string().max(50).optional(),
    radiusKm: z.number().int().min(1).max(100).default(10),
    notify: z.boolean().default(true),
  });

  r.post('/saved-searches', requireAuth, validate(searchSchema), wrap(async (req) => {
    const { query, category, radiusKm, notify } = req.body;
    const { lastInsertRowid } = db.prepare('INSERT INTO saved_searches(user_id,query,category,radius_km,notify,created_at) VALUES(?,?,?,?,?,?)')
      .run(req.userId, query, category ?? null, radiusKm, notify ? 1 : 0, Date.now());
    return { id: Number(lastInsertRowid) };
  }));

  r.get('/saved-searches', requireAuth, wrap(async (req) => {
    return { searches: db.prepare('SELECT * FROM saved_searches WHERE user_id=? ORDER BY created_at DESC').all(req.userId) };
  }));

  r.delete('/saved-searches/:id', requireAuth, wrap(async (req) => {
    db.prepare('DELETE FROM saved_searches WHERE id=? AND user_id=?').run(Number(req.params.id), req.userId);
    return { ok: true };
  }));

  return r;
}
