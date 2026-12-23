// MCS Suivi : copie de l'appli sur le téléphone (29/11/2026), pour l'ouvrir même sans réseau.
// Page : copie d'abord (23/12/2026 : ouverture immédiate) ; réseau si l'adresse porte ?b= (nouvelle version vue dans version.txt) ou
// si l'on actualise. Fichiers fixes : copie d'abord.
// Polices : copie, rafraîchie en arrière-plan. Firebase (mesures, rapports) : jamais mis en copie ici.
const V = "mcs-20261223195953";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "pdfjs/pdf.min.js", "pdfjs/pdf.worker.min.js"];
const FONTS = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Condensed:wght@400;500;600;700&display=swap";
// Polices mises en copie dès l'installation (sinon, hors ligne, l'appli s'affiche dans la police du téléphone)
async function cacheFonts(c){
  try {
    const css = await fetch(FONTS); if (!css.ok) return; await c.put(FONTS, css.clone());
    const urls = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(u => fetch(u).then(r => r.ok && c.put(u, r)).catch(() => {})));
  } catch(e){}
}
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.all([c.addAll(CORE.map(u => new Request(u, { cache: "reload" }))).catch(() => {}), cacheFonts(c)]))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  const fonts = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (u.origin !== self.location.origin && !fonts) return;
  if (/version\.txt$/.test(u.pathname)) return;   // n° de version en ligne : jamais de copie
  const page = r.mode === "navigate" || (u.origin === self.location.origin && /(\/|index\.html)$/.test(u.pathname));
  if (page) {
    const net = () => fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(k => k.put("index.html", c)); } return res; });
    if (/[?&](b|check)=/.test(u.search) || r.cache === "reload" || r.cache === "no-cache" || r.cache === "no-store") e.respondWith(net().catch(() => caches.match("index.html")));
    else e.respondWith(caches.match("index.html").then(hit => hit || net()));
    return;
  }
  if (fonts) {
    e.respondWith(caches.open(V).then(k => k.match(r, { ignoreVary: true }).then(hit => { const net = fetch(r).then(res => { k.put(r, res.clone()); return res; }).catch(() => hit); return hit || net; })));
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
