import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { HttpError, requireAuth, validate } from '../middleware/common.js';
import { privateUser } from '../services/serialize.js';
import { boundingBox, haversineKm } from '../services/geo.js';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().max(500).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  radiusKm: z.number().refine((v) => config.radii.includes(v), 'radius must be 10, 20 or 50').optional(),
  interests: z.array(z.enum(config.categories)).max(10).optional(),
  isProvider: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  areaLabel: z.string().trim().max(80).optional(),
  available: z.boolean().optional(),
});
const serviceSchema = z.object({
  title: z.string().trim().min(2).max(100), description: z.string().max(1000).default(''),
  category: z.enum(config.categories).default('service'), price: z.number().min(0).max(1e8).nullish(), unit: z.enum(['job', 'hour', 'day']).default('job'),
});
const SVC = 'id,title,description,category,price,unit';

export default function userRoutes({ db }) {
  const r = Router();
  r.use(requireAuth);

  r.patch('/me', validate(profileSchema), (req, res) => {
    const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    const b = req.body;
    db.prepare('UPDATE users SET name=?, bio=?, lat=?, lng=?, radius_km=?, interests=?, is_provider=?, email_notifications=?, area_label=?, available=? WHERE id=?').run(
      b.name ?? u.name, b.bio ?? u.bio, b.lat ?? u.lat, b.lng ?? u.lng, b.radiusKm ?? u.radius_km,
      b.interests ? JSON.stringify(b.interests) : u.interests, b.isProvider === undefined ? u.is_provider : +b.isProvider,
      b.emailNotifications === undefined ? u.email_notifications : +b.emailNotifications,
      b.areaLabel ?? u.area_label, b.available === undefined ? u.available : +b.available, u.id);
    res.json({ user: privateUser(db.prepare('SELECT * FROM users WHERE id=?').get(u.id)) });
  });

  r.get('/me/services', (req, res) =>
    res.json({ services: db.prepare(`SELECT ${SVC} FROM services WHERE user_id=? ORDER BY id DESC`).all(req.userId) }));

  r.post('/me/services', validate(serviceSchema), (req, res) => {
    const { lastInsertRowid } = db.prepare('INSERT INTO services(user_id,title,description,category,price,unit,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(req.userId, req.body.title, req.body.description, req.body.category, req.body.price ?? null, req.body.unit, Date.now());
    db.prepare('UPDATE users SET is_provider=1 WHERE id=?').run(req.userId);
    res.status(201).json({ service: { id: lastInsertRowid, price: null, ...req.body } });
  });

  r.put('/me/services/:id', validate(serviceSchema), (req, res) => {
    const b = req.body;
    const info = db.prepare('UPDATE services SET title=?,description=?,category=?,price=?,unit=? WHERE id=? AND user_id=?')
      .run(b.title, b.description, b.category, b.price ?? null, b.unit, req.params.id, req.userId);
    if (!info.changes) throw new HttpError(404, 'Service not found');
    res.json({ service: { id: Number(req.params.id), price: null, ...b } });
  });

  r.delete('/me/services/:id', (req, res) => {
    const info = db.prepare('DELETE FROM services WHERE id=? AND user_id=?').run(req.params.id, req.userId);
    if (!info.changes) throw new HttpError(404, 'Service not found');
    res.status(204).end();
  });

  // Providers and shops near me, for the "stories" row. Online ones first.
  r.get('/nearby', (req, res) => {
    const me = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    if (me.lat == null) return res.json({ people: [] });
    const box = boundingBox(me.lat, me.lng, me.radius_km);
    const rows = db.prepare(`SELECT u.id,u.name,u.verified,u.available,u.is_provider,u.lat,u.lng,u.area_label,
        (SELECT AVG(stars) FROM user_ratings WHERE ratee_id=u.id) AS rating,
        (SELECT COUNT(*) FROM posts WHERE user_id=u.id AND status='active' AND expires_at>?) AS active_posts
      FROM users u WHERE u.id<>? AND (u.available=1 OR u.is_provider=1) AND u.lat BETWEEN ? AND ? AND u.lng BETWEEN ? AND ?`)
      .all(Date.now(), me.id, box.minLat, box.maxLat, box.minLng, box.maxLng);
    const people = rows.map((u) => ({ id: u.id, name: u.name, verified: !!u.verified, online: !!u.available, areaLabel: u.area_label,
        rating: u.rating ? Math.round(u.rating * 10) / 10 : null, activePosts: u.active_posts, distanceKm: Math.round(haversineKm(me.lat, me.lng, u.lat, u.lng) * 10) / 10 }))
      .filter((u) => u.distanceKm <= me.radius_km)
      .sort((a, b) => Number(b.online) - Number(a.online) || b.activePosts - a.activePosts).slice(0, 20);
    res.json({ people });
  });

  // Find people (and shops) by name, bio or service within the widest wish reach. Public fields only.
  r.get('/search', (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 60);
    if (q.length < 2) return res.json({ people: [] });
    const me = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`; // escape LIKE wildcards so "a_b" searches for a_b
    const box = me.lat == null ? null : boundingBox(me.lat, me.lng, Math.max(...config.radii));
    const rows = db.prepare(`SELECT u.id,u.name,u.bio,u.verified,u.available,u.is_provider,u.lat,u.lng,u.area_label,
        (SELECT AVG(stars) FROM user_ratings WHERE ratee_id=u.id) AS rating,
        (SELECT group_concat(title, ' | ') FROM (SELECT title FROM services WHERE user_id=u.id LIMIT 3)) AS services
      FROM users u WHERE u.id<>? AND (u.name LIKE ? ESCAPE '\\' OR u.bio LIKE ? ESCAPE '\\' OR EXISTS(SELECT 1 FROM services s WHERE s.user_id=u.id AND s.title LIKE ? ESCAPE '\\'))
        ${box ? 'AND u.lat BETWEEN ? AND ? AND u.lng BETWEEN ? AND ?' : ''} LIMIT 40`)
      .all(me.id, like, like, like, ...(box ? [box.minLat, box.maxLat, box.minLng, box.maxLng] : []));
    const people = rows.map((u) => ({ id: u.id, name: u.name, verified: !!u.verified, online: !!u.available, areaLabel: u.area_label, isProvider: !!u.is_provider,
        services: u.services || '', rating: u.rating ? Math.round(u.rating * 10) / 10 : null,
        distanceKm: me.lat == null ? null : Math.round(haversineKm(me.lat, me.lng, u.lat, u.lng) * 10) / 10 }))
      .filter((u) => u.distanceKm == null || u.distanceKm <= Math.max(...config.radii))
      .sort((a, b) => Number(b.online) - Number(a.online) || (a.distanceKm ?? 0) - (b.distanceKm ?? 0)).slice(0, 8);
    res.json({ people });
  });

  // Public profile: only what is safe to show neighbours (never email or exact coordinates).
  r.get('/:id', (req, res) => {
    const u = db.prepare('SELECT id,name,bio,verified,available,is_provider,area_label,created_at FROM users WHERE id=?').get(req.params.id);
    if (!u) throw new HttpError(404, 'Person not found');
    const rate = db.prepare('SELECT AVG(stars) a, COUNT(*) c FROM user_ratings WHERE ratee_id=?').get(u.id);
    const fulfilled = db.prepare('SELECT COUNT(*) c FROM user_ratings WHERE ratee_id=?').get(u.id).c;
    res.json({
      person: { id: u.id, name: u.name, bio: u.bio, verified: !!u.verified, online: !!u.available, isProvider: !!u.is_provider, areaLabel: u.area_label,
        joinedAt: u.created_at, rating: rate.a ? Math.round(rate.a * 10) / 10 : null, ratingCount: rate.c, fulfilledCount: fulfilled },
      services: db.prepare(`SELECT ${SVC} FROM services WHERE user_id=? ORDER BY id DESC`).all(u.id),
    });
  });
  return r;
}
