const CACHE_NAME = 'vikas-sales-v27-iphone-hub';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/about.html',
  '/brands.html',
  '/contact.html',
  '/products.html',
  '/corporate.css',
  '/industrial-premium.css',
  '/corporate.js',
  '/manifest.json',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/product-images.css',
  '/product-images.js',
  '/motion.css',
  '/catalog-apollo.css',
  '/product.html', '/iphone-hub.css',
  '/brand-page.js',
  '/brand-apollo.html',
  '/brand-drf.html',
  '/brand-runwell.html',
  '/brand-goodyear.html',
  '/brand-kelly.html',
  '/brand-bedrock.html',
  '/brand-arl.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
