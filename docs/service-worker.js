const CACHE_NAME = 'mt-xanh-pwa-v14';
const STATIC_ASSETS = [
  './',
  './index.html',
  './login.html',
  './ai-phan-tich.html',
  './chuyen-muc.html',
  './phap-luat.html',
  './manifest.json',
  './css/style.css',
  './images/logonienluan.jpg',
  './images/app-icon-180.png',
  './images/app-icon-192.png',
  './images/app-icon-512.png',
  './js/data.js',
  './js/api.js',
  './js/backend-config.js',
  './js/map.js',
  './js/chart.js',
  './js/app.js',
  './js/media-manager.js',
  './js/role-portal.js',
  './js/category-page.js',
  './js/law-data.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(STATIC_ASSETS.map(asset => new URL(asset, self.registration.scope).href))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((key) => key.startsWith('mt-xanh-pwa-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== 'GET'
    || requestUrl.pathname.includes('/api/')
    || (requestUrl.origin !== self.location.origin && !event.request.destination)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});