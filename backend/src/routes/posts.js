import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { HttpError, requireAuth, requireVerified, validate, wrap } from '../middleware/common.js';
import { boundingBox, haversineKm } from '../services/geo.js';
import { postDto } from '../services/serialize.js';
import { noLinks } from '../services/safety.js';
import { removeFiles } from '../services/images.js';

const DAY = 86400000;
const radius = z.number().refine((v) => config.radii.includes(v), 'radius must be 10, 20 or 50');

const createSchema = z.object({
  intent: z.enum(config.intents).default('request'),
  category: z.enum(config.categories),
  subcategory: z.string().trim().max(60).default(''),
  areaLabel: z.string().trim().max(80).optional(),
  title: noLinks(z.string().trim().min(3).max(140)),
  body: noLinks(z.string().max(5000)).default(''),
  price: z.number().min(0).max(1e9).optional(),
  goalAmount: z.number().positive().max(1e9).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  radiusKm: radius.default(10),
  expiresAt: z.coerce.date(),
}).superRefine((v, ctx) => {
  const t = v.expiresAt.getTime();
  if (t <= Date.now() + 60_000) ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'must be in the future' });
  if (t > Date.now() + 90 * DAY) ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'max 90 days ahead' });
  if (v.category === 'donation' && !v.goalAmount) ctx.addIssue({ code: 'custom', path: ['goalAmount'], message: 'required for donations' });
});

const feedSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().optional().refine((v) => v === undefined || config.radii.includes(v)),
  category: z.enum(config.categories).optional(),
  intent: z.enum(config.intents).optional(),
  all: z.enum(['1', '0']).optional(),          // all=1 ignores saved interests
  q: z.string().max(100).optional(),
  mine: z.enum(['1', '0']).optional(),
  author: z.coerce.number().int().optional(),
  notMine: z.enum(['1', '0']).optional(),      // hide my own wishes (Discover → I serve)
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.coerce.number().int().optional(),  // post id; results are id-desc
});

const SELECT = `SELECT p.*, u.name AS author_name, u.verified AS author_verified, u.available AS author_online,
  (SELECT COUNT(*) FROM post_views WHERE post_id=p.id) AS view_count,
  (SELECT COUNT(*) FROM rsvps WHERE post_id=p.id) AS rsvp_count,
  (SELECT AVG(stars) FROM user_ratings WHERE ratee_id=p.user_id) AS author_rating,
  (SELECT name FROM users WHERE id=p.fulfilled_by) AS fulfiller_name,
  (SELECT stars FROM ratings WHERE post_id=p.id AND rater_id=p.user_id) AS my_rating,
  (SELECT COUNT(*) FROM proposals WHERE post_id=p.id) AS proposal_count,
  (SELECT group_concat(filename) FROM (SELECT filename FROM post_images WHERE post_id=p.id ORDER BY id)) AS images
  FROM posts p JOIN users u ON u.id=p.user_id`;

export default function postRoutes({ db, notifier }) {
  const r = Router();
  // wish id -> the chat I have about it (the group chat when there is one, else the latest private chat)
  const chatMap = (uid) => { const m = new Map(); db.prepare(`SELECT c.post_id AS pid, c.id FROM conversations c JOIN conversation_members cm ON cm.conversation_id=c.id AND cm.user_id=? WHERE c.post_id IS NOT NULL ORDER BY c.is_group ASC, c.id ASC`).all(uid).forEach((x) => m.set(x.pid, x.id)); return m; };
  r.use(requireAuth);

  r.post('/', requireVerified, validate(createSchema), (req, res) => {
    const b = req.body;
    const me = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    const lat = b.lat ?? me.lat, lng = b.lng ?? me.lng;
    if (lat == null || lng == null) throw new HttpError(400, 'Location required: set your location or send lat/lng');
    // Donation requests go live only after an admin has verified the person and need.
    const status = b.category === 'donation' && me.role !== 'admin' ? 'pending_review' : 'active';
    const { lastInsertRowid } = db.prepare(`INSERT INTO posts(user_id,category,title,body,price,lat,lng,radius_km,status,goal_amount,created_at,expires_at,intent,subcategory,area_label)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(me.id, b.category, b.title, b.body, b.price ?? null, lat, lng, b.radiusKm,
      status, b.goalAmount ?? null, Date.now(), b.expiresAt.getTime(), b.intent, b.subcategory, b.areaLabel ?? me.area_label);
    const row = db.prepare(`${SELECT} WHERE p.id=?`).get(lastInsertRowid);
    res.status(201).json({ post: postDto(row, { proposalCount: 0 }) });
  });

  r.get('/', validate(feedSchema, 'query'), (req, res) => {
    const q = req.query;
    const me = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    const now = Date.now();

    if (q.mine === '1') {
      const rows = db.prepare(`${SELECT} WHERE p.user_id=? AND (p.expires_at>? OR p.status='fulfilled') ORDER BY p.id DESC LIMIT 100`).all(me.id, now);
      const chats = chatMap(me.id);
      return res.json({ posts: rows.map((p) => postDto(p, { proposalCount: p.proposal_count, chatId: chats.get(p.id) ?? null })), nextCursor: null });
    }

    const lat = q.lat ?? me.lat, lng = q.lng ?? me.lng, viewR = q.radiusKm ?? me.radius_km;
    if (lat == null || lng == null) throw new HttpError(400, 'Location required');
    const box = boundingBox(lat, lng, Math.max(...config.radii)); // widest possible post reach
    const interests = JSON.parse(me.interests || '[]');
    const cats = q.category ? [q.category] : q.all !== '1' && interests.length ? interests : null;

    const where = [`p.status='active'`, 'p.expires_at>?', 'p.lat BETWEEN ? AND ?', 'p.lng BETWEEN ? AND ?'];
    const args = [now, box.minLat, box.maxLat, box.minLng, box.maxLng];
    if (cats) { where.push(`p.category IN (${cats.map(() => '?').join(',')})`); args.push(...cats); }
    const blocked = db.prepare('SELECT blocked_id FROM blocks WHERE blocker_id=?').all(me.id).map(r => r.blocked_id);
    if (blocked.length) { where.push('p.user_id NOT IN (' + blocked.map(() => '?').join(',') + ')'); args.push(...blocked); }
    if (q.notMine === '1') { where.push('p.user_id<>?'); args.push(me.id); }
    if (q.author) { where.push('p.user_id=?'); args.push(q.author); }
    if (q.intent) { where.push('p.intent=?'); args.push(q.intent); }
    if (q.q) { where.push('(p.title LIKE ? OR p.body LIKE ?)'); args.push(`%${q.q}%`, `%${q.q}%`); }
    if (q.cursor) { where.push('p.id<?'); args.push(q.cursor); }

    // Exact distance filter happens in JS; over-fetch then trim. Swap for PostGIS at scale.
    const rows = db.prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY p.id DESC LIMIT 500`).all(...args);
    const out = [];
    for (const p of rows) {
      const d = haversineKm(lat, lng, p.lat, p.lng);
      if (d <= Math.min(p.radius_km, viewR)) out.push(postDto(p, { distanceKm: Math.round(d * 10) / 10, proposalCount: p.proposal_count }));
      if (out.length === q.limit) break;
    }
    res.json({ posts: out, nextCursor: out.length === q.limit ? out.at(-1).id : null });
  });

  // Saved (heart) wishes: ids only, so every card can render its heart cheaply.
  r.get('/saved', (req, res) => res.json({ ids: db.prepare('SELECT post_id FROM post_saves WHERE user_id=?').all(req.userId).map((x) => x.post_id) }));
  r.put('/:id/save', (req, res) => {
    if (!db.prepare('SELECT 1 FROM posts WHERE id=?').get(req.params.id)) throw new HttpError(404, 'Post not found');
    db.prepare('INSERT OR IGNORE INTO post_saves(user_id,post_id,created_at) VALUES(?,?,?)').run(req.userId, req.params.id, Date.now());
    res.status(204).end();
  });
  r.delete('/:id/save', (req, res) => { db.prepare('DELETE FROM post_saves WHERE user_id=? AND post_id=?').run(req.userId, req.params.id); res.status(204).end(); });

  // Events: reserve or release a spot. The host is told when someone reserves.
  r.get('/rsvps', (req, res) => res.json({ ids: db.prepare('SELECT post_id FROM rsvps WHERE user_id=?').all(req.userId).map((x) => x.post_id) }));
  r.put('/:id/rsvp', requireVerified, (req, res) => {
    const post = db.prepare(`SELECT * FROM posts WHERE id=? AND status='active' AND expires_at>?`).get(req.params.id, Date.now());
    if (!post) throw new HttpError(404, 'Post not found');
    if (post.category !== 'event') throw new HttpError(400, 'Only events take reservations');
    if (post.user_id === req.userId) throw new HttpError(400, 'You are hosting this event');
    const info = db.prepare('INSERT OR IGNORE INTO rsvps(post_id,user_id,created_at) VALUES(?,?,?)').run(post.id, req.userId, Date.now());
    if (info.changes) {
      const me = db.prepare('SELECT name FROM users WHERE id=?').get(req.userId);
      notifier?.notify(post.user_id, { type: 'rsvp', title: `${me.name} is coming to "${post.title}"`, link: `/posts/${post.id}` });
    }
    res.json({ going: db.prepare('SELECT COUNT(*) c FROM rsvps WHERE post_id=?').get(post.id).c });
  });
  r.delete('/:id/rsvp', (req, res) => {
    db.prepare('DELETE FROM rsvps WHERE post_id=? AND user_id=?').run(req.params.id, req.userId);
    res.json({ going: db.prepare('SELECT COUNT(*) c FROM rsvps WHERE post_id=?').get(req.params.id).c });
  });

  // Wishes I responded to (the "Wishes" tab of My Activity), with my proposal's state.
  r.get('/activity', (req, res) => {
    const rows = db.prepare(`${SELECT.replace('FROM posts p', ', pr.status AS my_proposal_status, pr.price AS my_quote FROM posts p')}
      JOIN proposals pr ON pr.post_id=p.id AND pr.user_id=? WHERE p.status IN ('active','fulfilled') AND (p.expires_at>? OR p.status='fulfilled')
      ORDER BY pr.id DESC LIMIT 100`).all(req.userId, Date.now());
    const chats = chatMap(req.userId);
    res.json({ posts: rows.map((p) => postDto(p, { proposalCount: p.proposal_count, myProposalStatus: p.my_proposal_status, myQuote: p.my_quote, chatId: chats.get(p.id) ?? null })) });
  });

  // Owner marks a wish fulfilled, optionally crediting a responder and rating them.
  r.post('/:id/fulfill', validate(z.object({ proposalId: z.number().int().optional(), stars: z.number().int().min(1).max(5).optional() })), (req, res) => {
    const post = db.prepare(`SELECT * FROM posts WHERE id=? AND user_id=? AND status='active'`).get(req.params.id, req.userId);
    if (!post) throw new HttpError(404, 'Post not found');
    if (req.body.stars && !req.body.proposalId) throw new HttpError(400, 'Choose who fulfilled it to rate them');
    let fulfiller = null;
    if (req.body.proposalId) {
      fulfiller = db.prepare('SELECT user_id FROM proposals WHERE id=? AND post_id=?').get(req.body.proposalId, post.id)?.user_id;
      if (!fulfiller) throw new HttpError(400, 'Proposal does not belong to this wish');
    }
    db.transaction(() => {
      db.prepare(`UPDATE posts SET status='fulfilled', fulfilled_by=? WHERE id=?`).run(fulfiller, post.id);
      if (fulfiller && req.body.stars)
        db.prepare('INSERT INTO ratings(post_id,rater_id,ratee_id,stars,created_at) VALUES(?,?,?,?,?)').run(post.id, req.userId, fulfiller, req.body.stars, Date.now());
    })();
    res.json({ ok: true });
  });

  r.get('/templates', wrap(async () => {
    return { templates: [
      { id: 'plumber', category: 'service', title: 'I need a plumber', intent: 'request', body: 'Looking for a plumber for home repair work.' },
      { id: 'electrician', category: 'service', title: 'I need an electrician', intent: 'request', body: 'Need electrical repair or installation work.' },
      { id: 'sell-furniture', category: 'buy_sell', title: 'Selling furniture', intent: 'offer', body: '' },
      { id: 'sell-phone', category: 'buy_sell', title: 'Selling phone/electronics', intent: 'offer', body: '' },
      { id: 'pg-room', category: 'service', title: 'Looking for PG/Room', intent: 'request', body: 'Looking for a PG or room for rent nearby.' },
      { id: 'tutor', category: 'service', title: 'Need a tutor', intent: 'request', body: 'Looking for a tutor for home tuition.' },
      { id: 'cook', category: 'service', title: 'Need a cook/tiffin service', intent: 'request', body: '' },
      { id: 'driver', category: 'service', title: 'Need a driver', intent: 'request', body: '' },
      { id: 'event', category: 'event', title: 'Community event', intent: 'offer', body: '' },
      { id: 'donation', category: 'donation', title: 'Help needed', intent: 'request', body: '' },
      { id: 'lost-found', category: 'news', title: 'Lost/Found', intent: 'request', body: '' },
      { id: 'carpool', category: 'service', title: 'Carpool/Ride share', intent: 'offer', body: '' },
    ]};
  }));

  r.get('/:id', (req, res) => {
    const p = db.prepare(`${SELECT} WHERE p.id=? AND p.expires_at>?`).get(req.params.id, Date.now());
    if (!p || (!['active', 'fulfilled'].includes(p.status) && p.user_id !== req.userId && req.userRole !== 'admin')) throw new HttpError(404, 'Post not found');
    if (p.user_id !== req.userId) db.prepare('INSERT OR IGNORE INTO post_views(post_id,user_id,created_at) VALUES(?,?,?)').run(p.id, req.userId, Date.now());
    const seen = db.prepare('SELECT COUNT(*) c FROM post_views WHERE post_id=?').get(p.id).c;
    res.json({ post: postDto({ ...p, view_count: seen }, { proposalCount: p.proposal_count }) });
  });

  r.delete('/:id', (req, res) => {
    const files = db.prepare(`SELECT filename FROM post_images WHERE post_id=? AND post_id IN (SELECT id FROM posts WHERE user_id=? OR ?)`)
      .all(req.params.id, req.userId, +(req.userRole === 'admin')).map((x) => x.filename);
    const info = db.prepare('DELETE FROM posts WHERE id=? AND (user_id=? OR ?)').run(req.params.id, req.userId, +(req.userRole === 'admin'));
    removeFiles(files);
    if (!info.changes) throw new HttpError(404, 'Post not found');
    res.status(204).end();
  });

  r.post('/:id/report', validate(z.object({ reason: z.string().trim().min(3).max(300) })), (req, res) => {
    const p = db.prepare('SELECT id FROM posts WHERE id=?').get(req.params.id);
    if (!p) throw new HttpError(404, 'Post not found');
    db.prepare('INSERT OR IGNORE INTO reports(target_type,target_id,user_id,reason,created_at) VALUES(?,?,?,?,?)').run('post', p.id, req.userId, req.body.reason, Date.now());
    const n = db.prepare("SELECT COUNT(*) c FROM reports WHERE target_type='post' AND target_id=?").get(p.id).c;
    if (n >= 3) db.prepare(`UPDATE posts SET status='flagged' WHERE id=? AND status='active'`).run(p.id); // auto-hide pending review
    res.status(202).json({ ok: true });
  });

  // --- Wish Templates ---

  return r;
}
