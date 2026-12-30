const CACHE_NAME = 'chesscoach-__BUILD_VERSION__';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './chess-engine.js',
  './engine-worker.js',
  './stockfish-client.js',
  './stockfish-19-lite-single.js',
  './coach-brain.js',
  './puzzles.js',
  './openings.js',
  './endgames.js',
  './voice-coach.js',
  './live-voice.js',
  './app.js',
  './icon.svg',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== 'chesscoach-wasm-v19').map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for large immutable Stockfish WASM binary so it downloads only once
  if (url.pathname.endsWith('.wasm')) {
    event.respondWith(
      caches.open('chesscoach-wasm-v19').then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }))
      )
    );
    return;
  }

  // Network-first for version metadata & HTML so zero-tap updates arrive immediately
  if (url.pathname.endsWith('version.json') || req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // Network-first for JS/CSS while online so fresh code syncs instantly, offline fallback to cache
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
