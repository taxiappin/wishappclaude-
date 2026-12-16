import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, validate, wrap } from '../middleware/common.js';

export default function businessProfileRoutes({ db }) {
  const r = Router();

  const bizSchema = z.object({
    businessName: z.string().min(1).max(100),
    businessType: z.enum(['shop', 'service', 'freelancer', 'restaurant', 'clinic', 'other']),
    description: z.string().max(500).default(''),
    hours: z.string().max(200).default(''),
    address: z.string().max(300).default(''),
    website: z.string().max(200).default(''),
    whatsapp: z.string().max(15).default(''),
  });

  r.put('/business-profile', requireAuth, validate(bizSchema), wrap(async (req) => {
    const now = Date.now();
    const existing = db.prepare('SELECT 1 FROM business_profiles WHERE user_id=?').get(req.userId);
    if (existing) {
      db.prepare('UPDATE business_profiles SET business_name=?,business_type=?,description=?,hours=?,address=?,website=?,whatsapp=?,updated_at=? WHERE user_id=?')
        .run(req.body.businessName, req.body.businessType, req.body.description, req.body.hours, req.body.address, req.body.website, req.body.whatsapp, now, req.userId);
    } else {
      db.prepare('INSERT INTO business_profiles(user_id,business_name,business_type,description,hours,address,website,whatsapp,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(req.userId, req.body.businessName, req.body.businessType, req.body.description, req.body.hours, req.body.address, req.body.website, req.body.whatsapp, now, now);
    }
    return { ok: true };
  }));

  r.get('/business-profile', requireAuth, wrap(async (req) => {
    const uid = req.query.userId ? Number(req.query.userId) : req.userId;
    const bp = db.prepare('SELECT * FROM business_profiles WHERE user_id=?').get(uid);
    return { profile: bp || null };
  }));

  return r;
}
