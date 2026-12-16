import { Banknote, Briefcase, CalendarDays, HeartHandshake, Newspaper, ShoppingBag, Users, Wrench, Zap } from 'lucide-react';

/** Domain vocabulary. `icon` is a lucide component. */
export const CATS = {
  service: { label: 'Service', icon: Wrench },
  job: { label: 'Job', icon: Briefcase },
  buy: { label: 'Buy', icon: ShoppingBag },
  sell: { label: 'Sell', icon: Banknote },
  match: { label: 'Match', icon: Users },
  task: { label: 'Task', icon: Zap },
  event: { label: 'Event', icon: CalendarDays },
  news: { label: 'News', icon: Newspaper },
  donation: { label: 'Donation', icon: HeartHandshake },
};
export const SUBS = {
  service: ['AC & Appliance Repair', 'Plumbing', 'Electrician', 'Cleaning', 'Carpentry', 'Tutoring'],
  job: ['Part-time', 'Full-time', 'Freelance', 'Delivery'],
  buy: ['Electronics', 'Furniture', 'Vehicles', 'Groceries'],
  sell: ['Electronics', 'Furniture', 'Vehicles', 'Groceries', 'Fashion'],
  match: ['Roommate', 'Carpool', 'Study buddy', 'Sports partner'],
  task: ['Pickup & Drop', 'Moving help', 'Errand', 'Queue standing'],
  event: ['Community', 'Health camp', 'Festival', 'Workshop'],
  news: ['Safety', 'Civic', 'Traffic', 'Weather'],
  donation: ['Medical', 'Education', 'Emergency', 'Community'],
};
export const statusOf = (p) => (p.status === 'fulfilled' ? 'fulfilled' : p.status === 'active' && p.expiresAt < Date.now() ? 'expired' : p.status);
export const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const initials = (n = '?') => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const ago = (t) => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`; };

export async function areaName(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat=${lat}&lon=${lng}`);
    const a = (await r.json()).address ?? {};
    return a.suburb || a.neighbourhood || a.city_district || a.village || a.town || a.city || '';
  } catch { return ''; }
}
