// Coarena service worker — offline app shell. API traffic is never cached.
const CACHE = "coarena-v1";
const SHELL = [
  "/coarena-ai/",
  "/coarena-ai/index.html",
  "/coarena-ai/manifest.webmanifest",
  "/coarena-ai/icon-192.png",
  "/coarena-ai/icon-512.png",
  "/coarena-ai/icon-maskable-192.png",
  "/coarena-ai/icon-maskable-512.png",
  "/coarena-ai/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  // Cache each shell asset independently so a single 404 can never break install.
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(
        SHELL.map((url) =>
          fetch(url, { cache: "reload" })
            .then((res) => (res.ok ? c.put(url, res) : undefined))
            .catch(() => undefined),
        ),
      ),
    ).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // model APIs, screenshots, fonts
  if (["/coarena-ai/health", "/coarena-ai/proxy"].includes(url.pathname) || url.pathname.startsWith("/coarena-ai/browser/")) return;

  if (req.mode === "navigate") {
    // Network-first so a new deploy is picked up immediately; offline → cached shell.
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("/coarena-ai/index.html", copy));
          return res;
        })
        .catch(() => caches.match("/coarena-ai/index.html")),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow("/coarena-ai/"))));
});
