// 極簡 SW：資料走網路優先，殼走快取備援
const CACHE = 'snowtrip-v1';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // 資料與第三方 API：網路優先，不落快取資料檔以外的東西
  const isData = url.pathname.endsWith('data.enc.json');
  const isCross = url.origin !== self.location.origin;
  if (isData || isCross) {
    e.respondWith(
      fetch(e.request).catch(() => caches.match(e.request))
    );
    if (isData) {
      e.waitUntil(
        fetch(e.request.clone()).then((r) => {
          if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r.clone()));
        }).catch(() => {})
      );
    }
    return;
  }
  // 殼：網路優先、失敗用快取（避免舊版黏住）
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request).then((m) => m || caches.match('./index.html')))
  );
});
