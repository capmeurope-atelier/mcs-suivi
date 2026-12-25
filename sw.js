// MCS Suivi : copie de l'appli sur le téléphone (29/11/2026), pour l'ouvrir même sans réseau.
// Page : copie d'abord (23/12/2026 : ouverture immédiate) ; réseau si l'adresse porte ?b= (nouvelle version vue dans version.txt) ou
// si l'on actualise. Fichiers fixes : copie d'abord.
// Copie incomplète (réseau faible) : version refusée, la précédente reste en service avec sa copie ; nouvel essai à l'ouverture suivante. Firebase (mesures, rapports) : jamais mis en copie ici.
// Copie légère (25/12/2026) : à froid, l'iPhone relit toute la copie avant de rendre la page (écran blanc). Le lecteur de PDF (1,4 Mo sur
// 1,75) n'y est plus : il ne sert qu'aux rapports, qui demandent déjà le réseau ; le navigateur le garde de son côté.
const V = "mcs-20261225103212";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  ...[400, 500, 600, 700].map(w => "polices/plex-latin-" + w + ".woff2")];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (/\/pdfjs\//.test(u.pathname)) return;
  if (/version\.txt$/.test(u.pathname)) return;   // n° de version en ligne : jamais de copie
  const page = r.mode === "navigate" || (u.origin === self.location.origin && /(\/|index\.html)$/.test(u.pathname));
  if (page) {
    const net = () => fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(k => k.put("index.html", c)); } return res; });
    if (/[?&](b|check)=/.test(u.search) || r.cache === "reload" || r.cache === "no-cache" || r.cache === "no-store") e.respondWith(net().catch(() => caches.match("index.html")));
    else e.respondWith(caches.match("index.html").then(hit => hit || net()));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(k => k.put(r, c)); } return res; })));
});

// Notifications (29/11/2026) : envoyées par MCS Studio, affichées par le téléphone ; un appui ouvre l'appli sur la machine
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch(err){ d = { title: "MCS Suivi", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "MCS Suivi", {
    body: d.body || "", tag: d.tag || undefined, icon: "icon-192.png", badge: "icon-192.png", data: { key: d.key || null }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const key = e.notification.data && e.notification.data.key;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const c = list.find(w => w.url.includes(self.registration.scope)) || list[0];
    if (c) { if (key) c.postMessage({ open: key }); return c.focus(); }
    return self.clients.openWindow("./" + (key ? "?m=" + encodeURIComponent(key) : ""));
  }));
});
