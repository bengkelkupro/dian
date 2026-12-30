/**
 * sw.js — Service Worker BengkelKu Pro
 * Aset statis cache-first + segarkan latar; API GAS TIDAK PERNAH di-cache SW (gas-scale-turbo2 §4.7).
 */
var SW_CACHE = 'bengkelku-pro-v1.0.0';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css?v=1.0.0',
  './css/modules.css?v=1.0.0',
  './js/config.js?v=1.0.0',
  './js/ikon.js?v=1.0.0',
  './js/turbo.js?v=1.0.0',
  './js/charts.js?v=1.0.0',
  './js/struk-engine.js?v=1.0.0',
  './js/struk-printer.js?v=1.0.0',
  './js/struk-ui.js?v=1.0.0',
  './js/views-publik.js?v=1.0.0',
  './js/views-bengkel.js?v=1.0.0',
  './js/views-notif-crm.js?v=1.0.0',
  './js/app.js?v=1.0.0'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SW_CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== SW_CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  var url = req.url || '';
  /* API Google Apps Script & request POST tidak pernah disentuh Service Worker */
  if (req.method !== 'GET' || url.indexOf('script.google.com') !== -1 || url.indexOf('script.googleusercontent.com') !== -1) {
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(function () { return caches.match('./index.html'); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(SW_CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});
