// Offline-Cache: immer zuerst die neueste Version laden, ohne Netz aus dem Cache
const CACHE = 'zielkurs-v55';
const FILES = ['./', 'index.html', 'styles.css?v=55', 'app.js?v=55', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'img/mallorca.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 'zielkurs-state' hält die Erinnerungs-Einstellung und bleibt erhalten
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'zielkurs-state').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    try {
      const r = await fetch(req, { cache: 'no-cache' });
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      return (await c.match(req, { ignoreSearch: true })) || Response.error();
    }
  }));
});

/* ---------- Abend-Erinnerung ---------- */
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// Periodic Sync (installierte App auf Android): ab der eingestellten Uhrzeit einmal pro Tag erinnern
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'zk-endday') return;
  e.waitUntil((async () => {
    const c = await caches.open('zielkurs-state'), r = await c.match('zk-reminder.json');
    if (!r) return;
    const info = await r.json(), t = todayStr();
    if (!info.on || info.closed === t || info.notified === t) return;
    const [hh, mm] = (info.time || '22:00').split(':').map(Number), now = new Date();
    if (now.getHours() * 60 + now.getMinutes() < hh * 60 + mm) return;
    await self.registration.showNotification('🌙 Beende deinen Tag', { body: 'Schritte, Wasser & Co. final eintragen und abschließen.', tag: 'endday', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: './#abschluss' } });
    await c.put('zk-reminder.json', new Response(JSON.stringify({ ...info, notified: t }), { headers: { 'Content-Type': 'application/json' } }));
  })());
});
// Antippen der Benachrichtigung: App öffnen (oder nach vorne holen) und den Abschluss zeigen
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = all[0];
    if (w) { await w.focus(); w.postMessage('abschluss'); return; }
    await self.clients.openWindow(e.notification.data?.url || './#abschluss');
  })());
});
