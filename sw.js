// Service worker for 雅思口语 PWA
// Cache-first strategy for offline use.
const CACHE_NAME = 'ielts-speaking-v1';
const FILES_TO_CACHE = [
  './',
  './index.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache the shell. Errors here shouldn't block install.
      return cache.addAll(FILES_TO_CACHE).catch((err) => {
        console.warn('Pre-cache partial failure:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Only handle GET; let everything else pass through.
  if (req.method !== 'GET') return;

  // Skip cross-origin (e.g. Google Fonts) — let them fail gracefully offline.
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        // Refresh in background.
        fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
        }).catch(() => {});
        return cached;
      }
      // Not cached: fetch and cache.
      return fetch(req).then((res) => {
        if (!res || res.status !== 200 || res.type === 'opaque') return res;
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        return res;
      }).catch(() => {
        // Offline fallback: try root.
        return caches.match('./') || caches.match('./index.html');
      });
    })
  );
});
