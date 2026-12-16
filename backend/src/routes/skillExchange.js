import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, validate, wrap } from '../middleware/common.js';

export default function skillExchangeRoutes({ db, notifier }) {
  const r = Router();

  const skillSchema = z.object({
    offerSkill: z.string().min(1).max(100),
    wantSkill: z.string().min(1).max(100),
    description: z.string().max(500).default(''),
    expiresInDays: z.number().int().min(1).max(90).default(7),
  });

  r.post('/skill-exchange', requireAuth, validate(skillSchema), wrap(async (req) => {
    const now = Date.now();
    const { offerSkill, wantSkill, description, expiresInDays } = req.body;
    const expiresAt = now + expiresInDays * 86400000;
    const { lastInsertRowid: id } = db.prepare(
      'INSERT INTO skill_exchanges(user_id,offer_skill,want_skill,description,status,created_at,expires_at) VALUES(?,?,?,?,?,?,?)'
    ).run(req.userId, offerSkill, wantSkill, description, 'open', now, expiresAt);

    const match = db.prepare(
      `SELECT se.*, u.name FROM skill_exchanges se JOIN users u ON u.id=se.user_id
       WHERE se.user_id!=? AND se.status='open' AND LOWER(se.offer_skill)=LOWER(?) AND LOWER(se.want_skill)=LOWER(?)`
    ).get(req.userId, wantSkill, offerSkill);

    if (match) {
      db.prepare('UPDATE skill_exchanges SET status=?,matched_user_id=? WHERE id=?').run('matched', req.userId, match.id);
      db.prepare('UPDATE skill_exchanges SET status=?,matched_user_id=? WHERE id=?').run('matched', match.user_id, Number(id));
      notifier.notify(match.user_id, { type: 'skill_match', title: 'Skill match found', body: `${offerSkill} ↔ ${match.offer_skill}`, link: '/skill-exchange' });
      notifier.notify(req.userId, { type: 'skill_match', title: 'Skill match found', body: `${offerSkill} ↔ ${match.offer_skill} with ${match.name}`, link: '/skill-exchange' });
      return { id: Number(id), matched: true, matchedWith: { id: match.user_id, name: match.name } };
    }
    return { id: Number(id), matched: false };
  }));

  r.get('/skill-exchange', requireAuth, wrap(async (req) => {
    const mine = db.prepare('SELECT * FROM skill_exchanges WHERE user_id=? ORDER BY created_at DESC').all(req.userId);
    const nearby = db.prepare(
      `SELECT se.*, u.name FROM skill_exchanges se JOIN users u ON u.id=se.user_id
       WHERE se.user_id!=? AND se.status='open' ORDER BY se.created_at DESC LIMIT 50`
    ).all(req.userId);
    return { mine, nearby };
  }));

  r.delete('/skill-exchange/:id', requireAuth, wrap(async (req) => {
    db.prepare('DELETE FROM skill_exchanges WHERE id=? AND user_id=?').run(req.params.id, req.userId);
    return { ok: true };
  }));

  return r;
}
