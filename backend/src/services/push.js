import * as webpush from 'web-push';
import { config } from '../config.js';

/** Web Push sender. Disabled (no-op) unless VAPID keys are configured. */
export function createPusher(db, log = console, { vapid = config.vapid, sender = webpush } = {}) {
  const enabled = !!(vapid.publicKey && vapid.privateKey);
  if (enabled) sender.setVapidDetails?.(vapid.subject, vapid.publicKey, vapid.privateKey);
  return {
    enabled, publicKey: enabled ? vapid.publicKey : null,
    async send(userId, payload) {
      if (!enabled) return;
      const subs = db.prepare('SELECT * FROM push_subscriptions WHERE user_id=?').all(userId);
      await Promise.all(subs.map(async (s) => {
        try {
          await sender.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 3600 });
        } catch (e) {
          if (e.statusCode === 404 || e.statusCode === 410) db.prepare('DELETE FROM push_subscriptions WHERE id=?').run(s.id); // gone: prune
          else log.error?.(`push failed (${e.statusCode ?? e.message})`);
        }
      }));
    },
  };
}
