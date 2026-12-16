// Shared chat helpers: post-scoped one-to-one threads and message delivery (used by chats and proposal replies).

/** The one-to-one thread between two people about a particular wish. Created on first use. */
export function postDm(db, postId, a, b) {
  const found = db.prepare(`SELECT c.id FROM conversations c WHERE c.is_group=0 AND c.post_id=?
    AND EXISTS(SELECT 1 FROM conversation_members WHERE conversation_id=c.id AND user_id=?)
    AND EXISTS(SELECT 1 FROM conversation_members WHERE conversation_id=c.id AND user_id=?)`).get(postId, a, b);
  if (found) return { id: found.id, created: false };
  const id = db.transaction(() => {
    const { lastInsertRowid } = db.prepare("INSERT INTO conversations(title,is_group,post_id,created_at) VALUES('',0,?,?)").run(postId, Date.now());
    db.prepare('INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?),(?,?)').run(lastInsertRowid, a, lastInsertRowid, b);
    return Number(lastInsertRowid);
  })();
  return { id, created: true };
}

/** Store a message, push it live to the conversation and notify the other members. */
export function sendMessage({ db, hub, notifier }, conversationId, senderId, body) {
  const now = Date.now(); const cid = Number(conversationId);
  const { lastInsertRowid } = db.prepare('INSERT INTO messages(conversation_id,sender_id,body,created_at) VALUES(?,?,?,?)').run(cid, senderId, body, now);
  const sender = db.prepare('SELECT name FROM users WHERE id=?').get(senderId);
  const message = { id: lastInsertRowid, body, senderId, senderName: sender.name, createdAt: now };
  hub.broadcastToConversation(cid, { type: 'message', conversationId: cid, message });
  const conv = db.prepare('SELECT title, post_id FROM conversations WHERE id=?').get(cid);
  const label = conv.title || (conv.post_id ? db.prepare('SELECT title FROM posts WHERE id=?').get(conv.post_id)?.title : '') || sender.name;
  db.prepare('SELECT user_id FROM conversation_members WHERE conversation_id=? AND user_id<>?').all(cid, senderId)
    .forEach(({ user_id }) => notifier.notify(user_id, { type: 'message', title: `${sender.name} in "${label}"`, body: body.slice(0, 140), link: `/chats/${cid}`, email: 'if-offline' }));
  return message;
}
