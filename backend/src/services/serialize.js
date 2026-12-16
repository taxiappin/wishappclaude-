export const publicUser = (u) => u && ({
  id: u.id, name: u.name, bio: u.bio, isProvider: !!u.is_provider, verified: !!u.verified, phone: u.phone || null, phoneVerified: !!u.phone_verified, language: u.language || 'en', referralCode: u.referral_code || null,
});

export const privateUser = (u) => ({
  ...publicUser(u), email: u.email, role: u.role, lat: u.lat, lng: u.lng,
  radiusKm: u.radius_km, areaLabel: u.area_label, available: !!u.available, emailVerified: !!u.email_verified, emailNotifications: !!u.email_notifications, interests: JSON.parse(u.interests || '[]'),
});

export const postDto = (p, extra = {}) => ({
  id: p.id, code: `WSH-${String(p.id).padStart(5, '0')}`, intent: p.intent, subcategory: p.subcategory, areaLabel: p.area_label,
  category: p.category, title: p.title, body: p.body, price: p.price,
  lat: p.lat, lng: p.lng, radiusKm: p.radius_km, status: p.status,
  goalAmount: p.goal_amount, raisedAmount: p.raised_amount,
  createdAt: p.created_at, expiresAt: p.expires_at,
  images: p.images ? p.images.split(',').map((f) => `/uploads/${f}`) : [],
  author: { id: p.user_id, name: p.author_name, verified: !!p.author_verified, rating: p.author_rating ? Math.round(p.author_rating * 100) / 100 : null, online: !!p.author_online },
  views: p.view_count ?? 0, rsvpCount: p.rsvp_count ?? 0,
  fulfilledBy: p.fulfilled_by ? { id: p.fulfilled_by, name: p.fulfiller_name, myRating: p.my_rating ?? null } : null,
  ...extra,
});
