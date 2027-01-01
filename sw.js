const PREFIX = 'video-player-v2-';
const CACHE = 'video-player-v2-00000000-000000'; // CIが置換: index.html の build と同一
const BASE = self.registration.scope;
const PAGE = BASE + 'index.html';
const ASSETS = [BASE, PAGE, BASE + 'manifest.json', BASE + 'icon-192.png', BASE + 'icon-512.png'];

self.addEventListener('install', e => {
  // cache:'reload' で GitHub Pages の10分キャッシュを通さず、必ず新しいものを保存する
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  // 同じ github.io にある他のアプリのキャッシュは消さない
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  if (req.mode === 'navigate') {
    // 画面はネット優先。オフラインのときだけ保存済みを使う
    e.respondWith(fetch(req, { cache: 'no-store' }).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(PAGE, copy))); }
      return res;
    }).catch(() => caches.match(PAGE)));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
