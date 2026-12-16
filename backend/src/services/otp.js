import crypto from 'node:crypto';

export function generateOTP() { return String(Math.floor(100000 + crypto.randomInt(900000))); }

async function sendViaMSG91(phone, code) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  const res = await fetch('https://control.msg91.com/api/v5/flow/', {
    method: 'POST',
    headers: { authkey: authKey, 'content-type': 'application/json' },
    body: JSON.stringify({ template_id: templateId, short_url: '0', recipients: [{ mobiles: phone.replace(/^\+/, ''), otp: code }] }),
  });
  if (!res.ok) throw new Error(`MSG91 error: ${res.status} ${await res.text()}`);
  return { sent: true, provider: 'msg91' };
}

async function sendViaTwilio(phone, code) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: phone, From: from, Body: `Your Wishapp code is ${code}. It expires in 5 minutes.` }),
  });
  if (!res.ok) throw new Error(`Twilio error: ${res.status} ${await res.text()}`);
  return { sent: true, provider: 'twilio' };
}

export function sendOTP(db, phone) {
  const code = generateOTP();
  const expires = Date.now() + 5 * 60 * 1000;
  db.prepare('INSERT INTO otp_codes(phone,code,expires_at,created_at) VALUES(?,?,?,?)').run(phone, code, expires, Date.now());

  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    sendViaMSG91(phone, code).catch(e => console.error('[OTP] MSG91 failed:', e.message));
    return { sent: true, provider: 'msg91' };
  }
  if (process.env.TWILIO_ACCOUNT_SID) {
    sendViaTwilio(phone, code).catch(e => console.error('[OTP] Twilio failed:', e.message));
    return { sent: true, provider: 'twilio' };
  }
  console.log(`[OTP] ${phone}: ${code}`);
  return { sent: true, provider: 'console' };
}

export function verifyOTP(db, phone, code) {
  const row = db.prepare('SELECT * FROM otp_codes WHERE phone=? AND code=? AND used=0 AND expires_at>? ORDER BY id DESC LIMIT 1')
    .get(phone, code, Date.now());
  if (!row) return false;
  db.prepare('UPDATE otp_codes SET used=1 WHERE id=?').run(row.id);
  return true;
}
