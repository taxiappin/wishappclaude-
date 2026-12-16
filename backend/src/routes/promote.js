import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, validate, wrap } from '../middleware/common.js';

export default function promoteRoutes({ db }) {
  const r = Router();

  const promoteSchema = z.object({
    days: z.number().int().min(1).max(30).default(7),
    amount: z.number().min(10).max(5000),
  });

  r.post('/posts/:postId/promote', requireAuth, validate(promoteSchema), wrap(async (req) => {
    const post = db.prepare('SELECT * FROM posts WHERE id=?').get(Number(req.params.postId));
    if (!post || post.user_id !== req.userId) throw new HttpError(404, 'Post not found');
    const starts = Date.now();
    const ends = starts + req.body.days * 86400000;
    db.prepare('INSERT INTO promoted_posts(post_id,user_id,amount,starts_at,ends_at,created_at) VALUES(?,?,?,?,?,?)')
      .run(post.id, req.userId, req.body.amount, starts, ends, Date.now());
    return { ok: true, endsAt: ends };
  }));

  return r;
}
