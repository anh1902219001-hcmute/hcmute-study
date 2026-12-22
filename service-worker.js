// Gỡ service worker cũ của UTE Legal Quest và xóa bản lưu của nó
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('ulq-')).map(k => caches.delete(k)));
  await self.registration.unregister();
  const tabs = await self.clients.matchAll({ type: 'window' });
  tabs.forEach(t => t.navigate(t.url));
})()));
