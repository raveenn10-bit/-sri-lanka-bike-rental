// v2: pages and data always come from the network (the cache is only an offline fallback).
// v1 served /erp and public pages from the cache first, so staff kept seeing an old version after updates.
const CACHE_NAME = "slbr-pwa-v2";
const OFFLINE_ASSETS = ["/", "/bikes", "/booking", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png"];
const PRIVATE = /^\/(admin|erp|pos|customer|api)(\/|$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_ASSETS)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k !== CACHE_NAME);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Coming from the old worker: this staff page was loaded from the old cache, so load the current version once.
    if (old.includes("slbr-pwa-v1")) {
      const wins = await self.clients.matchAll({ type: "window" });
      wins.filter((c) => /^\/(admin|erp|pos)(\/|$)/.test(new URL(c.url).pathname)).forEach((c) => { c.navigate(c.url).catch(() => undefined); });
    }
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // never touch saves
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || PRIVATE.test(url.pathname)) return; // private pages and data: browser → server only
  const isStatic = /^\/(_next\/static|icons|images)\//.test(url.pathname);
  const save = (response) => {
    if (response && response.status === 200 && response.type === "basic") { const clone = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)); }
    return response;
  };
  event.respondWith(isStatic
    ? caches.match(request).then((cached) => cached || fetch(request).then(save))
    : fetch(request).then(save).catch(() => caches.match(request).then((cached) => cached || Response.error())));
});
