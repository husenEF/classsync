// Written by scripts/sync-version.mjs from the version in package.json — edit
// that, not this line. The activate handler below deletes every cache whose
// name is not this one, so the name changing is what retires the previous
// shell; while it stayed the same across a release, an installed app went on
// serving the old build forever with nothing to report.
const CACHE_NAME = 'classsync-shell-v2.11.1';
const ASSETS_TO_CACHE = [
  './',
  'index.html',
  'manifest.json',
  'icon.svg',
  'icon-maskable.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];

// A sync link carries the student list in the page address. The shell is the
// same page without it, so that is what is fetched and used as the cache key:
// the address itself is never written to the cache.
const carriesSyncData = (url) => url.searchParams.has('sync') || url.hash !== '';

function withoutSyncData(request) {
  const url = new URL(request.url);
  if (request.mode !== 'navigate' || !carriesSyncData(url)) return request;
  return new Request(url.origin + url.pathname, { redirect: 'manual' });
}

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching App Shell');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Cleaning Old Cache');
            return caches.delete(cache);
          }
        })
      );
    }).then(() => caches.open(CACHE_NAME)).then((cache) => {
      // Earlier builds did cache the address of an opened sync link.
      return cache.keys().then((requests) => Promise.all(
        requests
          .filter((request) => carriesSyncData(new URL(request.url)))
          .map((request) => cache.delete(request))
      ));
    }).then(() => self.clients.claim())
  );
});

// Fetch Event (Stale-While-Revalidate with navigation fallback)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const request = withoutSyncData(event.request);

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Keep cache up to date in background
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, networkResponse);
              });
            }
          })
          .catch(() => {/* Ignore network errors during background updates */});
        
        return cachedResponse;
      }

      return fetch(request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }

        // Cache dynamically requests from same origin (e.g. JS/CSS bundles)
        if (new URL(request.url).origin === self.location.origin) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }

        return networkResponse;
      }).catch(() => {
        // Serve root package index if navigation fails
        if (event.request.mode === 'navigate') {
          return caches.match('./').then(res => res || caches.match('index.html'));
        }
      });
    })
  );
});
