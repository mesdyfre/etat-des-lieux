/* État des lieux — fonctionnement hors-ligne.
   L'app est servie depuis le cache du téléphone ; quand il y a du réseau, le cache est rafraîchi
   en arrière-plan et la nouvelle version s'affiche à l'ouverture suivante. */
const CACHE = "edl-v8";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const allowed = new Set(FILES.map(name=>new URL(name, self.location.href).href));

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^edl-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !allowed.has(req.url)) return;
  const net = fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || net));
  e.waitUntil(net.catch(() => {}));
});
