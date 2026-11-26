// Network-only service worker: no application or private data caches.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => new Response('<!doctype html><html><meta name="viewport" content="width=device-width, initial-scale=1"><title>SSM Offline</title><body style="background:#171b1f;color:white;font:18px system-ui;padding:24px"><h1>SSM #52</h1><p>You are offline. Build HQ requires a connection.</p><button onclick="location.reload()">Retry</button></body></html>', {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
