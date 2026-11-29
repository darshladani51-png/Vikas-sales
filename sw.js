const CACHE_NAME = 'vikas-sales-v9-product-images';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/product-images.css',
  '/product-images.js'
];

async function addProductImageAssets(response) {
  if (!response || !response.ok || !response.headers.get('content-type')?.includes('text/html')) return response;

  const html = await response.clone().text();
  if (html.includes('/product-images.js')) return response;

  const updatedHtml = html
    .replace('</head>', '  <link rel="stylesheet" href="/product-images.css">\n</head>')
    .replace('</body>', '  <script src="/product-images.js" defer></script>\n</body>');
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  return new Response(updatedHtml, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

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
        .then(async (networkResponse) => {
          const response = event.request.mode === 'navigate'
            ? await addProductImageAssets(networkResponse)
            : networkResponse;
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
