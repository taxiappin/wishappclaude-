import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { HttpError, requireAuth, validate } from '../middleware/common.js';
import { boundingBox, haversineKm } from '../services/geo.js';

const schema = z.object({
  category: z.enum(config.categories).optional(),
  q: z.string().trim().max(100).optional(),
  online: z.enum(['1', '0']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

/** Discover → "Book": providers around me with the services they list, nearest and online first. */
export default function discoverRoutes({ db }) {
  const r = Router();
  r.use(requireAuth);

  r.get('/providers', validate(schema, 'query'), (req, res) => {
    const q = req.query;
    const me = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    if (me.lat == null) throw new HttpError(400, 'Set your location first');
    const box = boundingBox(me.lat, me.lng, me.radius_km);
    const people = db.prepare(`SELECT u.id,u.name,u.bio,u.verified,u.available,u.area_label,u.lat,u.lng,
        (SELECT AVG(stars) FROM user_ratings WHERE ratee_id=u.id) AS rating, (SELECT COUNT(*) FROM user_ratings WHERE ratee_id=u.id) AS rating_count,
        (SELECT COUNT(*) FROM bookings WHERE provider_id=u.id AND status='completed') AS done
      FROM users u WHERE u.id<>? AND EXISTS(SELECT 1 FROM services s WHERE s.user_id=u.id) AND u.lat BETWEEN ? AND ? AND u.lng BETWEEN ? AND ?`)
      .all(me.id, box.minLat, box.maxLat, box.minLng, box.maxLng);
    const svcStmt = db.prepare('SELECT id,title,description,category,price,unit FROM services WHERE user_id=? ORDER BY id DESC');
    const needle = q.q?.toLowerCase();
    const out = [];
    for (const u of people) {
      const d = haversineKm(me.lat, me.lng, u.lat, u.lng);
      if (d > me.radius_km) continue;
      if (q.online === '1' && !u.available) continue;
      let services = svcStmt.all(u.id);
      if (q.category) services = services.filter((s) => s.category === q.category);
      if (needle) {
        const nameHit = u.name.toLowerCase().includes(needle);
        const hits = services.filter((s) => `${s.title} ${s.description}`.toLowerCase().includes(needle));
        if (!nameHit && !hits.length) continue;
        if (!nameHit) services = hits;
      }
      if (!services.length) continue;
      out.push({ id: u.id, name: u.name, bio: u.bio, verified: !!u.verified, online: !!u.available, areaLabel: u.area_label, lat: u.lat, lng: u.lng,
        distanceKm: Math.round(d * 10) / 10, rating: u.rating ? Math.round(u.rating * 10) / 10 : null, ratingCount: u.rating_count, completedCount: u.done, services });
    }
    out.sort((a, b) => Number(b.online) - Number(a.online) || a.distanceKm - b.distanceKm);
    res.json({ providers: out.slice(0, q.limit) });
  });
  return r;
}
