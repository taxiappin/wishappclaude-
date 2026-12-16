// Demo mode: serves recorded API responses and keeps changes in memory, so the app runs from a single HTML file with no backend.
import data from './demo-data.json';

const G = structuredClone(data.GET);
const SHIFT = Date.now() - data.takenAt; // keep sample dates fresh: wishes never look expired, bookings stay in the future
(function shift(o) {
  if (Array.isArray(o)) return o.forEach(shift);
  if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (['createdAt', 'expiresAt', 'scheduledAt', 'updatedAt', 'lastAt'].includes(k) && typeof o[k] === 'number') o[k] += SHIFT; else shift(o[k]); }
}(G));
let signedIn = true; let nextId = 1000;
const me = () => G['/auth/me'].user;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const err = (status, error) => json({ error }, status);
const allPosts = () => G['/posts?all=1&limit=50'].posts;
const providers = () => G['/discover/providers'].providers;

function listPosts(url) {
  const q = url.searchParams;
  if (q.get('mine')) return G['/posts?mine=1'];
  let posts = [...allPosts()];
  if (q.get('author')) posts = posts.filter((p) => String(p.author.id) === q.get('author'));
  if (q.get('notMine')) posts = posts.filter((p) => p.author.id !== me().id);
  if (q.get('category')) posts = posts.filter((p) => p.category === q.get('category'));
  if (q.get('intent')) posts = posts.filter((p) => p.intent === q.get('intent'));
  if (q.get('q')) { const s = q.get('q').toLowerCase(); posts = posts.filter((p) => `${p.title} ${p.body ?? ''}`.toLowerCase().includes(s)); }
  return { posts, nextCursor: null };
}
function listProviders(url) {
  const q = url.searchParams; const needle = q.get('q')?.toLowerCase(); const out = [];
  for (const p of providers()) {
    if (q.get('online') === '1' && !p.online) continue;
    let services = p.services; if (q.get('category')) services = services.filter((s) => s.category === q.get('category'));
    if (needle) { const hits = services.filter((s) => `${s.title} ${s.description}`.toLowerCase().includes(needle)); if (!p.name.toLowerCase().includes(needle)) { if (!hits.length) continue; services = hits; } }
    if (services.length) out.push({ ...p, services });
  }
  return { providers: out };
}
const dto = (b) => ({ ...b, canRate: b.role === 'customer' && b.status === 'completed' && b.rating == null });

function route(method, path, url, body) {
  if (method === 'GET') {
    if (path === '/auth/me') return signedIn ? G['/auth/me'] : err(401, 'Not signed in');
    if (path === '/posts') return listPosts(url);
    if (path === '/discover/providers') return listProviders(url);
    if (path === '/bookings') return { bookings: G['/bookings'].bookings.map(dto) };
    if (path === '/donations/mine') return G[path] ?? { donations: [] };
    if (path === '/users/search') { const q = (url.searchParams.get('q') || '').toLowerCase(); return { people: q.length < 2 ? [] : providers().filter((p) => `${p.name} ${p.services.map((x) => x.title).join(' ')}`.toLowerCase().includes(q)).slice(0, 8).map((p) => ({ id: p.id, name: p.name, verified: !!p.verified, online: !!p.online, areaLabel: p.areaLabel ?? '', isProvider: true, services: p.services.slice(0, 3).map((x) => x.title), rating: p.rating ?? null, distanceKm: p.distanceKm ?? 0 })) }; }
    if (G[path]) return G[path];
    if (/^\/posts\/\d+\/proposals$/.test(path)) return { proposals: [] };
    if (/^\/chats\/\d+\/messages$/.test(path)) return { messages: [] };
    if (/^\/users\/\d+$/.test(path)) return err(404, 'Person not found');
    return { ok: true };
  }
  if (path === '/auth/login' || path === '/auth/register') { signedIn = true; return { user: me() }; }
  if (path === '/auth/logout') { signedIn = false; return {}; }
  if (path === '/users/me' && method === 'PATCH') { Object.assign(me(), body); return { user: me() }; }
  if (path === '/users/me/services' && method === 'POST') { const s = { id: nextId++, price: null, ...body }; G['/users/me/services'].services.unshift(s); return { service: s }; }
  const del = path.match(/^\/users\/me\/services\/(\d+)$/); if (del && method === 'DELETE') { G['/users/me/services'].services = G['/users/me/services'].services.filter((s) => s.id !== Number(del[1])); return {}; }
  if (path === '/posts' && method === 'POST') {
    const id = nextId++; const u = me();
    const post = { id, code: `WSH-${String(id).padStart(5, '0')}`, intent: 'request', status: 'active', raisedAmount: 0, goalAmount: null, images: [], areaLabel: u.areaLabel, lat: u.lat, lng: u.lng, radiusKm: u.radiusKm,
      createdAt: Date.now(), expiresAt: Date.now() + 7 * 864e5, proposalCount: 0, distanceKm: 0, author: { id: u.id, name: u.name, verified: !!u.verified }, ...body };
    if (body.expiresAt) post.expiresAt = new Date(body.expiresAt).getTime();
    allPosts().unshift(post); G['/posts?mine=1'].posts.unshift(post); G[`/posts/${id}`] = { post }; return { post };
  }
  let m;
  if ((m = path.match(/^\/posts\/(\d+)\/rsvp$/))) { // event reservations
    const id = Number(m[1]); const ids = G['/posts/rsvps'].ids; const had = ids.includes(id); const on = method === 'PUT'; const p = G['/posts?all=1&limit=50'].posts.find((x) => x.id === id);
    if (on !== had) { G['/posts/rsvps'].ids = on ? [...ids, id] : ids.filter((i) => i !== id); if (p) p.rsvpCount += on ? 1 : -1; }
    return { going: p?.rsvpCount ?? 0 };
  }
  if ((m = path.match(/^\/posts\/(\d+)\/save$/))) { const ids = G['/posts/saved'].ids; const id = Number(m[1]); G['/posts/saved'].ids = method === 'PUT' ? [...new Set([...ids, id])] : ids.filter((i) => i !== id); return { ok: true }; }
  if ((m = path.match(/^\/posts\/(\d+)\/proposals$/))) {
    const key = `/posts/${m[1]}/proposals`; const u = me(); const pr = { id: nextId++, message: body.message, price: body.price ?? null, status: 'pending', createdAt: Date.now(), userId: u.id, name: u.name, verified: 0, rating: 0, ratingCount: 0 };
    G[key] = { proposals: [...(G[key]?.proposals ?? []), pr] };
    const post = allPosts().find((x) => x.id === Number(m[1])); const act = G['/posts/activity'].posts;
    if (post && !act.some((x) => x.id === post.id)) act.unshift({ ...post, myProposalStatus: 'pending', myQuote: body.price ?? null, chatId: null });
    return { id: pr.id };
  }
  if ((m = path.match(/^\/chats\/(\d+)\/messages$/))) {
    const key = `/chats/${m[1]}/messages`; const msg = { id: nextId++, body: body.body, senderId: me().id, senderName: me().name, createdAt: Date.now() };
    G[key] = { messages: [...(G[key]?.messages ?? []), msg] }; const c = G['/chats'].conversations.find((x) => x.id === Number(m[1])); if (c) { c.lastMessage = body.body; c.lastAt = Date.now(); } return { message: msg };
  }
  if ((m = path.match(/^\/proposals\/(\d+)\/reply$/))) {
    const id = nextId++; G['/chats'].conversations.unshift({ id, title: 'Reply', isGroup: false, postId: null, postTitle: null, category: null, lastMessage: body.body, lastAt: Date.now(), members: 'Neighbour' });
    G[`/chats/${id}/messages`] = { messages: [{ id: nextId++, body: body.body, senderId: me().id, senderName: me().name, createdAt: Date.now() }] }; return { conversationId: id };
  }
  if ((m = path.match(/^\/posts\/(\d+)\/group$/))) {
    const post = allPosts().find((x) => x.id === Number(m[1])); const list = G[`/posts/${m[1]}/proposals`]?.proposals ?? []; const picked = list.filter((p) => body.proposalIds.includes(p.id));
    picked.forEach((p) => { p.status = 'shortlisted'; });
    let c = G['/chats'].conversations.find((x) => x.isGroup && x.postId === Number(m[1])); const names = picked.map((p) => p.name).join(', ');
    if (c) { c.members = [c.members, names].filter(Boolean).join(', '); return { conversationId: c.id, isGroup: true, added: picked.length }; }
    const id = nextId++; const group = picked.length > 1;
    G['/chats'].conversations.unshift({ id, title: post?.title ?? 'Wish chat', isGroup: group, postId: Number(m[1]), postTitle: post?.title, category: post?.category ?? null, lastMessage: null, lastAt: Date.now(), members: names });
    G[`/chats/${id}/messages`] = { messages: [] }; return { conversationId: id, isGroup: group, added: picked.length };
  }
  if ((m = path.match(/^\/posts\/(\d+)\/donations$/))) { const id = nextId++; G._don = { id, postId: Number(m[1]), amount: body.amount }; return { mode: 'mock', donationId: id }; }
  if ((m = path.match(/^\/donations\/(\d+)\/mock-pay$/))) {
    const d = G._don; const post = allPosts().find((x) => x.id === d.postId); if (post) post.raisedAmount = (post.raisedAmount ?? 0) + d.amount;
    G['/donations/mine'] = { donations: [{ id: d.id, amount: d.amount, status: 'paid', createdAt: Date.now(), postId: d.postId, title: post?.title ?? '', goalAmount: post?.goalAmount ?? null, raisedAmount: post?.raisedAmount ?? 0, postStatus: 'active', beneficiary: post?.author?.name ?? '' }, ...(G['/donations/mine']?.donations ?? [])] }; return { ok: true };
  }
  if (path === '/chats/direct') {
    const other = Number(body.userId); const name = providers().find((p) => p.id === other)?.name ?? G[`/users/${other}`]?.person?.name ?? 'Neighbour';
    const found = G['/chats'].conversations.find((c) => !c.isGroup && c.members === name);
    if (found) return { id: found.id };
    const id = nextId++; G['/chats'].conversations.unshift({ id, title: name, isGroup: false, postId: null, category: null, lastMessage: null, lastAt: Date.now(), members: name }); G[`/chats/${id}/messages`] = { messages: [] }; return { id };
  }
  if (path === '/bookings' && method === 'POST') {
    const svc = providers().flatMap((p) => p.services.map((s) => ({ ...s, provider: p }))).find((s) => s.id === body.serviceId); if (!svc) return err(404, 'Service not found');
    const t = new Date(body.scheduledAt).getTime(); if (t < Date.now() + 30 * 60e3) return err(400, 'Pick a time at least 30 minutes from now');
    const b = { id: nextId++, code: `BKG-${String(nextId).padStart(5, '0')}`, role: 'customer', serviceId: svc.id, serviceTitle: svc.title, price: svc.price, unit: svc.unit, scheduledAt: t,
      address: body.address || me().areaLabel, note: body.note ?? '', status: 'requested', rating: null, review: '', createdAt: Date.now(), updatedAt: Date.now(), with: { id: svc.provider.id, name: svc.provider.name, verified: svc.provider.verified } };
    G['/bookings'].bookings.unshift(b); return { booking: dto(b) };
  }
  if ((m = path.match(/^\/bookings\/(\d+)$/)) && method === 'PATCH') {
    const b = G['/bookings'].bookings.find((x) => x.id === Number(m[1])); if (!b) return err(404, 'Booking not found');
    const to = { accept: 'accepted', decline: 'declined', complete: 'completed', cancel: 'cancelled' }[body.action]; b.status = to; b.updatedAt = Date.now(); return { booking: dto(b) };
  }
  if ((m = path.match(/^\/bookings\/(\d+)\/rate$/))) {
    const b = G['/bookings'].bookings.find((x) => x.id === Number(m[1])); if (!b) return err(404, 'Booking not found'); b.rating = body.rating; b.review = body.review ?? ''; return { booking: dto(b) };
  }
  if (path === '/notifications/read-all') { G['/notifications'].notifications.forEach((n) => { n.read = true; }); G['/notifications'].unread = 0; return { ok: true }; }
  if (/^\/posts\/\d+$/.test(path) && method === 'DELETE') return {};
  return { ok: true };
}

export function installDemo() {
  const show = (m) => { const d = document.createElement('pre'); d.textContent = `Demo error: ${m}`; Object.assign(d.style, { position: 'fixed', inset: '0 0 auto 0', zIndex: 999, margin: 0, padding: '12px', background: '#e5304f', color: '#fff', font: '12px monospace', whiteSpace: 'pre-wrap' }); document.body.appendChild(d); };
  window.addEventListener('error', (e) => show(e.message)); window.addEventListener('unhandledrejection', (e) => { if (!/fetch|Notification/.test(String(e.reason))) show(String(e.reason?.message ?? e.reason)); });
  const real = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, 'http://demo.local/');
    if (!url.pathname.startsWith('/api')) return real(input, init);
    await new Promise((r) => setTimeout(r, 120));
    const path = url.pathname.replace(/^\/api/, ''); const method = (init.method || 'GET').toUpperCase();
    let body = {}; try { body = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : {}; } catch { /* form data */ }
    const out = route(method, path, url, body);
    return out instanceof Response ? out : json(out);
  };
  // Sandboxed previews (no allow-forms) block form submission, which would break every Send/Post button. Fire the submit event ourselves.
  if (location.protocol === 'about:' || window.origin === 'null') {
    const fire = (form) => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    document.addEventListener('click', (e) => { const b = e.target.closest?.('button, input[type=submit]'); const f = b?.form; if (f && (b.type === 'submit' || (b.tagName === 'BUTTON' && !b.getAttribute('type')))) { e.preventDefault(); fire(f); } }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.form) { e.preventDefault(); fire(e.target.form); } }, true);
  }
  window.WebSocket = class { constructor() { setTimeout(() => this.onclose?.(), 0); } close() {} addEventListener() {} send() {} };
}
