// Demo data: people, services, wishes with illustrated images, proposals, bookings and chats.
//   npm run seed            (skips if the database already has users)
//   npm run seed -- --force (adds the demo data anyway)
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import sharp from 'sharp';
import path from 'node:path';
import { config } from '../src/config.js';
import { openDb } from '../src/db.js';
import { renderScene } from './art.js';

const db = openDb();
if (db.prepare('SELECT COUNT(*) c FROM users').get().c && !process.argv.includes('--force')) {
  console.log('Database already has users; nothing seeded (use --force to add demo data anyway).');
  process.exit(0);
}
fs.mkdirSync(config.uploadDir, { recursive: true });
const HOUR = 3600e3, DAY = 24 * HOUR, now = Date.now();
const hash = bcrypt.hashSync('password123', 10);
const BASE = { lat: 17.4435, lng: 78.3772 }; // P&T Colony, Hyderabad
const at = (dLat, dLng) => ({ lat: BASE.lat + dLat, lng: BASE.lng + dLng });

const insUser = db.prepare(`INSERT INTO users(email,password_hash,name,role,is_provider,bio,lat,lng,radius_km,interests,verified,created_at,area_label,available,email_verified,phone,phone_verified,referral_code)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,1,?)`);
const people = {};
function person(key, name, o = {}) {
  const pos = o.pos ?? at(0, 0);
  const { lastInsertRowid } = insUser.run(`${key}@wishapp.demo`, hash, name, o.role ?? 'user', o.provider ? 1 : 0, o.bio ?? '', pos.lat, pos.lng, o.radius ?? 20, '[]', o.verified ? 1 : 0, now - (o.joined ?? 30) * DAY, o.area ?? 'P&T Colony', o.online ? 1 : 0, `+9198765432${String(Object.keys(people).length).padStart(2,'0')}`, key.slice(0,4)+String(Object.keys(people).length).padStart(2,'0'));
  return (people[key] = lastInsertRowid);
}
person('asha', 'Asha Reddy', { role: 'admin', provider: true, verified: true, online: true, bio: 'Home photographer and neighbour.' });
person('ravi', 'Ravi Kumar', { pos: at(0.012, 0.01), area: 'Krishna Colony' });
person('priya', 'Priya Nair', { pos: at(-0.02, 0.015), area: 'Madhapur' });
person('meena', 'Meena Iyer', { pos: at(0.03, -0.02), area: 'Gachibowli' });
person('sana', 'Sana Plumbing', { pos: at(0.008, -0.012), area: 'P&T Colony', provider: true, verified: true, online: true, bio: 'Licensed plumber, 12 years. Same-day visits.' });
person('kiran', 'Kiran Electricals', { pos: at(-0.015, 0.02), area: 'Kondapur', provider: true, verified: true, online: true, bio: 'Wiring, fans, MCB and inverter fitting.' });
person('cool', 'Cool Air Services', { pos: at(0.025, 0.03), area: 'Hitech City', provider: true, verified: true, online: false, bio: 'AC service, repair and gas refill for all brands.' });
person('fresh', 'Fresh Home Cleaners', { pos: at(-0.03, -0.01), area: 'Madhapur', provider: true, verified: false, online: true, bio: 'Deep cleaning for homes and offices.' });
person('meera', 'Meera Tutors', { pos: at(0.005, 0.02), area: 'Krishna Colony', provider: true, verified: true, online: false, bio: 'Maths and English for classes 6 to 10.' });
person('wood', 'WoodCraft Carpentry', { pos: at(0.04, 0.005), area: 'Miyapur', provider: true, verified: false, online: true, bio: 'Doors, wardrobes, shelves, repairs.' });
person('tiffin', 'Tasty Tiffins', { pos: at(-0.008, -0.025), area: 'Kukatpally', provider: true, verified: true, online: true, bio: 'Home-cooked lunch boxes, delivered by 12:30.' });

const insSvc = db.prepare('INSERT INTO services(user_id,title,description,category,price,unit,created_at) VALUES(?,?,?,?,?,?,?)');
const svc = {};
const service = (key, title, description, category, price, unit) => { svc[`${key}:${title}`] = insSvc.run(people[key], title, description, category, price, unit, now - 20 * DAY).lastInsertRowid; };
service('asha', 'Home photoshoot', 'Family and product photos at your place. 20 edited photos included.', 'service', 1500, 'job');
service('sana', 'Tap and pipe repair', 'Leaks, taps, flush tanks and drain blockage.', 'service', 299, 'job');
service('sana', 'Bathroom fitting', 'New taps, showers and geysers installed.', 'service', 900, 'job');
service('kiran', 'Wiring and MCB check', 'Safety check of your home wiring with a written report.', 'service', 250, 'job');
service('kiran', 'Fan and light fitting', 'Ceiling fan, tube light and chandelier installation.', 'service', 200, 'job');
service('cool', 'AC service', 'Jet-wash service for split and window ACs.', 'service', 599, 'job');
service('cool', 'AC gas refill', 'Leak check and refill, with 30 day warranty.', 'service', 1800, 'job');
service('fresh', 'Deep home cleaning', 'Kitchen, bathrooms, floors and windows.', 'service', 999, 'job');
service('fresh', 'Sofa cleaning', 'Shampoo and dry vacuum.', 'service', 599, 'job');
service('meera', 'Maths tuition (class 6-10)', 'Home tuition, one hour a session.', 'service', 400, 'hour');
service('meera', 'English speaking practice', 'Conversation practice for adults and kids.', 'service', 350, 'hour');
service('wood', 'Door and window repair', 'Hinges, locks, alignment and polish.', 'service', 500, 'job');
service('wood', 'Custom wall shelf', 'Made to measure and fitted. Material extra.', 'service', 2500, 'job');
service('tiffin', 'Home-cooked lunch box', 'Rice, dal, curry, curd. Veg or non-veg.', 'service', 90, 'job');

// Real photos win over the drawn scenes: drop e.g. plumbing.jpg, ac.jpg or phone.png into scripts/photos/ (see the README there).
const PHOTOS = path.join(path.dirname(new URL(import.meta.url).pathname), 'photos');
const realPhoto = (scene) => ['jpg', 'jpeg', 'png', 'webp'].map((e) => path.join(PHOTOS, `${scene}.${e}`)).find((f) => fs.existsSync(f));
let usedPhotos = 0;
async function image(postId, scenes) {
  for (const s of [].concat(scenes)) {
    const filename = `${crypto.randomBytes(12).toString('hex')}.webp`;
    const file = realPhoto(s);
    // Same treatment as user uploads: upright, at most 1600px wide, WebP, metadata (GPS) stripped.
    if (file) { fs.writeFileSync(path.join(config.uploadDir, filename), await sharp(file).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()); usedPhotos++; }
    else fs.writeFileSync(path.join(config.uploadDir, filename), await renderScene(s));
    db.prepare('INSERT INTO post_images(post_id,filename,created_at) VALUES(?,?,?)').run(postId, filename, now);
  }
}
const insPost = db.prepare(`INSERT INTO posts(user_id,category,title,body,price,lat,lng,radius_km,status,goal_amount,raised_amount,created_at,expires_at,intent,subcategory,area_label)
  VALUES(?,?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?)`);
const post = {};
async function wish(key, who, [intent, category, subcategory], title, body, o = {}) {
  const u = db.prepare('SELECT lat,lng,area_label FROM users WHERE id=?').get(people[who]);
  const id = insPost.run(people[who], category, title, body, o.price ?? null, u.lat, u.lng, o.radius ?? 20, o.goal ?? null, o.raised ?? 0,
    now - (o.ago ?? 1) * 3 * HOUR, now + (o.days ?? 5) * DAY, intent, subcategory, u.area_label).lastInsertRowid;
  await image(id, o.scenes);
  post[key] = id;
}
const R = 'request', O = 'offer';
await wish('plumber', 'asha', [R, 'service', 'Plumbing'], 'Need a plumber in Madhapur, leaking kitchen tap', 'Tap under the sink drips all day. Can someone come this evening?\n- Spare washer available\n- Flat on the 2nd floor', { price: 800, days: 2, scenes: ['plumbing'] });
await wish('ac', 'meena', [R, 'service', 'AC & Appliance Repair'], 'AC not cooling, need service today', 'Split AC, 1.5 ton. Runs but the room stays warm.\n- Please bring gas gauge', { price: 1200, days: 1, scenes: ['ac'] });
await wish('maths', 'ravi', [R, 'service', 'Tutoring'], 'Home tuition for class 9 maths', 'Looking for a tutor, 3 evenings a week, near Krishna Colony.', { price: 500, days: 12, scenes: ['tutor'] });
await wish('parcel', 'priya', [R, 'task', 'Pickup & Drop'], 'Need parcel pickup from Jubilee Hills', 'One small box, to be dropped at Madhapur by 6pm.', { price: 200, days: 2, scenes: ['box'] });
await wish('carpool', 'meena', [R, 'match', 'Carpool'], 'Carpool to Gachibowli, weekdays 9am', 'Leaving from Kondapur. Happy to share petrol costs.', { days: 20, scenes: ['car'] });
await wish('table', 'priya', [R, 'buy', 'Furniture'], 'Looking for a used study table', 'Budget up to 3000. Pickup is fine.', { price: 3000, days: 9, scenes: ['carpentry'] });
await wish('delivery', 'cool', [R, 'job', 'Part-time'], 'Delivery partner needed, 4 hours a day', 'Must have a bike and a licence. Pay is per delivery.', { price: 12000, days: 15, scenes: ['job'] });
await wish('surgery', 'ravi', [R, 'donation', 'Medical'], 'Help Lakshmi’s surgery: 6 year old needs urgent help', 'Lakshmi is 6 and needs heart surgery this month. The family has raised part of the cost. Any amount helps.', { goal: 250000, raised: 76500, days: 20, radius: 50, scenes: ['heart', 'health'] });
await wish('plumbOffer', 'sana', [O, 'service', 'Plumbing'], 'Plumbing visits from ₹299 this week', 'Taps, flush tanks, drain blockage. Same-day slots in Madhapur and Kondapur.', { price: 299, days: 6, scenes: ['plumbing'] });
await wish('elecOffer', 'kiran', [O, 'service', 'Electrician'], 'Free wiring safety check this weekend', 'Book a slot and get a written report on your home wiring.', { days: 4, scenes: ['electric'] });
await wish('acOffer', 'cool', [O, 'service', 'AC & Appliance Repair'], 'AC servicing from ₹599, summer offer', 'Jet-wash service with 30 day warranty. Spares at cost.', { price: 599, days: 14, scenes: ['ac'] });
await wish('cleanOffer', 'fresh', [O, 'service', 'Cleaning'], 'Deep cleaning from ₹999 for 2BHK', 'Includes kitchen, bathrooms, floors and windows. Staff are ID-verified.', { price: 999, days: 10, scenes: ['clean'] });
await wish('lunch', 'tiffin', [O, 'sell', 'Groceries'], 'Home-cooked lunch boxes ₹90, delivered by 12:30', 'Veg and non-veg. Weekly plans get 10% off.', { price: 90, days: 25, scenes: ['food'] });
await wish('woodOffer', 'wood', [O, 'service', 'Carpentry'], 'Custom shelves and door repairs', 'Free measuring visit. Work starts within 2 days.', { days: 18, scenes: ['carpentry'] });
await wish('phone', 'ravi', [O, 'sell', 'Electronics'], 'iPhone 12, 128GB, excellent condition', 'Battery health 89%. Box and charger included. Best offer takes it.', { price: 32000, days: 7, scenes: ['phone'] });
await wish('bike', 'priya', [O, 'sell', 'Vehicles'], 'Hybrid bicycle, one year old', 'Barely used. Helmet and lock included.', { price: 8500, days: 11, scenes: ['bike'] });
await wish('sofa', 'meena', [O, 'sell', 'Furniture'], 'Sofa set 3+1, moving sale', 'Fabric, grey. Pickup from Gachibowli.', { price: 14000, days: 8, scenes: ['sofa'] });
await wish('laptop', 'asha', [O, 'sell', 'Electronics'], 'Laptop, i5 with 16GB RAM', 'Used for office work. Fresh battery. Open to offers.', { price: 28000, days: 9, scenes: ['laptop'] });
await wish('camp', 'asha', [O, 'event', 'Health camp'], 'Free health camp on Sunday, 9am, Gachibowli', 'Eye and dental check-ups for everyone. Bring any old reports.', { days: 5, scenes: ['health'] });
await wish('meetup', 'ravi', [O, 'event', 'Festival'], 'Community Diwali meetup on Saturday evening', 'Sweets, music and a lamp-lighting for the whole colony.', { days: 6, scenes: ['event'] });
await wish('water', 'meena', [O, 'news', 'Civic'], 'Water supply cut tomorrow, 10am to 4pm', 'Board notice for Madhapur and Kondapur. Store water tonight.', { days: 1, scenes: ['news'] });

// Proposals on Asha's plumber wish, grouped into a chat; one direct chat with the AC provider.
const insProp = db.prepare('INSERT INTO proposals(post_id,user_id,message,price,status,created_at) VALUES(?,?,?,?,?,?)');
insProp.run(post.plumber, people.sana, 'I can reach by 6pm today. Includes washer replacement.', 600, 'shortlisted', now - 2 * HOUR);
insProp.run(post.plumber, people.kiran, 'Available in 1 hour. 10 years of plumbing work too.', 650, 'shortlisted', now - HOUR);
insProp.run(post.plumber, people.fresh, 'My team can send a plumber tomorrow morning.', 700, 'pending', now - 30 * 60e3);
insProp.run(post.ac, people.cool, 'Today 4pm works. Gas check is free.', 1100, 'pending', now - HOUR);
insProp.run(post.maths, people.meera, 'I teach class 9 maths. First lesson is free.', 400, 'pending', now - 5 * HOUR);
const conv = (title, isGroup, postId, members) => {
  const id = db.prepare('INSERT INTO conversations(title,is_group,post_id,created_at) VALUES(?,?,?,?)').run(title, +isGroup, postId, now - 2 * HOUR).lastInsertRowid;
  members.forEach((m) => db.prepare('INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)').run(id, people[m]));
  return id;
};
const say = (c, who, body, ago) => db.prepare('INSERT INTO messages(conversation_id,sender_id,body,created_at) VALUES(?,?,?,?)').run(c, people[who], body, now - ago * 60e3);
const c1 = conv('Need a plumber in Madhapur, leaking kitchen tap', true, post.plumber, ['asha', 'sana', 'kiran']);
say(c1, 'asha', 'Hi both! Who can come first?', 90); say(c1, 'sana', 'I can be there by 6pm 👍', 80); say(c1, 'kiran', 'I can come in an hour if that helps.', 70);
const c2 = conv('', false, null, ['asha', 'cool']);
say(c2, 'asha', 'Do you service Daikin inverter ACs?', 50); say(c2, 'cool', 'Yes, all brands. Where are you?', 45);

// Bookings: Asha books others, and others book Asha's photo service.
const insBk = db.prepare(`INSERT INTO bookings(service_id,provider_id,customer_id,service_title,price,unit,scheduled_at,address,note,status,rating,review,created_at,updated_at)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const book = (prov, title, price, unit, cust, when, status, note = '', rating = null, review = '') =>
  insBk.run(svc[`${prov}:${title}`], people[prov], people[cust], title, price, unit, now + when * HOUR, 'P&T Colony', note, status, rating, review, now - 6 * HOUR, now - 5 * HOUR);
book('sana', 'Tap and pipe repair', 299, 'job', 'asha', 20, 'requested', 'Kitchen tap, 2nd floor');
book('cool', 'AC service', 599, 'job', 'asha', 48, 'accepted', 'Two split ACs');
book('kiran', 'Wiring and MCB check', 250, 'job', 'asha', -72, 'completed', 'Before monsoon', 5, 'On time and very tidy.');
book('fresh', 'Deep home cleaning', 999, 'job', 'asha', -200, 'completed', '2BHK', 4, 'Good job, a little late.');
book('asha', 'Home photoshoot', 1500, 'job', 'ravi', 30, 'requested', 'Family of four, at home');
book('asha', 'Home photoshoot', 1500, 'job', 'priya', 100, 'accepted', 'Birthday shoot');
book('meera', 'Maths tuition (class 6-10)', 400, 'hour', 'ravi', 26, 'accepted', 'Class 9, starts next week');
book('tiffin', 'Home-cooked lunch box', 90, 'job', 'priya', -30, 'completed', '', 5, 'Tasty and on time!');
db.prepare("INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES(?,?,?,?,?,?)").run(people.asha, 'booking', 'New booking request: Home photoshoot', 'Ravi Kumar wants a family shoot', '/activity?tab=bookings', now - HOUR);

// Interest numbers so cards look lived-in: unique viewers per wish and event reservations.
{
  const everyone = Object.values(people); const insV = db.prepare('INSERT OR IGNORE INTO post_views(post_id,user_id,created_at) VALUES(?,?,?)'); const insR = db.prepare('INSERT OR IGNORE INTO rsvps(post_id,user_id,created_at) VALUES(?,?,?)');
  db.prepare('SELECT id,user_id,category FROM posts').all().forEach((p, i) => {
    const others = everyone.filter((u) => u !== p.user_id); const n = 3 + ((i * 7) % (others.length - 2));
    others.slice(0, n).forEach((u) => insV.run(p.id, u, now - HOUR));
    if (p.category === 'event') others.slice(0, 3 + (i % 5)).forEach((u) => insR.run(p.id, u, now - HOUR));
  });
}

// Business profiles for providers
const biz = db.prepare('INSERT OR IGNORE INTO business_profiles(user_id,business_name,business_type,description,hours,address,website,whatsapp,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)');
biz.run(people.ravi, 'Ravi Photography', 'freelancer', 'Wedding, birthday and product photography in Hyderabad', '10am–8pm', 'Film Nagar, Jubilee Hills', '', '9876500001', now, now);
biz.run(people.kiran, 'Kiran Electricals', 'service', 'All home electrical work, wiring, MCB, fans, lights', '8am–7pm', 'Kukatpally', '', '9876500002', now, now);
biz.run(people.meera, 'Meera Tuitions', 'freelancer', 'Maths tuition for classes 6–10, board exam prep', '4pm–8pm', 'Madhapur', '', '9876500003', now, now);
biz.run(people.tiffin, 'Amma Tiffins', 'restaurant', 'Home-cooked Andhra meals, free delivery within 3 km', '11am–2pm', 'Gachibowli', '', '9876500004', now, now);

// Skill exchanges
const sk = db.prepare('INSERT INTO skill_exchanges(user_id,offer_skill,want_skill,description,status,created_at,expires_at) VALUES(?,?,?,?,?,?,?)');
sk.run(people.ravi, 'Photography', 'Guitar lessons', 'Happy to teach photo editing in exchange', 'open', now, now + 30 * DAY);
sk.run(people.priya, 'Yoga', 'Cooking', 'Certified yoga instructor, want to learn South Indian cooking', 'open', now, now + 30 * DAY);
sk.run(people.sana, 'Cooking', 'Yoga', 'Great at biryani and curries!', 'matched', now - 2 * DAY, now + 28 * DAY);
db.prepare('UPDATE skill_exchanges SET matched_user_id=? WHERE id=?').run(people.priya, db.prepare('SELECT id FROM skill_exchanges WHERE user_id=? AND offer_skill=?').get(people.sana, 'Cooking').id);
db.prepare('UPDATE skill_exchanges SET status=?, matched_user_id=? WHERE user_id=? AND offer_skill=?').run('matched', people.sana, people.priya, 'Yoga');

console.log(`Seeded ${Object.keys(people).length} people, ${Object.keys(post).length} wishes with images (${usedPhotos} real photos, the rest drawn), bookings, chats, business profiles and skill exchanges.`);
console.log('Sign in as asha@wishapp.demo / password123 (admin). Others: ravi, priya, sana, kiran, cool ... @wishapp.demo');
