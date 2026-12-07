// Street Trainer service worker: lets the installed app open offline.
// Always asks the network first, so a new version is live as soon as it's deployed;
// the saved copy is only used when there's no connection (or it's very slow).
const CACHE = "street-trainer-v1";
const CORE = ["./", "config.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  // only this site's own files; accounts and history (Supabase) always go straight to the network
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const nav = req.mode === "navigate";
  // one saved copy of the page, whatever the address bar's ?query was
  const key = nav ? new URL("./", self.registration.scope).href : url.origin + url.pathname;
  let saving = Promise.resolve();
  const net = fetch(url.origin + url.pathname + url.search, {cache: "no-cache", credentials: "same-origin"}).then(r => {
    if (r.ok && r.type === "basic") { const copy = r.clone(); saving = caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); }
    return r;
  });
  e.waitUntil(net.then(() => saving, () => {}));   // let the fresh copy finish saving
  e.respondWith(caches.match(key, {cacheName: CACHE}).then(saved => {
    if (!saved) return net;
    // slow or no connection: use the saved copy (the fresh one still downloads and is saved for next time)
    return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), nav ? 8000 : 5000))]);
  }));
});
