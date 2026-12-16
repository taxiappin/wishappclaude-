import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, validate, wrap } from '../middleware/common.js';

export default function languageRoutes({ db }) {
  const r = Router();

  r.patch('/language', requireAuth, validate(z.object({ language: z.enum(['en', 'te']) })), wrap(async (req) => {
    db.prepare('UPDATE users SET language=? WHERE id=?').run(req.body.language, req.userId);
    return { ok: true };
  }));

  return r;
}
