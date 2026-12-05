// 개인예산제 앱: 앱 껍데기(아이콘·첫 화면)만 저장해 두고, 업무 데이터는 저장하지 않습니다.
var CACHE = 'pb-shell-v3';
var SHELL = ['./', 'index.html', 'offline.html', 'web/app.js?v=1', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin || e.request.method !== 'GET') return; // 구글 쪽 요청은 건드리지 않음
  // 화면 이동: 늘 새로 받고, 인터넷이 끊겼으면 옛 화면 대신 '연결 확인' 화면을 보여 줌
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(function () {
      // 어느 화면 주소에서 보여도 그림이 깨지지 않게 기준 주소(base)를 넣어 돌려줌
      return caches.match('offline.html').then(function (r) { return r.text(); }).then(function (t) {
        t = t.replace('<head>', '<head><base href="' + self.registration.scope + '">');
        return new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      });
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request); }));
});
