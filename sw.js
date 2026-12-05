// 밤토리&도토리's 가계부 서비스 워커
// 앱을 켜면 폰에 저장해 둔 화면을 바로 띄우고(흰 화면 없이 빠르게 열림),
// 그동안 뒤에서 깃허브의 최신 파일을 받아 저장해 둠 → 새 버전은 다음에 앱을 열 때 적용됨.
// 저장해 둔 파일이 없거나(처음 설치) 인터넷이 안 되면 그때그때 알맞게 처리해요.
const CACHE = 'gagyebu-v4';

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
  const isPage = req.mode === 'navigate';

  // 뒤에서 최신 파일 받아 저장하기
  const update = fetch(req, { cache: 'no-cache' })
    .then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(isPage ? './' : req, copy)).catch(() => {});
      }
      return res;
    });

  event.respondWith(
    caches.match(isPage ? './' : req, { ignoreSearch: isPage })
      .then(hit => {
        if (hit) {
          event.waitUntil(update.catch(() => {})); // 저장본을 바로 보여 주고, 최신 파일은 뒤에서 받음
          return hit;
        }
        // 저장본이 없으면(처음 실행) 인터넷에서 받아 옴
        return update.catch(() => caches.match('./'));
      })
  );
});
