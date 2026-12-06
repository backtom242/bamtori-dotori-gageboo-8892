// 밤토리&도토리's 가계부 서비스 워커
// 인터넷이 되면 항상 깃허브의 최신 파일을 먼저 받아 오고(새 버전 바로 반영),
// 인터넷이 안 될 때만 저장해 둔 파일로 열어요(오프라인 사용).
const CACHE = 'gagyebu-v3';

self.addEventListener('install', event => {
  self.skipWaiting(); // 새 서비스 워커를 기다리지 않고 바로 적용
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(['./', './index.html', './manifest.webmanifest']))
      .catch(() => {})
  );
});

self.addEventListener('activate', event => {
  // 예전 버전이 저장해 둔 파일은 모두 지움
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./')))
  );
});
