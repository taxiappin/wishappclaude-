/* Wishapp service worker: shows push notifications and focuses/open the right page on click. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data?.json() ?? {}; } catch { /* ignore malformed */ }
  event.waitUntil(self.registration.showNotification(d.title || 'Wishapp', {
    body: d.body || '', tag: d.tag, data: { link: d.link || '/' }, icon: '/favicon.svg', badge: '/favicon.svg',
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.link || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = all.find((c) => new URL(c.url).origin === self.location.origin);
    if (open) { await open.focus(); return open.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
