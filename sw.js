const PREFIX = 'science-master-offline-';
const CACHE = PREFIX + '3.1-27328353fe5b';
const url = p => new URL(p, self.registration.scope).href;
const CORE = ['./index.html','./style.css','./manifest.json'].map(url);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(u => new Request(u,{cache:'reload'})));
    try { await cache.add(new Request(url('./icon.png'),{cache:'reload'})); } catch (_) {}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const r = event.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  if (r.mode === 'navigate') {
    event.respondWith((async () => {
      const c = await caches.open(CACHE);
      return (await c.match(url('./index.html'))) || fetch(r);
    })());
  } else {
    event.respondWith((async () => {
      const c = await caches.open(CACHE);
      return (await c.match(r,{ignoreSearch:true})) || fetch(r);
    })());
  }
});
self.addEventListener('message', event => {
  if (event.data !== 'check-offline' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const results = await Promise.all(CORE.map(u => c.match(u)));
    event.ports[0].postMessage(results.every(Boolean) ? 'ready' : 'missing');
  })());
});
