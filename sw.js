// Trasferte Hwasong: funzionamento offline.
// Pagina: prima la rete (così gli aggiornamenti arrivano subito), poi la copia salvata.
// Icone, font e lettore ricevute: prima la copia salvata.
const VERSIONE = "trasferte-v3";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSIONE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then(r => { const copia = r.clone(); caches.open(VERSIONE).then(c => c.put("./index.html", copia)); return r; })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  const esterno = /(^|\.)(jsdelivr\.net|googleapis\.com|gstatic\.com)$/.test(url.hostname);
  if (url.origin === location.origin || esterno) {
    e.respondWith(
      caches.match(req).then(salvata => salvata || fetch(req).then(r => {
        if (r.ok || r.type === "opaque") { const copia = r.clone(); caches.open(VERSIONE).then(c => c.put(req, copia)); }
        return r;
      }))
    );
  }
});
