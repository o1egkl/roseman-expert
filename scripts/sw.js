const prefix = "roseman-" + self.registration.scope + "-";
const name = prefix + "__VERSION__";
const root = self.registration.scope;
const assets = [
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "Roseman-Web.html",
].map((x) => root + x);
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(
        assets.map((x) => new Request(x, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      await Promise.all(
        (await caches.keys())
          .filter((x) => x.startsWith(prefix) && x !== name)
          .map((x) => caches.delete(x)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  u.search = "";
  u.hash = "";
  const url = u.href === root ? assets[0] : u.href;
  if (!assets.includes(url)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(name);
      try {
        const response = await fetch(e.request, { cache: "no-cache" });
        if (
          response.ok &&
          !response.redirected &&
          (response.url.split("?")[0] === url || u.href === root)
        ) {
          await cache.put(url, response.clone()).catch(() => {});
          return response;
        }
        return (await cache.match(url)) || response;
      } catch {
        return (await cache.match(url)) || Response.error();
      }
    })(),
  );
});
