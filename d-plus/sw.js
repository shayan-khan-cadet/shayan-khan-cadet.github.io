// D Plus Salon app shell: pages cached for instant open, API always live.
var CACHE = 'dplus-v5';
var SHELL = ['/d-plus/admin/', '/d-plus/staff/',
             '/d-plus/icon-admin-192.png', '/d-plus/icon-staff-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (url.hostname.indexOf('workers.dev') >= 0) return; // API: always network
  var isPage = e.request.mode === 'navigate' ||
    url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  e.respondWith(
    fetch(e.request, isPage ? { cache: 'no-store' } : undefined).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request); })
  );
});

self.addEventListener('push', function (e) {
  e.waitUntil((async function () {
    var title = 'D Plus Beauty Saloon';
    var body = 'Nayi khabar hai — app khol kar dekhein.';
    var url = '/d-plus/admin/';
    try {
      var sub = await self.registration.pushManager.getSubscription();
      if (sub) {
        var r = await fetch('https://dplus-vip.reshape404.workers.dev/api/push-message?endpoint=' +
          encodeURIComponent(sub.endpoint));
        var m = await r.json();
        if (m.ok) { title = m.title; body = m.body; url = m.url; }
      }
    } catch (err) {}
    await self.registration.showNotification(title, {
      body: body,
      icon: '/d-plus/icon-admin-192.png',
      badge: '/d-plus/icon-admin-192.png',
      vibrate: [250, 90, 250, 90, 400],
      requireInteraction: true,
      renotify: true,
      tag: 'dplus-alert',
      data: { url: url }
    });
  })());
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/d-plus/admin/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf('/d-plus/') >= 0 && 'focus' in list[i]) {
        list[i].navigate(url);
        return list[i].focus();
      }
    }
    return clients.openWindow(url);
  }));
});
