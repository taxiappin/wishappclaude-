import { WebSocketServer } from 'ws';
import { COOKIE, verifyToken } from './middleware/common.js';

/** Realtime fan-out. Auth via the same httpOnly cookie as REST. */
export function createHub(db) {
  const sockets = new Map(); // userId -> Set<ws>
  const wss = new WebSocketServer({ noServer: true });

  const sendTo = (userId, event) => {
    for (const ws of sockets.get(userId) ?? []) if (ws.readyState === 1) ws.send(JSON.stringify(event));
  };

  return {
    sendTo,
    isOnline: (userId) => (sockets.get(userId)?.size ?? 0) > 0,
    broadcastToConversation(conversationId, event) {
      const rows = db.prepare('SELECT user_id FROM conversation_members WHERE conversation_id=?').all(conversationId);
      rows.forEach((r) => sendTo(r.user_id, event));
    },
    attach(server) {
      server.on('upgrade', (req, socket, head) => {
        if (!req.url?.startsWith('/ws')) return socket.destroy();
        const raw = Object.fromEntries((req.headers.cookie ?? '').split(';').map((c) => c.trim().split('=')));
        const payload = verifyToken(decodeURIComponent(raw[COOKIE] ?? ''));
        if (!payload) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); return socket.destroy(); }
        wss.handleUpgrade(req, socket, head, (ws) => {
          const set = sockets.get(payload.sub) ?? new Set();
          set.add(ws); sockets.set(payload.sub, set);
          ws.isAlive = true;
          ws.on('pong', () => (ws.isAlive = true));
          ws.on('close', () => { set.delete(ws); if (!set.size) sockets.delete(payload.sub); });
        });
      });
      const ping = setInterval(() => wss.clients.forEach((ws) => {
        if (!ws.isAlive) return ws.terminate();
        ws.isAlive = false; ws.ping();
      }), 30000);
      server.on('close', () => clearInterval(ping));
    },
  };
}
