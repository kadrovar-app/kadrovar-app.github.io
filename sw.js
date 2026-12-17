// KadroVar -> İlankuşu önbellek temizleyici ve yönlendirici Service Worker
self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return caches.delete(k); }));
    }).then(function () {
      return self.clients.claim();
    }).then(function () {
      return self.clients.matchAll({ type: 'window' });
    }).then(function (clients) {
      clients.forEach(function (c) {
        if (c.navigate) c.navigate('https://ilankusu.github.io/').catch(function () {});
      });
    })
  );
});

self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin === self.location.origin) {
    if (e.request.mode === 'navigate') {
      e.respondWith(Response.redirect('https://ilankusu.github.io' + u.pathname + u.search + u.hash, 302));
      return;
    }
    if (u.pathname.indexOf('/data/') !== -1) {
      e.respondWith(fetch('https://ilankusu.github.io' + u.pathname));
      return;
    }
  }
});
