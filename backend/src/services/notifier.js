import { config } from '../config.js';

const EMAIL_GAP_MS = 15 * 60e3; // chat messages: at most one email per user per 15 min, and only if offline

/**
 * One place that creates in-app notifications, pushes them in realtime, and (optionally) emails.
 * email: false | 'always' | 'if-offline'
 */
export function createNotifier({ db, hub, mailer, pusher, log = console }) {
  return {
    notify(userId, { type, title, body = '', link = null, email = false }) {
      const now = Date.now();
      const { lastInsertRowid: id } = db.prepare('INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES(?,?,?,?,?,?)')
        .run(userId, type, title, body, link, now);
      hub.sendTo(userId, { type: 'notification', notification: { id, type, title, body, link, createdAt: now, read: false } });
      // Phone/desktop push only when the app isn't open (an open tab already got the websocket event).
      if (pusher?.enabled && !hub.isOnline(userId)) {
        pusher.send(userId, { title, body, link: link ?? '/', tag: type }).catch((e) => log.error?.(e));
      }
      if (!email) return;

      const u = db.prepare('SELECT email,email_verified,email_notifications FROM users WHERE id=?').get(userId);
      if (!u?.email_verified || !u.email_notifications) return;
      if (email === 'if-offline') {
        if (hub.isOnline(userId)) return;
        const recent = db.prepare('SELECT 1 FROM notifications WHERE user_id=? AND type=? AND emailed=1 AND created_at>?').get(userId, type, now - EMAIL_GAP_MS);
        if (recent) return;
      }
      db.prepare('UPDATE notifications SET emailed=1 WHERE id=?').run(id);
      mailer.send({
        to: u.email, subject: `Wishapp: ${title}`,
        text: `${title}\n${body}\n\n${link ? `Open: ${config.appUrl}${link}\n\n` : ''}Turn these emails off in your Wishapp profile.`,
      }).catch((e) => log.error?.(e));
    },
  };
}
