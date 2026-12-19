// ذاكِر — بيخلّي التطبيق يشتغل من غير نت
const CACHE = "zaker-v32";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./me.jpg", "./fonts/readex-ar.woff2", "./fonts/readex-lat.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // الصفحة: نجيب الجديد لو النت كويس، ولو اتأخر أكتر من 3 ثواني أو مفيش نت نفتح من الكاش
  if (e.request.mode === "navigate") {
    const net = fetch(e.request).then(r => {
      if (r.ok && r.type === "basic") { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put("./index.html", c))); }
      return r;
    });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(res => {
      let done = false;
      const fromCache = () => caches.match("./index.html").then(c => { if (c && !done) { done = true; res(c); } return c; });
      const t = setTimeout(fromCache, 3000);
      net.then(r => { clearTimeout(t); if (done) return; if (r.ok) { done = true; res(r); } else fromCache().then(c => { if (!c && !done) { done = true; res(r); } }); })
        .catch(() => { clearTimeout(t); fromCache().then(c => { if (!done) { done = true; res(c || Response.error()); } }); });
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

// ---------- الإشعارات ----------
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "ذاكِر", { body: d.body || "", tag: d.tag || "zaker", renotify: true, icon: "./icon-192.png", badge: "./icon-192.png", vibrate: [300, 150, 300], dir: "rtl", lang: "ar" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./");
  }));
});
