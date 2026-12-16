import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, validate, wrap } from '../middleware/common.js';

export default function reportRoutes({ db }) {
  const r = Router();

  const reportSchema = z.object({
    reason: z.string().min(5).max(500),
    targetType: z.enum(['post', 'user']).default('post'),
  });

  r.post('/reports/:targetId', requireAuth, validate(reportSchema), wrap(async (req) => {
    const tid = Number(req.params.targetId);
    const { reason, targetType } = req.body;
    if (targetType === 'user' && tid === req.userId) throw new HttpError(400, 'Cannot report yourself');
    const existing = db.prepare('SELECT 1 FROM reports WHERE target_type=? AND target_id=? AND user_id=?').get(targetType, tid, req.userId);
    if (existing) throw new HttpError(409, 'Already reported');
    db.prepare('INSERT INTO reports(target_type,target_id,user_id,reason,created_at) VALUES(?,?,?,?,?)').run(targetType, tid, req.userId, reason, Date.now());
    return { ok: true };
  }));

  return r;
}
