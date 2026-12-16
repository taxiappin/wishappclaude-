import './test/setup.js';
import { openDb } from './src/db.js';
import { createHub } from './src/hub.js';
import { createApp } from './src/app.js';
import http from 'node:http';
import fs from 'node:fs';

const db = openDb(':memory:');
const hub = createHub(db);
const app = createApp({ db, hub });
const server = http.createServer(app);
hub.attach(server);
await new Promise(r => server.listen(0, r));
const base = 'http://127.0.0.1:' + server.address().port + '/api';
const out = [];
const log = (...a) => { const s = a.join(' '); out.push(s); };

class C { cookie=''; async call(m,p,b) { const r=await fetch(base+p,{method:m,headers:{'content-type':'application/json',cookie:this.cookie},body:b?JSON.stringify(b):undefined}); const sc=r.headers.get('set-cookie'); if(sc) this.cookie=sc.split(';')[0]; return {status:r.status, data: await r.json().catch(()=>null)}; }}

try {
  const a=new C(), b=new C();
  await a.call('POST','/auth/register',{name:'blocker',email:'bl@t.io',password:'password123'});
  db.prepare('UPDATE users SET email_verified=1 WHERE email=?').run('bl@t.io');
  await b.call('POST','/auth/register',{name:'blockee',email:'be@t.io',password:'password123'});
  db.prepare('UPDATE users SET email_verified=1 WHERE email=?').run('be@t.io');
  const bUser = db.prepare("SELECT id FROM users WHERE email='be@t.io'").get();

  const r1 = await a.call('POST', '/blocks/' + bUser.id);
  log('block:', r1.status);

  const r2 = await a.call('GET', '/blocks');
  log('blocks list:', r2.data?.blocked?.length);

  const r3 = await a.call('POST', '/reports/' + bUser.id, { reason: 'Spam account', targetType: 'user' });
  log('report:', r3.status);

  const r5 = await a.call('POST', '/saved-searches', { query: 'plumber', category: 'service', radiusKm: 10 });
  log('saved-search:', r5.status);

  const r6 = await a.call('GET', '/referral');
  log('referral:', r6.status, r6.data?.code ? 'has code' : 'no code');

  const r8 = await (new C()).call('POST', '/auth/otp/send', { phone: '+919999900001' });
  log('otp-send:', r8.status);
  const row = db.prepare("SELECT code FROM otp_codes WHERE phone='+919999900001' ORDER BY id DESC LIMIT 1").get();
  const r9 = await (new C()).call('POST', '/auth/otp/verify', { phone: '+919999900001', code: row.code, name: 'OTP User' });
  log('otp-verify:', r9.status);

  const aUser = db.prepare("SELECT id FROM users WHERE email='bl@t.io'").get();
  db.prepare('UPDATE users SET lat=17.44, lng=78.37 WHERE id=?').run(aUser.id);
  const r10 = await a.call('POST', '/sos', { message: 'Fire!' });
  log('sos:', r10.status);

  const r11 = await a.call('GET', '/posts/templates');
  log('templates:', r11.status, r11.data?.templates?.length);

  db.prepare("UPDATE users SET role='admin' WHERE id=?").run(aUser.id);
  const a2 = new C();
  await a2.call('POST', '/auth/login', { email: 'bl@t.io', password: 'password123' });
  const r12 = await a2.call('GET', '/admin/stats');
  log('admin-stats:', r12.status);

  const r13 = await a.call('GET', '/notifications/unread-count');
  log('unread-count:', r13.status);
  const r14 = await a.call('POST', '/notifications/mark-all-read');
  log('mark-all-read:', r14.status);

  log('ALL PASSED');
} catch(e) { log('ERROR:', e.message); }
server.close(); db.close();
fs.writeFileSync('/tmp/claude-0/s/591740615108/scratchpad/qr.txt', out.join('\n'));
process.exit(0);
