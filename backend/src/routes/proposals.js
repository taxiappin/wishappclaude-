import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, requireVerified, validate } from '../middleware/common.js';
import { postDm, sendMessage } from '../services/chat.js';
import { noLinks } from '../services/safety.js';

const createSchema = z.object({ message: noLinks(z.string().trim().min(2).max(2000)), price: z.number().min(0).max(1e9).optional() });
const statusSchema = z.object({ status: z.enum(['pending', 'shortlisted', 'rejected']) });
const replySchema = z.object({ body: noLinks(z.string().trim().min(1).max(2000)) });
const groupSchema = z.object({ proposalIds: z.array(z.number().int()).min(1).max(50), title: z.string().trim().max(100).optional() });

export default function proposalRoutes({ db, hub, notifier }) {
  const r = Router();
  r.use(requireAuth);

  const livePost = (id) => {
    const p = db.prepare(`SELECT * FROM posts WHERE id=? AND status='active' AND expires_at>?`).get(id, Date.now());
    if (!p) throw new HttpError(404, 'Post not found');
    return p;
  };

  r.post('/posts/:id/proposals', requireVerified, validate(createSchema), (req, res) => {
    const post = livePost(req.params.id);
    if (post.user_id === req.userId) throw new HttpError(400, 'You cannot reply to your own wish');
    if (post.category === 'donation') throw new HttpError(400, 'Use donations for donation posts');
    try {
      const { lastInsertRowid } = db.prepare('INSERT INTO proposals(post_id,user_id,message,price,created_at) VALUES(?,?,?,?,?)')
        .run(post.id, req.userId, req.body.message, req.body.price ?? null, Date.now());
      const me = db.prepare('SELECT name FROM users WHERE id=?').get(req.userId);
      notifier.notify(post.user_id, {
        type: 'proposal', title: `New proposal on "${post.title}"`,
        body: `${me.name}${req.body.price != null ? ` quoted ₹${req.body.price}` : ''}: ${req.body.message.slice(0, 140)}`,
        link: `/posts/${post.id}`, email: 'always',
      });
      res.status(201).json({ id: lastInsertRowid });
    } catch (e) {
      if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw new HttpError(409, 'You already sent a proposal');
      throw e;
    }
  });

  r.get('/posts/:id/proposals', (req, res) => {
    const post = db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id);
    if (!post || post.user_id !== req.userId) throw new HttpError(404, 'Post not found');
    const rows = db.prepare(`SELECT pr.id, pr.message, pr.price, pr.status, pr.created_at AS createdAt, u.id AS userId, u.name, u.verified,
      (SELECT AVG(stars) FROM user_ratings WHERE ratee_id=u.id) AS rating, (SELECT COUNT(*) FROM user_ratings WHERE ratee_id=u.id) AS ratingCount
      FROM proposals pr JOIN users u ON u.id=pr.user_id WHERE pr.post_id=? ORDER BY (pr.price IS NULL), pr.price ASC, pr.id`).all(post.id);
    res.json({ proposals: rows });
  });

  r.patch('/proposals/:id', validate(statusSchema), (req, res) => {
    const info = db.prepare(`UPDATE proposals SET status=? WHERE id=? AND post_id IN (SELECT id FROM posts WHERE user_id=?)`)
      .run(req.body.status, req.params.id, req.userId);
    if (!info.changes) throw new HttpError(404, 'Proposal not found');
    res.json({ ok: true });
  });

  // Owner answers one proposal privately: opens (or reuses) a chat about this wish with that person and sends the reply.
  r.post('/proposals/:id/reply', requireVerified, validate(replySchema), (req, res) => {
    const pr = db.prepare('SELECT pr.id, pr.user_id AS proposer, p.id AS pid, p.user_id AS owner FROM proposals pr JOIN posts p ON p.id=pr.post_id WHERE pr.id=?').get(req.params.id);
    if (!pr || pr.owner !== req.userId) throw new HttpError(404, 'Proposal not found');
    const dm = postDm(db, pr.pid, req.userId, pr.proposer);
    sendMessage({ db, hub, notifier }, dm.id, req.userId, req.body.body);
    hub.sendTo(pr.proposer, { type: 'conversation', conversationId: dm.id });
    res.status(201).json({ conversationId: dm.id });
  });

  // Multi-select proposals -> ONE group chat named after the wish. Choosing again adds more people to that same group.
  // A single person gets a private chat about the wish instead.
  r.post('/posts/:id/group', validate(groupSchema), (req, res) => {
    const post = livePost(req.params.id);
    if (post.user_id !== req.userId) throw new HttpError(403, 'Only the post owner can do this');
    const ids = req.body.proposalIds;
    const rows = db.prepare(`SELECT id,user_id FROM proposals WHERE post_id=? AND id IN (${ids.map(() => '?').join(',')})`).all(post.id, ...ids);
    if (rows.length !== new Set(ids).size) throw new HttpError(400, 'Some proposals do not belong to this post');
    const chosen = [...new Set(rows.map((x) => x.user_id))];
    const shortlist = () => db.prepare(`UPDATE proposals SET status='shortlisted' WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
    const invite = (m, conversationId) => notifier.notify(m, { type: 'chat-invite', title: `You were shortlisted for "${post.title}"`, body: 'The poster started a chat with you.', link: `/chats/${conversationId}`, email: 'always' });

    const existing = db.prepare('SELECT id FROM conversations WHERE post_id=? AND is_group=1').get(post.id);
    if (chosen.length === 1 && !existing) {
      const dm = postDm(db, post.id, req.userId, chosen[0]); shortlist();
      hub.sendTo(chosen[0], { type: 'conversation', conversationId: dm.id }); if (dm.created) invite(chosen[0], dm.id);
      return res.status(dm.created ? 201 : 200).json({ conversationId: dm.id, isGroup: false, added: dm.created ? 1 : 0 });
    }
    let cid = existing?.id; let added = [];
    db.transaction(() => {
      if (!cid) {
        cid = Number(db.prepare('INSERT INTO conversations(title,is_group,post_id,created_at) VALUES(?,?,?,?)').run(req.body.title ?? post.title, 1, post.id, Date.now()).lastInsertRowid);
        db.prepare('INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)').run(cid, req.userId);
      }
      const have = new Set(db.prepare('SELECT user_id FROM conversation_members WHERE conversation_id=?').all(cid).map((x) => x.user_id));
      added = chosen.filter((m) => !have.has(m));
      added.forEach((m) => db.prepare('INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)').run(cid, m));
      shortlist();
    })();
    added.forEach((m) => { hub.sendTo(m, { type: 'conversation', conversationId: cid }); invite(m, cid); });
    res.status(existing ? 200 : 201).json({ conversationId: cid, isGroup: true, added: added.length });
  });
  return r;
}
