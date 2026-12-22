/* Mes Heures — service worker (fonctionne hors connexion) */
const CACHE = 'mes-heures-v4';
const ASSETS = ['./', './index.html', './styles.css', './logic.js', './export.js', './app.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon.svg'];
self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(caches.match(req, { ignoreSearch: true }).then(function (cached) {
    const network = fetch(req).then(function (resp) {
      if (resp && resp.ok) { const copy = resp.clone(); caches.open(CACHE).then(function (cache) { cache.put(req, copy); }); }
      return resp;
    }).catch(function () { return cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined); });
    return cached || network;
  }));
});
