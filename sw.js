// Offline support: cache the app files, serve them cache-first, refresh in the background.
const VERSION = 'little-reader-v1';
const FILES = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './src/app.js', './src/ui.js', './src/db.js', './src/media.js', './src/backup.js', './src/context.js',
  './src/phonics.js', './src/stories.js', './src/scheduler.js', './src/placement.js', './src/maths.js', './src/wordplay.js', './src/art.js',
  './src/print.css', './src/games/session.js', './src/games/placement.js', './src/parent/parent.js', './src/parent/printables.js',
  './assets/fonts/andika-400.woff2', './assets/fonts/andika-700.woff2', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then((res) => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
