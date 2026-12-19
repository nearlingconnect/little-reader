// Offline support: cache the app files, serve them cache-first, refresh in the background.
importScripts('./precache.js'); // self.ASSETS: voice clips and book pictures
const VERSION = 'little-reader-v8';
const FILES = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './src/app.js', './src/ui.js', './src/db.js', './src/media.js', './src/backup.js', './src/context.js',
  './src/phonics.js', './src/stories.js', './src/scheduler.js', './src/placement.js', './src/maths.js', './src/wordplay.js', './src/art.js',
  './src/print.css', './src/voice.js', './src/voicekeys.js', './src/books.js', './src/practice.js', './src/games/books.js', './src/games/practice.js', './src/games/session.js', './src/games/placement.js', './src/tv/data.js', './src/tv/screens.js', './src/parent/parent.js', './src/parent/printables.js',
  './precache.js', './assets/fonts/andika-400.woff2', './assets/fonts/andika-700.woff2', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  // The app files must all cache; the voice clips and pictures are cached one by one so a single miss can't fail the install.
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    await c.addAll(FILES);
    const assets = self.ASSETS ?? [];
    for (let i = 0; i < assets.length; i += 20) {
      await Promise.all(assets.slice(i, i + 20).map((a) => c.add(a).catch(() => {})));
    }
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    // Audio asks for byte ranges, and a partial (206) answer can't be cached, so cache the whole file instead.
    const ranged = e.request.headers.has('range');
    const network = fetch(ranged ? e.request.url : e.request).then((res) => {
      if (res.status === 200) cache.put(e.request.url, res.clone()).catch(() => {});
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
