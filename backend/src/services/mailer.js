import nodemailer from 'nodemailer';
import { config } from '../config.js';

function emailTemplate(title, body) {
  const lines = body.split('\n').map(l => {
    if (l.startsWith('http')) return `<p><a href="${l}" style="display:inline-block;padding:12px 28px;background:#0B4DFF;color:#fff;border-radius:24px;text-decoration:none;font-weight:600">Click here</a></p><p style="font-size:12px;color:#888">${l}</p>`;
    return `<p>${l}</p>`;
  }).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f5}a{color:#0B4DFF}</style></head><body><div style="max-width:520px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden"><div style="padding:28px 24px 16px;background:#0B4DFF;color:#fff"><h1 style="margin:0;font-size:20px;font-weight:700">Wishapp</h1></div><div style="padding:24px"><h2 style="margin:0 0 16px;font-size:18px;color:#1e2133">${title}</h2>${lines}</div><div style="padding:16px 24px;border-top:1px solid #eee;font-size:12px;color:#888">Don't search for it. Just wish for it. · <a href="https://wishapp.in">wishapp.in</a></div></div></body></html>`;
}

/** Real SMTP when SMTP_URL is set; otherwise prints to the console so dev flows work offline. */
export function createMailer(log = console) {
  const transport = config.smtpUrl ? nodemailer.createTransport(config.smtpUrl) : null;
  return {
    async send({ to, subject, text, html }) {
      const htmlBody = html || emailTemplate(subject, text);
      if (!transport) { log.log(`\n--- EMAIL to ${to}: ${subject}\n${text}\n---`); return; }
      await transport.sendMail({ from: config.mailFrom, to, subject, text, html: htmlBody });
    },
  };
}

/** Test double: collects messages instead of sending. */
export function createMemoryMailer() {
  const outbox = [];
  return { outbox, async send(m) { outbox.push(m); } };
}
