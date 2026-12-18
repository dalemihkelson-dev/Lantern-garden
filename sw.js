/* Lantern Garden service worker: offline cache. Bump CACHE_VERSION in any release that changes a cached file. */
const CACHE_VERSION = "v22";
const CACHE = "lantern-garden-" + CACHE_VERSION;
// Some static hosts serve explicit files only; do not require a response for the directory URL.
const FILES = ["./index.html", "./manifest.webmanifest", "./favicon.svg", "./art/night-garden.svg", "./art/victory-woodland-frame.svg",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png",
  "./icons/apple-touch-icon.png", "./icons/favicon-32.png"];

self.addEventListener("install", e => {
  // cache:"reload" skips the browser HTTP cache, so a new version never precaches the old bytes (found by Codex on #13).
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(url => new Request(url, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("lantern-garden-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* Cache-first, then refresh the cache from the network in the background. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (req.mode === "navigate" ? c.match("./index.html") : Response.error());
  }));
});
