/**
 * Service Worker — Lịch Vạn Niên Việt Nam (2026–2050)
 * Chiến lược: Pre-cache tài nguyên nội bộ + Cache-First kèm cập nhật nền (Stale-While-Revalidate)
 * Dùng đường dẫn tương đối './' để tương thích cả localhost lẫn GitHub Pages subpath (/lichvannien/).
 */
'use strict';

var CACHE_NAME = 'lich-van-nien-vn-v10';
var CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './styles.css?v=9',
  './lunar-engine.js',
  './extra-data.js',
  './app.js',
  './extras.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  // Chỉ cache request cùng origin; tài nguyên ngoài (Google Fonts) thất bại thì bỏ qua êm ái khi offline
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req).catch(function () {
        return new Response('', { status: 503, statusText: 'Offline' });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      var networkFetch = fetch(req)
        .then(function (response) {
          if (response && response.status === 200 && response.type === 'basic') {
            var clone = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, clone);
            });
          }
          return response;
        })
        .catch(function () {
          return cached || caches.match('./index.html');
        });

      return cached || networkFetch;
    })
  );
});
