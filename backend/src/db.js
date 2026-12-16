import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

export function openDb(file = config.dbPath) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',          -- user | admin
  is_provider INTEGER NOT NULL DEFAULT 0, bio TEXT DEFAULT '',
  lat REAL, lng REAL, radius_km INTEGER NOT NULL DEFAULT 10,
  interests TEXT NOT NULL DEFAULT '[]',                            -- JSON array of categories
  verified INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT DEFAULT '', created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
  price REAL, lat REAL NOT NULL, lng REAL NOT NULL, radius_km INTEGER NOT NULL,
  -- pending_review: donation awaiting verification; active; closed (owner closed)
  status TEXT NOT NULL DEFAULT 'active',
  goal_amount REAL, raised_amount REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_geo ON posts(status, expires_at, lat, lng);
CREATE TABLE IF NOT EXISTS post_images (
  id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  filename TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ratings (
  id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  rater_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ratee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5), created_at INTEGER NOT NULL, UNIQUE(post_id, rater_id)
);
CREATE TABLE IF NOT EXISTS post_saves (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, PRIMARY KEY(user_id, post_id)
);
CREATE TABLE IF NOT EXISTS post_views (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, PRIMARY KEY(post_id, user_id)
);
CREATE TABLE IF NOT EXISTS rsvps (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, PRIMARY KEY(post_id, user_id)
);
CREATE TABLE IF NOT EXISTS proposals (
  id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL, price REAL, status TEXT NOT NULL DEFAULT 'pending', -- pending|shortlisted|rejected
  created_at INTEGER NOT NULL, UNIQUE(post_id, user_id)
);
CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY, title TEXT, is_group INTEGER NOT NULL DEFAULT 0,
  post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(conversation_id, user_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages(conversation_id, id);
CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id), amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',   -- pending|paid|failed ; flipped by payment-gateway webhook
  gateway_ref TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS email_tokens (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                       -- verify | reset
  token_hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL, used_at INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', link TEXT,
  read_at INTEGER, emailed INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, id);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY, service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_title TEXT NOT NULL, price REAL, unit TEXT NOT NULL DEFAULT 'job',
  scheduled_at INTEGER NOT NULL, address TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'requested',   -- requested | accepted | declined | cancelled | completed
  rating INTEGER CHECK(rating BETWEEN 1 AND 5), review TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON bookings(provider_id, status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id, status, scheduled_at);
CREATE VIEW IF NOT EXISTS user_ratings AS
  SELECT ratee_id, stars FROM ratings UNION ALL SELECT provider_id, rating FROM bookings WHERE rating IS NOT NULL;

CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY, phone TEXT NOT NULL, code TEXT NOT NULL,
  expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS blocks (
  blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, PRIMARY KEY(blocker_id, blocked_id)
);
CREATE TABLE IF NOT EXISTS saved_searches (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query TEXT NOT NULL DEFAULT '', category TEXT, radius_km INTEGER NOT NULL DEFAULT 10,
  notify INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS referrals (
  id INTEGER PRIMARY KEY, referrer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referred_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, UNIQUE(referred_id)
);
CREATE TABLE IF NOT EXISTS promoted_posts (
  id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount REAL NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY, target_type TEXT NOT NULL DEFAULT 'post', target_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id), reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL, UNIQUE(target_type, target_id, user_id)
);
`);
  // Lightweight migrations for databases created before these columns existed.
  const have = new Set(db.prepare('PRAGMA table_info(users)').all().map((c) => c.name));
  const add = (name, ddl) => { if (!have.has(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${ddl}`); };
  const dHave = new Set(db.prepare('PRAGMA table_info(donations)').all().map((c) => c.name));
  if (!dHave.has('payment_id')) db.exec('ALTER TABLE donations ADD COLUMN payment_id TEXT');
  const sHave = new Set(db.prepare('PRAGMA table_info(services)').all().map((c) => c.name));
  const sadd = (n, ddl) => { if (!sHave.has(n)) db.exec(`ALTER TABLE services ADD COLUMN ${n} ${ddl}`); };
  sadd('category', "TEXT NOT NULL DEFAULT 'service'");
  sadd('price', 'REAL');
  sadd('unit', "TEXT NOT NULL DEFAULT 'job'");   // job | hour | day
  add('area_label', "TEXT NOT NULL DEFAULT ''");
  add('available', 'INTEGER NOT NULL DEFAULT 0');  // provider online toggle
  const pHave = new Set(db.prepare('PRAGMA table_info(posts)').all().map((c) => c.name));
  const padd = (n, ddl) => { if (!pHave.has(n)) db.exec(`ALTER TABLE posts ADD COLUMN ${n} ${ddl}`); };
  padd('intent', "TEXT NOT NULL DEFAULT 'request'");  // request | offer
  padd('subcategory', "TEXT NOT NULL DEFAULT ''");
  padd('area_label', "TEXT NOT NULL DEFAULT ''");
  padd('fulfilled_by', 'INTEGER REFERENCES users(id)');
  db.exec(`UPDATE posts SET intent='offer', category='service' WHERE category='offer'`); // old 'offer' category -> intent
  add('phone', 'TEXT');
  add('phone_verified', 'INTEGER NOT NULL DEFAULT 0');
  add('referral_code', 'TEXT');
  add('language', "TEXT NOT NULL DEFAULT 'en'");
  add('email_verified', 'INTEGER NOT NULL DEFAULT 0');
  add('email_notifications', 'INTEGER NOT NULL DEFAULT 1');
  add('pwd_changed_at', 'INTEGER NOT NULL DEFAULT 0');
  
  db.exec(`CREATE TABLE IF NOT EXISTS business_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    business_name TEXT NOT NULL DEFAULT '',
    business_type TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    hours TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    gallery TEXT NOT NULL DEFAULT '[]',
    response_time_mins INTEGER,
    created_at INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL DEFAULT 0
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS skill_exchanges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    offer_skill TEXT NOT NULL,
    want_skill TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    matched_user_id INTEGER REFERENCES users(id),
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 1,
    window_start INTEGER NOT NULL
  )`);

  return db;
}
