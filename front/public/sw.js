const CACHE_NAME = 'reler-pwa-v1';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/REler-simbolo.svg',
  '/REler.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function shouldBypassCache(requestUrl, request) {
  if (request.method !== 'GET') return true;
  if (requestUrl.origin !== self.location.origin) return true;

  const apiPrefixes = ['/auth', '/books', '/swaps', '/admin', '/health', '/__/'];
  if (apiPrefixes.some((prefix) => requestUrl.pathname.startsWith(prefix))) {
    return true;
  }

  if (request.headers.get('Authorization')) return true;

  return false;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (shouldBypassCache(url, event.request)) {
    return;
  }

  // Estratégia network-first para navegação e assets estáticos do mesmo domínio
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, responseClone))
            .catch(() => {});
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const fallback = await caches.match('/index.html');
          if (fallback) return fallback;
        }
        throw new Error('Offline e sem recurso em cache.');
      })
  );
});
