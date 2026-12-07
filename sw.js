/* 유럽 여행 안내 - 데이터가 없어도 열리게 하는 서비스 워커
   · 페이지는 '네트워크 먼저, 실패하면 저장본' → 내용이 바뀌면 바로 반영된다
   · 아이콘·설정파일은 저장본 먼저 (거의 안 바뀜)
   · 날씨 API 는 건드리지 않는다 (버튼 누를 때만 나감) */
const CACHE = "euro-trip-v5";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 바깥 요청은 그대로

  // 아이콘·설정파일: 저장본 먼저
  if (/\.(png|jpg|svg|webmanifest|json|ico)$/i.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // 페이지: 네트워크 먼저, 안 되면 저장본
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || caches.match("./index.html"))
      )
  );
});
