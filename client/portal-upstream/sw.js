/* Yog Sakshi portal — offline shell. Always tries the network first so updates show up straight away. */
const CACHE = 'ys-portal-v7';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'assistant.js', 'config.js', 'logo.svg', 'logo-white.svg',
  'lotus-white.svg', 'manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png',
  'jakarta-400.woff2', 'jakarta-500.woff2', 'jakarta-600.woff2', 'jakarta-700.woff2', 'fraunces.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // API calls and fonts go straight to the network
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
