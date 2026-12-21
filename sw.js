const CACHE = "cva-v2";
const SHELL = [
  "./", "./index.html", "./offline.html", "./manifest.json",
  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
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
  // Chỉ xử lý file cùng domain; Supabase, CDN... đi thẳng mạng
  if (url.origin !== self.location.origin) return;

  // Trang HTML: ưu tiên mạng (luôn mới), mất mạng thì dùng bản đã lưu
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("./index.html", copy));
          }
          return res;
        })
        .catch(() =>
          caches.match("./index.html").then((hit) => hit || caches.match("./offline.html"))
        )
    );
    return;
  }

  // File tĩnh khác: cache trước, không có thì tải mạng
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req))
  );
});
