import { z } from 'zod';
import { Router } from 'express';
import { HttpError, requireAdmin, requireAuth, validate, wrap } from '../middleware/common.js';
import { postDto } from '../services/serialize.js';

export default function adminRoutes({ db, notifier }) {
  const r = Router();
  r.use(requireAuth, requireAdmin);

  r.get('/stats', wrap(async () => {
    const users = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
    const posts = db.prepare('SELECT COUNT(*) as c FROM posts').get().c;
    const activePosts = db.prepare("SELECT COUNT(*) as c FROM posts WHERE status='active' AND expires_at>?").get(Date.now()).c;
    const proposals = db.prepare('SELECT COUNT(*) as c FROM proposals').get().c;
    const donations = db.prepare("SELECT COALESCE(SUM(amount),0) as total FROM donations WHERE status='paid'").get().total;
    const openReports = db.prepare("SELECT COUNT(*) as c FROM reports WHERE status='open'").get().c;
    const bookings = db.prepare('SELECT COUNT(*) as c FROM bookings').get().c;
    const bannedUsers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='banned'").get().c;
    const providers = db.prepare('SELECT COUNT(*) as c FROM users WHERE is_provider=1').get().c;
    const todayUsers = db.prepare('SELECT COUNT(*) as c FROM users WHERE created_at>?').get(Date.now() - 86400000).c;
    const todayPosts = db.prepare('SELECT COUNT(*) as c FROM posts WHERE created_at>?').get(Date.now() - 86400000).c;
    return { users, posts, activePosts, proposals, donations, openReports, bookings, bannedUsers, providers, todayUsers, todayPosts };
  }));

  r.get('/users', wrap(async (req) => {
    const q = req.query.q || '';
    const role = req.query.role || '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 20;
    const offset = (page - 1) * limit;
    let where = '1=1';
    const params = [];
    if (q) { where += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    if (role) { where += ' AND role=?'; params.push(role); }
    const total = db.prepare(`SELECT COUNT(*) as c FROM users WHERE ${where}`).get(...params).c;
    const rows = db.prepare(`SELECT id,name,email,phone,role,verified,is_provider,bio,area_label,created_at FROM users WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    return { users: rows, total, page, pages: Math.ceil(total / limit) };
  }));

  r.patch('/users/:id/role', validate(z.object({ role: z.enum(['user', 'admin', 'banned']) })), wrap(async (req) => {
    const uid = Number(req.params.id);
    if (uid === req.userId) throw new HttpError(400, 'Cannot change your own role');
    db.prepare('UPDATE users SET role=? WHERE id=?').run(req.body.role, uid);
    return { ok: true };
  }));

  r.patch('/users/:id/ban', wrap(async (req) => {
    const uid = Number(req.params.id);
    if (uid === req.userId) throw new HttpError(400, 'Cannot ban yourself');
    db.prepare("UPDATE users SET role='banned' WHERE id=?").run(uid);
    return { ok: true };
  }));

  r.patch('/users/:id/unban', wrap(async (req) => {
    db.prepare("UPDATE users SET role='user' WHERE id=?").run(Number(req.params.id));
    return { ok: true };
  }));

  r.post('/users/:id/verify', wrap(async (req) => {
    db.prepare('UPDATE users SET verified=1 WHERE id=?').run(Number(req.params.id));
    return { ok: true };
  }));

  r.delete('/users/:id', wrap(async (req) => {
    const uid = Number(req.params.id);
    if (uid === req.userId) throw new HttpError(400, 'Cannot delete yourself');
    db.prepare('DELETE FROM users WHERE id=?').run(uid);
    return { ok: true };
  }));

  r.get('/posts', wrap(async (req) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const status = req.query.status || '';
    const limit = 20;
    const offset = (page - 1) * limit;
    let where = '1=1';
    const params = [];
    if (status) { where += ' AND p.status=?'; params.push(status); }
    const total = db.prepare(`SELECT COUNT(*) as c FROM posts p WHERE ${where}`).get(...params).c;
    const rows = db.prepare(`SELECT p.*, u.name as author_name FROM posts p JOIN users u ON u.id=p.user_id WHERE ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    return { posts: rows.map(p => postDto(p)), total, page, pages: Math.ceil(total / limit) };
  }));

  r.patch('/posts/:id/status', validate(z.object({ status: z.enum(['active', 'closed', 'flagged', 'pending_review']) })), wrap(async (req) => {
    db.prepare('UPDATE posts SET status=? WHERE id=?').run(req.body.status, Number(req.params.id));
    const post = db.prepare('SELECT user_id,title FROM posts WHERE id=?').get(Number(req.params.id));
    if (post) notifier.notify(post.user_id, { type: 'admin', title: `Your wish "${post.title}" status changed to ${req.body.status}`, link: `/posts/${req.params.id}` });
    return { ok: true };
  }));

  r.delete('/posts/:id', wrap(async (req) => {
    db.prepare('DELETE FROM posts WHERE id=?').run(Number(req.params.id));
    return { ok: true };
  }));

  r.get('/review', wrap(async () => {
    const rows = db.prepare(`SELECT p.*, u.name AS author_name, u.verified AS author_verified FROM posts p JOIN users u ON u.id=p.user_id
      WHERE p.status IN ('pending_review','flagged') AND p.expires_at>? ORDER BY p.id`).all(Date.now());
    return { posts: rows.map(p => postDto(p)) };
  }));

  r.post('/posts/:id/approve', wrap(async (req) => {
    const post = db.prepare('SELECT user_id,title FROM posts WHERE id=?').get(req.params.id);
    if (!post) throw new HttpError(404, 'Post not found');
    const info = db.prepare("UPDATE posts SET status='active' WHERE id=? AND status IN ('pending_review','flagged')").run(req.params.id);
    if (!info.changes) throw new HttpError(400, 'Nothing to review');
    db.prepare("DELETE FROM reports WHERE target_type='post' AND target_id=?").run(req.params.id);
    notifier.notify(post.user_id, { type: 'review', title: `"${post.title}" is now live`, link: `/posts/${req.params.id}` });
    return { ok: true };
  }));

  r.post('/posts/:id/reject', wrap(async (req) => {
    const post = db.prepare('SELECT user_id,title FROM posts WHERE id=?').get(req.params.id);
    if (!post) throw new HttpError(404, 'Post not found');
    const info = db.prepare("UPDATE posts SET status='closed' WHERE id=? AND status IN ('pending_review','flagged')").run(req.params.id);
    if (!info.changes) throw new HttpError(400, 'Nothing to review');
    notifier.notify(post.user_id, { type: 'review', title: `"${post.title}" was not approved`, link: `/posts/${req.params.id}` });
    return { ok: true };
  }));

  r.get('/reports', wrap(async (req) => {
    const status = req.query.status || 'open';
    const rows = db.prepare(`SELECT r.*, u.name as reporter_name,
      CASE r.target_type WHEN 'post' THEN (SELECT title FROM posts WHERE id=r.target_id) WHEN 'user' THEN (SELECT name FROM users WHERE id=r.target_id) END as target_name
      FROM reports r JOIN users u ON u.id=r.user_id WHERE r.status=? ORDER BY r.created_at DESC LIMIT 100`).all(status);
    return { reports: rows };
  }));

  r.patch('/reports/:id', validate(z.object({ status: z.enum(['resolved', 'dismissed']) })), wrap(async (req) => {
    db.prepare('UPDATE reports SET status=? WHERE id=?').run(req.body.status, Number(req.params.id));
    return { ok: true };
  }));

  r.get('/bookings', wrap(async (req) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 20;
    const offset = (page - 1) * limit;
    const total = db.prepare('SELECT COUNT(*) as c FROM bookings').get().c;
    const rows = db.prepare(`SELECT b.*, c.name as customer_name, p.name as provider_name
      FROM bookings b JOIN users c ON c.id=b.customer_id JOIN users p ON p.id=b.provider_id
      ORDER BY b.created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
    return { bookings: rows, total, page, pages: Math.ceil(total / limit) };
  }));

  r.get('/donations', wrap(async () => {
    const rows = db.prepare(`SELECT d.*, u.name as donor_name, p.title as post_title
      FROM donations d JOIN users u ON u.id=d.user_id JOIN posts p ON p.id=d.post_id
      ORDER BY d.created_at DESC LIMIT 100`).all();
    const total = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM donations WHERE status='paid'").get().t;
    return { donations: rows, total };
  }));

  r.post('/announce', validate(z.object({ title: z.string().min(1).max(200), body: z.string().max(1000).default('') })), wrap(async (req) => {
    const users = db.prepare("SELECT id FROM users WHERE role!='banned'").all();
    for (const u of users) {
      notifier.notify(u.id, { type: 'announcement', title: req.body.title, body: req.body.body, link: '/' });
    }
    return { ok: true, notified: users.length };
  }));

  r.get('/system', wrap(async () => {
    const dbSize = db.prepare('SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()').get();
    return { dbSizeBytes: dbSize?.size || 0, nodeVersion: process.version, uptime: process.uptime(), memoryMB: Math.round(process.memoryUsage.rss() / 1048576) };
  }));

  return r;
}
