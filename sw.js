// Start sofort aus dem Cache, auch ohne oder mit schlechtem Netz. Eine neue Version wird im Hintergrund komplett geladen
// (neue Nummer in CACHE) und übernimmt erst, wenn alle Dateien da sind.
const CACHE = 'zielkurs-v123';
const FILES = ['./', 'index.html', 'styles.css?v=123', 'app.js?v=123', 'ph.js?v=123', 'manifest.webmanifest', 'icons/fokus2-192.png', 'icons/fokus2-512.png', 'icons/fokus2-maske-192.png', 'icons/fokus2-maske-512.png', 'icons/fokus2-apple.png', 'img/mallorca.webp', 'fonts/geist-latin-wght-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2'];

const VER = CACHE.split('-v')[1];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const got = await Promise.all(FILES.map(async f => {
      const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f);
      // Liefert der Server noch eine alte Datei aus, die Installation abbrechen – der nächste Start versucht es wieder
      const mark = f === './' || f === 'index.html' ? `app.js?v=${VER}` : f.startsWith('app.js') ? `APP_BUILD = ${VER};` : '';
      if (mark && !(await r.clone().text()).includes(mark)) throw new Error('alter Stand: ' + f);
      return [f, r];
    }));
    const c = await caches.open(CACHE); await Promise.all(got.map(([f, r]) => c.put(f, r)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  // 'zielkurs-state' hält die Erinnerungs-Einstellung und bleibt erhalten
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'zielkurs-state').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const nav = req.mode === 'navigate', dev = location.hostname === 'localhost'; // Vorschau am PC: immer frisch
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = () => nav ? c.match('index.html') : c.match(req);
    if (!dev) { const h = await hit(); if (h) return h; }
    try { return await fetch(req, { cache: 'no-cache' }); }
    catch (err) { return (await hit()) || (await c.match(req, { ignoreSearch: true })) || Response.error(); }
  })());
});

/* ---------- Abend-Erinnerung ---------- */
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// Periodic Sync (installierte App auf Android): abends „Beende deinen Tag“, morgens „Gestern abschließen“,
// ab der Sperrzeit „Gestern ist verfallen“ – jeweils einmal pro Tag und nur, solange der Tag offen ist
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hmin = v => { const [a, b] = String(v).split(':').map(Number); return a * 60 + (b || 0); };
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'zk-endday') return;
  e.waitUntil((async () => {
    const c = await caches.open('zielkurs-state'), r = await c.match('zk-reminder.json');
    if (!r) return;
    const info = await r.json(), now = new Date(), t = ymd(now), yd = new Date(now); yd.setDate(yd.getDate() - 1);
    const y = ymd(yd), mins = now.getHours() * 60 + now.getMinutes(), until = info.lock ? hmin(info.lock) : (info.until ?? 10) * 60, lockTxt = info.lock || `${until / 60}:00`;
    if (!info.on) return;
    const sent = info.sent || {}, open = d => !(info.closedDays || []).includes(d) && info.start && info.start <= d;
    const list = [
      { k: 'eve', from: hmin(info.time || '22:00'), to: 24 * 60, d: t, title: '🌙 Beende deinen Tag', body: 'Schritte, Wasser & Co. eintragen und abschließen.', url: './#abschluss', tag: 'endday' },
      { k: 'morn', from: hmin(info.morning || '06:00'), to: until, d: y, title: '🌅 Gestern abschließen', body: `Bis ${lockTxt} Uhr kannst du Wasser und Schritte von gestern nachtragen und den Tag abschließen.`, url: './#abschluss', tag: 'endday' },
      { k: 'lapse', from: until, to: until + 4 * 60, d: y, title: '🔒 Gestern ist verfallen', body: 'Gestern wurde nicht abgeschlossen. Die Eingaben bleiben so und lassen sich nicht mehr ändern.', url: './', tag: 'lapse' },
    ];
    let changed = false;
    for (const n of list) {
      if (mins < n.from || mins >= n.to || sent[n.k] === t || !open(n.d)) continue;
      await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: 'icons/fokus2-192.png', badge: 'icons/fokus2-192.png', data: { url: n.url } });
      sent[n.k] = t; changed = true;
    }
    if (changed) await c.put('zk-reminder.json', new Response(JSON.stringify({ ...info, sent }), { headers: { 'Content-Type': 'application/json' } }));
  })());
});
// Antippen der Benachrichtigung: App öffnen (oder nach vorne holen) und den Abschluss zeigen
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = all[0];
    if (w) { await w.focus(); w.postMessage((e.notification.data?.url || '').includes('abschluss') ? 'abschluss' : 'open'); return; }
    await self.clients.openWindow(e.notification.data?.url || './#abschluss');
  })());
});
