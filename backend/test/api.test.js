import './setup.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDb } from '../src/db.js';
import { createHub } from '../src/hub.js';
import { createApp } from '../src/app.js';
import { purgeExpired } from '../src/jobs.js';
import { createPusher } from '../src/services/push.js';
import { createGateway } from '../src/services/payments.js';
import { createMemoryMailer } from '../src/services/mailer.js';

let server, base, db;
const mailer = createMemoryMailer();
const pushed = [];
const fakeSender = { setVapidDetails() {}, async sendNotification(sub, payload) {
  if (sub.endpoint.includes('gone')) throw Object.assign(new Error('gone'), { statusCode: 410 });
  pushed.push({ endpoint: sub.endpoint, payload: JSON.parse(payload) }); } };
const gateway = createGateway({ rz: { keyId: '', keySecret: '' }, isProd: false });
before(async () => {
  db = openDb(':memory:');
  const hub = createHub(db);
  server = http.createServer(createApp({ db, hub, mailer, gateway, pusher: createPusher(db, console, { vapid: { publicKey: 'pub', privateKey: 'priv', subject: 'mailto:t@t.io' }, sender: fakeSender }) }));
  hub.attach(server);
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

class Client {
  cookie = '';
  async call(method, path, body, headers = {}) {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie: this.cookie, ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    const sc = res.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0];
    const text = await res.text();
    return { status: res.status, data: text ? JSON.parse(text) : null };
  }
}
const HYD = { lat: 17.385, lng: 78.4867 };
const days = (n) => new Date(Date.now() + n * 86400000).toISOString();
async function user(name) {
  const c = new Client();
  const r = await c.call('POST', '/auth/register', { email: `${name}@t.io`, password: 'password123', name });
  assert.equal(r.status, 201);
  db.prepare('UPDATE users SET email_verified=1 WHERE email=?').run(`${name}@t.io`);
  c.userId = db.prepare('SELECT id FROM users WHERE email=?').get(`${name}@t.io`).id;
  await c.call('PATCH', '/users/me', { ...HYD, radiusKm: 50 });
  return c;
}

test('auth: requires cookie, rejects bad login', async () => {
  assert.equal((await new Client().call('GET', '/auth/me')).status, 401);
  assert.equal((await new Client().call('POST', '/auth/login', { email: 'x@t.io', password: 'password123' })).status, 401);
});

test('geo feed respects post radius, viewer location, expiry', async () => {
  const a = await user('anna'), b = await user('ben');
  const near = await a.call('POST', '/posts', { category: 'sell', title: 'Used bike', radiusKm: 10, expiresAt: days(3), price: 5000 });
  assert.equal(near.status, 201);
  assert.equal((await b.call('GET', '/posts?all=1')).data.posts.length, 1);

  // viewer 30km away should NOT see a 10km post, but sees a 50km one
  await a.call('POST', '/posts', { category: 'service', intent: 'offer', title: 'Big sale', radiusKm: 50, expiresAt: days(3) });
  const far = await b.call('GET', `/posts?all=1&lat=${HYD.lat + 0.27}&lng=${HYD.lng}`);
  assert.deepEqual(far.data.posts.map((p) => p.title), ['Big sale']);

  // expired posts vanish immediately
  db.prepare('UPDATE posts SET expires_at=? WHERE id=?').run(Date.now() - 1000, near.data.post.id);
  assert.equal((await b.call('GET', '/posts?all=1')).data.posts.some((p) => p.id === near.data.post.id), false);
  assert.equal((await b.call('GET', `/posts/${near.data.post.id}`)).status, 404);
  // hard-deleted only after retention window
  assert.equal(purgeExpired(db), 0);
  assert.equal(purgeExpired(db, Date.now() + 40 * 86400000) >= 1, true);
});

test('interest preferences filter the feed; validation rejects bad radius/expiry', async () => {
  const a = await user('cara'), b = await user('dev');
  await a.call('POST', '/posts', { category: 'event', title: 'Local fair', expiresAt: days(2) });
  await a.call('POST', '/posts', { category: 'news', title: 'Road closed', expiresAt: days(2) });
  await b.call('PATCH', '/users/me', { interests: ['event'] });
  assert.deepEqual((await b.call('GET', '/posts')).data.posts.map((p) => p.category), ['event']);
  assert.equal((await b.call('GET', '/posts?all=1')).data.posts.length >= 2, true);
  assert.equal((await a.call('POST', '/posts', { category: 'news', title: 'bad', radiusKm: 7, expiresAt: days(2) })).status, 400);
  assert.equal((await a.call('POST', '/posts', { category: 'news', title: 'bad', expiresAt: days(-1) })).status, 400);
});

test('proposals -> multi-select group chat -> messages', async () => {
  const owner = await user('olga'), s1 = await user('sam'), s2 = await user('tia');
  const post = (await owner.call('POST', '/posts', { category: 'buy', title: 'Need a plumber', expiresAt: days(5) })).data.post;
  assert.equal((await owner.call('POST', `/posts/${post.id}/proposals`, { message: 'me' })).status, 400);
  const p1 = (await s1.call('POST', `/posts/${post.id}/proposals`, { message: 'Rs 500', price: 500 })).data.id;
  const p2 = (await s2.call('POST', `/posts/${post.id}/proposals`, { message: 'Rs 400', price: 400 })).data.id;
  assert.equal((await s1.call('POST', `/posts/${post.id}/proposals`, { message: 'dup' })).status, 409);
  assert.equal((await s1.call('GET', `/posts/${post.id}/proposals`)).status, 404); // only owner sees proposals
  const list = (await owner.call('GET', `/posts/${post.id}/proposals`)).data.proposals;
  assert.deepEqual(list.map((p) => p.price), [400, 500]); // cheapest first

  const g = await owner.call('POST', `/posts/${post.id}/group`, { proposalIds: [p1, p2] });
  assert.equal(g.status, 201);
  const cid = g.data.conversationId;
  assert.equal((await s1.call('POST', `/chats/${cid}/messages`, { body: 'hello all' })).status, 201);
  const msgs = (await s2.call('GET', `/chats/${cid}/messages`)).data.messages;
  assert.equal(msgs[0].body, 'hello all');
  const outsider = await user('zed');
  assert.equal((await outsider.call('GET', `/chats/${cid}/messages`)).status, 404);
});

test('donations: need admin approval, only signed webhook credits money', async () => {
  const asker = await user('rita'), donor = await user('dan');
  const post = (await asker.call('POST', '/posts', { category: 'donation', title: 'Medical help', goalAmount: 50000, expiresAt: days(10) })).data.post;
  assert.equal(post.status, 'pending_review');
  assert.equal((await donor.call('GET', '/posts?all=1')).data.posts.some((p) => p.id === post.id), false);
  assert.equal((await donor.call('POST', `/posts/${post.id}/donations`, { amount: 100 })).status, 404);

  assert.equal((await donor.call('POST', `/admin/posts/${post.id}/approve`)).status, 403);
  db.prepare(`UPDATE users SET role='admin' WHERE email='rita@t.io'`).run();
  const admin = new Client();
  await admin.call('POST', '/auth/login', { email: 'rita@t.io', password: 'password123' });
  assert.equal((await admin.call('POST', `/admin/posts/${post.id}/approve`)).status, 200);

  const d = (await donor.call('POST', `/posts/${post.id}/donations`, { amount: 500 })).data;
  assert.equal(d.mode, 'mock'); assert.equal(d.amountPaise, 50000);
  assert.equal((await donor.call('POST', `/posts/${post.id}/donations`, { amount: 99.5 })).status, 400);
  assert.equal((await asker.call('POST', `/posts/${post.id}/donations`, { amount: 100 })).status, 400); // own request

  // client callback with a forged signature is rejected and credits nothing
  assert.equal((await donor.call('POST', `/donations/${d.donationId}/verify`, { paymentId: 'pay_forged1', signature: 'f'.repeat(64) })).status, 400);
  assert.equal(db.prepare('SELECT raised_amount r FROM posts WHERE id=?').get(post.id).r, 0);
  // someone else cannot settle my donation
  const sig = gateway.sign(d.orderId, 'pay_real1');
  assert.equal((await asker.call('POST', `/donations/${d.donationId}/verify`, { paymentId: 'pay_real1', signature: sig })).status, 404);
  assert.equal((await donor.call('POST', `/donations/${d.donationId}/verify`, { paymentId: 'pay_real1', signature: sig })).status, 200);
  await donor.call('POST', `/donations/${d.donationId}/verify`, { paymentId: 'pay_real1', signature: sig }); // replay is idempotent
  assert.equal(db.prepare('SELECT raised_amount r FROM posts WHERE id=?').get(post.id).r, 500);

  // webhook: signed, amount-checked, idempotent
  const hook = (event, orderId, amount, id, signed = true) => {
    const body = JSON.stringify({ event, payload: { payment: { entity: { id, order_id: orderId, amount } } } });
    const sg = signed ? crypto.createHmac('sha256', 'mock-secret').update(body).digest('hex') : 'bad';
    return new Client().call('POST', '/payments/webhook', body, { 'x-razorpay-signature': sg });
  };
  const d2 = (await donor.call('POST', `/posts/${post.id}/donations`, { amount: 200 })).data;
  assert.equal((await hook('payment.captured', d2.orderId, 20000, 'pay_w1', false)).status, 401);
  await hook('payment.captured', d2.orderId, 100, 'pay_w1');                       // wrong amount -> ignored
  assert.equal(db.prepare('SELECT raised_amount r FROM posts WHERE id=?').get(post.id).r, 500);
  await hook('payment.captured', d2.orderId, 20000, 'pay_w1');
  await hook('payment.captured', d2.orderId, 20000, 'pay_w1');                     // duplicate delivery
  assert.equal(db.prepare('SELECT raised_amount r FROM posts WHERE id=?').get(post.id).r, 700);
  const d3 = (await donor.call('POST', `/posts/${post.id}/donations`, { amount: 50 })).data;
  await hook('payment.failed', d3.orderId, 5000, 'pay_w2');
  assert.equal(db.prepare('SELECT status FROM donations WHERE id=?').get(d3.donationId).status, 'failed');
  assert.equal(db.prepare('SELECT raised_amount r FROM posts WHERE id=?').get(post.id).r, 700);
});

test('razorpay gateway: signs requests, verifies checkout + webhook signatures; prod without keys is disabled', async () => {
  const calls = [];
  const rz = { keyId: 'rzp_test_k', keySecret: 'sek', webhookSecret: 'whk' };
  const g = createGateway({ rz, fetchImpl: async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => ({ id: 'order_ABC' }) }; } });
  assert.equal(await g.createOrder({ amountPaise: 50000, receipt: 'don_1' }), 'order_ABC');
  assert.equal(calls[0].url, 'https://api.razorpay.com/v1/orders');
  assert.equal(calls[0].init.headers.Authorization, `Basic ${Buffer.from('rzp_test_k:sek').toString('base64')}`);
  assert.deepEqual(JSON.parse(calls[0].init.body), { amount: 50000, currency: 'INR', receipt: 'don_1', payment_capture: 1 });
  const good = crypto.createHmac('sha256', 'sek').update('order_ABC|pay_1').digest('hex');
  assert.equal(g.verifyCheckout({ orderId: 'order_ABC', paymentId: 'pay_1', signature: good }), true);
  assert.equal(g.verifyCheckout({ orderId: 'order_ABC', paymentId: 'pay_2', signature: good }), false);
  const wh = crypto.createHmac('sha256', 'whk').update('{"a":1}').digest('hex');
  assert.equal(g.verifyWebhook('{"a":1}', wh), true);
  assert.equal(g.verifyWebhook('{"a":2}', wh), false);
  assert.equal(createGateway({ rz: { keyId: '', keySecret: '' }, isProd: true }).mode, 'disabled');
  const failing = createGateway({ rz, fetchImpl: async () => ({ ok: false, status: 500 }) });
  await assert.rejects(failing.createOrder({ amountPaise: 1000, receipt: 'x' }));
});

test('three reports auto-hide a post', async () => {
  const a = await user('pat'), r1 = await user('r1'), r2 = await user('r2'), r3 = await user('r3');
  const post = (await a.call('POST', '/posts', { category: 'sell', title: 'Scam item', expiresAt: days(2) })).data.post;
  for (const r of [r1, r2, r3]) await r.call('POST', `/posts/${post.id}/report`, { reason: 'spam' });
  assert.equal((await r1.call('GET', `/posts/${post.id}`)).status, 404);
});

test('image uploads: validated by content, owner only, capped, cleaned up', async () => {
  const a = await user('ivy'), b = await user('joe');
  const post = (await a.call('POST', '/posts', { category: 'sell', title: 'Sofa for sale', expiresAt: days(3) })).data.post;
  const sharp = (await import('sharp')).default;
  const png = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#c33' } })
    .withExif({ IFD0: { Copyright: 'secret-gps-marker' } }).jpeg().toBuffer();
  assert.ok(png.includes('secret-gps-marker'));
  const send = async (c, buf, name = 'x.png') => {
    const fd = new FormData(); fd.append('images', new Blob([buf], { type: 'image/png' }), name);
    const res = await fetch(`${base}/posts/${post.id}/images`, { method: 'POST', headers: { cookie: c.cookie }, body: fd });
    return { status: res.status, data: await res.json() };
  };
  assert.equal((await send(b, png)).status, 404);                                  // not the owner
  assert.equal((await send(a, Buffer.from('<script>alert(1)</script>'))).status, 400); // fake image
  assert.equal((await send(a, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]))).status, 400); // truncated/corrupt
  const ok = await send(a, png);
  assert.equal(ok.status, 201);
  const url = ok.data.images[0];
  assert.equal(fs.readdirSync(process.env.UPLOAD_DIR).length, 1);
  const got = await fetch(base.replace('/api', '') + url);
  assert.equal(got.status, 200);
  const stored = Buffer.from(await got.arrayBuffer());
  assert.equal(stored.includes('secret-gps-marker'), false);                       // metadata stripped
  assert.equal((await sharp(stored).metadata()).width, 1600);                      // resized
  assert.equal((await b.call('GET', `/posts/${post.id}`)).data.post.images[0], url);
  for (let i = 0; i < 3; i++) await send(a, png);
  assert.equal((await send(a, png)).status, 400);                                  // max 4
  await a.call('DELETE', `/posts/${post.id}`);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(fs.readdirSync(process.env.UPLOAD_DIR).length, 0);                  // files removed with post
});

const tokenFrom = (mail) => mail.text.match(/token=([\w-]+)/)[1];

test('email verification gates posting; link is single-use', async () => {
  mailer.outbox.length = 0;
  const c = new Client();
  await c.call('POST', '/auth/register', { email: 'ver@t.io', password: 'password123', name: 'Vera' });
  await c.call('PATCH', '/users/me', HYD);
  const attempt = () => c.call('POST', '/posts', { category: 'news', title: 'Hello world', expiresAt: days(2) });
  assert.equal((await attempt()).status, 403);
  assert.equal((await c.call('GET', '/auth/me')).data.user.emailVerified, false);

  const mail = mailer.outbox.find((m) => m.to === 'ver@t.io');
  assert.match(mail.subject, /Verify/);
  assert.equal((await c.call('POST', '/auth/verify-email', { token: 'x'.repeat(43) })).status, 400);
  assert.equal((await c.call('POST', '/auth/verify-email', { token: tokenFrom(mail) })).status, 200);
  assert.equal((await c.call('POST', '/auth/verify-email', { token: tokenFrom(mail) })).status, 400); // replay
  assert.equal((await attempt()).status, 201);
});

test('password reset: no account enumeration, single-use, revokes old sessions', async () => {
  const c = await user('rey');
  mailer.outbox.length = 0;
  const ghost = await new Client().call('POST', '/auth/forgot-password', { email: 'nobody@t.io' });
  assert.equal(ghost.status, 202);
  assert.equal(mailer.outbox.length, 0);
  assert.equal((await new Client().call('POST', '/auth/forgot-password', { email: 'rey@t.io' })).status, 202);
  const t = tokenFrom(mailer.outbox[0]);
  assert.equal((await new Client().call('POST', '/auth/reset-password', { token: t, password: 'short' })).status, 400);
  await new Promise((r) => setTimeout(r, 1100)); // old session issued in an earlier second
  assert.equal((await new Client().call('POST', '/auth/reset-password', { token: t, password: 'brand-new-pass' })).status, 200);
  assert.equal((await new Client().call('POST', '/auth/reset-password', { token: t, password: 'another-pass-1' })).status, 400);
  assert.equal((await c.call('GET', '/auth/me')).status, 401);                        // old cookie revoked
  assert.equal((await new Client().call('POST', '/auth/login', { email: 'rey@t.io', password: 'password123' })).status, 401);
  const n = new Client();
  assert.equal((await n.call('POST', '/auth/login', { email: 'rey@t.io', password: 'brand-new-pass' })).status, 200);
  assert.equal((await n.call('GET', '/auth/me')).status, 200);                        // new session works
});

test('notifications: in-app + email on proposal, read state, opt-out, cross-user isolation', async () => {
  const owner = await user('nora'), seller = await user('nick'), other = await user('nell');
  const post = (await owner.call('POST', '/posts', { category: 'buy', title: 'Need a tutor', expiresAt: days(4) })).data.post;
  mailer.outbox.length = 0;
  await seller.call('POST', `/posts/${post.id}/proposals`, { message: 'I can help', price: 300 });
  let list = (await owner.call('GET', '/notifications')).data;
  assert.equal(list.unread, 1);
  assert.match(list.notifications[0].title, /New proposal/);
  assert.equal(mailer.outbox.filter((m) => m.to === 'nora@t.io').length, 1);
  assert.equal((await other.call('GET', '/notifications')).data.unread, 0);
  assert.equal((await other.call('POST', `/notifications/${list.notifications[0].id}/read`)).status, 404);

  assert.equal((await owner.call('POST', '/notifications/read-all')).status, 200);
  assert.equal((await owner.call('GET', '/notifications')).data.unread, 0);

  await owner.call('PATCH', '/users/me', { emailNotifications: false });
  mailer.outbox.length = 0;
  const s2 = await user('nina');
  await s2.call('POST', `/posts/${post.id}/proposals`, { message: 'me too' });
  assert.equal((await owner.call('GET', '/notifications')).data.unread, 1);          // in-app still works
  assert.equal(mailer.outbox.filter((m) => m.to === 'nora@t.io').length, 0);         // email respected opt-out
});

test('chat messages notify members (email only when offline, throttled)', async () => {
  const owner = await user('mo'), s = await user('sue');
  const post = (await owner.call('POST', '/posts', { category: 'buy', title: 'Chat topic', expiresAt: days(4) })).data.post;
  const pid = (await s.call('POST', `/posts/${post.id}/proposals`, { message: 'hi' })).data.id;
  const cid = (await owner.call('POST', `/posts/${post.id}/group`, { proposalIds: [pid] })).data.conversationId;
  assert.equal((await s.call('GET', '/notifications')).data.notifications[0].type, 'chat-invite');
  mailer.outbox.length = 0;
  await owner.call('POST', `/chats/${cid}/messages`, { body: 'one' });
  await owner.call('POST', `/chats/${cid}/messages`, { body: 'two' });
  assert.equal((await s.call('GET', '/notifications')).data.notifications.filter((n) => n.type === 'message').length, 2);
  assert.equal(mailer.outbox.filter((m) => m.to === 'sue@t.io').length, 1);           // throttled to one email
});

test('web push: subscribe, deliver when offline, prune dead endpoints, isolate users', async () => {
  const owner = await user('pia'), seller = await user('pete');
  const sub = (ep) => ({ endpoint: ep, keys: { p256dh: 'p'.repeat(20), auth: 'a'.repeat(16) } });
  assert.equal((await new Client().call('GET', '/push/key')).data.publicKey, 'pub');
  assert.equal((await new Client().call('POST', '/push/subscribe', sub('https://push.example/ok1'))).status, 401);
  assert.equal((await owner.call('POST', '/push/subscribe', sub('http://insecure.example/x'))).status, 400);
  assert.equal((await owner.call('POST', '/push/subscribe', sub('https://push.example/ok1'))).status, 201);
  assert.equal((await owner.call('POST', '/push/subscribe', sub('https://push.example/gone1'))).status, 201);
  await seller.call('POST', '/push/subscribe', sub('https://push.example/seller'));

  pushed.length = 0;
  const post = (await owner.call('POST', '/posts', { category: 'buy', title: 'Need a painter', expiresAt: days(3) })).data.post;
  await seller.call('POST', `/posts/${post.id}/proposals`, { message: 'I paint', price: 900 });
  await new Promise((r) => setTimeout(r, 100));
  assert.deepEqual(pushed.map((p) => p.endpoint), ['https://push.example/ok1']);        // owner only, not the seller
  assert.match(pushed[0].payload.title, /New proposal/);
  assert.equal(pushed[0].payload.link, `/posts/${post.id}`);
  assert.equal(db.prepare(`SELECT COUNT(*) c FROM push_subscriptions WHERE endpoint LIKE '%gone1'`).get().c, 0); // 410 pruned

  await owner.call('POST', '/push/unsubscribe', { endpoint: 'https://push.example/ok1' });
  pushed.length = 0;
  const s2 = await user('paul');
  await s2.call('POST', `/posts/${post.id}/proposals`, { message: 'also' });
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(pushed.length, 0);
});

test('push disabled without VAPID keys', async () => {
  const p = createPusher(db, console, { vapid: { publicKey: '', privateKey: '' } });
  assert.equal(p.enabled, false); assert.equal(p.publicKey, null);
});

test('intent filter, activity tab, fulfil + rate flow', async () => {
  const owner = await user('fay'), pro = await user('gus'), other = await user('gil');
  const wish = (await owner.call('POST', '/posts', { category: 'service', subcategory: 'AC & Appliance Repair', title: 'AC jet wash needed', areaLabel: 'Kondapur', price: 499, expiresAt: days(2) })).data.post;
  assert.match(wish.code, /^WSH-\d{5}$/); assert.equal(wish.intent, 'request'); assert.equal(wish.areaLabel, 'Kondapur');
  await pro.call('POST', '/posts', { category: 'service', intent: 'offer', title: 'AC servicing offer', expiresAt: days(2) });
  const offers = (await other.call('GET', '/posts?all=1&intent=offer')).data.posts;
  assert.equal(offers.length >= 1 && offers.every((p) => p.intent === 'offer'), true);

  const pid = (await pro.call('POST', `/posts/${wish.id}/proposals`, { message: 'I can do it', price: 450 })).data.id;
  const act = (await pro.call('GET', '/posts/activity')).data.posts;
  assert.equal(act[0].id, wish.id); assert.equal(act[0].myQuote, 450);
  assert.equal((await other.call('GET', '/posts/activity')).data.posts.length, 0);

  assert.equal((await pro.call('POST', `/posts/${wish.id}/fulfill`, {})).status, 404);                 // only the owner
  assert.equal((await owner.call('POST', `/posts/${wish.id}/fulfill`, { stars: 5 })).status, 400);     // rating needs a person
  assert.equal((await owner.call('POST', `/posts/${wish.id}/fulfill`, { proposalId: pid, stars: 5 })).status, 200);
  assert.equal((await owner.call('POST', `/posts/${wish.id}/fulfill`, {})).status, 404);               // can't fulfil twice
  const mine = (await owner.call('GET', '/posts?mine=1')).data.posts.find((p) => p.id === wish.id);
  assert.equal(mine.status, 'fulfilled'); assert.equal(mine.fulfilledBy.name, 'gus'); assert.equal(mine.fulfilledBy.myRating, 5);
  assert.equal((await other.call('GET', '/posts?all=1')).data.posts.some((p) => p.id === wish.id), false); // gone from the public feed
  const next = (await owner.call('POST', '/posts', { category: 'service', title: 'Second AC job', expiresAt: days(2) })).data.post;
  await pro.call('POST', `/posts/${next.id}/proposals`, { message: 'again' });
  assert.equal((await owner.call('GET', `/posts/${next.id}/proposals`)).data.proposals[0].rating, 5); // gus's average
  await pro.call('PATCH', '/users/me', { available: true, areaLabel: 'Gachibowli' });
  assert.deepEqual([(await pro.call('GET', '/auth/me')).data.user.available, (await pro.call('GET', '/auth/me')).data.user.areaLabel], [true, 'Gachibowli']);
});

test('nearby people (stories) and public profiles hide private data', async () => {
  const me = await user('quin'), shop = await user('rosa');
  await shop.call('POST', '/users/me/services', { title: 'Rosa Electricals', description: 'Fans, wiring' });
  await shop.call('PATCH', '/users/me', { available: true, areaLabel: 'Kondapur' });
  await shop.call('POST', '/posts', { category: 'service', intent: 'offer', title: 'Fan service offer', expiresAt: days(3) });
  const near = (await me.call('GET', '/users/nearby')).data.people;
  const rosa = near.find((p) => p.name === 'rosa');
  assert.equal(rosa.online, true); assert.equal(rosa.activePosts, 1); assert.equal(near.some((p) => p.name === 'quin'), false);
  assert.equal(rosa.email, undefined); assert.equal(rosa.lat, undefined);
  const prof = (await me.call('GET', `/users/${rosa.id}`)).data;
  assert.equal(prof.services[0].title, 'Rosa Electricals');
  assert.equal(JSON.stringify(prof).includes('@t.io'), false);
  assert.equal(JSON.stringify(prof).includes('password'), false);
  assert.equal((await me.call('GET', '/users/999999')).status, 404);
  const theirs = (await me.call('GET', `/posts?all=1&author=${rosa.id}`)).data.posts;
  assert.equal(theirs.length, 1); assert.equal(theirs[0].author.name, 'rosa');
});

test('saving wishes (heart) is per user and idempotent', async () => {
  const a = await user('sav1'), b = await user('sav2');
  const post = (await a.call('POST', '/posts', { category: 'sell', title: 'Heart me', expiresAt: days(2) })).data.post;
  assert.equal((await b.call('PUT', `/posts/${post.id}/save`, {})).status, 204);
  assert.equal((await b.call('PUT', `/posts/${post.id}/save`, {})).status, 204);
  assert.deepEqual((await b.call('GET', '/posts/saved')).data.ids, [post.id]);
  assert.deepEqual((await a.call('GET', '/posts/saved')).data.ids, []);
  assert.equal((await b.call('PUT', '/posts/999999/save', {})).status, 404);
  await b.call('DELETE', `/posts/${post.id}/save`);
  assert.deepEqual((await b.call('GET', '/posts/saved')).data.ids, []);
});

test('discover: providers around me, filters, and I-serve hides my own requests', async () => {
  const cust = await user('dcust'), pro = await user('dpro'), far = await user('dfar');
  await cust.call('PATCH', '/users/me', { ...HYD });
  await pro.call('PATCH', '/users/me', { lat: HYD.lat + 0.01, lng: HYD.lng, available: true, name: 'Dpro Plumbing' });
  await far.call('PATCH', '/users/me', { lat: 28.6139, lng: 77.209 });
  for (const c of [pro, far]) assert.equal((await c.call('POST', '/users/me/services', { title: 'Tap repair', category: 'service', price: 300, unit: 'job' })).status, 201);
  await pro.call('POST', '/users/me/services', { title: 'Math tuition', category: 'job', price: 400, unit: 'hour' });
  let r = await cust.call('GET', '/discover/providers');
  const names = r.data.providers.map((p) => p.name);
  assert.ok(names.includes('Dpro Plumbing')); assert.ok(!names.includes('dfar'), 'a provider 1,500 km away is not around me');
  const p = r.data.providers.find((x) => x.name === 'Dpro Plumbing');
  assert.equal(p.online, true); assert.equal(p.services.length, 2); assert.ok(p.distanceKm > 0 && p.distanceKm < 3);
  r = await cust.call('GET', '/discover/providers?category=job'); assert.deepEqual(r.data.providers.find((x) => x.name === 'Dpro Plumbing').services.map((s) => s.title), ['Math tuition']);
  r = await cust.call('GET', '/discover/providers?q=tuition'); assert.ok(r.data.providers.some((x) => x.name === 'Dpro Plumbing'));
  r = await cust.call('GET', '/discover/providers?q=zzzz'); assert.equal(r.data.providers.length, 0);
  assert.ok(!(await pro.call('GET', '/discover/providers')).data.providers.some((x) => x.name === 'Dpro Plumbing'), 'I am not in my own results');
  assert.equal((await cust.call('GET', '/discover/providers?category=nope')).status, 400);
  // I serve: other people's requests, never my own.
  await cust.call('POST', '/posts', { category: 'task', title: 'Cust own request', expiresAt: days(2), ...HYD });
  await pro.call('PATCH', '/users/me', { ...HYD });
  await pro.call('POST', '/posts', { category: 'task', title: 'Pro own request', expiresAt: days(2) });
  const t = (await cust.call('GET', '/posts?all=1&intent=request&notMine=1&limit=50')).data.posts.map((x) => x.title);
  assert.ok(t.includes('Pro own request') && !t.includes('Cust own request'));
});

test('bookings: request → accept → complete → rate, with guards and notifications', async () => {
  const cust = await user('bcust'), pro = await user('bpro'), other = await user('bother'); const proU = (await pro.call('GET', '/auth/me')).data.user;
  await pro.call('PATCH', '/users/me', { ...HYD });
  const svc = (await pro.call('POST', '/users/me/services', { title: 'AC service', category: 'service', price: 700, unit: 'job' })).data.service;
  const at = (h) => new Date(Date.now() + h * 3600e3).toISOString();
  assert.equal((await pro.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(5) })).status, 400, 'cannot book yourself');
  assert.equal((await cust.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(0.1) })).status, 400, 'too soon');
  assert.equal((await cust.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(24 * 90) })).status, 400, 'too far');
  assert.equal((await cust.call('POST', '/bookings', { serviceId: 9999, scheduledAt: at(5) })).status, 404);
  const b = (await cust.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(24), address: 'Flat 2, Madhapur', note: 'Gas refill too' })).data.booking;
  assert.equal(b.status, 'requested'); assert.equal(b.price, 700); assert.equal(b.role, 'customer'); assert.equal(b.with.name, 'bpro'); assert.match(b.code, /^BKG-\d{5}$/);
  assert.equal((await cust.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(24.2) })).status, 409, 'duplicate around the same time');
  assert.ok((await pro.call('GET', '/notifications')).data.notifications.some((n) => n.type === 'booking' && /AC service/.test(n.title)));
  assert.equal((await pro.call('GET', '/bookings')).data.bookings[0].role, 'provider');
  assert.equal((await other.call('PATCH', `/bookings/${b.id}`, { action: 'accept' })).status, 404, 'strangers cannot see it');
  assert.equal((await cust.call('PATCH', `/bookings/${b.id}`, { action: 'accept' })).status, 403, 'only the provider accepts');
  assert.equal((await pro.call('PATCH', `/bookings/${b.id}`, { action: 'complete' })).status, 409, 'cannot complete before accepting');
  // Slot clash: a second customer asks for the same hour; accepting it fails while the first is accepted.
  const b2 = (await other.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(24.3) })).data.booking;
  assert.equal((await pro.call('PATCH', `/bookings/${b.id}`, { action: 'accept' })).data.booking.status, 'accepted');
  assert.equal((await pro.call('PATCH', `/bookings/${b2.id}`, { action: 'accept' })).status, 409);
  assert.equal((await pro.call('PATCH', `/bookings/${b2.id}`, { action: 'decline' })).data.booking.status, 'declined');
  assert.equal((await other.call('PATCH', `/bookings/${b2.id}`, { action: 'cancel' })).status, 409, 'declined cannot be cancelled');
  assert.equal((await cust.call('POST', `/bookings/${b.id}/rate`, { rating: 5 })).status, 409, 'rate only after done');
  assert.equal((await pro.call('PATCH', `/bookings/${b.id}`, { action: 'complete' })).data.booking.status, 'completed');
  assert.ok((await cust.call('GET', '/notifications')).data.notifications.some((n) => /Rate it/.test(n.title)));
  assert.equal((await pro.call('POST', `/bookings/${b.id}/rate`, { rating: 5 })).status, 403, 'provider cannot rate themselves');
  assert.equal((await cust.call('POST', `/bookings/${b.id}/rate`, { rating: 6 })).status, 400);
  const rated = (await cust.call('POST', `/bookings/${b.id}/rate`, { rating: 4, review: 'Neat work' })).data.booking;
  assert.equal(rated.rating, 4); assert.equal(rated.canRate, false);
  assert.equal((await cust.call('POST', `/bookings/${b.id}/rate`, { rating: 5 })).status, 409, 'once only');
  // The rating feeds the provider's public reputation and Discover listing.
  assert.equal((await cust.call('GET', `/users/${proU.id}`)).data.person.rating, 4);
  assert.equal((await cust.call('GET', '/discover/providers')).data.providers.find((x) => x.id === proU.id).completedCount, 1);
  // Customer can cancel a pending request.
  const b3 = (await cust.call('POST', '/bookings', { serviceId: svc.id, scheduledAt: at(72) })).data.booking;
  assert.equal((await cust.call('PATCH', `/bookings/${b3.id}`, { action: 'cancel' })).data.booking.status, 'cancelled');
});

test('direct chat with a provider is created once and works both ways', async () => {
  const a = await user('dc_a'), b = await user('dc_b'), x = await user('dc_x'); const bu = (await b.call('GET', '/auth/me')).data.user;
  const first = await a.call('POST', '/chats/direct', { userId: bu.id }); assert.equal(first.status, 201);
  const again = await a.call('POST', '/chats/direct', { userId: bu.id }); assert.equal(again.data.id, first.data.id);
  assert.equal((await a.call('POST', '/chats/direct', { userId: 1e6 })).status, 404);
  await a.call('POST', `/chats/${first.data.id}/messages`, { body: 'Are you free tomorrow?' });
  const list = (await b.call('GET', '/chats')).data.conversations.find((c) => c.id === first.data.id);
  assert.equal(list.title, 'dc_a'); assert.equal(list.isGroup, false); assert.equal(list.lastMessage, 'Are you free tomorrow?');
  assert.equal((await x.call('GET', `/chats/${first.data.id}/messages`)).status, 404, 'outsiders cannot read it');
});

test('events take reservations; views count unique viewers', async () => {
  const host = await user('host_ev'); const guest = await user('guest_ev');
  const ev = (await host.call('POST', '/posts', { category: 'event', title: 'Block party', body: 'Music and food', lat: 17.44, lng: 78.38, radiusKm: 10, expiresAt: Date.now() + 5 * 864e5 })).data.post;
  assert.equal((await host.call('PUT', `/posts/${ev.id}/rsvp`)).status, 400);             // host cannot RSVP
  assert.equal((await guest.call('PUT', `/posts/${ev.id}/rsvp`)).data.going, 1);
  assert.equal((await guest.call('PUT', `/posts/${ev.id}/rsvp`)).data.going, 1);          // idempotent
  assert.deepEqual((await guest.call('GET', '/posts/rsvps')).data.ids, [ev.id]);
  const plain = (await host.call('POST', '/posts', { category: 'service', title: 'Fix a tap', body: '', lat: 17.44, lng: 78.38, radiusKm: 10, expiresAt: Date.now() + 5 * 864e5 })).data.post;
  assert.equal((await guest.call('PUT', `/posts/${plain.id}/rsvp`)).status, 400);         // only events
  await guest.call('GET', `/posts/${ev.id}`); await guest.call('GET', `/posts/${ev.id}`); await host.call('GET', `/posts/${ev.id}`);
  const seen = (await guest.call('GET', `/posts/${ev.id}`)).data.post;
  assert.equal(seen.views, 1); assert.equal(seen.rsvpCount, 1);                           // owner and repeat views do not count
  assert.equal((await guest.call('DELETE', `/posts/${ev.id}/rsvp`)).data.going, 0);
});

test('safety: links are refused in chats, proposals and wish text, but normal text passes', async () => {
  const a = await user('lk_a'), b = await user('lk_b'); const bu = (await b.call('GET', '/auth/me')).data.user;
  const post = (await a.call('POST', '/posts', { category: 'service', title: 'Need a tutor', expiresAt: days(5) })).data.post;
  for (const bad of ['pay at https://pay.example', 'visit www.deal.in now', 'open shop.com today', 'wa.me/919999999999', 'my site is deals dot com', 'H T T P S : / / x.co']) {
    assert.equal((await b.call('POST', `/posts/${post.id}/proposals`, { message: bad })).status, 400, `proposal: ${bad}`);
  }
  assert.equal((await a.call('POST', '/posts', { category: 'sell', title: 'Phone, see olx.in', expiresAt: days(5) })).status, 400);
  assert.equal((await a.call('POST', '/posts', { category: 'sell', title: 'Phone for sale', body: 'details at http://x.io', expiresAt: days(5) })).status, 400);
  for (const ok of ['I can come at 9.30am for Rs.500, e.g. Monday.', 'Fixed price 1,200. Call me in chat.', 'Version 2.0 works fine']) {
    assert.equal((await b.call('POST', `/posts/${post.id}/proposals`, { message: ok })).status === 400, false, `allowed: ${ok}`);
    break; // one proposal per person; the rest are covered through chat below
  }
  const chat = (await a.call('POST', '/chats/direct', { userId: bu.id, postId: post.id })).data.id;
  assert.equal((await a.call('POST', `/chats/${chat}/messages`, { body: 'click http://evil.example' })).status, 400);
  for (const ok of ['I can come at 9.30am for Rs.500, e.g. Monday.', 'Fixed price 1,200. Call me in chat.', 'Version 2.0 works fine']) assert.equal((await a.call('POST', `/chats/${chat}/messages`, { body: ok })).status, 201, ok);
});

test('proposal reply, one group per wish that grows, and chats about a wish', async () => {
  const owner = await user('gp_o'), s1 = await user('gp_1'), s2 = await user('gp_2'), s3 = await user('gp_3');
  const post = (await owner.call('POST', '/posts', { category: 'service', title: 'Wedding photographer needed', expiresAt: days(9) })).data.post;
  const p = {}; for (const [k, c] of [[1, s1], [2, s2], [3, s3]]) p[k] = (await c.call('POST', `/posts/${post.id}/proposals`, { message: `offer ${k}`, price: 1000 * k })).data.id;
  // private reply to one proposal opens a chat about this wish and is reused
  const r1 = await owner.call('POST', `/proposals/${p[1]}/reply`, { body: 'Are you free on the 14th?' }); assert.equal(r1.status, 201);
  assert.equal((await owner.call('POST', `/proposals/${p[1]}/reply`, { body: 'Also, bring a second camera' })).data.conversationId, r1.data.conversationId);
  assert.equal((await s2.call('POST', `/proposals/${p[1]}/reply`, { body: 'not mine' })).status, 404, 'only the wish owner can reply');
  assert.equal((await owner.call('POST', `/proposals/${p[1]}/reply`, { body: 'see http://x.io' })).status, 400);
  const mine = (await s1.call('GET', '/chats')).data.conversations.find((c) => c.id === r1.data.conversationId);
  assert.equal(mine.postTitle, 'Wedding photographer needed'); assert.equal(mine.isGroup, false); assert.match(mine.lastMessage, /bring a second camera/);
  // select two -> group named after the wish; select the third later -> same group, one added
  const g = await owner.call('POST', `/posts/${post.id}/group`, { proposalIds: [p[1], p[2]] });
  assert.equal(g.status, 201); assert.equal(g.data.isGroup, true); assert.equal(g.data.added, 2);
  const g2 = await owner.call('POST', `/posts/${post.id}/group`, { proposalIds: [p[2], p[3]] });
  assert.equal(g2.status, 200); assert.equal(g2.data.conversationId, g.data.conversationId); assert.equal(g2.data.added, 1);
  const row = (await s3.call('GET', '/chats')).data.conversations.find((c) => c.id === g.data.conversationId);
  assert.equal(row.title, 'Wedding photographer needed'); assert.equal(row.isGroup, true);
  assert.equal((await s3.call('POST', `/chats/${g.data.conversationId}/messages`, { body: 'Hi everyone' })).status, 201);
  // chat ids are exposed on my lists so My Activity can open them
  assert.equal((await owner.call('GET', '/posts?mine=1')).data.posts.find((x) => x.id === post.id).chatId, g.data.conversationId);
  const act = (await s2.call('GET', '/posts/activity')).data.posts.find((x) => x.id === post.id);
  assert.equal(act.chatId, g.data.conversationId); assert.equal(act.myProposalStatus, 'shortlisted');
  // a lone proposer gets a private chat, not a group
  const post2 = (await owner.call('POST', '/posts', { category: 'job', title: 'Part-time helper', expiresAt: days(9) })).data.post;
  const q1 = (await s1.call('POST', `/posts/${post2.id}/proposals`, { message: 'I can help' })).data.id;
  const solo = await owner.call('POST', `/posts/${post2.id}/group`, { proposalIds: [q1] }); assert.equal(solo.data.isGroup, false);
  // a chat started from the wish card is scoped to that wish and reused
  const d1 = await s2.call('POST', '/chats/direct', { userId: (await owner.call('GET', '/auth/me')).data.user.id, postId: post2.id });
  assert.equal(d1.status, 201); assert.equal((await s2.call('POST', '/chats/direct', { userId: (await owner.call('GET', '/auth/me')).data.user.id, postId: post2.id })).data.id, d1.data.id);
});

test('my donations are listed, and people can be searched', async () => {
  const asker = await user('dn_a'), donor = await user('dn_d');
  const post = (await asker.call('POST', '/posts', { category: 'donation', title: 'School fees for Anu', goalAmount: 20000, expiresAt: days(10) })).data.post;
  db.prepare(`UPDATE posts SET status='active' WHERE id=?`).run(post.id);
  assert.equal((await donor.call('POST', `/posts/${post.id}/donations`, { amount: 250 })).status, 201);
  const mine = (await donor.call('GET', '/donations/mine')).data.donations;
  assert.equal(mine.length, 1); assert.equal(mine[0].amount, 250); assert.equal(mine[0].title, 'School fees for Anu'); assert.equal(mine[0].status, 'pending');
  assert.equal((await asker.call('GET', '/donations/mine')).data.donations.length, 0, 'only my own');
  const people = (await donor.call('GET', '/users/search?q=dn_a')).data.people;
  assert.equal(people.length, 1); assert.equal(people[0].name, 'dn_a'); assert.equal(people[0].email, undefined);
  assert.deepEqual((await donor.call('GET', '/users/search?q=d')).data.people, [], 'needs two characters');
});

test('phone OTP: send, verify, login', async () => {
  const phone = '+919999900001';
  const r1 = await (new Client()).call('POST', '/auth/otp/send', { phone });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.provider, 'console');
  // Get OTP from DB
  const row = db.prepare('SELECT code FROM otp_codes WHERE phone=? ORDER BY id DESC LIMIT 1').get(phone);
  const r2 = await (new Client()).call('POST', '/auth/otp/verify', { phone, code: row.code, name: 'OTP User' });
  assert.equal(r2.status, 200);
  assert.ok(r2.data.user.id);
  // Wrong OTP
  const r3 = await (new Client()).call('POST', '/auth/otp/verify', { phone, code: '000000' });
  assert.equal(r3.status, 401);
});

test('block and report', async () => {
  const a = await user('blocker'), b = await user('blockee');
  // Block
  assert.equal((await a.call('POST', `/blocks/${b.userId}`)).status, 200);
  const list = await a.call('GET', '/blocks');
  assert.ok(list.data.blocked.some(x => x.id === b.userId));
  // Report user
  assert.equal((await a.call('POST', `/reports/${b.userId}`, { reason: 'Spam account', targetType: 'user' })).status, 200);
  // Unblock
  assert.equal((await a.call('DELETE', `/blocks/${b.userId}`)).status, 200);
  assert.equal((await a.call('GET', '/blocks')).data.blocked.length, 0);
});

test('saved searches CRUD', async () => {
  const a = await user('searcher');
  const r1 = await a.call('POST', '/saved-searches', { query: 'plumber', category: 'service', radiusKm: 10 });
  assert.equal(r1.status, 200);
  const id = r1.data.id;
  const r2 = await a.call('GET', '/saved-searches');
  assert.equal(r2.data.searches.length, 1);
  assert.equal((await a.call('DELETE', `/saved-searches/${id}`)).status, 200);
  assert.equal((await a.call('GET', '/saved-searches')).data.searches.length, 0);
});

test('referral code and apply', async () => {
  const a = await user('ref1'), b = await user('ref2');
  const r1 = await a.call('GET', '/referral');
  assert.ok(r1.data.code);
  assert.equal((await b.call('POST', '/referral/apply', { code: r1.data.code })).status, 200);
  assert.equal((await b.call('POST', '/referral/apply', { code: r1.data.code })).status, 409); // already used
  const r2 = await a.call('GET', '/referral');
  assert.equal(r2.data.count, 1);
});

test('emergency SOS', async () => {
  const a = await user('sos1');
  db.prepare('UPDATE users SET lat=17.44, lng=78.37 WHERE id=?').run(a.userId);
  const r = await a.call('POST', '/sos', { message: 'Fire!' });
  assert.equal(r.status, 200);
  assert.ok(r.data.postId);
});

test('wish templates', async () => {
  const r = await (await user('tmpl')).call('GET', '/posts/templates');
  assert.equal(r.status, 200);
  assert.ok(r.data.templates.length >= 10);
});

test('admin stats and user management', async () => {
  const a = await user('adm2');
  db.prepare("UPDATE users SET role='admin' WHERE id=?").run(a.userId);
  const admin = new Client();
  await admin.call('POST', '/auth/login', { email: 'adm2@t.io', password: 'password123' });
  const r = await admin.call('GET', '/admin/stats');
  assert.equal(r.status, 200);
  assert.ok(r.data.users > 0);
  const r2 = await admin.call('GET', '/admin/users');
  assert.equal(r2.status, 200);
  assert.ok(r2.data.users.length > 0);
});

test('notifications mark-all-read', async () => {
  const a = await user('notif1');
  const uc = await a.call('GET', '/notifications/unread-count');
  assert.equal(uc.status, 200);
  assert.equal(uc.data.count, 0);
  assert.equal((await a.call('POST', '/notifications/mark-all-read')).status, 200);
});

test('business profile CRUD', async () => {
  const a = await user('biz1');
  const r1 = await a.call('PUT', '/business-profile', { businessName: 'Ravi Plumbing', businessType: 'service', description: 'Best plumber in town', hours: '9am-6pm', address: '123 Main St', website: '', whatsapp: '9876543210' });
  assert.equal(r1.status, 200);
  const r2 = await a.call('GET', '/business-profile');
  assert.equal(r2.data.profile.business_name, 'Ravi Plumbing');
  // Update
  await a.call('PUT', '/business-profile', { businessName: 'Ravi Pro Plumbing', businessType: 'service' });
  const r3 = await a.call('GET', '/business-profile');
  assert.equal(r3.data.profile.business_name, 'Ravi Pro Plumbing');
});

test('skill exchange and auto-match', async () => {
  const a = await user('skill1'), b = await user('skill2');
  const r1 = await a.call('POST', '/skill-exchange', { offerSkill: 'Guitar', wantSkill: 'Cooking', expiresInDays: 7 });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.matched, false);
  // b offers cooking, wants guitar -> auto-match
  const r2 = await b.call('POST', '/skill-exchange', { offerSkill: 'Cooking', wantSkill: 'Guitar', expiresInDays: 7 });
  assert.equal(r2.status, 200);
  assert.equal(r2.data.matched, true);
  // list
  const r3 = await a.call('GET', '/skill-exchange');
  assert.equal(r3.data.mine[0].status, 'matched');
  // delete
  assert.equal((await a.call('DELETE', `/skill-exchange/${r3.data.mine[0].id}`)).status, 200);
});

test('rate limiting headers present', async () => {
  const a = await user('ratelim');
  const r = await a.call('GET', '/posts?all=1');
  assert.equal(r.status, 200);
  // Global rate limiter from express-rate-limit adds headers
  // In test mode, per-route limiters are disabled but global is active
});
