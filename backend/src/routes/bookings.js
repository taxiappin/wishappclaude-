import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, requireVerified, validate } from '../middleware/common.js';

const HOUR = 3600e3, DAY = 86400e3, SLOT = HOUR; // two accepted jobs for one provider must start at least an hour apart
const createSchema = z.object({
  serviceId: z.number().int(),
  scheduledAt: z.coerce.date(),
  address: z.string().trim().max(200).default(''),
  note: z.string().trim().max(500).default(''),
});
const actionSchema = z.object({ action: z.enum(['accept', 'decline', 'cancel', 'complete']) });
const rateSchema = z.object({ rating: z.number().int().min(1).max(5), review: z.string().trim().max(500).default('') });

const code = (id) => `BKG-${String(id).padStart(5, '0')}`;
const when = (t) => new Date(t).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

export default function bookingRoutes({ db, notifier }) {
  const r = Router();
  r.use(requireAuth);

  const dto = (b, me) => {
    const role = b.customer_id === me ? 'customer' : 'provider';
    return {
      id: b.id, code: code(b.id), role, serviceId: b.service_id, serviceTitle: b.service_title, price: b.price, unit: b.unit,
      scheduledAt: b.scheduled_at, address: b.address, note: b.note, status: b.status, rating: b.rating, review: b.review,
      createdAt: b.created_at, updatedAt: b.updated_at,
      canRate: role === 'customer' && b.status === 'completed' && b.rating == null,
      with: { id: role === 'customer' ? b.provider_id : b.customer_id, name: role === 'customer' ? b.provider_name : b.customer_name,
        verified: !!(role === 'customer' ? b.provider_verified : b.customer_verified) },
    };
  };
  const SELECT = `SELECT b.*, p.name AS provider_name, p.verified AS provider_verified, c.name AS customer_name, c.verified AS customer_verified
    FROM bookings b JOIN users p ON p.id=b.provider_id JOIN users c ON c.id=b.customer_id`;
  const mine = (id, uid) => {
    const b = db.prepare(`${SELECT} WHERE b.id=? AND (b.customer_id=? OR b.provider_id=?)`).get(id, uid, uid);
    if (!b) throw new HttpError(404, 'Booking not found');
    return b;
  };

  r.post('/', requireVerified, validate(createSchema), (req, res) => {
    const b = req.body; const t = b.scheduledAt.getTime(); const now = Date.now();
    if (t < now + 30 * 60e3) throw new HttpError(400, 'Pick a time at least 30 minutes from now');
    if (t > now + 60 * DAY) throw new HttpError(400, 'Bookings open up to 60 days ahead');
    const svc = db.prepare('SELECT * FROM services WHERE id=?').get(b.serviceId);
    if (!svc) throw new HttpError(404, 'Service not found');
    if (svc.user_id === req.userId) throw new HttpError(400, 'You cannot book your own service');
    if (db.prepare(`SELECT 1 FROM bookings WHERE customer_id=? AND service_id=? AND status IN ('requested','accepted') AND ABS(scheduled_at-?)<?`).get(req.userId, svc.id, t, SLOT))
      throw new HttpError(409, 'You already have a booking for this service around that time');
    const me = db.prepare('SELECT name,area_label FROM users WHERE id=?').get(req.userId);
    const { lastInsertRowid } = db.prepare(`INSERT INTO bookings(service_id,provider_id,customer_id,service_title,price,unit,scheduled_at,address,note,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(svc.id, svc.user_id, req.userId, svc.title, svc.price, svc.unit, t, b.address || me.area_label, b.note, now, now);
    notifier.notify(svc.user_id, { type: 'booking', title: `New booking request: ${svc.title}`,
      body: `${me.name} wants ${when(t)}${svc.price != null ? ` · ₹${svc.price}/${svc.unit}` : ''}`, link: '/activity?tab=bookings', email: 'always' });
    res.status(201).json({ booking: dto(db.prepare(`${SELECT} WHERE b.id=?`).get(lastInsertRowid), req.userId) });
  });

  r.get('/', (req, res) => {
    const rows = db.prepare(`${SELECT} WHERE b.customer_id=? OR b.provider_id=? ORDER BY b.scheduled_at DESC LIMIT 200`).all(req.userId, req.userId);
    res.json({ bookings: rows.map((b) => dto(b, req.userId)) });
  });

  r.patch('/:id', validate(actionSchema), (req, res) => {
    const b = mine(req.params.id, req.userId); const isProvider = b.provider_id === req.userId; const now = Date.now();
    const { action } = req.body;
    const rules = {  // action -> [who, from-statuses, to]
      accept: ['provider', ['requested'], 'accepted'], decline: ['provider', ['requested'], 'declined'],
      complete: ['provider', ['accepted'], 'completed'], cancel: ['any', ['requested', 'accepted'], 'cancelled'],
    };
    const [who, from, to] = rules[action];
    if (who === 'provider' && !isProvider) throw new HttpError(403, 'Only the provider can do that');
    if (!from.includes(b.status)) throw new HttpError(409, `A ${b.status} booking cannot be ${action === 'cancel' ? 'cancelled' : action + 'ed'}`);
    if (action === 'accept' && db.prepare(`SELECT 1 FROM bookings WHERE provider_id=? AND status='accepted' AND id<>? AND ABS(scheduled_at-?)<?`).get(b.provider_id, b.id, b.scheduled_at, SLOT))
      throw new HttpError(409, 'You already have an accepted booking around that time');
    db.prepare('UPDATE bookings SET status=?, updated_at=? WHERE id=?').run(to, now, b.id);
    const other = isProvider ? b.customer_id : b.provider_id; const actor = isProvider ? b.provider_name : b.customer_name;
    const text = { accepted: `${actor} accepted your booking`, declined: `${actor} declined your booking`, completed: `${actor} marked your booking done. Rate it!`, cancelled: `${actor} cancelled the booking` }[to];
    notifier.notify(other, { type: 'booking', title: text, body: `${b.service_title} · ${when(b.scheduled_at)}`, link: '/activity?tab=bookings', email: 'always' });
    res.json({ booking: dto(mine(b.id, req.userId), req.userId) });
  });

  r.post('/:id/rate', validate(rateSchema), (req, res) => {
    const b = mine(req.params.id, req.userId);
    if (b.customer_id !== req.userId) throw new HttpError(403, 'Only the customer can rate');
    if (b.status !== 'completed') throw new HttpError(409, 'You can rate after the job is done');
    if (b.rating != null) throw new HttpError(409, 'Already rated');
    db.prepare('UPDATE bookings SET rating=?, review=?, updated_at=? WHERE id=?').run(req.body.rating, req.body.review, Date.now(), b.id);
    notifier.notify(b.provider_id, { type: 'booking', title: `${b.customer_name} rated you ${req.body.rating}★`, body: req.body.review.slice(0, 140), link: '/activity?tab=bookings' });
    res.json({ booking: dto(mine(b.id, req.userId), req.userId) });
  });
  return r;
}
