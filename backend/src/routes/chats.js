import { Router } from 'express';
import { z } from 'zod';
import { HttpError, requireAuth, requireVerified, validate } from '../middleware/common.js';
import { postDm, sendMessage } from '../services/chat.js';
import { noLinks } from '../services/safety.js';

const directSchema = z.object({ userId: z.number().int(), postId: z.number().int().optional() });
const msgSchema = z.object({ body: noLinks(z.string().trim().min(1).max(4000)) });
const pageSchema = z.object({ before: z.coerce.number().int().optional(), limit: z.coerce.number().int().min(1).max(100).default(50) });

export default function chatRoutes({ db, hub, notifier }) {
  const r = Router();
  r.use(requireAuth);

  const assertMember = (cid, uid) => {
    if (!db.prepare('SELECT 1 FROM conversation_members WHERE conversation_id=? AND user_id=?').get(cid, uid))
      throw new HttpError(404, 'Conversation not found');
  };

  r.get('/', (req, res) => {
    const rows = db.prepare(`SELECT c.id, c.title, c.is_group AS isGroup, c.post_id AS postId,
      (SELECT category FROM posts WHERE id=c.post_id) AS category, (SELECT title FROM posts WHERE id=c.post_id) AS postTitle,
      (SELECT body FROM messages WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) AS lastMessage,
      (SELECT created_at FROM messages WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) AS lastAt,
      (SELECT group_concat(u.name, ', ') FROM conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=c.id AND m.user_id<>?) AS members
      FROM conversations c JOIN conversation_members cm ON cm.conversation_id=c.id AND cm.user_id=?
      ORDER BY COALESCE(lastAt, c.created_at) DESC`).all(req.userId, req.userId);
    res.json({ conversations: rows.map((c) => ({ ...c, title: c.title || c.members || 'Chat', isGroup: !!c.isGroup })) });
  });

  // One-to-one chat with a neighbour (for example a provider before booking). Re-uses the existing thread if there is one.
  r.post('/direct', requireVerified, validate(directSchema), (req, res) => {
    const other = req.body.userId;
    if (other === req.userId) throw new HttpError(400, 'You cannot chat with yourself');
    const u = db.prepare('SELECT name FROM users WHERE id=?').get(other);
    if (!u) throw new HttpError(404, 'Person not found');
    if (req.body.postId != null) { // a chat about one wish, so both sides see what it is about
      if (!db.prepare('SELECT 1 FROM posts WHERE id=?').get(req.body.postId)) throw new HttpError(404, 'Post not found');
      const dm = postDm(db, req.body.postId, req.userId, other);
      return res.status(dm.created ? 201 : 200).json({ id: dm.id });
    }
    const found = db.prepare(`SELECT c.id FROM conversations c WHERE c.is_group=0 AND c.post_id IS NULL
      AND EXISTS(SELECT 1 FROM conversation_members WHERE conversation_id=c.id AND user_id=?)
      AND EXISTS(SELECT 1 FROM conversation_members WHERE conversation_id=c.id AND user_id=?)`).get(req.userId, other);
    if (found) return res.json({ id: found.id });
    const id = db.transaction(() => {
      const { lastInsertRowid } = db.prepare("INSERT INTO conversations(title,is_group,created_at) VALUES('',0,?)").run(Date.now());
      db.prepare('INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?),(?,?)').run(lastInsertRowid, req.userId, lastInsertRowid, other);
      return lastInsertRowid;
    })();
    res.status(201).json({ id });
  });

  r.get('/:id/messages', validate(pageSchema, 'query'), (req, res) => {
    assertMember(req.params.id, req.userId);
    const { before, limit } = req.query;
    const rows = db.prepare(`SELECT m.id, m.body, m.sender_id AS senderId, u.name AS senderName, m.created_at AS createdAt
      FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? AND (? IS NULL OR m.id<?)
      ORDER BY m.id DESC LIMIT ?`).all(req.params.id, before ?? null, before ?? null, limit);
    res.json({ messages: rows.reverse() });
  });

  r.post('/:id/messages', requireVerified, validate(msgSchema), (req, res) => {
    assertMember(req.params.id, req.userId);
    res.status(201).json({ message: sendMessage({ db, hub, notifier }, req.params.id, req.userId, req.body.body) });
  });
  return r;
}
