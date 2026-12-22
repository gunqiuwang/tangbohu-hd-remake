// Lightweight PWA Service Worker for 《江南才子唐伯虎》 HD Remake
// Network-first for HTML/JSON so updates arrive immediately; Cache-first for heavy HD art, fonts & audio for instant reloads.
const CACHE_NAME = 'tangbohu-hd-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        './',
        './manifest.webmanifest',
        './assets/hd/loading_bg.jpg',
        './assets/fonts/MaShanZheng.woff2?v=sc1',
        './assets/fonts/NotoSerifSC-SemiBold.woff2?v=sc1',
      ]).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept Range requests for video streaming (keep MP4 seeking smooth on iOS/Android)
  if (req.headers.has('range') || url.pathname.endsWith('.mp4')) return;

  // Network-first for HTML navigation & JS/JSON data so updates always take effect immediately
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for immutable art, fonts, UI icons & audio
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
