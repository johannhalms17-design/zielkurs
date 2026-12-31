'use strict';
/* =========================================================
   Fokus – Fitness- und Ziel-Tracker (offline, Daten lokal)
   ========================================================= */

/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => iso(new Date());
const dow = s => parse(s).getDay();
const weekStart = s => addDays(s, -((dow(s) + 6) % 7));
const nf = (x, d = 0) => (x == null || isNaN(x)) ? '–' : Number(x).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtD = (s, o = { weekday: 'short', day: '2-digit', month: '2-digit' }) => parse(s).toLocaleDateString('de-DE', o);
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const r1 = x => Math.round(x * 10) / 10;
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WD_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/* ---------- Standardwerte ---------- */
const KEY = 'zielkurs-v1';
const SEED_FOODS = [
  { id: 'f1', name: 'Skyr natur', kcal: 63, p: 11, f: 0.2, c: 4 },
  { id: 'f2', name: 'Magerquark', kcal: 67, p: 12, f: 0.3, c: 4 },
  { id: 'f3', name: 'Haferflocken', kcal: 370, p: 13.5, f: 7, c: 58.7 },
  { id: 'f4', name: 'Hähnchenbrust (roh)', kcal: 105, p: 23.5, f: 1, c: 0.5 },
  { id: 'f5', name: 'Reis (gekocht)', kcal: 130, p: 2.7, f: 0.3, c: 28 },
  { id: 'f6', name: 'Ei', kcal: 155, p: 13, f: 11, c: 1 },
  { id: 'f7', name: 'Whey Protein', kcal: 380, p: 78, f: 6, c: 6 },
  { id: 'f8', name: 'Banane', kcal: 93, p: 1.2, f: 0.2, c: 20 },
];
/* Johanns optimaler Tag (aus seiner Kalorien-App, 2.071 kcal · 210 g E · 57 g F · 163 g KH).
   kcal je Lebensmittel stammen exakt aus dem Screenshot, Makros je 100 g sind Richtwerte
   und so abgestimmt, dass die Summen der Mahlzeiten passen. */
const MY_FOODS = [
  { id: 'j01', name: 'Himbeeren (Lidl)', kcal: 43, p: 1.3, f: 0.3, c: 4.8 },
  { id: 'j02', name: 'Pflaume', kcal: 61, p: 0.6, f: 0.2, c: 14 },
  { id: 'j03', name: 'Backpulver (Belbake)', kcal: 80, p: 0, f: 0, c: 20 },
  { id: 'j04', name: 'Ei, gebacken (Middelgroot)', kcal: 143, p: 12.6, f: 10, c: 0.7 },
  { id: 'j05', name: 'Haferflocken (Crownfield)', kcal: 372, p: 13.5, f: 7, c: 58.7 },
  { id: 'j06', name: 'Banane', kcal: 89, p: 1.1, f: 0.3, c: 20 },
  { id: 'j07', name: 'Mandelmilch ungesüßt (Alpro)', kcal: 13, p: 0.4, f: 1.1, c: 0 },
  { id: 'j08', name: 'Whey Vanille (Sportyfeel)', kcal: 378, p: 75, f: 6, c: 6 },
  { id: 'j09', name: 'Kartoffeln festkochend', kcal: 76, p: 2, f: 0.1, c: 16 },
  { id: 'j10', name: 'Rinderhack light (Metzgerfrisch)', kcal: 117, p: 20, f: 5, c: 0 },
  { id: 'j11', name: 'Paprika', kcal: 20, p: 1, f: 0.3, c: 3.6 },
  { id: 'j12', name: 'Passata (Baresa)', kcal: 35, p: 1.5, f: 0.2, c: 5.5 },
  { id: 'j13', name: 'Kidneybohnen (Lidl)', kcal: 99, p: 7.5, f: 0.5, c: 13 },
  { id: 'j14', name: 'Zucchini', kcal: 23, p: 1.5, f: 0.3, c: 2.5 },
  { id: 'j15', name: 'Skyr natur (Milbona)', kcal: 62, p: 11, f: 0.2, c: 4 },
  { id: 'j16', name: 'High-Protein Quark-Creme Pfirsich-Maracuja (Milbona)', kcal: 69, p: 12, f: 0.5, c: 3.6 },
  { id: 'j17', name: 'Mozzarella light (Lidl)', kcal: 157, p: 19.5, f: 9, c: 1 },
];
// Gerichte mit den exakten Summen aus dem Screenshot
const MY_TPLS = [
  { id: 'jt1', name: 'Mittagessen: Porridge mit Beeren & Whey', kcal: 624, p: 49, f: 13, c: 72,
    items: 'Himbeeren 100 g · Pflaume 100 g · Backpulver 5 g · Ei 60 g · Haferflocken 50 g · Banane 90 g · Mandelmilch 100 ml · Whey 40 g' },
  { id: 'jt2', name: 'Abendessen: Hack-Pfanne mit Kartoffeln', kcal: 975, p: 88, f: 32, c: 75,
    items: 'Kartoffeln 200 g · Rinderhack light 200 g · Paprika 200 g · Ei 180 g · Passata 250 g · Kidneybohnen 128 g · Zucchini 200 g · Skyr 50 g' },
  { id: 'jt3', name: 'Snacks: Quark-Creme & Mozzarella', kcal: 472, p: 73, f: 13, c: 16,
    items: 'Quark-Creme 400 g · Mozzarella light 125 g' },
];
const EV_ICONS = ['🎯', '🚴', '🏖️', '💍', '🥨', '🏝️', '✈️', '🎉', '🏃', '⛰️', '🏊', '👕', '📸', '🎂', '❤️'];
const GOAL_EVENTS = [
  { id: 'mallorca', name: 'Mallorca-Runde', date: '2027-05-18', icon: '🚴', isGoal: true, target: null },
  { id: 'jga', name: 'JGA am Meer', date: '2027-07-31', icon: '🏖️', isGoal: true, target: null },
  { id: 'hochzeit', name: 'Hochzeit', date: '2027-09-10', icon: '💍', isGoal: true, target: null },
  { id: 'wiesn', name: 'Oktoberfest – Tracht passt', date: '2027-09-18', icon: '🥨', isGoal: true, target: null },
];
// Deine 3 Gym-Tage (Mo/Di/Fr) aus den Notizen. Werte = letzter Stand; „pS“ = kg pro Seite.
const E = (name, sets, reps, kg, wk) => wk ? { name, sets, reps, kg, wk } : { name, sets, reps, kg };
function myGym() {
  return {
    bein: { name: 'Bein', ex: [
      E('Beinpresse', 3, 10, 200), E('Beinstrecker', 3, 12, 80), E('Beinbeuger', 3, 10, 59), E('Wadenheben', 4, 12, 72),
      E('Seitheben', 4, 11, 12), E('Abduktoren', 3, 13, 63), E('Adduktoren', 3, 13, 63), E('Dips', 3, 11, 47), E('Reverse Butterfly', 3, 9, 63)] },
    ruecken: { name: 'Rückenbreite', ex: [
      E('Latzug breit', 3, 10, 52, 'A'), E('Latzug eng', 3, 12, 52, 'B'), E('Rudern eng', 3, 10, 52, 'A'), E('Rudern breit', 3, 15, 52, 'B'), E('Rudern iso', 3, 9, 25),
      E('Bizeps Curls SZ', 3, 12, 15, 'A'), E('Bizeps Curls Kabel', 3, 12, 15, 'B'), E('Shrugs', 3, 12, 32), E('Hammer Curls', 3, 10, 16)] },
    brust: { name: 'Brust', ex: [
      E('Brustpresse (pS)', 4, 12, 20), E('Schulterdrücken (pS)', 4, 12, 10), E('Butterfly', 3, 9, 73, 'A'), E('Butterfly Kabel', 3, 10, 7.5, 'B'),
      E('Schrägbank KH', 3, 8, 16), E('Seitheben', 4, 10, 10), E('Butterfly reverse', 3, 12, 53), E('Dips', 3, 9, 50), E('Trizepsdrücken SZ (pS)', 3, 13, 5)] },
  };
}
function defaults() {
  return {
    v: 1,
    goals: { kcal: 2200, kcalMin: 2000, protein: 200, fatMin: 60, fatMax: 67, water: 4000, sleep: 7.5, steps: 10000 },
    lossPerWeek: 0.75,
    ftpGoal: 235,
    treadmill: { speed: 3.5, incline: 15, minutes: 20, stride: 0.65 },
    weighDay: 0, wmFix: true, // Sonntag: Wiegen, Foto, Rückblick (weitere Wiegetage: weighMore, Standard Mi und Fr)
    weekPlan: { 1: 'gym:bein', 2: 'gym:ruecken', 3: 'rad', 4: 'rad', 5: 'gym:brust', 6: 'rest', 0: 'rad' },
    templates: myGym(),
    events: [
      ...GOAL_EVENTS.map(e => ({ ...e })),
    ],
    days: {}, weights: [], ftp: [{ date: '2026-10-01', w: 205 }],
    foods: [...MY_FOODS, ...SEED_FOODS].map(f => ({ ...f })), mealTpls: MY_TPLS.map(t => ({ ...t })),
    standardDay: MY_TPLS.map(t => t.id), seedV2: true, gymV2: true, gymV3: true, badges: {}, evV2: true, remind: { on: false, time: '22:00' }, photoCount: 0,
  };
}
// Unlesbare Daten werden nie überschrieben: Der Rohtext bleibt unter RESCUE liegen, bis du entschieden hast
const RESCUE = 'zielkurs-rettung';
let NOSAVE = false, SAVEFAIL = false;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
// Prüft die Form der Daten. Fehlendes wird ergänzt, Falsches löst einen Fehler aus.
function checkData(s) {
  if (!isObj(s) || !isObj(s.days)) throw new Error('days');
  const d = defaults();
  for (const k of Object.keys(d)) {
    if (s[k] == null && d[k] != null) { delete s[k]; continue; }
    if (Array.isArray(d[k]) ? !Array.isArray(s[k]) : isObj(d[k]) && !isObj(s[k])) throw new Error(k);
  }
  if (s.hist != null && !Array.isArray(s.hist)) delete s.hist;
  if (s.planner != null && !isObj(s.planner)) delete s.planner;
  const day = k => /^\d{4}-\d\d-\d\d$/.test(k || '');
  for (const [k, x] of Object.entries(s.days)) {
    if (!day(k) || !isObj(x)) { delete s.days[k]; continue; }
    if (!Array.isArray(x.meals)) x.meals = [];
    x.water ??= 0; x.steps ??= 0;
    for (const g of ['gym', 'xgym']) if (x[g] && !Array.isArray(x[g].ex)) x[g] = null;
  }
  if (s.weights) s.weights = s.weights.filter(w => w && day(w.date) && typeof w.kg === 'number');
  if (s.events) s.events = s.events.filter(e => e && day(e.date));
  return s;
}
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const s = checkData(JSON.parse(raw)), d = defaults();
    // Migration: Fortbildung und Planstart sind keine Ziele mehr, Oktoberfest kommt dazu
    // Migration: Mi und Fr sind Wiegetage erst ab jetzt – frühere Tage behalten die alte Regel (nur Sonntag)
    if (!s.wmFix) {
      s.wmFix = true; const y = addDays(today(), -1); if (!Array.isArray(s.hist)) s.hist = [];
      if (!s.hist.length || s.hist.at(-1).until < y) s.hist.push({ until: y, goals: { ...d.goals, ...s.goals }, weekPlan: { ...d.weekPlan, ...s.weekPlan }, weighDay: s.wdFix ? s.weighDay ?? 0 : 0, treadmill: { ...d.treadmill, ...s.treadmill } });
    }
    if (Array.isArray(s.events)) {
      s.events = s.events.filter(e => e.id !== 'fobi' && e.id !== 'start');
      // nur einmalig ergänzen – danach darf man es löschen
      if (!s.evV2 && !s.events.some(e => e.id === 'wiesn')) s.events.push({ ...GOAL_EVENTS.find(e => e.id === 'wiesn') });
      s.evV2 = true;
    }
    // Migration: eigene Lebensmittel, Gerichte und Standard-Tag ergänzen (nichts Vorhandenes überschreiben)
    if (!s.seedV2) {
      s.foods = s.foods || [];
      MY_FOODS.forEach(f => { if (!s.foods.some(z => z.id === f.id)) s.foods.unshift({ ...f }); });
      s.mealTpls = s.mealTpls || [];
      MY_TPLS.forEach(t => { if (!s.mealTpls.some(z => z.id === t.id)) s.mealTpls.push({ ...t }); });
      if (!s.standardDay) s.standardDay = MY_TPLS.map(t => t.id);
      s.seedV2 = true;
    }
    // Deine echten Trainingstage (aus deinen Notizen) einmalig übernehmen
    if (!s.gymV3) {
      s.templates = { ...(s.templates || {}), ...myGym() }; s.gymV2 = s.gymV3 = true;
      // Einheiten mit den alten Platzhalter-Übungen neu aufbauen, solange noch nichts abgehakt ist
      Object.values(s.days || {}).forEach(x => { if (x.gym && !x.gym.ex.some(e => e.done)) x.gym = null; });
    }
    return { ...d, ...s, goals: { ...d.goals, ...s.goals }, treadmill: { ...d.treadmill, ...s.treadmill } };
  } catch (e) {
    try { if (raw && !localStorage.getItem(RESCUE)) localStorage.setItem(RESCUE, raw); } catch (err) { NOSAVE = true; }
    return defaults();
  }
}
let S = load();
// Schreibt den Stand. Klappt das nicht (Speicher voll), bleibt er in der offenen App und oben steht eine Warnung.
function store() {
  if (NOSAVE) { SAVEFAIL = true; return false; }
  try { localStorage.setItem(KEY, JSON.stringify(S)); SAVEFAIL = false; } catch (e) { SAVEFAIL = true; }
  return !SAVEFAIL;
}
// Wiegetag war nach dem Zurücksetzen versehentlich Montag – einmalig auf Sonntag stellen (danach frei wählbar unter Mehr)
if (!S.wdFix) { S.weighDay = 0; S.wdFix = true; store(); }
// Tag 1 ist fest: Neujahr 2027 mit Startgewicht und Startfoto, danach gelten die normalen Wiegetage.
// Beim ersten Öffnen ab diesem Tag beginnt der Verlauf bei null. Alles von davor liegt unverändert unter BEFORE1.
const DAY1 = '2027-01-01', BEFORE1 = 'zielkurs-vorstart';
function day1Cut() {
  if (S.day1 || today() < DAY1 || NOSAVE || UI.sheet) return;
  const old = d => d < DAY1, hasOld = Object.keys(S.days).some(old) || S.weights.some(w => old(w.date));
  try {
    if (localStorage.getItem(RESCUE)) return;
    if (hasOld && !localStorage.getItem(BEFORE1)) localStorage.setItem(BEFORE1, JSON.stringify(S));
  } catch (e) { return; } // ohne Kopie wird nichts entfernt
  if (hasOld) {
    for (const k of Object.keys(S.days)) if (old(k)) delete S.days[k];
    for (const k of Object.keys(S.photoDays || {})) if (old(k)) delete S.photoDays[k];
    S.weights = S.weights.filter(w => !old(w.date)); S.hist = (S.hist || []).filter(h => !old(h.until));
    // Probeweise festgelegte Wunschgewichte noch einmal bestätigen lassen
    S.events.forEach(e => { if (e.fix && old(e.fix)) delete e.fix; });
    ['maxLevel', 'skullSeen', 'skullPaid', 'recapSeen', 'perSeen'].forEach(k => delete S[k]);
  }
  S.day1 = true; SEL = today(); store();
}
// Hintergrundbilder der Ziele: eigener Speicher-Schlüssel, bleibt nur auf diesem Gerät
const EVIMG_KEY = 'zielkurs-evimg';
let EVIMG = {}; try { EVIMG = JSON.parse(localStorage.getItem(EVIMG_KEY) || '{}'); } catch (e) { EVIMG = {}; }
// Eingebaute Standardbilder (eigenes Bild am Gerät hat Vorrang)
const DEFAULT_EVIMG = { mallorca: 'img/mallorca.webp' };
const evImg = e => (e && (EVIMG[e.id] || DEFAULT_EVIMG[e.id])) || null;
async function setEvImg(id, file) {
  if (!file || !id) return;
  try {
    const bmp = await createImageBitmap(file), w = Math.min(1100, bmp.width), h = Math.round(bmp.height * w / bmp.width);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    EVIMG[id] = c.toDataURL('image/jpeg', 0.72);
    localStorage.setItem(EVIMG_KEY, JSON.stringify(EVIMG));
    toast('🖼️ Bild gespeichert', 'pts');
  } catch (err) { delete EVIMG[id]; toast('Das Bild ließ sich nicht speichern – probier ein anderes.'); }
  render();
}
delete S.mt; // Rest der früheren Synchronisation
// Speichern; nach dem Start wird dabei auch die Abend-Erinnerung neu geplant
function save() {
  store();
  if (BOOTED) planReminder();
}
let BOOTED = false;

let SEL = today();
// Aktueller Reiter bleibt beim Neuladen erhalten (nur für diesen Browser-Tab/diese App-Sitzung)
let TAB = (() => { try { const t = sessionStorage.getItem('zk-tab'); return ['heute', 'todo', 'essen', 'training', 'fortschritt', 'mehr'].includes(t) ? t : 'heute'; } catch (e) { return 'heute'; } })();
const UI = { sheet: null, exSel: null, cmp: [], open: new Set() };
let CHARTS = {};
let DIRTY = false;

const EMPTY = Object.freeze({ water: 0, steps: 0, sleepH: null, sleepQ: 0, meals: Object.freeze([]), pause: false, gym: null, ride: null, plan: null });
const R = d => S.days[d] || EMPTY;
const W = d => S.days[d] || (S.days[d] = { water: 0, steps: 0, sleepH: null, sleepQ: 0, meals: [], pause: false, gym: null, ride: null, plan: null });

/* ---------- Plan & Training ---------- */
// Ziele, Wochenplan, Wiegetag und Laufband gelten ab dem Tag der Änderung: Für frühere Tage liegt der alte Stand in S.hist
// ([{ until, goals, weekPlan, weighDay, treadmill }], aufsteigend). So bleiben XP, Serien und Totenköpfe von damals, wie sie waren.
function ruleOn(d) { return (d < today() && S.hist?.find(h => h.until >= d)) || S; }
const G = d => ruleOn(d).goals;
function freezeRules() {
  const y = addDays(today(), -1), h = (S.hist ||= []), st = startDate();
  if (!st || st > y || (h.length && h.at(-1).until >= y)) return;
  h.push({ until: y, goals: { ...S.goals }, weekPlan: { ...S.weekPlan }, weighDay: S.weighDay, weighMore: [...moreDays(S)], treadmill: { ...S.treadmill } });
}
const RULE_KEYS = ['goals', 'weekPlan', 'weighDay', 'treadmill'];
const planOf = d => R(d).plan || ruleOn(d).weekPlan[dow(d)] || 'rest';
function planInfo(p) {
  if (p === 'rest') return { type: 'rest', icon: '😴', label: 'Ruhetag' };
  if (p === 'rad') return { type: 'rad', icon: '🚴', label: 'Rad' };
  const k = p.split(':')[1];
  return { type: 'gym', tpl: k, icon: '🏋️', label: S.templates[k]?.name || S.tplNames?.[k] || k };
}
const gymDone = x => !!(x.gym && x.gym.ex.length && x.gym.ex.every(e => e.done));
function trainStatus(d, ignorePause = false) {
  const x = R(d);
  if (x.pause && !ignorePause) return 'pause';
  // Erledigt zählt nur für das Training, das an diesem Tag geplant ist
  const pt = planInfo(planOf(d)).type;
  if ((pt === 'gym' && gymDone(x)) || (pt === 'rad' && x.ride?.done)) return 'done';
  if (pt === 'rest') return 'rest';
  return d < today() ? 'missed' : 'open';
}
// Neue Symbole (Sport-Reiter): farbiger Kreis mit weißem Zeichen, wie in der Trainingswoche
const SYM_COL = { gym: '#7C3AED', rad: '#0891B2', rest: '#A1A1AA', pause: '#F59E0B', week: '#2563EB', plan: '#0EA5E9', tread: '#10B981' };
const sym = (kind, ch) => `<span class="sym" style="--c:${SYM_COL[kind] || SYM_COL.rest}"><span>${ch}</span></span>`;
const SHIELD_X = (w = 14) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l7 3v5.5c0 4.3-3 7.8-7 9.5-4-1.7-7-5.2-7-9.5V6z"/><path d="M12 9v6M9 12h6"/></svg>`;
const SHIELD_H = (w = 14) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l7 3v5.5c0 4.3-3 7.8-7 9.5-4-1.7-7-5.2-7-9.5V6z"/><path d="M12 16.2l-2.9-2.8a1.8 1.8 0 0 1 2.9-2.1 1.8 1.8 0 0 1 2.9 2.1z" fill="#fff" stroke-width="1.2"/></svg>`;
const pSym = p => p.type === 'rest' ? `<span class="sym" style="--c:#F59E0B">${SHIELD_H()}</span>` : sym(p.type, p.icon);
function planOptions() {
  return [...Object.entries(S.templates).map(([k, t]) => [`gym:${k}`, `Gym ${t.name}`]), ['rad', 'Rad'], ['rest', 'Ruhetag']];
}
function exHistory(name, before) {
  const out = [], n = name.toLowerCase();
  for (const d of Object.keys(S.days).sort()) {
    if (before && d >= before) continue;
    for (const g of [S.days[d].gym, S.days[d].xgym]) { if (!g) continue;
      for (const e of g.ex) if (e.done && e.name.toLowerCase() === n) out.push({ d, kg: e.kg, sets: e.sets, reps: e.reps }); }
  }
  return out;
}
// Einheit von vor ca. einem Monat (die letzte, die mindestens 4 Wochen vor d liegt, max. 8 Wochen)
function monthAgo(name, d) {
  const lim = addDays(d, -28), floor = addDays(d, -56);
  return exHistory(name, d).filter(h => h.d <= lim && h.d >= floor).at(-1) || null;
}
const deltaHTML = (now, then, unit = 'kg') => {
  const dlt = now - then;
  if (Math.abs(dlt) < 0.05) return `<span class="muted">gleich</span>`;
  return `<span class="${dlt > 0 ? 'good' : 'bad'}">${dlt > 0 ? '▲ +' : '▼ '}${nf(dlt, 1)} ${unit}</span>`;
};
function monthAgoHTML(e, d) {
  const m = monthAgo(e.name, d); if (!m) return '';
  return `<div class="mago">📅 Vor einem Monat (${fmtD(m.d, { day: '2-digit', month: '2-digit' })}): <b>${m.sets}×${m.reps} · ${nf(m.kg, 1)} kg</b> → heute ${deltaHTML(e.kg, m.kg)}</div>`;
}
function syncTpl(d, e, g = R(d).gym) {
  const t = S.templates[g?.tpl]; if (!t) return;
  // Nur übernehmen, wenn es keine spätere Einheit mit dieser Übung gibt
  const n = e.name.toLowerCase();
  const later = Object.keys(S.days).some(k => k > d && [S.days[k].gym, S.days[k].xgym].some(g => g?.ex.some(z => z.name.toLowerCase() === n)));
  if (later) return;
  const te = t.ex.find(z => z.name.toLowerCase() === n);
  if (te) { te.sets = e.sets; te.reps = e.reps; te.kg = e.kg; }
}
// Vorlage im Sport-Reiter geändert: noch nicht begonnene Einheiten werden beim nächsten Öffnen neu aufgebaut
function tplChanged() { S.tplRev = (S.tplRev || 0) + 1; save(); render(); }
function ensureGym(d) {
  const p = planInfo(planOf(d));
  if (p.type !== 'gym') return;
  const x = R(d);
  if (x.gym && x.gym.ex.some(e => e.done)) return;
  if (x.gym && x.gym.tpl === p.tpl && (x.gym.rev || 0) === (S.tplRev || 0)) return;
  const t = S.templates[p.tpl]; if (!t) return;
  const wk = weekAB(d);
  W(d).gym = { tpl: p.tpl, wk, rev: S.tplRev || 0, ex: t.ex.filter(e => !e.wk || e.wk === wk).map(e => ({ ...e, done: false })), treadmill: !!x.gym?.treadmill };
  save();
}
// Gym-Zusatzeinheit: gleiche Übungen wie der Trainingstag. Bei A/B-Übungen gilt die Woche,
// die bei diesem Trainingstag zuletzt dran war – so bleibt der Rhythmus der normalen Einheiten unberührt.
function lastWk(tpl, d) {
  for (const k of Object.keys(S.days).filter(k => k <= d).sort().reverse())
    for (const g of [S.days[k].xgym, S.days[k].gym]) if (g?.tpl === tpl && g.wk && g.ex.some(e => e.done)) return g.wk;
  return weekAB(d);
}
function startXGym(d, tpl) {
  const t = S.templates[tpl]; if (!t) return;
  const wk = lastWk(tpl, d);
  W(d).xgym = { tpl, wk, ex: t.ex.filter(e => !e.wk || e.wk === wk).map(e => ({ ...e, done: false })) };
}
// Alle Übungen der Zusatzeinheit abgehakt → Zusatzeinheit zählt (und umgekehrt)
function syncXGym(d) {
  const x = W(d), g = x.xgym; if (!g) return;
  const all = g.ex.length > 0 && g.ex.every(e => e.done);
  x.extra = all ? { type: 'gym', sub: g.tpl, done: true } : null;
}
// Wochenwechsel A/B: Woche A beginnt am Mo, 14.12.2026, danach immer im Wechsel
const AB_ANCHOR = '2026-12-14';
function weekAB(d) { const n = Math.floor(diffDays(AB_ANCHOR, weekStart(d)) / 7); return ((n % 2) + 2) % 2 === 0 ? 'A' : 'B'; }

/* ---------- Ernährung & Habits ---------- */
const totals = x => x.meals.reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, f: a.f + m.f, c: a.c + m.c }), { kcal: 0, p: 0, f: 0, c: 0 });
const treadSteps = (d = today()) => { const t = ruleOn(d).treadmill; return t.stride > 0 ? Math.round(t.speed * t.minutes / 60 * 1000 / t.stride) : 0; };
const stepsOf = d => { const x = R(d); return (x.steps || 0) + (x.gym?.treadmill ? treadSteps(d) : 0); };
const carbGoal = (d = today()) => { const g = G(d); return Math.max(0, Math.round((g.kcal - g.protein * 4 - (g.fatMin + g.fatMax) / 2 * 9) / 4)); };

const HABITS = [
  { key: 'water', icon: '💧', label: 'Wasser', pts: 10, test: d => R(d).water >= G(d).water },
  { key: 'kcal', icon: '🔥', label: 'Kalorien im Rahmen', pts: 25, test: d => { const x = R(d), t = totals(x); return x.meals.length > 0 && t.kcal <= G(d).kcal && t.kcal >= kcalMin(d); } },
  { key: 'steps', icon: '👟', label: 'Schritte', pts: 10, test: d => stepsOf(d) >= G(d).steps },
  { key: 'sleep', icon: '🌙', label: 'Schlaf', pts: 10, test: d => R(d).sleepH != null && R(d).sleepH >= G(d).sleep },
  { key: 'supps', icon: '💊', label: 'Supplements', pts: 5, test: d => !!R(d).supps },
];
// Kalorien zählen nur im Rahmen Mindestwert (Standard 2000) bis Ziel (Standard 2200)
const kcalMin = (d = today()) => G(d).kcalMin ?? 2000;
const HT = k => HABITS.find(h => h.key === k).test;

/* ---------- Gewicht / Zielkurve ---------- */
const sortedW = () => S.weights.slice().sort((a, b) => a.date < b.date ? -1 : 1);
// Kurve: vom Startgewicht durch die Wunschgewichte der Ziele, danach halten. Ohne Wunschgewicht: gleichmäßig S.lossPerWeek.
const curvePts = s => S.events.filter(e => e.isGoal && e.target != null && e.date > s.date).sort((a, b) => a.date < b.date ? -1 : 1).map(e => ({ date: e.date, kg: e.target }));
const hasTargets = () => S.events.some(e => e.isGoal && e.target != null);
function targetAt(d) {
  const s = sortedW()[0]; if (!s) return null;
  const pts = curvePts(s); if (!pts.length) return s.kg - S.lossPerWeek * diffDays(s.date, d) / 7;
  let a = s;
  for (const b of pts) { if (d <= b.date) { const n = diffDays(a.date, b.date); return n > 0 ? a.kg + (b.kg - a.kg) * Math.max(0, diffDays(a.date, d)) / n : b.kg; } a = b; }
  return a.kg;
}
// Zielgewicht eines Ziels: eigenes Wunschgewicht, sonst der Wert der Kurve an dem Tag (nur wenn irgendein Ziel eins hat)
const eventTarget = e => e.target != null ? e.target : hasTargets() ? targetAt(e.date) : null;
// Gewichtstrend: Ausgleichsgerade durch die Wiegungen der letzten 6 Wochen, neuere zählen mehr. Liefert Wert an d und kg pro Woche.
function trendAt(d) {
  const v = sortedW().filter(w => w.date <= d && diffDays(w.date, d) <= 42); if (v.length < 2) return null;
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const w of v) { const x = -diffDays(w.date, d), g = Math.exp(x / 14); n += g; sx += g * x; sy += g * w.kg; sxx += g * x * x; sxy += g * x * w.kg; }
  const den = n * sxx - sx * sx; if (!(den > 1e-9)) return null;
  const m = (n * sxy - sx * sy) / den;
  return { kg: (sy - m * sx) / n, week: m * 7, span: diffDays(v[0].date, v.at(-1).date), n: v.length };
}
// Eigenes Abnahmetempo in kg pro Woche (positiv = weniger geworden), erst ab 7 Tagen Abstand
function pace() { const l = sortedW().at(-1), t = l && trendAt(l.date); return t && t.span >= 7 ? -t.week : null; }

/* ---------- Punkte, Level, Serien ---------- */
// Weitere Wiegetage ohne Foto: Standard Mittwoch und Freitag; alte Stände in S.hist kannten sie noch nicht
const moreDays = r => r.weighMore || (r === S ? [3, 5] : []);
const isPhotoDay = d => d === DAY1 || dow(d) === ruleOn(d).weighDay;
const isWeighDay = d => isPhotoDay(d) || moreDays(ruleOn(d)).includes(dow(d));
const weighDone = d => S.weights.some(w => w.date === d) && (!isPhotoDay(d) || (S.photoDays?.[d] || 0) > 0);
const weighTxt = () => { const l = [1, 2, 3, 4, 5, 6, 0].filter(i => i === S.weighDay || moreDays(S).includes(i)).map(i => WD_LONG[i]); return l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l.at(-1) : l[0]; };
// Gewicht, mit dem gerechnet wird: der Trend, sobald er belastbar ist (3 Wiegungen über 7 Tage), sonst die letzte Wiegung
function nowW() { const l = sortedW().at(-1), t = l && trendAt(l.date); return !l ? null : t && t.n > 2 && t.span >= 7 ? { date: l.date, kg: r1(t.kg), tr: true } : { date: l.date, kg: l.kg, tr: false }; }
function dayPoints(d, ignorePause = false) {
  const x = R(d), items = [];
  // Pause-Tag (krank): Training, Schritte und Laufband fallen weg, Essen/Wasser/Schlaf/Supps (und Wiegetag) zählen weiter
  const sick = !!x.pause && !ignorePause, habits = sick ? HABITS.filter(h => h.key !== 'steps') : HABITS;
  for (const h of habits) items.push({ key: h.key, icon: h.icon, label: h.label, pts: h.pts, hit: h.test(d) });
  const st = trainStatus(d, ignorePause);
  if (st !== 'rest' && !sick) items.push({ key: 'train', icon: '💪', label: 'Training erledigt', pts: 25, hit: st === 'done' });
  // An jedem Wiegetag ist Wiegen Pflicht, das Fortschrittsfoto nur am großen Wiegetag (Sonntag)
  const wday = isWeighDay(d), pday = isPhotoDay(d), weighed = S.weights.some(w => w.date === d), photo = (S.photoDays?.[d] || 0) > 0;
  if (wday) {
    items.push({ key: 'weigh', icon: '⚖️', label: 'Gewogen', pts: 10, hit: weighed });
    if (pday) items.push({ key: 'photo', icon: '📸', label: 'Fortschrittsfoto', pts: 10, hit: photo });
  }
  // Perfekter Tag = immer genau 100 Punkte: die Gewichte der Pflichtziele werden pro Tag auf 100 hochgerechnet
  // (Ruhetag ohne Training, Wiegetag mit Wiegen + Foto). Rundung so, dass die Summe exakt 100 ist.
  // Runde Werte je Tagesart; nur falls eine Kombination fehlt, wird anteilig hochgerechnet
  const PTS = {
    'train':       { kcal: 30, train: 30, water: 10, steps: 10, sleep: 10, supps: 10 },
    'rest':        { kcal: 40, water: 15, steps: 15, sleep: 15, supps: 15 },
    'train+weigh': { kcal: 25, train: 25, water: 10, steps: 10, sleep: 10, supps: 5, weigh: 10, photo: 5 },
    'rest+weigh':  { kcal: 35, water: 10, steps: 10, sleep: 10, supps: 10, weigh: 15, photo: 10 },
    'train+kg':    { kcal: 25, train: 25, water: 10, steps: 10, sleep: 10, supps: 10, weigh: 10 },
    'rest+kg':     { kcal: 35, water: 15, steps: 15, sleep: 10, supps: 10, weigh: 15 },
  }[sick ? '' : (st !== 'rest' ? 'train' : 'rest') + (!wday ? '' : pday ? '+weigh' : '+kg')];
  if (PTS) items.forEach(it => { if (PTS[it.key] != null) it.pts = PTS[it.key]; });
  const sum = items.reduce((a, i) => a + i.pts, 0), raw = items.map(i => i.pts * 100 / sum);
  items.forEach((it, k) => { it.pts = Math.floor(raw[k]); });
  let rest = 100 - items.reduce((a, i) => a + i.pts, 0);
  raw.map((v, k) => [v - Math.floor(v), k]).sort((a, b) => b[0] - a[0]).forEach(([, k]) => { if (rest > 0) { items[k].pts++; rest--; } });
  // Laufband zählt über die Schritte mit; Perfekter Tag ist das Abzeichen für 100 – beides ohne Extrapunkte
  if (!sick) items.push({ key: 'tread', icon: '⛰️', label: 'Laufband', pts: 0, xp: BONUS_XP, hit: !!x.gym?.treadmill, bonus: true });
  const perfect = habits.every(h => h.test(d)) && (sick || st === 'done' || st === 'rest') && (!wday || (weighed && (!pday || photo)));
  items.push({ key: 'perfect', icon: '🌟', label: 'Perfekter Tag', pts: 0, xp: PERFECT_XP, hit: perfect, bonus: true });
  const total = items.reduce((a, i) => a + (i.hit ? i.pts : 0), 0);
  const max = items.filter(i => !i.bonus).reduce((a, i) => a + i.pts, 0);
  const req = items.filter(i => !i.bonus), hit = req.filter(i => i.hit).length, all = req.length;
  return { items, total, max, perfect, hit, all, pause: sick };
}
function allDates() {
  const s = new Set(Object.keys(S.days)); S.weights.forEach(w => s.add(w.date));
  return [...s].filter(d => d <= today()).sort();
}
// Echte Eingabe an einem Tag (nicht nur angesehen)
const hasInput = x => !!(x.water || x.supps ||x.steps || x.sleepH != null || x.sleepQ || x.meals?.length || x.pause || x.ride?.done || x.gym?.treadmill || x.extra?.done || x.gym?.ex.some(e => e.done) || x.xgym?.ex.some(e => e.done));
// Erster Tag = Tag des Startgewichts. Davor ist nichts sichtbar.
// Ohne Startgewicht gibt es noch keinen Tag 1 – dann wird nichts ausgeblendet
const minDay = () => { const s = sortedW()[0]?.date; return !s ? (S.day1 ? DAY1 : '2000-01-01') : s < today() ? s : today(); };
const clampDay = d => d > today() ? today() : d < minDay() ? minDay() : d;
function startDate() {
  if (S.weights.length) return sortedW()[0].date;
  const ds =Object.keys(S.days).filter(d => hasInput(S.days[d]) && !(S.day1 && d < DAY1)).concat(S.weights.map(w => w.date)).sort();
  return ds[0] || null;
}
// XP = Tagespunkte + Bonus-XP (perfekter Tag, Laufband) – der Bonus zählt nicht in die 100 Tagespunkte
const BONUS_XP = 50, PERFECT_XP = 100;
// XP gibt es NUR für perfekte Tage: 100 + 50 (Perfekt-Bonus) + 50 (Laufband), mal Serien-Multiplikator.
// Serie = perfekte Tage am Stück (Pause-Tage überspringen): ab 3 Tagen ×1,5, ab 7 Tagen ×2, ab 20 Tagen ×3.
/* ---------- Tagesquests: jeden Tag dieselben 3 festen Aufgaben, je +20 XP ---------- */
const QUEST_XP = 20, QUEST_MAX = 3;
const isSunday = d => dow(d) === 0;
const questPlan = d => [
  { id: 'read', icon: '📚', text: '30 Minuten lesen' },
  { id: 'walk', icon: '🚶', text: '30 Min. spazieren' },
  isSunday(d) ? { id: 'putz', icon: '🧽', text: 'Putzaufgabe direkt erledigen' } : { id: 'tidy', icon: '🧹', text: 'Aufräumen' },
].map(q => ({ ...q, done: false }));
// Anzeige-Text immer aktuell, auch für schon gespeicherte Tage
const QTXT = { read: '30 Minuten lesen', walk: '30 Min. spazieren' };
const questsOf = d => { const x = R(d); return x.quests || (x.quest ? [x.quest] : []); };
const questsDone = d => Math.min(QUEST_MAX, questsOf(d).filter(q => q.done).length);
function ensureQuests(d) {
  const x = W(d);
  // Alte Zufallsquests von heute durch die festen ersetzen
  if (x.quests?.some(q => q.id === 'read')) return x.quests;
  x.quests = questPlan(d); delete x.quest; save(); return x.quests;
}
function questCard(d) {
  if (startDate() && d < startDate()) return '';
  const qs = d === today() ? ensureQuests(d) : questsOf(d); if (!qs.length) return '';
  const n = qs.filter(q => q.done).length, full = n >= qs.length;
  return `<div class="card quest ${full ? 'done' : ''}">
    ${qs.map((q, i) => `<button class="q-row ${q.done ? 'on' : ''}" data-act="questtoggle" data-i="${i}">
      <span class="q-ic">${q.icon}</span><span class="q-txt">${esc(QTXT[q.id] || q.text)}</span><span class="q-chk">${q.done ? '✓' : ''}</span></button>`).join('')}</div>`;
}
/* ----- Side Quests: Quests über Wochen oder Monate, unabhängig vom Gewicht und von den Tagespunkten -----
   num = Zahl erreichen (from0 → to, Stand val) · freq = per× pro Woche (days) · steps = Teilschritte abhaken */
const SQ_TYPES = [['num', 'Zahl erreichen'], ['freq', 'Regelmäßig'], ['steps', 'In Schritten']];
const sideAll = () => S.side ||= [];
const sideOf = id => sideAll().find(z => z.id === id);
const sqNum = v => nf(v, v % 1 ? (Math.abs(v * 10 % 1) > 1e-6 ? 2 : 1) : 0);
const sqWeek = (q, d = today()) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(d), i)).filter(z => q.days?.[z]).length;
function sideInfo(q) {
  const t = today(), left = q.due ? diffDays(t, q.due) : null, all = q.due ? Math.max(1, diffDays(q.start, q.due)) : 0;
  const time = q.due ? clamp(diffDays(q.start, t) / all, 0, 1) : 0, due = q.due ? fmtD(q.due, { day: 'numeric', month: 'short', year: q.due.slice(0, 4) === t.slice(0, 4) ? undefined : 'numeric' }) : '';
  let p = 0, main = '', full = false;
  if (q.type === 'num') {
    p = clamp((q.val - q.from0) / (q.to - q.from0), 0, 1); full = p >= 1;
    main = `${sqNum(q.val)} von ${sqNum(q.to)}${q.unit ? ' ' + esc(q.unit) : ''}`;
  } else if (q.type === 'steps') {
    const n = q.steps.filter(z => z.on).length; p = n / Math.max(1, q.steps.length); full = n > 0 && n === q.steps.length;
    main = `${n} von ${q.steps.length} Schritten`;
  } else {
    const n = sqWeek(q); p = Math.min(1, n / q.per);
    main = `Diese Woche ${n} von ${q.per}`;
  }
  // Plan: so weit wie die Zeit? Wenn nicht, sagt die Zeile, was ab jetzt nötig ist
  let plan = '', ok = true;
  if (q.done) plan = `geschafft am ${fmtD(q.done, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  else if (full) plan = 'Ziel erreicht';
  else if (left != null && left < 0) { plan = `Datum vorbei (${due})`; ok = false; }
  else if (q.type === 'freq') plan = due ? `bis ${due}` : '';
  else if (left != null) {
    ok = p >= time - .02;
    const per = left > 60 ? ['Monat', left / 30.44] : ['Woche', Math.max(1, left / 7)];
    plan = ok ? `im Plan, bis ${due}` : q.type === 'num' ? `bis ${due} nötig: ${nf(Math.abs(q.to - q.val) / per[1], 1)}${q.unit ? ' ' + esc(q.unit) : ''} pro ${per[0]}` : `hinter dem Plan, bis ${due}`;
  }
  return { p, main, plan, ok, full, next: q.type === 'steps' ? q.steps.find(z => !z.on) : null };
}
function sideRow(q) {
  const i = sideInfo(q), day = !!q.days?.[today()];
  const btn = q.done ? '<span class="sq-ok">✓</span>' : i.full ? `<button class="btn sm" data-act="sqdone" data-id="${q.id}">Abschließen</button>`
    : q.type === 'num' ? `<button class="sq-b" data-act="sqopen" data-id="${q.id}" aria-label="Stand eintragen: ${esc(q.t)}">+</button>`
    : q.type === 'freq' ? `<button class="ck ${day ? 'on' : ''}" data-act="sqday" data-id="${q.id}" aria-pressed="${day}" aria-label="Heute gemacht: ${esc(q.t)}">${day ? '✓' : ''}</button>`
    : i.next ? `<button class="ck" data-act="sqstep" data-id="${q.id}" data-s="${i.next.id}" aria-label="Erledigt: ${esc(i.next.t)}"></button>` : '';
  return `<div class="sq ${q.done ? 'fin' : ''}"><button class="sq-m" data-act="sqopen" data-id="${q.id}"><b>${esc(q.t)}</b>
      <small>${i.next && !q.done ? 'Als Nächstes: ' + esc(i.next.t) : i.main}${i.plan && !(i.next && i.ok) ? `<em class="${i.ok ? '' : 'late'}">${i.plan}</em>` : ''}</small>
      <span class="sq-bar"><i style="width:${Math.round((q.done ? 1 : i.p) * 100)}%"></i></span></button><span class="sq-a">${btn}</span></div>`;
}
// Offene zuerst, dann nach Datum
const sideSort = l => l.slice().sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : 0);
function sideToday() {
  const l = sideSort(sideAll().filter(q => !q.done));
  if (!l.length) return '<button class="sq-new" data-act="sqnew">+ Side Quest starten</button>';
  return secHead('Side Quests', l.length > 4 ? `4 von ${l.length}` : '') + `<div class="card side">${l.slice(0, 4).map(sideRow).join('')}
    <button class="sq-new" data-act="${l.length > 4 ? 'goto' : 'sqnew'}" data-to="fortschritt:#sec-side">${l.length > 4 ? 'Alle ansehen' : '+ Side Quest starten'}</button></div>`;
}
function sideCard() {
  const o = sideSort(sideAll().filter(q => !q.done)), f = sideAll().filter(q => q.done).sort((a, b) => a.done < b.done ? 1 : -1);
  return secHead('Side Quests', f.length ? `${f.length} geschafft` : '') + `<div class="card side" id="sec-side">${o.length || f.length ? '' : '<p class="muted" style="margin:0 0 6px">Quests, die länger dauern als einen Tag: Bücher lesen, Geld sparen, ein Projekt abschließen.</p>'}
    ${o.map(sideRow).join('')}<button class="sq-new" data-act="sqnew">+ Side Quest starten</button>${f.map(sideRow).join('')}</div>`;
}
function sideForm(s) {
  const f = s.f, inp = (k, l, a = '') => `<label class="fld"><span>${l}</span><input data-sq="${k}" value="${esc(f[k] ?? '')}" ${a}></label>`, dec = 'type="number" inputmode="decimal" step="any"';
  return `${s.id ? '' : `<div class="seg seg4">${SQ_TYPES.map(([v, l]) => `<button class="${f.type === v ? 'on' : ''}" data-act="sqtype" data-v="${v}" aria-pressed="${f.type === v}">${l}</button>`).join('')}</div>`}
    <div class="formgrid"><label class="fld full"><span>Was willst du schaffen?</span><input data-sq="t" maxlength="80" value="${esc(f.t || '')}" placeholder="${{ num: 'z. B. 12 Bücher lesen', freq: 'z. B. Dehnen', steps: 'z. B. Fotobuch fertig machen' }[f.type]}"></label>
    ${f.type === 'num' ? inp('from0', 'Start', dec) + inp('to', 'Ziel', dec) + inp('unit', 'Einheit (frei)', 'maxlength="12" placeholder="Bücher, €, km"')
      : f.type === 'freq' ? `<label class="fld"><span>Wie oft pro Woche?</span><select data-sq="per">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${+f.per === n ? 'selected' : ''}>${n}×</option>`).join('')}</select></label>`
      : `<label class="fld full"><span>Schritte, einer pro Zeile</span><textarea class="brain" rows="5" data-sq="steps" placeholder="Bilder aussuchen&#10;Seiten gestalten&#10;Bestellen">${esc(f.steps || '')}</textarea></label>`}
    ${inp('due', 'Bis wann? (freiwillig)', 'type="date"')}</div>
    <div class="btnrow" style="margin-top:14px"><button class="btn wide" data-act="sqsave">${s.id ? 'Speichern' : 'Side Quest starten'}</button></div>`;
}
function sideDetail(q) {
  const i = sideInfo(q), day = !!q.days?.[today()];
  let h = `<p class="sq-st"><b>${i.main}</b>${i.plan ? `<span class="${i.ok ? 'muted' : 'bad'}">${i.plan}</span>` : ''}</p><span class="sq-bar big"><i style="width:${Math.round((q.done ? 1 : i.p) * 100)}%"></i></span>`;
  if (!q.done && q.type === 'num') h += `<div class="inrow" style="margin-top:16px"><input id="sqVal" type="number" inputmode="decimal" step="any" value="${q.val}" aria-label="Neuer Stand"><button class="btn" data-act="sqval" data-id="${q.id}">Stand speichern</button></div>
      <div class="quick" style="margin-top:8px">${(Math.abs(q.to - q.from0) >= 1000 ? [50, 100, 500] : Math.abs(q.to - q.from0) >= 100 ? [5, 10, 50] : [1, 2, 5]).map(n => `<button data-act="sqadd" data-id="${q.id}" data-n="${q.to < q.from0 ? -n : n}">${q.to < q.from0 ? '−' : '+'}${n}</button>`).join('')}</div>`;
  if (!q.done && q.type === 'freq') h += `<div class="btnrow" style="margin-top:16px"><button class="btn wide ${day ? 'ghost' : ''}" data-act="sqday" data-id="${q.id}">${day ? 'Heute doch nicht' : 'Heute gemacht'}</button></div>
      <p class="muted" style="font-size:13px">Insgesamt ${Object.keys(q.days || {}).length}× seit ${esc(fmtD(q.start, { day: 'numeric', month: 'long' }))}.</p>`;
  if (q.type === 'steps') h += `<div class="tl" style="margin-top:10px">${q.steps.map(z => `<div class="tk ${z.on ? 'on' : ''}"><button class="ck ${z.on ? 'on' : ''}" ${q.done ? 'disabled' : ''} data-act="sqstep" data-id="${q.id}" data-s="${z.id}" aria-pressed="${!!z.on}" aria-label="${esc(z.t)}">${z.on ? '✓' : ''}</button><span class="tk-t">${esc(z.t)}</span></div>`).join('')}</div>`;
  if (q.type === 'num' && q.log?.length) h += `<div class="sq-log">${q.log.slice(-5).reverse().map(l => `<div class="lrow"><span>${esc(fmtD(l.d))}</span><b>${sqNum(l.v)}${q.unit ? ' ' + esc(q.unit) : ''}</b></div>`).join('')}</div>`;
  return h + `<div class="btnrow" style="margin-top:18px">${q.done ? `<button class="btn ghost" data-act="sqdone" data-id="${q.id}">Wieder öffnen</button>`
    : `<button class="btn ghost" data-act="sqedit" data-id="${q.id}">Bearbeiten</button><button class="btn ${i.full ? '' : 'ghost'}" data-act="sqdone" data-id="${q.id}">Abschließen</button>`}<button class="btn danger" data-act="sqdel" data-id="${q.id}">Löschen</button></div>`;
}
const sqRead = () => $$('#sheet [data-sq]').forEach(e => { UI.sheet.f[e.dataset.sq] = e.value; });
function sqSet(q, v) {
  const t = today(), l = q.log ||= [], e = l.find(z => z.d === t); q.val = v;
  if (e) e.v = v; else l.push({ d: t, v });
  if (sideInfo(q).full) toast(`Ziel erreicht: <b>${esc(q.t)}</b>`); sqDraw();
}
const sqDraw = () => { save(); render(); if (UI.sheet) renderSheet(); };
// Zusatzeinheit: an jedem Tag möglich (z. B. im Urlaub), optional, zählt für die Woche und bringt XP
const EXTRA_XP = 100;
// Pause-Tag (krank): Sport und Schritte zählen nicht als Ziel – schafft man sie trotzdem, gibt es je +50 XP Bonus
const SICK_XP = 50;
const sickTrain = d => R(d).pause && trainStatus(d, true) === 'done';
const sickSteps = d => R(d).pause && stepsOf(d) >= G(d).steps;
const sickBonus = d => (sickTrain(d) ? SICK_XP : 0) + (sickSteps(d) ? SICK_XP : 0);
// 💀 Totenkopf: jeder Trainingstag ohne Einheit – bezahlt wird am Wochenende-Ende (Nacht auf Montag) mit XP (nie unter 0)
const SKULL_XP = 100;
const multOf = n => n >= 20 ? 3 : n >= 7 ? 2 : n >= 3 ? 1.5 : 1;
const mtxt = m => m === 1.5 ? '1,5' : String(m);
function xpInfo() {
  const days = allDates(), t = today(), per = {};
  let total = 0, run = 0, best = 0;
  if (days.length) for (let d = days[0]; d <= t; d = addDays(d, 1)) {
    total += questsDone(d) * QUEST_XP + (R(d).extra?.done ? EXTRA_XP : 0) + sickBonus(d);
    if (dow(d) === 1) { const k = weekSkulls(addDays(d, -7)); if (k) total = Math.max(0, total - k * SKULL_XP); } // Wochenabrechnung
    const p = dayPoints(d);
    if (R(d).pause && !p.perfect) continue; // Pause-Tag: perfekt zählt, sonst bleibt die Serie stehen
    if (p.perfect) {
      run++; best = Math.max(best, run);
      const base = p.items.reduce((a, i) => a + (i.hit && i.xp ? i.xp : 0), 0), m = multOf(run);
      per[d] = { xp: Math.round(base * m), base, mult: m }; total += per[d].xp;
    } else if (d < t) run = 0; // heute läuft noch
  }
  return { total, per, run, best, mult: multOf(run + 1) };
}
const dayXP = d => xpInfo().per[d]?.xp || 0;
const xp = () => xpInfo().total;
// App-Version: V1 = gesicherter Stand (Git-Tag v1). V2 = Redesign.
const APP_VERSION = 'V2';
// Stand-Nummer: wird bei jedem Update hochgezählt (gleich wie der Cache in sw.js) – so siehst du, welche Version läuft
const APP_BUILD = 137;
const TITLES = [[1, 'Frischling'], [3, 'Aufsteiger'], [5, 'Durchzieher'], [8, 'Eiserner Wille'], [12, 'Kämpfer'], [16, 'Bestie'], [20, 'Titan'], [25, 'Champion'], [30, 'Legende']];
// Der Punkte-Ring wird mit dem Level heroischer
const RING_TIERS = ['Bronze', 'Silber', 'Gold', 'Platin', 'Diamant', 'Legende'];
const ringTier = (n = level(xp()).n) => n >= 25 ? 5 : n >= 20 ? 4 : n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0;
// Farbdesigns, die mit dem Level freigeschaltet werden
const THEMES = [
  { id: 'standard', name: 'Salbei', lvl: 1, acc: '#56643F', acc2: '#56643F' },
  { id: 'ozean', name: 'Ozean', lvl: 3, acc: '#1D5FA8', acc2: '#1D5FA8' },
  { id: 'sunset', name: 'Sunset', lvl: 6, acc: '#B4532A', acc2: '#B4532A' },
  { id: 'gold', name: 'Gold', lvl: 10, acc: '#8A6A12', acc2: '#8A6A12' },
  { id: 'neon', name: 'Wald', lvl: 15, acc: '#3F6B2A', acc2: '#3F6B2A' },
  { id: 'legende', name: 'Legende', lvl: 20, acc: '#27272A', acc2: '#27272A' },
];
function applyTheme() {
  const th = (UI.themePv && THEMES.find(z => z.id === UI.themePv)) || THEMES.find(z => z.id === S.theme && level(xp()).n >= z.lvl) || THEMES[0], st = document.documentElement.style;
  st.setProperty('--acc', th.acc); st.setProperty('--acc2', th.acc2);
}
function level(x) {
  let n = 1; while (50 * (n + 1) * n <= x) n++;
  const cur = 50 * n * (n - 1), next = 50 * (n + 1) * n;
  return { n, title: TITLES.filter(t => t[0] <= n).pop()[1], cur, next, x, pct: (x - cur) / (next - cur) };
}
function streak(test) {
  const first = allDates()[0]; if (!first) return 0;
  let d = today(), n = 0;
  const y = addDays(d, -1);
  if (!R(d).pause && !test(d)) d = y; // heute läuft noch
  while (d >= first) {
    if (R(d).pause) { if (test(d)) n++; d = addDays(d, -1); continue; }
    // Gestern noch nicht abgeschlossen → kann nachgetragen werden, Serie reißt (noch) nicht
    if (d === y && !R(d).closed && yGrace() && !test(d)) { d = addDays(d, -1); continue; }
    if (test(d)) { n++; d = addDays(d, -1); } else break;
  }
  return n;
}
function longest(test) {
  const ds = allDates(); if (!ds.length) return 0;
  let best = 0, cur = 0;
  for (let d = ds[0]; d <= today(); d = addDays(d, 1)) {
    if (R(d).pause) { if (test(d)) { cur++; best = Math.max(best, cur); } continue; }
    if (test(d)) { cur++; best = Math.max(best, cur); } else cur = 0;
  }
  return best;
}
function weekInfo(ws) {
  let planned = 0, done = 0, pts = 0, perf = 0; const st0 = startDate();
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), st = trainStatus(d);
    if (st0 && d < st0) continue; // vor dem Start zählt nichts
    if (st === 'done') done++;
    if (R(d).extra?.done) done++; // Zusatzeinheit
    if ((st !== 'rest' && st !== 'pause') || R(d).moved === 'skip') planned++; // ausgefallene Einheit bleibt offen
    if (d <= today()) { const p = dayPoints(d); pts += p.total; if (p.perfect) perf++; }
  }
  return { planned, done, pts, perf };
}
// 💀 Totenkopf: geplanter Trainingstag endet ohne Einheit (Mitternacht vorbei oder Tag abgeschlossen).
// Auch eine ausgefallene („fällt aus“) Einheit zählt. Pause-Tage nie.
function skullDay(d) {
  const x = R(d), st = startDate();
  if (x.pause || !st || d < st || d > today()) return false;
  const s = trainStatus(d), fin = (d < today() && !yPending(d)) || !!x.closed;
  return fin && (s === 'missed' || s === 'open' || x.moved === 'skip');
}
function skulls() {
  const st = startDate(); if (!st) return 0;
  let n = 0; for (let d = st; d <= today(); d = addDays(d, 1)) if (skullDay(d)) n++;
  return n;
}
const weekSkulls = ws => Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter(skullDay).length;
// Totenköpfe aus Wochen, die schon abgerechnet sind (Woche vorbei)
function paidSkulls() {
  const st = startDate(); if (!st) return 0;
  let n = 0; for (let ws = weekStart(st); addDays(ws, 6) < today(); ws = addDays(ws, 7)) n += weekSkulls(ws);
  return n;
}
// Neuer Totenkopf oder frische Wochenabrechnung? Einmal deutlich melden (beim Öffnen und nach jeder Eingabe)
function checkSkulls() {
  const k = skulls(), pd = paidSkulls();
  if (pd > (S.skullPaid || 0)) toast(`💀 Wochenabrechnung: ${pd - (S.skullPaid || 0)} ${pd - (S.skullPaid || 0) === 1 ? 'Totenkopf' : 'Totenköpfe'} · <b>−${nf((pd - (S.skullPaid || 0)) * SKULL_XP)} XP</b>`, 'bad');
  else if (k > (S.skullSeen || 0)) toast(`💀 Training verpasst<br><small>Kostet ${SKULL_XP} XP zum Wochenende – eine Zusatzeinheit gleicht aus</small>`, 'bad');
  if (k !== S.skullSeen || pd !== S.skullPaid) { S.skullSeen = k; S.skullPaid = pd; save(); }
}
// „Durchgezogen“: Tag mit mindestens 75 % der Tagesziele (bei 6 Zielen: 5). Pause-Tage überspringen, reißen nicht.
const DURCH = 0.75;
// Krank-Markierung ändert nichts: ein schon durchgezogener Tag zählt weiter, sonst wird er nur übersprungen
const durchTest = d => { const p = dayPoints(d, true); return p.all > 0 && p.hit >= Math.ceil(p.all * DURCH); };
durchTest.pauseCounts = true;
function longestWeeks() {
  const first = allDates()[0]; if (!first) return 0;
  let best = 0, cur = 0;
  for (let ws = weekStart(first); ws <= weekStart(today()); ws = addDays(ws, 7)) {
    const w = weekInfo(ws);
    if (w.planned > 0 && w.done >= w.planned) { cur++; best = Math.max(best, cur); } else if (ws !== weekStart(today())) cur = 0;
  }
  return best;
}
function weekStreak() {
  const first = allDates()[0]; if (!first) return 0;
  let ws = weekStart(today()), n = 0;
  const ok = w => w.planned > 0 && w.done >= w.planned;
  if (!ok(weekInfo(ws))) ws = addDays(ws, -7);
  while (ws >= weekStart(first)) { if (ok(weekInfo(ws))) { n++; ws = addDays(ws, -7); } else break; }
  return n;
}


/* ---------- Mutationen mit Feedback ---------- */
function commit(fn, immediate = true, d = SEL) {
  const before = dayPoints(d), lvB = level(xp()).n, sbB = sickBonus(d);
  const sfx = d === addDays(today(), -1) && SEL !== d ? ' (gestern)' : '';
  fn(); save();
  const after = dayPoints(d);
  // Jedes Ziel gibt pro Tag nur einmal Punkte und meldet sich nur einmal
  let marked = false;
  for (const i of after.items) {
    if (!i.hit || before.items.find(b => b.key === i.key && b.hit)) continue;
    const aw = (W(d).awarded ||= {});
    if (aw[i.key]) continue;
    aw[i.key] = true; marked = true;
    if (i.key === 'perfect') { const px = xpInfo().per[d]; toast(`🌟 Perfekter Tag${sfx} · <b>+${nf(px?.xp || 0)} XP</b>${px && px.mult > 1 ? ` (🔥 ×${mtxt(px.mult)} Serie)` : ''}`, 'lvl'); }
    else if (i.key === 'tread') toast(`⛰️ Laufband · +${BONUS_XP} XP, sobald der Tag perfekt ist`, 'pts');
    else toast(`✓ ${i.icon} ${esc(i.label)}${sfx} · <b>${after.hit}/${after.all}</b>`, 'pts');
    if (i.key === 'perfect') confetti();
  }
  if (marked) save();
  if (sickBonus(d) > sbB) toast(`🤒 Trotz Pause-Tag · <b>+${SICK_XP} XP</b> Bonus`, 'pts');
  checkSkulls();
  const lv = level(xp());
  if (lv.n > lvB && lv.n > (S.maxLevel || 1)) {
    S.maxLevel = lv.n; save(); toast(`⬆️ Level ${lv.n}: <b>${esc(lv.title)}</b>`, 'lvl'); confetti();
    // Freischaltungen melden: neuer Ring, neues Design
    if (ringTier(lv.n) > ringTier(lvB)) toast(`💍 Neuer Ring freigeschaltet: <b>${RING_TIERS[ringTier(lv.n)]}</b>`, 'lvl');
    THEMES.filter(th => th.lvl > lvB && th.lvl <= lv.n).forEach(th => toast(`🎨 Neues Design freigeschaltet: <b>${th.name}</b> – unter „Mehr“ auswählen`, 'lvl'));
  }
  immediate ? render() : scheduleRender();
}
const isTyping = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('#view') && /INPUT|TEXTAREA/.test(a.tagName) && a.type !== 'file'); };
function scheduleRender() { if (isTyping()) { DIRTY = true; return; } render(); }
document.addEventListener('focusout', () => setTimeout(() => { if (DIRTY && !isTyping()) { DIRTY = false; render(); } }, 60));

/* ---------- Motivation ---------- */
const MOTTOS = [
  'Jeder Tag auf Kurs ist ein Tag näher an Mallorca.',
  'Nicht perfekt. Konsequent.',
  'Die Waage schwankt, die Gewohnheit bleibt.',
  'Heute zählt mehr als gestern.',
  'Kleine Haken, große Wirkung.',
  'Du warst schon mal unter 90. Du weißt, wie es geht.',
  'Das Ziel ist der Strand im Juli und das Foto im September.',
  'Eiweiß rein, Ausreden raus.',
  '235 Watt fallen nicht vom Himmel – aber jede Einheit hilft.',
  'Disziplin ist, das Ziel nicht zu vergessen.',
  'Auf der Wiesn soll die Tracht passen, nicht spannen.',
];
const motto = () => MOTTOS[Math.floor(parse(today()) / 864e5) % MOTTOS.length];

/* =========================================================
   Rendering
   ========================================================= */
// Abschnitts-Überschrift und freundlicher leerer Zustand (nur Darstellung)
const secHead = (t, sub = '') => `<div class="sec"><h2>${t}</h2>${sub ? `<span>${sub}</span>` : ''}</div>`;
// Erklärungen stehen zugeklappt darunter, damit der Inhalt im Vordergrund bleibt
const hint = (t, txt) => `<details class="hint"><summary>${t}</summary><p>${txt}</p></details>`;
const emptyState = (icon, title, text = '', cta = '') => `<div class="es"><span class="es-ic">${icon}</span><b>${title}</b>${text ? `<p>${text}</p>` : ''}${cta}</div>`;
const bar = (v, max, cls = '') => `<div class="bar ${cls}"><i style="width:${clamp(max ? v / max * 100 : 0, 0, 100)}%"></i></div>`;

const RESCUE_BTNS = `<div class="btnrow"><button class="btn" data-act="snapload">Letzten Stand laden</button><label class="btn ghost" style="text-align:center">Backup laden<input type="file" accept="application/json,.json" hidden data-chg="import"></label></div>`;
// Warnung oben in der App: Daten unlesbar oder Speichern fehlgeschlagen
function safetyBar() {
  let bad = NOSAVE; try { bad ||= !!localStorage.getItem(RESCUE); } catch (e) { }
  if (bad) return `<div class="card alarm"><b>Deine Daten ließen sich nicht lesen</b><p>Sie sind noch da und werden nicht überschrieben. Lade den letzten gesicherten Stand oder ein Backup.</p>${RESCUE_BTNS}
    <div class="btnrow"><button class="btn sm ghost" data-act="rescuefile">Rettungsdatei speichern</button><button class="btn sm ghost" data-act="rescuedrop">Leer weitermachen</button></div></div>`;
  if (SAVEFAIL) return '<div class="card alarm"><b>Nicht gespeichert, der Speicher ist voll</b><p>Deine letzten Eingaben gehen verloren, wenn du die App schließt. Speicher jetzt ein Backup und mach danach Platz auf dem Handy oder entferne Zielbilder unter „Mehr“.</p><div class="btnrow"><button class="btn" data-act="export">Backup speichern</button></div></div>';
  return '';
}
const crashCard = () => `<div class="card alarm"><b>Diese Ansicht lässt sich nicht anzeigen</b><p>Ein Eintrag ist fehlerhaft. Deine Daten sind noch da.</p>${RESCUE_BTNS}<div class="btnrow"><button class="btn sm ghost" data-act="rescuefile">Rettungsdatei speichern</button></div></div>`;
function render() {
  day1Cut();
  DIRTY = false;
  applyTheme();
  $('#top').innerHTML = headerHTML();
  const pastBar = SEL !== today() && TAB !== 'mehr' && TAB !== 'todo'
    ? `<div class="pastbar"><span>${canEdit(SEL) ? `<b>Gestern</b>, änderbar bis ${yLock()} Uhr` : `🔒 <b>${SEL === addDays(today(), -1) ? 'Gestern' : esc(fmtD(SEL))}</b>, nur zum Ansehen`}</span><button class="btn sm" data-act="gotoday">Zu heute</button></div>` : '';
  const alarm = safetyBar();
  try { sessionStorage.setItem('zk-tab', TAB); } catch (e) { }
  const view = $('#view'), vk = TAB + SEL;
  view.classList.toggle('anim', vk !== UI.lastView); UI.lastView = vk; // Einblenden nur beim Wechsel, nicht bei jedem Haken
  const sy = window.scrollY, same = vk === UI.lastViewK, RSEL = '.mring,.ring,.stg';
  // Kreise bauen sich auf: beim Öffnen von 0, nach einer Eingabe vom alten Stand zum neuen
  const oldP = same ? [...view.querySelectorAll(RSEL)].map(e => e.style.getPropertyValue('--p')) : [];
  let body; try { body = VIEWS[TAB](SEL); } catch (e) { console.error(e); CHARTS = {}; body = crashCard(); }
  view.innerHTML = alarm + pastBar + body;
  if (same) window.scrollTo(0, sy); // gleiche Ansicht: Position halten
  UI.lastViewK = vk;
  growRings(view.querySelectorAll(RSEL), oldP);
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB));
  drawCharts();
  if (TAB === 'fortschritt') loadPhotos();
  renderSheet();
}

// Ja/Nein-Ziele (Supps, Sport, Wiegen, Foto) haben keinen Verlauf – dort keine Aufbau-Animation
const BIN_KEYS = new Set(['supps', 'train', 'tread', 'extra', 'weigh', 'photo']);
function growRings(els, oldP = []) {
  const todo = [];
  els.forEach((e, i) => { const to = e.style.getPropertyValue('--p'); if (to === '' || e.closest('.bin')) return;
    const from = oldP[i] ?? '0'; if (from === to) return;
    e.style.setProperty('--p', from); todo.push([e, to]); });
  if (!todo.length) return;
  requestAnimationFrame(() => requestAnimationFrame(() => todo.forEach(([e, to]) => e.style.setProperty('--p', to))));
}
// Offene Totenköpfe der laufenden Woche (verpasst minus Zusatzeinheiten) – ab Montag wieder 0
const openSkulls = (d = today()) => { const wd = Array.from({ length: 7 }, (_, i) => addDays(weekStart(d), i)); return Math.max(0, wd.filter(skullDay).length - wd.filter(z => R(z).extra?.done).length); };
// XP eines Tages: verdient (perfekter Tag + Quests + Zusatzeinheit) und maximal möglich
// Max = perfekter Tag (+ Laufband an Gym-Tagen, mit Serien-Multiplikator) + alle Quests + Zusatzeinheit nur Sa/So
const dayEarned = d => { const xi = xpInfo(); return (xi.per[d]?.xp || 0) + questsDone(d) * QUEST_XP + (R(d).extra?.done ? EXTRA_XP : 0) + sickBonus(d); };
const dayMax = d => { const xi = xpInfo(), m = xi.per[d]?.mult || (d === today() ? xi.mult : 1);
  return Math.round((PERFECT_XP + (planInfo(planOf(d)).type === 'gym' && !R(d).pause ? BONUS_XP : 0)) * m) + QUEST_MAX * QUEST_XP + ([0, 6].includes(dow(d)) ? EXTRA_XP : 0)
    + (R(d).pause ? SICK_XP + (planInfo(planOf(d)).type !== 'rest' ? SICK_XP : 0) : 0); };
// Serie perfekter Tage + Rekord: oben in der Kopfzeile neben den XP
function streakBtn() {
  const xi = xpInfo(), cur = xi.run, best = xi.best, m = multOf(cur);
  return `<button class="ws-streak hdr-streak m${m === 3 ? 3 : m === 2 ? 2 : m > 1 ? 15 : 1}" data-act="sheet" data-k="score" title="Perfekte Tage am Stück">${m > 1 ? `<span class="ws-mult">×${mtxt(m)}</span>` : ''}<b>🔥 ${cur}</b><small>Rekord ${best}</small></button>`;
}
function headerHTML() {
  const lv = level(xp()), isT = SEL === today();
  return `<div class="hdr">
    <div class="lvl" data-act="sheet" data-k="levels" title="${nf(lv.x)} XP – alle Level ansehen">
      <div class="lvl-badge t${ringTier(lv.n)}" style="--p:${lv.pct}"><span>${lv.n}</span></div>
      <div class="lvl-txt">
        <div class="lvl-top"><b>${esc(lv.title)}</b></div>
        <div class="xpbar"><i style="width:${Math.max(3, lv.pct * 100)}%"></i></div>
        <div class="lvl-sub"><span><b>${nf(lv.x)}</b> / ${nf(lv.next)} XP</span></div>
      </div>
    </div>
    ${streakBtn()}
    <div class="datenav">
      <button data-act="day" data-n="-1" aria-label="Vortag" ${SEL <= minDay() ? 'disabled' : ''}>‹</button>
      <label class="dlabel">${isT ? 'Heute' : esc(fmtD(SEL))}<input type="date" data-chg="seldate" value="${SEL}" min="${minDay()}" max="${today()}"></label>
      <button data-act="day" data-n="1" aria-label="Nächster Tag" ${isT ? 'disabled' : ''}>›</button>
    </div></div>`;
}

/* ----- HEUTE ----- */
function vHeute(d) {
  const x = R(d), g = G(d), t = totals(x), dp = dayPoints(d);
  let h = '';
  // „Gestern abschließen“ (morgens) und „Tag beenden“ (ab der Erinnerungszeit) stehen ganz oben
  const cc = d === today() ? closeCard() : '', ccTop = cc.includes('card closecard');
  if (ccTop) h += cc;
  // Grundansicht: Kernzahlen zum Gewicht, Tagesziele, Quests. Alles Weitere schaltet man unter Mehr → Zusatzfunktionen ein (S.show).
  h += extra('hero') ? `<div class="pgrid">${heroCard(d, dp)}</div>` : greetHTML(d, dp);
  h += weightNumbers() + (extra('goalcd') ? countdownBar() : '');
  // Gewicht nur zum Start (danach steckt das Wiegen als Ziel in der Tageskarte, der Verlauf unter Fortschritt)
  if (!sortedW().length) h += weightTile(d).replace('class="tile t-weight', 'class="tile wide t-weight');
  h += dayCard(d, dp, x, t, g) + (extra('strip') ? dayStrip(d) : '');
  const q = questCard(d);
  if (q) h += secHead('Quests', `${questsOf(d).filter(z => z.done).length} / ${QUEST_MAX}, je +${QUEST_XP} XP`) + q;
  if (d === today()) h += sideToday();
  if (cc && !ccTop) h += `<div class="cc-wrap">${cc}</div>`;
  // Kleine Karten stehen nur dann nebeneinander, wenn beide eingeschaltet sind
  const on = (k, f) => extra(k) ? f() : '', half = c => c.replace('class="card pc ', 'class="card pc half ');
  const pair = (a, fa, b, fb) => extra(a) && extra(b) ? half(fa()) + half(fb()) : on(a, fa) + on(b, fb);
  const cards = on('brain', brainCard) + on('top3', () => top3Card(d)) + on('plan', () => planCard(d))
    + pair('water', () => waterCard2(d, x, g), 'sleep', () => sleepCard2(d, x, g)) + on('move', () => moveCard(d, x)) + on('habits', () => habitsCard(d))
    + pair('read', () => readCard(d, x), 'motto', () => yearCard(d)) + on('check', () => checkinCard(d, x)) + on('streaks', () => streakCard(d)) + on('line', () => lineCard(d, x));
  if (cards) h += secHead('Extras') + `<div class="pgrid">${cards}</div>`;
  if (d === today() && d < DAY1) h += '<p class="muted" style="text-align:center;font-size:13px;margin:26px 0 0">Tag 1 ist der 1. Januar. Einträge von davor zählen dann nicht mit.</p>';
  if (d === today()) h += `<button class="pauselink" data-act="pause">${x.pause ? 'Pause beenden' : '🤒 Krank? Als Pause-Tag markieren'}</button>`;
  return h;
}

// Begrüßung oben auf „Heute“: Tageszeit, Datum und ein kurzer Satz zum Stand (nur Anzeige)
function greetHTML(d, dp) {
  const line = dp.pause && !dp.perfect ? `Pause-Tag · ${dp.hit} von ${dp.all} Zielen` : dp.perfect ? '🌟 Perfekter Tag' : `${dp.hit} von ${dp.all} Zielen`;
  return `<div class="greet"><h1>${d === today() ? 'Heute' : esc(fmtD(d, { weekday: 'long' }))}</h1><p>${esc(fmtD(d, { weekday: d === today() ? 'long' : undefined, day: 'numeric', month: 'long' }))} · ${line}</p></div>`;
}
/* ----- Dashboard-Kacheln ----- */
// Ziel-Karte oben auf Heute: großer Countdown, Zeit-Fortschritt und was beim Gewicht noch fehlt (Details unter Fortschritt)
function countdownBar() {
  // Mit ‹ › durch alle kommenden Ziele blättern (UI.cdI merkt sich die Position bis zum Neuladen)
  const t = today(), up = S.events.slice().sort((a, b) => a.date < b.date ? -1 : 1).filter(e => (e.end || e.date) >= t);
  if (!up.length) return '';
  const ci = clamp(UI.cdI || 0, 0, up.length - 1), nx = up[ci];
  const n = Math.max(0, diffDays(t, nx.date));
  const tg = nx.isGoal ? eventTarget(nx) : null, ws = sortedW(), first = ws[0], last = nowW(), rest = tg != null && last ? last.kg - tg : null;
  // Fortschritt nach Gewicht: wie viel vom Weg Startgewicht → Zielgewicht schon abgenommen ist
  const p = tg != null && first && first.kg > tg ? clamp((first.kg - last.kg) / (first.kg - tg), 0, 1) : 0;
  const kg = rest == null ? '' : `<div class="cd-kg"><small>Gewicht</small>${rest > 0 ? `<b>${nf(rest, 1)}<em> kg</em></b><span>noch bis ${nf(tg, 1)} kg</span>` : '<b class="good">✓</b><span>Ziel erreicht</span>'}</div>`;
  const img = evImg(nx);
  const nav = up.length > 1 ? `<div class="cd-nav"><button class="cd-arr" data-act="cdstep" data-n="-1" ${ci ? '' : 'disabled'} aria-label="Vorheriges Ziel">‹</button><span>${ci + 1} / ${up.length}</span><button class="cd-arr" data-act="cdstep" data-n="1" ${ci < up.length - 1 ? '' : 'disabled'} aria-label="Nächstes Ziel">›</button></div>` : '';
  return `<div class="cdown ${img ? 'has-img' : ''}" data-act="goto" data-to="fortschritt:#sec-goals" role="button" tabindex="0" style="--p:${p}">
    ${img ? `<span class="cd-bg" style="background-image:url('${img}')" aria-hidden="true"></span>` : `<span class="cd-wm" aria-hidden="true">${nx.icon}</span>`}
    <div class="cd-top"><span class="cd-ic">${nx.icon}</span><div class="grow"><small>${ci ? (ci === 1 ? 'Danach' : `Ziel ${ci + 1}`) : 'Dein nächstes Ziel'}</small><b>${esc(nx.name)}</b><span>${fmtD(nx.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div>${nav}</div>
    <div class="cd-mid"><div class="cd-n">${n > 0 ? `<b>${nf(n)}</b><span>${n === 1 ? 'Tag' : 'Tage'}<small>${wkTxt(n)}</small></span>` : '<b>🎉</b><span>Heute<small>ist es so weit</small></span>'}</div>${kg}</div>
    ${profileSVG(p)}
    <div class="cd-foot"><span>Start</span><span><b>${nf(p * 100)} %</b> der Etappe geschafft</span><span>Ziel</span></div>
  </div>`;
}
// Etappenprofil: Weg vom Startgewicht (links) zum Ziel (rechts); gelb = schon geschafft, Punkt = du
const PROF = [[0,.72],[.06,.66],[.12,.7],[.2,.5],[.27,.56],[.34,.36],[.4,.44],[.47,.28],[.54,.4],[.6,.2],[.66,.3],[.72,.12],[.78,.26],[.85,.18],[.92,.34],[1,.3]];
function profileSVG(p) {
  const W = 320, H = 64, pt = ([x, y]) => [x * W, y * H];
  const yAt = x => { for (let i = 1; i < PROF.length; i++) if (x <= PROF[i][0]) { const [x0, y0] = PROF[i - 1], [x1, y1] = PROF[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return PROF.at(-1)[1]; };
  const line = pts => pts.map((q, i) => (i ? 'L' : 'M') + pt(q).map(v => v.toFixed(1)).join(',')).join('');
  const area = pts => line(pts) + `L${(pts.at(-1)[0] * W).toFixed(1)},${H}L${(pts[0][0] * W).toFixed(1)},${H}Z`;
  const done = [...PROF.filter(q => q[0] < p), [p, yAt(p)]];
  const [dx, dy] = pt([p, yAt(p)]), [fx, fy] = pt(PROF.at(-1));
  return `<svg class="cd-prof" viewBox="0 0 ${W} ${H}" aria-label="Etappenprofil: ${Math.round(p * 100)} Prozent geschafft">
    <path class="pf-all" d="${area(PROF)}"/>${p > 0 ? `<path class="pf-done" d="${area(done)}"/>` : ''}
    <path class="pf-flag" d="M${fx - 1},${fy}v-16h11l-3,4l3,4h-10z"/>
    <circle class="pf-dot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="6" vector-effect="non-scaling-stroke"/></svg>`;
}
// Woche X · Tag Y seit Start (zählt jeden Kalendertag, auch Krank-Tage) + Durchzieh-Serie
function journeyRow() {
  const st = startDate(), t = today();
  const dn = st ? diffDays(st, t) + 1 : 0, wk = Math.floor((dn - 1) / 7) + 1, wd = ((dn - 1) % 7) + 1;
  const cur = streak(durchTest), best = longest(durchTest);
  return `<div class="journey">
    <div class="jr j-day"><small>📆 Dein Weg</small>${st ? `<b>Woche ${wk}</b><span>Tag ${dn} · ${(w => `${w.done}/${w.planned} Einheiten`)(weekInfo(weekStart(t)))}</span>` : `<b>Tag 0</b><span>Startet mit deinem ersten Eintrag</span>`}
      ${sportDots()}</div>
    <button class="jr j-streak ${cur >= 7 ? 'hot' : ''}" data-act="goto" data-to="fortschritt:#sec-streaks"><small>🔥 Durchgezogen</small><b>${cur} ${cur === 1 ? 'Tag' : 'Tage'}</b><span>am Stück · Rekord ${best}</span>
      <div class="flames">${cur ? '🔥'.repeat(Math.min(7, Math.ceil(cur / 3))) : '<span class="muted">heute starten</span>'}</div></button>
  </div>`;
}
// Sport-Balken Mo–So: grün = Training erledigt (Ruhetag zählt grün, sobald er erreicht ist), rot = verpasst
function sportDots() {
  const ws = weekStart(today()), t = today();
  return `<div class="wkdots sport">${Array.from({ length: 7 }, (_, i) => {
    const dd = addDays(ws, i), s = trainStatus(dd);
    if (dd < minDay()) return `<i class="gone"><b>${WD[dow(dd)][0]}</b></i>`;
    const cls = s === 'done' || (s === 'rest' && dd <= t) ? 'on' : s === 'pause' ? 'pause' : s === 'missed' ? 'miss' : dd === t ? 'now' : '';
    return `<i class="${cls}" title="${WD[dow(dd)]}: ${esc(planInfo(planOf(dd)).label)}"><b>${WD[dow(dd)][0]}</b></i>`;
  }).join('')}</div>`;
}
// Wochen-Streifen: jeden Tag antippen, um ihn auf dem Homescreen anzusehen und zu bearbeiten
function dayStrip(d) {
  const ws = weekStart(d), t = today(), st = startDate();
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const cell = x => {
    if (x < minDay()) return `<span class="ws-d gone"><small>${WD[dow(x)]}</small><em>${+x.slice(8)}.</em></span>`;
    const fut = x > t, dp = fut ? null : dayPoints(x), r = R(x);
    const p = dp && dp.all ? Math.min(1, dp.hit / dp.all) : 0;
    const before = st ? x < st : true, empty = !fut && !hasInput(r) && !r.pause;
    // Pause-Tag (krank): rotes Verletzungs-Kreuz am Ring (wie am großen Tagesring)
    const sick = !fut && !!r.pause;
    const mark = !fut && dp.perfect ? '🌟' : '';
    // Balken = Tagesergebnis: grün perfekt, gelb nicht perfekt (ab 50 %), rot unter 50 %; heute läuft noch
    // Balken grün = Sporteinheit erledigt (auch Zusatzeinheit), sonst grau; Ring immer blau, grün mit 🌟 nur am perfekten Tag
    const sc = !fut && (trainStatus(x, true) === 'done' || r.extra?.done) ? 'on' : '';
    const col = !fut && dp.perfect ? 'var(--acc)' : 'var(--acc2)';
    return `<button class="ws-d ${x === d ? 'sel' : ''} ${x === t ? 'today' : ''} ${fut ? 'fut' : ''} ${before && !fut && empty ? 'pre' : ''} ${sick ? 'sick' : ''}" title="${sick ? 'Pause-Tag (krank)' : ''}" ${fut ? 'disabled' : `data-act="pickday" data-d="${x}"`}>
      <small>${WD[dow(x)]}</small><span class="ws-r">${ring(p, col, mark, 34)}${sick ? '<i class="inj" aria-label="Pause-Tag"></i>' : ''}</span><em>${+x.slice(8)}.</em><i class="ws-sp ${sc}"></i></button>`;
  };
  // Kopf: Woche X deines Wegs + Durchgezogen-Serie; Zeile darunter: Einheiten der Woche
  const wkN = st ? Math.floor(diffDays(weekStart(st), ws) / 7) + 1 : 0, isCur = ws === weekStart(t), w = weekInfo(ws);
  const xi = xpInfo(), cur = xi.run, best = xi.best, m = multOf(cur), nx = cur < 3 ? 3 - cur : cur < 7 ? 7 - cur : cur < 20 ? 20 - cur : 0;
  return `<div class="card wstrip"><div class="ws-h"><button class="mini" data-act="wkstep" data-n="-7" ${ws <= minDay() ? 'disabled' : ''}>‹</button>
    <div class="ws-title"><b>${st ? `Woche ${wkN}` : 'Diese Woche'}${isCur && st ? ` · Tag ${diffDays(st, t) + 1}` : ''}</b><small>${isCur ? '' : `${fmtD(ws, { day: '2-digit', month: '2-digit' })} – ${fmtD(addDays(ws, 6), { day: '2-digit', month: '2-digit' })}`}</small></div>
    <button class="mini" data-act="wkstep" data-n="7" ${isCur ? 'disabled' : ''}>›</button>
</div>
    <div class="ws-row">${days.map(cell).join('')}</div>
    <div class="ws-f"><span>💪 <b>${w.done}/${w.planned}</b> Einheiten</span><span>${(() => {
      const k = days.filter(skullDay).length, ex = days.filter(z => R(z).extra?.done).length;
      if (k) return `<span class="bad">💀 ${k} · −${nf(k * SKULL_XP)} XP${days[6] >= t ? ' fällig am Sonntag' : ''}</span>${ex ? ` <span class="good">➕ ${ex} · +${nf(ex * EXTRA_XP)} XP</span>` : ''}`;
      if (ex) return `<span class="good">➕ ${ex} Bonus · +${nf(ex * EXTRA_XP)} XP</span>`;
      if (w.planned && w.done >= w.planned) return '<span class="good">✓ Woche geschafft</span>';
      return w.planned ? `noch ${w.planned - w.done} offen` : '';
    })()}</span></div></div>`;
}
const ring = (p, col, inner = '', size = 44) => `<span class="mring" style="--p:${clamp(p, 0, 1)};--c:${col};--s:${size}px"><span>${inner}</span></span>`;
// Kernzahlen oben auf Heute: abgenommen, Start, aktuell, Zielgewicht des nächsten Ziels, Tempo. Antippen öffnet die Ziele.
function weightNumbers() {
  const ws = sortedW(), t = today(); if (!ws.length) return '';
  const first = ws[0], last = nowW(), lost = first.kg - last.kg;
  const goal = S.events.slice().sort((a, b) => a.date < b.date ? -1 : 1).find(e => e.isGoal && e.date >= t && eventTarget(e) != null);
  const tg = goal ? eventTarget(goal) : null, need = tg != null ? first.kg - tg : null, rest = tg != null ? last.kg - tg : null;
  const wk = goal ? diffDays(t, goal.date) / 7 : 0, perWk = rest > 0 && wk > 0 ? rest / wk : null;
  const rate = pace();
  const cell = (l, v, sub = '') => `<div><small>${l}</small><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  return `<button class="card wnum" data-act="goto" data-to="${goal || !S.events.length ? 'fortschritt:#sec-goals' : 'sheet:wish'}">
    <div class="wn-top"><div><small>${lost < 0 ? 'Zugenommen' : 'Abgenommen'}</small><b class="wn-big">${nf(Math.abs(lost), 1)}<i> kg</i></b></div>
      ${rest == null ? '' : `<div class="wn-rest"><small>${rest > 0 ? 'Noch' : 'Zielgewicht'}</small><b>${rest > 0 ? `${nf(rest, 1)} kg` : '✓ erreicht'}</b></div>`}</div>
    ${need > 0 ? bar(Math.max(0, lost), need) : ''}
    <div class="wn-row">${cell('Start', nf(first.kg, 1), esc(fmtD(first.date, { day: 'numeric', month: 'short' })))}${cell(last.tr ? 'Trend' : 'Aktuell', nf(last.kg, 1), last.tr ? `Waage ${nf(ws.at(-1).kg, 1)}` : esc(fmtD(last.date, { day: 'numeric', month: 'short' })))}${tg == null ? '' : cell('Ziel', nf(tg, 1), `bis ${esc(fmtD(goal.date, { day: 'numeric', month: 'short' }))}`)}</div>
    ${perWk == null ? '' : `<div class="wn-pace">${rate == null ? '' : `<span>Tempo <b>${rate < 0 ? '+' : ''}${nf(Math.abs(rate), 2)} kg/Woche</b></span>`}<span>nötig <b>${nf(perWk, 2)} kg/Woche</b></span></div>`}
    ${goal || !S.events.length ? '' : '<div class="wn-cta">Wunschgewichte eintragen</div>'}
  </button>`;
}
function weightTile(d) {
  const ws = sortedW();
  if (!ws.length) return `<button class="tile t-weight glow" data-act="sheet" data-k="weigh">
    <div class="t-top"><span>⚖️ Gewicht</span></div><div class="t-big">–</div><div class="t-sub">Noch kein Startgewicht</div><div class="t-cta">Jetzt wiegen</div></button>`;
  const last = nowW(), lost = ws[0].kg - last.kg, diff = last.kg - targetAt(last.date);
  const isDay = isWeighDay(d), done = weighDone(d);
  const due = isDay && !done;
  // Motivation: verloren vs. noch offen bis zum nächsten Ziel mit Zielgewicht
  const goal = S.events.slice().sort((a, b) => a.date < b.date ? -1 : 1).find(e => e.isGoal && e.date >= today() && eventTarget(e) != null);
  const tg = goal ? eventTarget(goal) : null, need = tg != null ? ws[0].kg - tg : null, open = tg != null ? last.kg - tg : null;
  const p = need > 0 ? clamp(lost / need, 0, 1) : 0;
  return `<button class="tile t-weight ${due ? 'glow' : ''}" data-act="sheet" data-k="weigh">
    <div class="t-top"><span>⚖️ Gewicht</span>${ws.length > 1 ? `<span class="chipmini ${diff <= 0 ? 'good' : 'bad'}">${diff <= 0 ? 'vor Plan' : 'hinter Plan'}</span>` : ''}</div>
    <div class="wt-row">
      <div class="t-big">${nf(last.kg, 1)}<small> kg</small></div>
      <div class="wt-stats">
        <div><small>verloren</small><b class="${lost >= 0 ? 'good' : 'bad'}">${lost >= 0 ? '−' : '+'}${nf(Math.abs(lost), 1)}</b></div>
        ${open != null ? `<div><small>noch offen</small><b>${open > 0 ? nf(open, 1) : '✓'}</b></div>` : ''}
      </div></div>
    ${need > 0 ? `<div class="wt-bar"><i style="width:${p * 100}%"></i></div>
      <div class="t-sub">${nf(p * 100)} % geschafft bis ${goal.icon} ${esc(goal.name)} (${nf(tg, 1)} kg)</div>` : `<div class="t-sub">${Math.abs(lost) < 0.05 ? 'Startgewicht' : 'seit Start'}</div>`}
    <div class="t-cta">${due ? 'Heute wiegen' : isDay ? '✓ Erledigt' : 'Wiegen am ' + weighTxt()}</div></button>`;
}
function streakList() {
  return [['🔥', 'Durchgezogen', streak(durchTest)], ['💧', 'Wasser', streak(HT('water'))], ['🔥', 'Kalorien', streak(HT('kcal'))], ['👟', 'Schritte', streak(HT('steps'))],
    ['🌙', 'Schlaf', streak(HT('sleep'))], ['💊', 'Supplements', streak(HT('supps'))], ['🌟', 'Perfekt', streak(d => dayPoints(d).perfect)], ['📅', 'Wochen', weekStreak()]];
}
// Eine Karte für den Tag: oben Punkte & Weg zum perfekten Tag, darunter alle Ziele als Ringe zum Antippen.
// Erreichtes Ziel = Kreis füllt sich mit seiner Ringfarbe; offen = weiß mit Fortschrittsring.
function dayCard(d, dp, x, t, g, compact = false) {
  const st = trainStatus(d), p = planInfo(planOf(d)), hitOf = k => !!dp.items.find(i => i.key === k)?.hit;
  const trainP = st === 'done' ? 1 : p.type === 'gym' && x.gym ? x.gym.ex.filter(e => e.done).length / Math.max(1, x.gym.ex.length) : 0;
  const item = (target, key, pr, col, icon, val, lbl, bonus, xpTxt = '+XP') => {
    const hit = bonus ? pr >= 1 : hitOf(key), on = hit || pr > 0;
    const cls = `gl-i ${hit ? 'hit' : ''} ${on ? 'on' : ''} ${bonus ? 'bonus' : ''} ${BIN_KEYS.has(key) ? 'bin' : ''} ${key === 'steps' || key === 'sleep' ? 'seg' : ''}`;
    const badge = hit ? (bonus ? `<i class="gl-ok">✓</i><i class="gl-xp">${xpTxt}</i>` : '<i class="gl-ok">✓</i>') : '';
    return `<button class="${cls}" data-act="goto" data-to="${target}"><span class="gl-r">${ring(pr, col, icon, 64)}${badge}</span><b>${val}</b><small>${hit && !bonus ? '<em class="gl-tick">✓</em>' : ''}${lbl}</small></button>`;
  };
  const s = stepsOf(d), tread = !!x.gym?.treadmill;
  const goals = dp.items.filter(i => !i.bonus), hit = goals.filter(i => i.hit).length, all = goals.length;
  const pct = dp.all ? Math.min(1, dp.hit / dp.all) : 0;
  const xi = xpInfo(), px = xi.per[d];
  // Fluch: offene 💀 dieser Woche (verpasste Einheiten minus Zusatzeinheiten), Stufe 1 oder 2
  const wd = Array.from({ length: 7 }, (_, i) => addDays(weekStart(d), i));
  const curse = clamp(wd.filter(skullDay).length - wd.filter(z => R(z).extra?.done).length, 0, 3);
  // Der Anstieg: jedes Tagesziel ist ein Abschnitt, der sich mit dem Fortschritt füllt; oben wartet der perfekte Tag
  const part = { water: x.water / g.water, kcal: t.kcal / g.kcal, steps: s / g.steps, sleep: (x.sleepH || 0) / g.sleep, train: trainP };
  const ORD = ['sleep', 'supps', 'kcal', 'water', 'steps', 'train', 'weigh', 'photo'];
  const stages = goals.slice().sort((a, b) => ORD.indexOf(a.key) - ORD.indexOf(b.key));
  const climb = k => 100 - (30 + 70 * Math.pow(k / all, 1.9)); // Oberkante in %, unten flach, zum Gipfel steil
  const open = all - hit;
  const sub = dp.perfect ? `<b>+${nf(px?.xp || 0)} XP</b> verdient` : d === today() ? `Perfekt bringt <b>+${nf(PERFECT_XP * xi.mult)} XP</b>` : '';
  const mult = dp.perfect ? px?.mult : d === today() ? xi.mult : 1;
  const head = `<button class="climb" data-act="sheet" data-k="score" title="Ziele-Details">
      <span class="cl-top"><span class="cl-t">${dp.perfect ? 'Perfekter Tag' : open === 1 ? 'Noch 1 Ziel' : `Noch ${open} Ziele`}</span>
        ${sub ? `<span class="cl-s">${sub}</span>` : ''}</span>
      <span class="cl-hill" role="img" aria-label="${hit} von ${all} Zielen geschafft">${stages.map((z, k) => `<span class="stg k-${z.key} ${z.hit ? 'hit' : ''}" style="--p:${z.hit ? 1 : Math.min(.94, Math.max(0, part[z.key] || 0)).toFixed(3)};--a:${climb(k).toFixed(1)}%;--b:${climb(k + 1).toFixed(1)}%;--k:${Math.round(k / Math.max(1, all - 1) * 100)}%"><i>${z.icon}</i></span>`).join('')}</span>
      <span class="cl-ok" aria-hidden="true">${stages.map(z => `<i class="${z.hit ? 'on' : ''}">${z.hit ? '✓' : ''}</i>`).join('')}</span>
      <span class="cl-f"><span>${d === today() ? 'Heute' : 'An dem Tag'} <b>${nf(dayEarned(d))}</b> von ${nf(dayMax(d))} XP</span>${mult > 1 ? `<span>Serie <b>×${mtxt(mult)}</b></span>` : ''}</span>
      ${curse ? `<span class="cl-curse"><span class="cl-sk">${'<i>💀</i>'.repeat(curse)}</span><span>${['', 'Eine Einheit', 'Zwei Einheiten', 'Drei Einheiten'][curse]} verpasst. ${curse === 1 ? 'Eine Zusatzeinheit hebt den Fluch auf.' : 'Jede Zusatzeinheit nimmt einen Totenkopf weg.'}</span></span>` : ''}
    </button>`;
  const water = item('sheet:qwater', 'water', x.water / g.water, 'var(--acc2)', '💧', nf(x.water / 1000, 1) + ' l', 'Wasser'),
    kcal = item('sheet:qfood', 'kcal', t.kcal / g.kcal, t.kcal > g.kcal ? 'var(--bad)' : 'var(--acc2)', '🔥', nf(t.kcal), 'Kalorien'),
    steps = item('sheet:steps', 'steps', s / g.steps, 'var(--acc2)', '👟', s ? nf(s / 1000, 1) + 'k' : '–', dp.pause ? 'Schritte' : 'Schritte', dp.pause, `+${SICK_XP} XP`),
    sleep = item('sheet:sleep', 'sleep', x.sleepH != null ? x.sleepH / g.sleep : 0, 'var(--acc2)', '🌙', x.sleepH != null ? nf(x.sleepH, x.sleepH % 1 ? 1 : 0) + ' h' : '–', 'Schlaf'),
    supps = item('sheet:qsupps', 'supps', x.supps ? 1 : 0, 'var(--acc2)', '💊', x.supps ? '✓' : 'offen', 'Supps'),
    train = p.type === 'rest' ? '' : item('sheet:qtrain', 'train', dp.pause ? (sickTrain(d) ? 1 : Math.min(.99, trainP)) : trainP, 'var(--acc2)', p.icon, st === 'done' || sickTrain(d) ? '✓' : dp.pause ? 'Bonus' : 'offen', p.label, dp.pause, `+${SICK_XP} XP`),
    weigh = !isWeighDay(d) ? '' : (() => { const kg = S.weights.find(w => w.date === d)?.kg, ph = (S.photoDays?.[d] || 0) > 0;
      return item('sheet:weigh', 'weigh', kg != null ? 1 : 0, 'var(--acc2)', '⚖️', kg != null ? nf(kg, 1) : 'offen', 'Wiegen')
        + (isPhotoDay(d) ? item(ph ? 'sheet:weigh' : 'cam', 'photo', ph ? 1 : 0, 'var(--acc2)', '📸', ph ? '✓' : 'offen', 'Foto') : ''); })(),
    treadI = p.type !== 'gym' ? '' : item('sheet:qtread', 'tread', tread ? 1 : 0, 'var(--acc2)', '⛰️', tread ? '+' + BONUS_XP + ' XP' : 'Bonus', 'Laufband', true, '+' + BONUS_XP + ' XP'),
    extra = item('sheet:qextra', 'extra', x.extra?.done ? 1 : 0, 'var(--acc2)', '➕', 'Bonus', 'Extra', true, '+' + EXTRA_XP + ' XP');
  // Kacheln (Hauptziele) und Chips (Nebenziele) – Tippen öffnet wie bisher das jeweilige Fenster
  const tile = (target, key, pr, icon, val, sub, lbl, force) => {
    const h1 = hitOf(key) || !!force, w = Math.round(clamp(pr, 0, 1) * 100);
    return `<div class="gt gt-${key} ${h1 ? 'hit' : ''}" data-act="goto" data-to="${target}" role="button" tabindex="0">
      <span class="gt-ic">${icon}</span><b>${val}</b><small>${sub ? sub + ' · ' : ''}${lbl}</small><i class="gt-bar"><i style="width:${w}%"></i></i>${h1 ? '<i class="gt-ok">✓</i>' : ''}</div>`;
  };
  const chip = (target, key, done, icon, lbl, state, bonus) => `<button class="gchip ${done ? 'hit' : ''} ${bonus ? 'bonus' : ''}" data-act="goto" data-to="${target}"><span class="gc-ic">${icon}</span>${lbl}<em>${done ? '✓' : state}</em></button>`;
  const kg = isWeighDay(d) ? S.weights.find(w => w.date === d)?.kg : undefined, phd = (S.photoDays?.[d] || 0) > 0;
  const waterT = `<div class="gt gt-water ${hitOf('water') ? 'hit' : ''}" data-act="goto" data-to="sheet:qwater" role="button" tabindex="0">
      <small class="gt-lbl">Wasser</small><span class="gt-ic">💧</span><b>${nf(x.water / 1000, 1)} l</b><small>/ ${nf(g.water / 1000, 1)} l</small>
      <button class="gt-add" data-act="water" data-n="250">+ 250 ml</button>${hitOf('water') ? '<i class="gt-ok">✓</i>' : ''}</div>`;
  const kLow = t.kcal > 0 && t.kcal < kcalMin(d);
  const kcalT = tile('sheet:qfood', 'kcal', t.kcal / g.kcal, '🔥', nf(t.kcal), '', kLow ? `ab ${nf(kcalMin(d))}` : 'kcal').replace('class="gt gt-kcal', `class="gt gt-kcal ${t.kcal > g.kcal ? 'over' : ''}`);
  const stepsT = tile('sheet:steps', 'steps', s / g.steps, '👟', s ? nf(s / 1000, 1) + 'k' : '–', '', 'Schritte', s >= g.steps);
  const sleepT = tile('sheet:sleep', 'sleep', x.sleepH != null ? x.sleepH / g.sleep : 0, '🌙', x.sleepH != null ? nf(x.sleepH, x.sleepH % 1 ? 1 : 0) + 'h' : '–', '', 'Schlaf');
  const trainDone = st === 'done' || (dp.pause && sickTrain(d));
  const chips = [
    chip('sheet:qsupps', 'supps', x.supps, '💊', 'Supps', 'offen'),
    p.type === 'rest' ? '' : chip('sheet:qtrain', 'train', trainDone, p.icon, p.label, dp.pause ? 'Bonus' : 'offen', dp.pause),
    isWeighDay(d) ? chip('sheet:weigh', 'weigh', kg != null, '⚖️', 'Wiegen', 'offen') : '',
    isPhotoDay(d) ? chip(phd ? 'sheet:weigh' : 'cam', 'photo', phd, '📸', 'Foto', 'offen') : '',
    p.type !== 'gym' ? '' : chip('sheet:qtread', 'tread', tread, '⛰️', 'Laufband', '+' + BONUS_XP + ' XP', true),
    chip('sheet:qextra', 'extra', x.extra?.done, '➕', 'Bonus', '+', true)].join('');
  const score = `<div class="card dc-score ${curse ? 'cursed' : ''} ${dp.perfect ? 'perfect' : ''}">${head}</div>`;
  const pauseNote = dp.pause ? `<p class="gt-note">Pause-Tag: Schritte und Training sind freiwillig und bringen je +${SICK_XP} XP.</p>` : '';
  return `${score}<div class="sec"><h2>Tagesziele</h2><span>${hit} / ${all}</span></div>${pauseNote}
    <div class="gtiles ${compact ? 'two' : ''}">${compact ? kcalT + stepsT : waterT + kcalT + stepsT + sleepT}</div><div class="gchips">${chips}</div>`;
}
/* Gestern abschließen: Schritte & Co. werden oft erst am nächsten Morgen eingetragen */
// Tag, der gerade abgeschlossen wird (Abend: heute, Morgen-Rückfall: gestern)
const cdate = () => UI.cd || addDays(today(), -1);
// Gestern nachtragen/abschließen geht bis 8 Uhr, danach bleibt der Tag, wie er ist
// Sperrzeit = Uhrzeit der Erinnerung „Gestern ist verfallen“ (Standard 08:00, unter Mehr einstellbar)
const yLock = () => S.remind?.lock || '08:00';
// Einmalig: alte Frist 10 Uhr auf 8 Uhr stellen
if (!S.lock8) { if (S.remind?.lock === '10:00') S.remind.lock = '08:00'; S.lock8 = true; store(); }
const yPending = d => d === addDays(today(), -1) && !R(d).closed && yGrace();
const yGrace = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes() < hm(yLock()); };
function yesterdayOpen() {
  const y = addDays(today(), -1), x = R(y);
  if (!yGrace()) return null;
  // Erst ab dem Tag, an dem du gestartet bist (erster Tag mit echten Eingaben)
  const first = startDate();
  if (!first || first > y) return null;
  if (x.closed) return null;
  return { y, x, rows: openRows(y) };
}
// Alles, was an einem Tag noch offen ist – mit Eingabe direkt in der Zeile
function openRows(y) {
  const x = R(y), g = G(y), t = totals(x), p = planInfo(planOf(y)), st = trainStatus(y), isT = y === today();
  const dpY = dayPoints(y), P = k => dpY.items.find(i => i.key === k)?.pts || 0;
  const rows = [];
  // Jede Zeile: was offen ist, wie der Stand ist und wie man es direkt nachträgt
  if (x.water < g.water) rows.push({ icon: '💧', pts: P('water'), title: 'Wasser', info: `${nf(x.water / 1000, 2)} von ${nf(g.water / 1000, 1)} l`,
    ctl: `<div class="grow">${waterBar(x.water, y)}</div>` });
  if (!x.meals.length) rows.push({ icon: '🍽️', pts: P('kcal'), title: 'Ernährung', info: 'Noch keine Mahlzeit drin', ctl: `<button class="btn sm" data-act="ymeal">+ Mahlzeit nachtragen</button>` });
  else {
    if (t.kcal > g.kcal) rows.push({ icon: '🔥', pts: P('kcal'), title: 'Kalorien', info: `${nf(t.kcal - g.kcal)} kcal über dem Ziel`, ctl: '' });
    else if (t.kcal < kcalMin(y)) rows.push({ icon: '🔥', pts: P('kcal'), title: 'Kalorien', info: `erst ${nf(t.kcal)} kcal, mindestens ${nf(kcalMin(y))}`, ctl: `<button class="btn sm" data-act="ymeal">+ Mahlzeit nachtragen</button>` });
  }
  if (!x.pause && stepsOf(y) < g.steps) rows.push({ icon: '👟', pts: P('steps'), title: 'Schritte', info: x.steps ? `${nf(stepsOf(y))} von ${nf(g.steps)}` : `noch nicht eingetragen${x.gym?.treadmill ? ` (+${nf(treadSteps())} Laufband zählt automatisch)` : ''}`,
    ctl: `<input type="number" inputmode="numeric" placeholder="Schritte von Handy oder Uhr" data-chg="ysteps" value="${x.steps || ''}"><button class="btn sm">Speichern</button>` });
  if (x.sleepH == null || x.sleepH < g.sleep) rows.push({ icon: '🌙', pts: P('sleep'), title: 'Schlaf (Nacht davor)', info: x.sleepH == null ? 'noch leer' : `${nf(x.sleepH, 2)} h von ${nf(g.sleep, 1)} h`,
    ctl: `<input type="number" inputmode="decimal" step="0.25" placeholder="Stunden" data-chg="ysleep" value="${x.sleepH ?? ''}"><button class="btn sm">Speichern</button>` });
  if (!x.pause && (st === 'open' || st === 'missed')) {
    const info = p.type === 'gym' && x.gym ? `Gym ${esc(p.label)}: ${x.gym.ex.filter(e => e.done).length} von ${x.gym.ex.length} Übungen abgehakt` : p.type === 'rad' ? 'Radeinheit noch nicht eingetragen' : `${esc(p.label)} offen`;
    rows.push({ icon: '💪', pts: P('train'), title: 'Training', info, ctl: `<button class="btn sm" data-act="ytrain">Zum Training</button>` });
  }
  if (!x.pause && x.gym && x.gym.ex.some(e => e.done) && !x.gym.treadmill)
    rows.push({ icon: '⛰️', pts: 0, title: 'Laufband', info: `${S.treadmill.minutes} Min. gelaufen? Zählt +${nf(treadSteps())} Schritte`, ctl: `<button class="btn sm" data-act="ytread">Gelaufen</button>`, bonus: true });
  if (!x.supps) rows.push({ icon: '💊', pts: P('supps'), title: 'Supplements', info: isT ? 'Heute genommen?' : 'Gestern genommen?', ctl: `<button class="btn sm" data-act="ysupps">Genommen</button>` });
  const wsY = weekStart(y);
  if (isWeighDay(y) && !S.weights.some(w => w.date === y))
    rows.push({ icon: '⚖️', pts: P('weigh'), title: 'Wiegen', info: isT ? 'Heute ist Wiegetag' : 'Gestern war Wiegetag', ctl: `<input type="number" inputmode="decimal" step="0.1" placeholder="kg"><button class="btn sm" data-act="yweight">Speichern</button>` });
  if (isPhotoDay(y) && !(S.photoDays?.[y] > 0))
    rows.push({ icon: '📸', pts: P('photo'), title: 'Fortschrittsfoto', info: isT ? 'Heute ist Wiegetag' : 'Gestern war Wiegetag – Foto nachholen', ctl: `<label class="btn sm" style="text-align:center;flex:1">Foto aufnehmen<input type="file" accept="image/*" capture="user" hidden data-chg="yphoto"></label>` });
  return rows;
}
// Abend-Karte (ab der Erinnerungszeit) bzw. Morgen-Rückfall für gestern: kompakt, öffnet den Abschluss
function closeCard() {
  const t = today(), h = new Date().getHours(), y = yesterdayOpen();
  if (y) {
    const n = y.rows.filter(r => !r.bonus).length;
    return `<button class="card closecard warn" data-act="endday" data-d="${y.y}"><span class="cc-ic">🌅</span>
      <div class="grow"><b>Gestern abschließen</b><small>Noch bis ${yLock()} Uhr${n ? `, ${n} ${n === 1 ? 'Eintrag' : 'Einträge'} offen` : ''}</small></div><span class="cc-go">›</span></button>`;
  }
  const x = R(t);
  if (x.closed) return `<button class="closedline" data-act="endday" data-d="${t}">✅ Tag beendet. Antworten ansehen oder ändern</button>`;
  // Erst ab der Erinnerungszeit (Standard 22:00, einstellbar unter Mehr)
  const [rh, rm] = (S.remind?.time || '22:00').split(':').map(Number), now = new Date();
  if (now.getHours() * 60 + now.getMinutes() < rh * 60 + rm || (startDate() || t) > t) return '';
  const n = openRows(t).filter(r => !r.bonus).length;
  return `<button class="card closecard" data-act="endday" data-d="${t}"><span class="cc-ic">🌙</span>
    <div class="grow"><b>Tag beenden</b><small>${n ? `${n} ${n === 1 ? 'Eintrag' : 'Einträge'} offen, dann` : 'Alles eingetragen, jetzt'} vier Fragen</small></div><span class="cc-go">›</span></button>`;
}
// Tag beenden in fünf Schritten: 1. Offenes eintragen, 2.–5. Fragen. Antworten liegen in S.days[d].j
// ({ g: gut, s: scheiße, l: gelernt, b: besser als gestern 1/0/−1, w: warum }) und werden beim Tippen gespeichert.
const JQ = [['g', 'Was war {t} gut?', 'Auch Kleines zählt'], ['s', 'Was war {t} scheiße?', 'Raus damit'], ['l', 'Habe ich {t} etwas gelernt?', 'Über mich, andere oder irgendwas']];
const jOn = d => R(d).j || {};
const jHas = d => { const j = R(d).j; return !!j && (!!(j.g || j.s || j.l || j.w) || j.b != null); };
function endDaySheet(d, shHead) {
  const rows = openRows(d), must = rows.filter(r => !r.bonus).length, dp = dayPoints(d), isT = d === today(), n = UI.ed = clamp(UI.ed || 0, 0, 4), j = jOn(d), w = isT ? 'heute' : 'gestern';
  const head = shHead(isT ? 'Tag beenden' : `${esc(fmtD(d))} beenden`) + `<div class="ed-st" role="img" aria-label="Schritt ${n + 1} von 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
  const nav = (txt, act = 'ednext') => `<div class="btnrow ed-nav">${n ? '<button class="btn ghost" data-act="edback">Zurück</button>' : ''}<button class="btn" data-act="${act}">${txt}</button></div>`;
  if (n === 0) return head + `<div class="ed-sum"><div class="ring" style="--p:${dp.all ? Math.min(1, dp.hit / dp.all) : 0}"><div><b>${dp.hit}</b><small>/ ${dp.all} Ziele</small></div></div>
      <div>${must ? `<b>Fehlt noch etwas?</b><small>${must === 1 ? 'Ein Eintrag ist' : `${must} Einträge sind`} offen</small>` : '<b class="good">Alles eingetragen ✓</b><small>Weiter mit deinen vier Fragen</small>'}</div></div>`
    + rows.map(r => `<div class="yrow"><div class="yhead"><span class="yic">${r.icon}</span><div class="grow"><b>${esc(r.title)}</b>${r.bonus ? ' <small class="muted">Bonus</small>' : ''}<div class="last" style="margin:0">${r.info}</div></div></div>${r.ctl ? `<div class="inrow ybtns">${r.ctl}</div>` : ''}</div>`).join('')
    + nav(must ? 'Weiter, Rest bleibt offen' : 'Weiter');
  if (n < 4) {
    const [k, q, ph] = JQ[n - 1];
    return head + `<div class="ed-q"><label for="jin">${q.replace('{t}', w)}</label><textarea id="jin" class="brain" rows="4" maxlength="1000" data-jq="${k}" placeholder="${ph}">${esc(j[k] || '')}</textarea>${nav(j[k] ? 'Weiter' : 'Überspringen')}</div>`;
  }
  const y = addDays(d, -1), st = startDate(), py = st && y >= st ? dayPoints(y) : null;
  return head + `<div class="ed-q"><h4>${isT ? 'War ich heute besser als gestern?' : 'War ich gestern besser als am Tag davor?'}</h4>
    ${py ? `<p class="muted">Deine Ziele: ${isT ? 'gestern' : 'am Tag davor'} ${py.hit} von ${py.all}, ${w} ${dp.hit} von ${dp.all}. Entscheiden tust du.</p>` : ''}
    <div class="seg" role="group">${[[1, 'Ja'], [0, 'Gleich'], [-1, 'Nein']].map(([v, l]) => `<button class="${j.b === v ? 'on' : ''}" data-act="jbetter" data-v="${v}" aria-pressed="${j.b === v}">${l}</button>`).join('')}</div>
    <textarea class="brain" rows="3" maxlength="1000" data-jq="w" aria-label="Woran lag es?" placeholder="Woran lag es?">${esc(j.w || '')}</textarea>${nav(R(d).closed ? 'Fertig' : 'Tag beenden', 'yclose')}</div>`;
}
// Antworten beim Tippen festhalten; geschrieben wird kurz danach und beim Verlassen
let JT = 0;
function jEdit(d) { return d === today() || yPending(d); }
document.addEventListener('input', e => {
  const k = e.target.dataset?.jq, d = UI.sheet?.kind === 'endday' && UI.sheet.date; if (!k || !d || !jEdit(d)) return;
  const v = e.target.value.trim(), j = (W(d).j ||= {}); if (v) j[k] = v; else delete j[k];
  const b = $('#sheet [data-act=ednext]'); if (b) b.textContent = v ? 'Weiter' : 'Überspringen';
  clearTimeout(JT); JT = setTimeout(store, 400);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(JT); store(); } });

/* ---------- Rückblick auf die Abendfragen ---------- */
const JSTOP = new Set(('aber alle allem allen aller alles also als am an ans auch auf aus bei beim bin bis bisschen bist da dabei dadurch dafür dagegen daher damit danach dann daran darauf darf das dass dazu dein deine dem den denn der des deshalb die dies diese diesem diesen dieser dieses doch dort du durch ein eine einem einen einer eines einfach eher eigentlich endlich er erst es etwas euch euer extrem fast für ganz ganze ganzen gar geht gegen gehabt gemacht genau genug gerade gern gerne gestern gewesen gibt ging gleich gut gute guten guter gutes hab habe haben halt hat hatte hatten hätte heute heut hier hin hinter ich ihm ihn ihr ihre im immer in ins irgendwie ist ja jede jeden jeder jedes jetzt kam kann kaum kein keine keinen keiner können könnte konnte lang lange länger leider machen macht mag mal man manchmal mehr mein meine meinem meinen meiner mich mir mit morgen morgens muss musste nach nicht nichts nie noch nun nur ob oder ohne richtig schlecht schlechte schon sehr sein seine seit selbst sich sie sind so sogar soll sollte sondern sonst tag tage tagen total trotz trotzdem über überhaupt um und uns unser unter viel viele vielen vielleicht vom von vor war waren warum was weg weil weiter wenig weniger wenn wer werde werden wie wieder will wir wird wirklich wo wollte worden wurde würde zeit ziemlich zu zum zur zwar zwei scheiße scheisse scheiß besser super okay abend abends mittag nachmittag uhr ne nen').split(' '));
// Wörter, die an mindestens zwei Tagen vorkommen (jeder Tag zählt einmal)
function jWords(ds, k) {
  const m = new Map();
  for (const d of ds) for (const [lo, w] of new Map([...(jOn(d)[k] || '').matchAll(/\p{L}{3,}/gu)].map(z => [z[0].toLowerCase(), z[0]]))) {
    if (JSTOP.has(lo)) continue; const e = m.get(lo) || { w, n: 0 }; e.n++; if (/^\p{Lu}/u.test(w)) e.w = w; m.set(lo, e);
  }
  return [...m].filter(z => z[1].n > 1).sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)).slice(0, 8).map(([lo, e]) => ({ lo, ...e }));
}
const jDays = () => Object.keys(S.days).filter(jHas).sort();
const jHit = (t, lo) => [...(t || '').matchAll(/\p{L}{3,}/gu)].some(z => z[0].toLowerCase() === lo);
function jRange() { const r = UI.jrg || 'm', t = today(), all = jDays(); return r === 'm' ? all.filter(d => d > addDays(t, -30)) : r === 'y' ? all.filter(d => d.slice(0, 4) === t.slice(0, 4)) : all; }
function journalHTML(shHead) {
  const all = jDays(), ds = jRange(), k = UI.jk || 'l', n = v => ds.filter(d => jOn(d).b === v).length, up = n(1), eq = n(0), dn = n(-1), sum = up + eq + dn;
  const seg = (cur, act, l) => `<div class="seg">${l.map(([v, t]) => `<button class="${cur === v ? 'on' : ''}" data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
  let h = shHead('Meine Tage im Rückblick') + seg(UI.jrg || 'm', 'jrange', [['m', '30 Tage'], ['y', today().slice(0, 4)], ['a', 'Alles']]);
  if (!ds.length) return h + `<div class="empty">${all.length ? 'In diesem Zeitraum gibt es keine Antworten.' : 'Hier sammeln sich deine Antworten, sobald du abends deinen Tag beendest.'}</div>`;
  if (sum) h += `<div class="jr-b"><b>An ${up} von ${sum} Tagen besser als am Vortag</b><span class="jr-bar" aria-hidden="true">${[[up, 'u'], [eq, 'e'], [dn, 'd']].map(([v, c]) => v ? `<i class="${c}" style="flex:${v}"></i>` : '').join('')}</span><small>${up} besser, ${eq} gleich, ${dn} schlechter</small></div>`;
  // Was an besseren Tagen anders war – erst ab 5 Tagen je Seite, sonst wäre es Zufall
  const A = ds.filter(d => jOn(d).b === 1), B = ds.filter(d => jOn(d).b != null && jOn(d).b !== 1);
  if (A.length >= 5 && B.length >= 5) {
    const av = (l, f) => { const v = l.map(f).filter(z => z != null && z > 0); return v.length >= 5 ? v.reduce((a, z) => a + z, 0) / v.length : null; };
    const f = [['Schlaf', d => R(d).sleepH, v => `${nf(v, 1)} h`, .3], ['Schritte', stepsOf, v => nf(Math.round(v / 100) * 100), 800], ['Ziele geschafft', d => { const p = dayPoints(d); return p.all ? p.hit / p.all * 100 : null; }, v => `${nf(v)} %`, 8]]
      .map(([l, g, fm, tol]) => { const a = av(A, g), b = av(B, g); return a != null && b != null && Math.abs(a - b) >= tol ? `<li>${l}: <b>${fm(a)}</b>, sonst ${fm(b)}</li>` : ''; }).join('');
    if (f) h += `<div class="jr-d"><b>An deinen besseren Tagen</b><ul>${f}</ul></div>`;
  }
  const L = { g: 'Gut', s: 'Scheiße', l: 'Gelernt' }, ws = jWords(ds, k), tag = ws.some(z => z.lo === UI.jt) ? UI.jt : null;
  h += seg(k, 'jkind', Object.entries(L));
  if (ws.length) h += `<p class="jr-t">Kam öfter vor</p><div class="quick jr-w">${ws.map(z => `<button class="${tag === z.lo ? 'on' : ''}" data-act="jtag" data-v="${esc(z.lo)}" aria-pressed="${tag === z.lo}">${esc(z.w)} ${z.n}×</button>`).join('')}</div>`;
  const list = ds.filter(d => jOn(d)[k] && (!tag || jHit(jOn(d)[k], tag))).reverse(), max = UI.jall ? list.length : 20;
  h += list.length ? list.slice(0, max).map(d => `<div class="jr-e"><small>${esc(fmtD(d, { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' }))}</small><p>${esc(jOn(d)[k])}</p></div>`).join('') : '<div class="empty">Dazu hast du noch nichts geschrieben.</div>';
  if (list.length > max) h += `<button class="btn ghost wide" data-act="jmore">Alle ${list.length} anzeigen</button>`;
  return h + '<button class="btn ghost wide" data-act="jcopy" style="margin-top:12px">Diesen Zeitraum als Text kopieren</button>';
}
function jText(ds) {
  return ds.map(d => { const j = jOn(d); return [fmtD(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), j.g && 'Gut: ' + j.g, j.s && 'Scheiße: ' + j.s, j.l && 'Gelernt: ' + j.l, j.b != null && `Besser als am Vortag: ${j.b > 0 ? 'ja' : j.b < 0 ? 'nein' : 'gleich'}${j.w ? ', ' + j.w : ''}`, j.b == null && j.w && 'Notiz: ' + j.w].filter(Boolean).join('\n'); }).join('\n\n');
}
function journalCard() {
  const ds = jDays(), last = ds.filter(d => jOn(d).l).at(-1);
  return secHead('Meine Tage', ds.length ? `${ds.length} ${ds.length === 1 ? 'Tag' : 'Tage'} beantwortet` : '') + `<div class="card">${last ? `<p class="jr-l"><small>Zuletzt gelernt, ${esc(fmtD(last, { day: 'numeric', month: 'long' }))}</small>${esc(jOn(last).l)}</p>` : `<p class="muted" style="margin:0 0 12px">${ds.length ? 'Was gut war, was nicht und was du gelernt hast.' : 'Beende abends deinen Tag mit vier Fragen. Hier siehst du dann, was dich beschäftigt hat und woran du gewachsen bist.'}</p>`}
    ${ds.length ? '<button class="btn ghost wide" data-act="journal">Rückblick öffnen</button>' : ''}${(e => e ? `<button class="btn ghost wide" data-act="period" style="margin-top:10px">${isYearEnd(e) ? 'Jahresrückblick' : 'Monatsrückblick'} ${isYearEnd(e) ? e.slice(0, 4) : esc(perName(e))} ansehen</button>` : '')(perLast())}</div>`;
}

function edGo(n) { UI.ed = (UI.ed || 0) + n; document.activeElement?.blur?.(); renderSheet(); const el = $('#sheet .sh'); if (el) el.scrollTop = 0; }
function yAfter() { if (UI.sheet?.kind === 'endday') renderSheet(); }

// 159 Tage → "22 Wo. 5 T."
const wkTxt = n => { const w = Math.floor(n / 7), r = n % 7; return [w ? `${w} Wo.` : '', r ? `${r} ${r === 1 ? 'Tag' : 'Tage'}` : ''].filter(Boolean).join(' ') || 'heute'; };
// Ziele als Zeitstrahl: nächstes Ziel groß, die weiteren darunter, jeweils mit Countdown, Zeit-Fortschritt und Zielgewicht
function goalsCard() {
  const t = today(), st = startDate() || t, last = nowW();
  const up = S.events.slice().sort((a, b) => a.date < b.date ? -1 : 1).filter(e => (e.end || e.date) >= t);
  if (!up.length) return `<div class="card goals"><b>🎯 Alle Ziele geschafft 🎉</b><p class="muted">Zeit für ein neues? Unter „Mehr“ legst du es in Sekunden an.</p></div>`;
  const prog = e => { const all = diffDays(st, e.date); return all > 0 ? clamp(diffDays(st, t) / all, 0, 1) : 1; };
  const first = sortedW()[0];
  // Gewicht: Start → aktuell (Trend) → Ziel; „Plan“ = wo die Zielkurve beim letzten Wiegen lag
  const kgInfo = e => {
    const tg = eventTarget(e); if (tg == null || !e.isGoal) return null;
    if (!first || !last) return { tg };
    const need = first.kg - tg, lost = first.kg - last.kg, rest = last.kg - tg, plan = last.kg - targetAt(last.date);
    return { tg, lost, need, rest, plan, p: need > 0 ? clamp(lost / need, 0, 1) : 1 };
  };
  const planTxt = k => k.plan == null || sortedW().length < 2 ? '' : Math.abs(k.plan) < 0.1 ? '<span class="good">genau im Plan</span>'
    : k.plan < 0 ? `<span class="good">${nf(-k.plan, 1)} kg vor Plan</span>` : `<span class="bad">${nf(k.plan, 1)} kg hinter Plan</span>`;
  const [nx, ...more] = up, n = diffDays(t, nx.date), k = kgInfo(nx), perWk = k?.rest != null && n > 0 ? k.rest / (n / 7) : null;
  const rate = pace();
  const needOf = (e, kk) => { const m = diffDays(t, e.date); return kk?.rest != null && kk.rest > 0 && m > 0 ? kk.rest / (m / 7) : null; };
  const bars = (e, kk) => `<div class="g-bars">
      <div class="g-bl"><small>⏳ Zeit</small><div class="g-bar"><i style="width:${prog(e) * 100}%"></i></div></div>
      ${kk?.p != null ? `<div class="g-bl"><small>⚖️ Gewicht</small><div class="g-bar kg"><i style="width:${kk.p * 100}%"></i></div></div>` : ''}</div>`;
  const gimg = evImg(nx);
  return `<div class="card goals ${gimg ? 'has-img' : ''}">${gimg ? `<span class="g-bg" style="background-image:url('${gimg}')" aria-hidden="true"></span>` : ''}
    <div class="g-next">
      <div class="g-ic">${nx.icon}</div>
      <div class="grow"><small>Nächstes Ziel · ${fmtD(nx.date, { day: '2-digit', month: 'long', year: 'numeric' })}</small><h3>${esc(nx.name)}</h3></div>
      <div class="g-count"><b>${nf(n)}</b><small>Tage · ${wkTxt(n)}</small></div>
    </div>
    ${k?.p != null ? profileSVG(k.p) : ""}${bars(nx, k)}
    ${k?.p != null ? `<div class="g-kg">
        <div><small>Start</small><b>${nf(first.kg, 1)}</b></div><span class="g-arr">→</span>
        <div class="now"><small>${last.tr ? 'Trend' : 'Aktuell'}</small><b>${nf(last.kg, 1)}</b></div><span class="g-arr">→</span>
        <div class="tg"><small>Ziel</small><b>${nf(k.tg, 1)}</b></div></div>
      <div class="g-meta"><span>${k.lost >= 0 ? `<b class="good">−${nf(k.lost, 1)} kg</b> verloren` : `<b class="bad">+${nf(-k.lost, 1)} kg</b>`}</span>
        <span>${k.rest > 0 ? `noch <b>${nf(k.rest, 1)} kg</b>` : '<b class="good">✓ Zielgewicht erreicht</b>'}</span>${planTxt(k) ? `<span>${planTxt(k)}</span>` : ''}</div>
      ${perWk != null && k.rest > 0 ? `<div class="g-pace"><div class="gp-need"><small>Nötig ab jetzt</small><b>${nf(perWk, 2)} kg</b><small>pro Woche</small></div>
        <div class="gp-is ${rate == null ? '' : rate >= perWk ? 'ok' : 'low'}"><small>${rate == null ? 'Dein Tempo' : 'Dein Tempo (Trend)'}</small><b>${rate == null ? '–' : (rate >= 0 ? '' : '+') + nf(Math.abs(rate), 2) + ' kg'}</b><small>${rate == null ? 'ab 2 Wiegungen' : rate >= perWk ? '✓ reicht' : 'zu langsam'}</small></div></div>` : ''}`
      : nx.isGoal ? `<div class="g-meta"><span>${k ? `Ziel <b>${nf(k.tg, 1)} kg</b>` : 'Noch ohne Zielgewicht'}${first ? '' : ' · Dein Gewichtsverlauf startet mit dem ersten Wiegen'}</span>${k ? '' : ''}</div>` : ''}
    ${more.length ? `<div class="g-line">${more.map(e => { const kk = kgInfo(e), w = needOf(e, kk), done = kk?.rest != null && kk.rest <= 0; return `<div class="g-row"><span class="g-dot">${e.icon}</span>
      <div class="grow"><b>${esc(e.name)}</b><small>${fmtD(e.date, { day: 'numeric', month: 'long', year: 'numeric' })}</small>${kk ? `<div class="g-3">
        <div><small>Noch abnehmen</small><b>${kk.rest == null ? '–' : done ? '<span class="good">✓ erreicht</span>' : nf(kk.rest, 1) + ' kg'}</b></div>
        <div><small>Ziel</small><b>${nf(kk.tg, 1)} kg</b></div>
        <div><small>Pro Woche</small><b class="${w != null && rate != null && rate < w ? 'bad' : ''}">${w == null ? '–' : nf(w, 2) + ' kg'}</b></div></div>` : ''}</div></div>`; }).join('')}</div>` : ''}
    ${wishOpen().length ? `<button class="btn ghost wide" data-act="sheet" data-k="wish" style="margin-top:12px">${wishOpen().length === 1 ? 'Wunschgewicht' : 'Wunschgewichte'} festlegen</button>` : ''}
    <div class="motto">„${esc(motto())}“</div>
  </div>`;
}
function heroHTML() {
  const t = today();
  const evs = S.events.slice().sort((a, b) => a.date < b.date ? -1 : 1);
  const upcoming = evs.filter(e => (e.end || e.date) >= t);
  const first = upcoming.find(e => e.isGoal) || upcoming[0];
  if (!first) return `<div class="card hero"><h2>Alle Ziele erreicht 🎉</h2><p class="muted">Leg unter „Mehr“ neue Termine an.</p></div>`;
  // Ausgewähltes Ziel (antippen oder mit ‹ › durchblättern), Standard: das nächste
  const goal = upcoming.find(e => e.id === UI.heroGoal) || first;
  const gi = upcoming.indexOf(goal);
  const chips = upcoming.map(e => {
    const n = diffDays(t, e.date), run = e.end && n <= 0;
    const lbl = run ? `noch ${diffDays(t, e.end)} T` : n === 0 ? 'heute' : `${nf(n)} T`;
    return `<button class="evchip ${e === goal ? 'on' : ''}" data-act="herogoal" data-id="${esc(e.id)}"><span>${e.icon}</span><b>${lbl}</b><small>${esc(e.name)}</small></button>`;
  }).join('');
  const n = diffDays(t, goal.date), tg = eventTarget(goal), last = nowW();
  const rest = tg != null && last ? last.kg - tg : null, perWk = rest != null && n > 0 ? rest / (n / 7) : null;
  const nav = upcoming.length > 1 ? `<div class="hero-nav"><button data-act="herostep" data-n="-1" ${gi === 0 ? 'disabled' : ''} aria-label="Vorheriges Ziel">‹</button><button data-act="herostep" data-n="1" ${gi === upcoming.length - 1 ? 'disabled' : ''} aria-label="Nächstes Ziel">›</button></div>` : '';
  return `<div class="card hero">
    <div class="hero-top"><span class="hero-ic">${goal.icon}</span><div class="grow"><div class="muted">${goal === first ? 'Nächstes Ziel' : `Ziel ${gi + 1} von ${upcoming.length}`}</div><h2>${esc(goal.name)}</h2><div class="muted">${fmtD(goal.date, { day: '2-digit', month: 'long', year: 'numeric' })}</div></div>${nav}</div>
    <div class="hero-count"><b>${nf(n)}</b><span>Tage<br>${wkTxt(n)}</span>${tg != null ? `<div class="hero-tg"><small>Zielgewicht</small><b>${nf(tg, 1)} kg</b></div>` : goal.isGoal ? `<div class="hero-tg"><small>Zielgewicht</small><b style="font-size:13px">nach dem<br>1. Wiegen</b></div>` : ''}</div>
    ${rest != null ? `<div class="hero-sub">${rest > 0 ? `Noch <b>${nf(rest, 1)} kg</b> bis dahin · ${nf(perWk, 2)} kg pro Woche` : '<b class="good">✓ Zielgewicht erreicht</b>'}</div>` : ''}
    <div class="motto">„${esc(motto())}“</div>
    <div class="evrow">${chips}</div></div>`;
}
function pointsCard(d, dp) {
  if (dp.pause) return '';
  const pct = dp.all ? Math.min(1, dp.hit / dp.all) : 0;
  const ws = weekStart(d), w = weekInfo(ws), lw = weekInfo(addDays(ws, -7)), diff = w.perf - lw.perf;
  return `<div class="card pts">
    <div class="ring" style="--p:${pct}"><div><b>${dp.hit}</b><small>/ ${dp.all} Ziele</small></div></div>
    <div class="grow"><div class="lbl">Tagesziele</div>
      <div class="chips">${dp.items.map(i => `<span class="chip ${i.hit ? 'hit' : ''} ${i.bonus ? 'bonus' : ''}" title="${esc(i.label)}">${i.icon} ${i.bonus ? (i.hit ? '+' + i.xp + ' XP' : 'Bonus') : i.hit ? '✓' : ''}</span>`).join('')}</div>
      <div class="wk">Woche: 🌟 <b>${w.perf}</b>/7 perfekte Tage ${lw.perf || w.perf ? `<span class="${diff >= 0 ? 'good' : 'bad'}">${diff > 0 ? '▲ ' + diff : diff < 0 ? '▼ ' + -diff : '='} zur Vorwoche</span>` : ''}</div>
    </div></div>`;
}
function weighForm() {
  return `<div class="inrow"><input type="number" inputmode="decimal" step="0.1" placeholder="Gewicht in kg" id="wkg"><button class="btn" data-act="addweight">Speichern</button></div>`;
}
// Wiegetag-Aufgaben: Gewicht + Fortschrittsfoto (nur an diesem Tag mit Eingabe)
function weighTasks(d) {
  const kg = S.weights.find(w => w.date === d)?.kg ?? null;
  const photo = (S.photoDays?.[d] || 0) > 0, pday = isPhotoDay(d);
  return `<div class="wtask"><div class="yhead"><span class="yic">⚖️</span><div class="grow"><b>Wiegen</b><div class="last" style="margin:0">${kg != null ? `✓ ${nf(kg, 1)} kg eingetragen` : 'Am besten morgens, nüchtern, nach dem Klo'}</div></div><span class="ypts">${kg != null ? '✓' : '⚖️'}</span></div>
      ${kg == null ? `<div class="inrow ybtns">${`<input type="number" inputmode="decimal" step="0.1" placeholder="Gewicht in kg" id="wkg"><button class="btn sm" data-act="addweight">Speichern</button>`}</div>` : ''}</div>
    ${!pday ? '' : `<div class="wtask"><div class="yhead"><span class="yic">📸</span><div class="grow"><b>Fortschrittsfoto</b><div class="last" style="margin:0">${photo ? '✓ Foto gespeichert' : d === DAY1 ? 'Dein Startfoto. Merk dir Pose und Licht für später' : 'Gleiche Pose, gleiches Licht wie letzte Woche'}</div></div><span class="ypts">${photo ? '✓' : '📷'}</span></div>
      ${photo ? '' : `<div class="inrow ybtns"><label class="btn sm" style="text-align:center;flex:1">Foto aufnehmen<input type="file" accept="image/*" capture="user" hidden data-chg="photo"></label></div>`}</div>`}`;
}
function weightCard(d) {
  const ws = sortedW(), isDay = isWeighDay(d);
  if (!ws.length) return `<div class="card weigh due"><div class="hl"><b>Startgewicht</b></div>
    <p class="muted" style="margin:0 0 10px">Einmal kurz auf die Waage: Ab diesem Wert startet deine Zielkurve. Danach wiegst du dich am ${weighTxt()}.</p>${weighForm()}</div>`;
  const last = nowW(), first = ws[0], tg = targetAt(last.date), diff = last.kg - tg, lost = first.kg - last.kg;
  const doneToday = weighDone(d), nx = [1, 2, 3, 4, 5, 6, 7].find(i => isWeighDay(addDays(today(), i))), nxTxt = `${WD_LONG[dow(addDays(today(), nx))]} (${nx === 1 ? 'morgen' : `in ${nx} Tagen`})`;
  return `<div class="card weigh ${isDay && !doneToday ? 'due' : ''}">
    <div class="hl"><b>${last.tr ? 'Gewicht im Trend' : 'Aktuelles Gewicht'}</b><span>${last.tr ? `Waage ${nf(ws.at(-1).kg, 1)} kg, ` : 'zuletzt '}${esc(fmtD(last.date))}</span></div>
    <div class="wrow"><div><big>${nf(last.kg, 1)}</big> kg</div>
      <div class="wstat">${Math.abs(lost) < 0.05 ? '<span class="muted">±0,0 kg seit Start</span>' : `<span class="${lost >= 0 ? 'good' : 'bad'}">${lost >= 0 ? '−' : '+'}${nf(Math.abs(lost), 1)} kg seit Start</span>`}
      ${ws.length > 1 ? `<span class="${diff <= 0 ? 'good' : 'bad'}">${diff <= 0 ? '✓ ' + nf(-diff, 1) + ' kg vor Plan' : nf(diff, 1) + ' kg hinter Plan'}</span>` : ''}
      <span class="muted">Zielkurve heute: ${nf(targetAt(today()), 1)} kg</span></div></div>
    ${isDay ? `<div class="note">${doneToday ? `✅ Wiegetag erledigt. Nächstes Wiegen: ${nxTxt}.` : isPhotoDay(d) ? '⚖️ Heute ist Wiegetag: Gewicht und Foto eintragen' : '⚖️ Heute ist Wiegetag: Gewicht eintragen'}</div>${doneToday ? '' : weighTasks(d)}`
      : `<div class="last">Nächster Wiegetag: ${nxTxt}</div>`}
  </div>`;
}
// Wasser als füllende Leiste: antippen oder ziehen setzt die Menge (in 250-ml-Schritten)
function waterBar(ml, d = today()) {
  // Leiste geht etwas über das Ziel hinaus, damit auch „mehr als genug“ eintragbar ist; Ziel ist markiert
  const goal = G(d).water, max = Math.max(Math.ceil(goal * 1.25 / 250) * 250, Math.ceil(ml / 250) * 250), p = clamp(ml / max, 0, 1), hit = ml >= goal;
  const ticks = Array.from({ length: max / 250 - 1 }, (_, i) => { const v = (i + 1) * 250; return `<i style="left:${v / max * 100}%" class="${v === goal ? 'g' : v % 1000 ? '' : 'l'}"></i>`; }).join('');
  return `<div class="wbar ${hit ? 'hit' : ''}" data-wbar data-d="${d}" data-max="${max}" role="slider" aria-label="Wasser" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${ml}">
      <div class="wb-fill" style="width:${p * 100}%"><span class="wb-wave"></span></div><div class="wb-ticks">${ticks}</div>
      <div class="wb-val"><b>${nf(ml / 1000, 2)} l</b><small>/ ${nf(goal / 1000, 1)} l${hit ? ' ✓' : ''}</small></div></div>
    <div class="wb-foot"><span>0</span><span>Tippen oder ziehen · 1 Strich = 250 ml</span><span>${nf(max / 1000, 1)} l</span></div>`;
}
function waterCard(x, g) {
  return `<div class="card" id="sec-water"><div class="hl"><b>Wasser</b><span>${x.water >= g.water ? '<span class="good">Ziel erreicht ✓</span>' : `noch ${nf((g.water - x.water) / 1000, 2)} l`}</span></div>
    ${waterBar(x.water, SEL)}</div>`;
}
function nutriCard(t, g) {
  const over = t.kcal > g.kcal;
  return `<div class="card"><div class="hl"><b>Ernährung</b><button class="link" data-act="tab" data-tab="essen">Details ›</button></div>
    <div class="mrow"><div class="hl"><b>Kalorien</b><span>${nf(t.kcal)} / ${nf(g.kcal)} kcal · ${over ? `<span class="bad">${nf(t.kcal - g.kcal)} drüber</span>` : `noch ${nf(g.kcal - t.kcal)}`}</span></div>${bar(t.kcal, g.kcal, over ? 'over' : 'gold')}</div>
    <div class="mrow"><div class="hl"><b>Eiweiß</b><span>${nf(t.p)} / ${nf(g.protein)} g</span></div>${bar(t.p, g.protein)}</div>
    <button class="btn wide" data-act="addmeal">+ Mahlzeit hinzufügen</button></div>`;
}
function stepsCard(d, x, g) {
  const s = stepsOf(d), tr = x.gym?.treadmill ? treadSteps() : 0;
  return `<div class="card"><div class="hl"><b>Schritte</b><span>${nf(s)} / ${nf(g.steps)}</span></div>${bar(s, g.steps, 'purple')}
    <div class="inrow" style="margin-top:10px"><input type="number" inputmode="numeric" placeholder="Schritte laut Handy/Uhr" data-chg="steps" value="${x.steps || ''}"></div>
    ${tr ? `<div class="last">inkl. ⛰️ +${nf(tr)} Laufband (${nf(S.treadmill.speed, 1)} km/h, ${S.treadmill.minutes} Min.)</div>` : ''}</div>`;
}
function sleepCard(x, g) {
  return `<div class="card"><div class="hl"><b>Schlaf letzte Nacht</b><span>Ziel ${nf(g.sleep, 1)} h</span></div>
    <div class="two"><label class="fld"><span>Stunden</span><input type="number" inputmode="decimal" step="0.25" placeholder="z. B. 7,5" data-chg="sleepH" value="${x.sleepH ?? ''}"></label>
    <div class="fld"><span>Qualität</span><div class="stars">${[1, 2, 3, 4, 5].map(i => `<button class="star ${i <= x.sleepQ ? 'on' : ''}" data-act="sleepq" data-n="${i}" aria-label="${i} Sterne">⭐</button>`).join('')}</div></div></div></div>`;
}
function trainCard(d) {
  const p = planInfo(planOf(d)), st = trainStatus(d), x = R(d);
  let info = '';
  if (st === 'done') info = `<span class="good">✅ Erledigt${x.gym?.treadmill ? ' + ⛰️ Bonus' : ''}</span>`;
  else if (st === 'rest') info = 'Ruhetag';
  else if (st === 'pause') info = 'Pause-Tag';
  else if (p.type === 'gym' && x.gym) info = `${x.gym.ex.filter(e => e.done).length} / ${x.gym.ex.length} Übungen abgehakt`;
  else info = st === 'missed' ? '<span class="bad">Nicht erledigt</span>' : 'Noch offen';
  return `<div class="card"><div class="hl"><b>${p.icon} Training: ${esc(p.type === 'gym' ? 'Gym ' + p.label : p.label)}</b></div>
    <div class="inrow"><div class="grow">${info}</div><button class="btn sm" data-act="sheet" data-k="qtrain">${st === 'done' || st === 'rest' ? 'Ansehen' : 'Öffnen'} ›</button></div></div>`;
}
function weekStrip(d) {
  // Trainingswoche: pro Tag ein farbiger Kreis (Gym lila, Rad türkis, Pause orange), darunter ✓ bzw. ✗
  const ws = weekStart(d), w = weekInfo(ws), t = today();
  const COL = { gym: 'var(--text2)', rad: 'var(--text2)', rest: 'var(--muted)', pause: 'var(--muted)' };
  let cells = '';
  for (let i = 0; i < 7; i++) {
    const dd = addDays(ws, i), p = planInfo(planOf(dd)), x = R(dd), fut = dd > t;
    let st = trainStatus(dd); if (st === 'missed' && dd < (startDate() || t)) st = 'pre'; // vor dem Start: neutral statt ✗
    const kind = st === 'pause' || p.type === 'rest' ? 'pause' : p.type;
    const icon = st === 'pause' ? SHIELD_X(18) : p.type === 'rest' ? SHIELD_H(18) : p.icon;
    const name = st === 'pause' ? 'Krank' : p.type === 'gym' ? p.label : p.type === 'rad' ? 'Rad' : 'Pause';
    const sub = st === 'pause' ? '' : fut && p.type !== 'rest' ? 'geplant' : '';
    const mark = st === 'done' ? '<i class="wd-ok">✓</i>' : st === 'missed' ? '<i class="wd-ok bad">✗</i>' : '<i class="wd-ok"></i>';
    cells += `<button class="wd st-${st} ${fut ? 'fut' : ''} ${dd === t ? 'today' : ''} ${dd === SEL ? 'sel' : ''}" data-act="goday" data-d="${dd}" title="${esc(name)}${sub ? ' · ' + sub : ''}" style="--c:${COL[kind] || COL.rest}">
      ${dd === t ? '<i class="wd-tag">Heute</i>' : ''}<b class="wd-d">${WD[dow(dd)]}</b>
      <span class="wd-ic"><span>${icon}</span>${x.extra?.done ? '<i class="wd-x">+</i>' : ''}</span>${mark}</button>`;
  }
  return `<div class="card wk-card"><div class="hl"><b>Trainingswoche</b><span>${w.done} / ${w.planned} Einheiten</span></div>${bar(w.done, w.planned, 'wkbar')}<div class="week">${cells}</div></div>`;
}

/* ----- ESSEN ----- */
function vEssen(d) {
  const x = R(d), t = totals(x), g = G(d), cg = carbGoal(d);
  const over = t.kcal > g.kcal;
  const kp = Math.round(clamp(t.kcal / g.kcal, 0, 1) * 100);
  const mchip = (k, lbl, v, goal) => `<div class="mchip mc-${k}"><small>${lbl}</small><b>${v} / ${goal}</b></div>`;
  let h = secHead('Überblick', d === today() ? 'heute' : esc(fmtD(d))) + `<div class="card nutri2">
    <div class="gauge ${over ? 'over' : ''} ${kp ? '' : 'zero'}"><svg viewBox="0 0 200 110" aria-hidden="true"><path class="ga-bg" d="M15 100a85 85 0 0 1 170 0" pathLength="100"/><path class="ga-fg" d="M15 100a85 85 0 0 1 170 0" pathLength="100" style="stroke-dasharray:${kp} 100"/></svg>
      <div class="ga-v"><b>${nf(t.kcal)}</b><span>/ ${nf(g.kcal)} kcal</span><small>${over ? `<span class="bad">${nf(t.kcal - g.kcal)} kcal über dem Ziel</span>` : `noch ${nf(g.kcal - t.kcal)} kcal offen`}</small></div></div>
    <div class="mchips">${mchip('p', 'Eiweiß', nf(t.p), nf(g.protein) + ' g')}${mchip('f', 'Fett', nf(t.f), g.fatMin + '–' + g.fatMax + ' g')}${mchip('c', 'Kohlenhydrate', nf(t.c), '~' + nf(cg) + ' g')}</div>
    <button class="btn wide go" data-act="addmeal">🍽️ Mahlzeit hinzufügen</button></div>`;
  const std =(S.standardDay || []).map(id => S.mealTpls.find(t => t.id === id)).filter(Boolean);
  const src = copySource(d);
  if (src) {
    const st = totals(R(src)), isY = src === addDays(d, -1);
    h += `<button class="card copyday" data-act="copyday" data-d="${src}"><span class="cic">📋</span><span class="grow"><b>Essen ${isY ? 'von gestern' : 'vom ' + esc(fmtD(src))} übernehmen</b>
      <small>${R(src).meals.length} Mahlzeiten · ${nf(st.kcal)} kcal · ${nf(st.p)} g Eiweiß</small></span><span class="carr">›</span></button>`;
  }
  // Kleiner ⭐-Button: trägt den Standard-Tag mit einem Tipp ein
  h += secHead('Mahlzeiten', (x.meals.length ? x.meals.length === 1 ? '1 Eintrag' : x.meals.length + ' Einträge' : '') + (std.length ? `<button class="starbtn" data-act="stdday" title="Standard-Tag eintragen" aria-label="Standard-Tag eintragen">⭐</button>` : '')) + '<div class="card">';
  h += x.meals.length ? x.meals.map(m => `<div class="meal"><div class="grow"><div class="mn">${esc(m.name)}</div><div class="mm">${nf(m.p)} g E · ${nf(m.f)} g F · ${nf(m.c)} g KH</div></div>
      <div class="kc">${nf(m.kcal)} kcal</div><button class="mini" data-act="starmeal" data-id="${m.id}" title="Als Vorlage speichern">⭐</button><button class="mini" data-act="delmeal" data-id="${m.id}" title="Löschen">✕</button></div>`).join('')
    : emptyState('🍽️', 'Noch keine Mahlzeiten', 'Per Strichcode, aus einer Vorlage oder von Hand eintragen.', '<button class="btn sm" data-act="addmeal">+ Mahlzeit hinzufügen</button>');
  h += `</div>`;
  const wp = Math.round(clamp(x.water / g.water, 0, 1) * 100);
  h += secHead('Wasser & Hydration') + `<div class="card hydro">
    <div class="hy-top"><span class="hy-ic">💧</span><div class="grow"><b>${nf(x.water / 1000, 2)} l</b><span> / ${nf(g.water / 1000, 1)} l</span></div><b class="hy-pct">${wp} %</b></div>
    <div class="hy-bar"><i style="width:${wp}%"></i></div>
    <div class="hy-btns"><button class="hyb b1" data-act="water" data-n="250"><b>+ 250 ml</b><small>Glas</small></button><button class="hyb b2" data-act="water" data-n="500"><b>+ 500 ml</b><small>Flasche</small></button><button class="hyb b3" data-act="water" data-n="750"><b>+ 750 ml</b><small>Kanne</small></button><button class="hyb b4" data-act="goto" data-to="sheet:qwater"><b>＋</b><small>Eigene Menge</small></button></div></div>`;
  return h;
}
// Lebensmittel, Gerichte & Standard-Tag verwalten (steht unter „Mehr“)
function myListsCard() {
  return `<div class="card grp ${UI.open.has('food') ? 'open' : ''}"><h3 data-act="grp" data-g="food" role="button" tabindex="0">Meine Lebensmittel & Gerichte</h3>
    <details><summary>Lebensmittel pro 100 g (${S.foods.length})</summary>${S.foods.map(f => `<div class="lrow"><span>${esc(f.name)}<br><small class="muted">${nf(f.kcal)} kcal · ${nf(f.p, 1)} E · ${nf(f.f, 1)} F · ${nf(f.c, 1)} KH</small></span><button class="mini" data-act="delfood" data-id="${f.id}">✕</button></div>`).join('') || '<div class="empty">Noch keine Lebensmittel gespeichert.</div>'}
    <p class="muted" style="font-size:12px">Die vorbelegten Werte sind Richtwerte – ein kurzer Blick auf die Packung lohnt sich.</p></details>
    <details><summary>Gerichte / Vorlagen (${S.mealTpls.length})</summary>${S.mealTpls.map(f => {
      const inStd = (S.standardDay || []).includes(f.id);
      return `<div class="lrow"><span>${esc(f.name)}<br><small class="muted">${nf(f.kcal)} kcal · ${nf(f.p)} E · ${nf(f.f)} F · ${nf(f.c)} KH</small>${f.items ? `<br><small class="muted">${esc(f.items)}</small>` : ''}</span>
        <span style="white-space:nowrap"><button class="mini" data-act="togstd" data-id="${f.id}" title="${inStd ? 'Aus Standard-Tag entfernen' : 'Zum Standard-Tag hinzufügen'}" style="font-size:16px">${inStd ? '⭐' : '☆'}</button><button class="mini" data-act="deltpl" data-id="${f.id}">✕</button></span></div>`;
    }).join('') || '<div class="empty">Noch keine Vorlagen. Tipp: Mit ⭐ bei einer Mahlzeit merkst du sie dir als Vorlage.</div>'}
    <p class="muted" style="font-size:12px">⭐ = gehört zu deinem Standard-Tag. Antippen, um es an- oder abzuwählen.</p></details>
  </div>`;
}

// Letzter Tag vor d mit Mahlzeiten (meist gestern), max. 14 Tage zurück
function copySource(d) {
  for (let i = 1; i <= 14; i++) { const s = addDays(d, -i); if (R(s).meals.length) return s; }
  return null;
}

/* ----- TRAINING ----- */
// Abhak-Liste einer Gym-Einheit (normal: tag '', Zusatzeinheit: tag 'x')
function exList(d, g, tag) {
  let h = '';
  g.ex.forEach((e, i) => {
      const hist = exHistory(e.name, d), last = hist.at(-1);
      h += `<div class="ex ${e.done ? 'done' : ''}">
        <button class="chk" data-act="exdone" data-i="${i}" data-g="${tag}" aria-label="Abhaken">${e.done ? '✓' : ''}</button>
        <div class="grow"><div class="exn"><span>${esc(e.name)}</span><span><button class="mini" data-act="exren" data-i="${i}" data-g="${tag}" title="Umbenennen">✏️</button><button class="mini" data-act="exdel" data-i="${i}" data-g="${tag}" title="Entfernen">✕</button></span></div>
          <div class="exf">
            <div class="stp"><small>Sätze</small><div class="sv"><button data-act="exstep" data-i="${i}" data-g="${tag}" data-f="sets" data-n="-1">−</button><b>${e.sets}</b><button data-act="exstep" data-i="${i}" data-g="${tag}" data-f="sets" data-n="1">+</button></div></div>
            <div class="stp"><small>Wdh.</small><div class="sv"><button data-act="exstep" data-i="${i}" data-g="${tag}" data-f="reps" data-n="-1">−</button><b>${e.reps}</b><button data-act="exstep" data-i="${i}" data-g="${tag}" data-f="reps" data-n="1">+</button></div></div>
            <div class="stp"><small>kg</small><div class="sv"><button data-act="exstep" data-i="${i}" data-g="${tag}" data-f="kg" data-n="-2.5">−</button><input type="number" inputmode="decimal" step="0.5" value="${e.kg}" data-chg="exkg" data-i="${i}" data-g="${tag}" aria-label="Gewicht"><button data-act="exstep" data-i="${i}" data-g="${tag}" data-f="kg" data-n="2.5">+</button></div></div>
          </div>
          <div class="last">${last ? `Letztes Mal (${fmtD(last.d, { day: '2-digit', month: '2-digit' })}): ${last.sets}×${last.reps} · ${nf(last.kg, 1)} kg` : 'Zum ersten Mal dabei – leg einen Startwert fest'}</div>
          ${monthAgoHTML(e, d)}
        </div></div>`;
    });
  return h;
}

// Aufklappbarer Bereich (Sport-Reiter); offen/zu merkt sich die App pro Bereich
const SEC_DEF = { week: true, today: true, plan: false, tpls: false, tread: false };
const secOpen = k => (UI.secs ||= {})[k] ?? SEC_DEF[k] ?? false;
const fold = (k, title, sub, inner, ic = '') => `<details class="fold" data-sec="${k}" ${secOpen(k) ? 'open' : ''}><summary>${ic}<b>${title}</b>${sub ? `<span class="fold-sub">${sub}</span>` : ''}</summary><div class="fold-in">${inner}</div></details>`;
document.addEventListener('toggle', e => { const k = e.target?.dataset?.sec; if (k) (UI.secs ||= {})[k] = e.target.open; }, true);
function vTraining(d) {
  // Sport-Reiter = Planung („Datenbank“): Regelwoche, Trainingstage mit Übungen, diese Woche verschieben.
  // Trainiert und abgehakt wird auf „Heute“ über den Sport-Kreis.
  const x = R(d), p = planInfo(planOf(d));
  const moved = x.moved ? (x.moved === 'skip' ? 'fällt aus' : `getauscht mit ${esc(fmtD(x.moved))}`) : '';
  const wi = weekInfo(weekStart(d));
  const wkF = weekStrip(d);
  let h = extra('week') ? weekCal(d) : '';
  // Tageskarte: Symbol, Titel, Erklärung, Buttons (eigene Variante für Krankheitstag und Ruhetag)
  const SHIELD = SHIELD_X(28);
  const MOON = SHIELD_H(28);
  const live = d >= addDays(today(), -1) && d <= today(), mv = `<button class="btn sm ghost" data-act="sheet" data-k="move">Einheit verschieben</button>`;
  const reset = x.plan ? `<button class="btn sm ghost" data-act="planreset">Wie geplant</button>` : '';
  let dc;
  if (x.pause) dc = { k: 'pause', ic: SHIELD, t: 'Krankheitspause',
    tx: '',
    b: '' };
  else if (p.type === 'rest') dc = { k: 'pause', ic: MOON, t: 'Erholungspause',
    tx: '',
    b: reset };
  else { const g = p.type === 'gym' ? (x.gym?.tpl === p.tpl ? x.gym : null) : null, st = trainStatus(d);
    dc = { k: p.type, ic: `<span class="dc-e">${p.icon}</span>`, t: p.type === 'gym' ? `Trainingstag · Gym ${esc(p.label)}` : 'Trainingstag · Rad',
      tx: st === 'done' ? 'Erledigt – stark! Erholung und Essen machen jetzt den Rest.' : p.type === 'gym' ? `${g ? `${g.ex.length} Übungen${S.templates[p.tpl]?.ex.some(e => e.wk) ? ` · Woche ${g.wk}` : ''}. ` : ''}Abgehakt wird auf „Heute“ über den Sport-Kreis.` : 'Zwift oder draußen – Dauer und Strecke trägst du auf „Heute“ ein.',
      b: reset + mv + (live && st !== 'done' ? `<button class="btn sm" data-act="trainhome">Training öffnen</button>` : '') }; }
  const td = `<div class="card daycard dc-${dc.k} ${dc.b || dc.tx ? '' : 'dc-slim'}" style="--c:${SYM_COL[dc.k] || SYM_COL.rest}"><div class="dc-top"><span class="dc-ic">${dc.ic}</span>
      <div class="dc-txt"><b>${dc.t}</b>${moved ? `<span class="dp-moved">↔ ${moved}</span>` : ''}${dc.tx ? `<p>${dc.tx}</p>` : ''}</div></div>
    <div class="dc-btns">${dc.b}</div></div>`;
  h += secHead(d === today() ? 'Heute' : esc(fmtD(d, { weekday: 'long', day: '2-digit', month: '2-digit' }))) + td + wkF;
  h += planSection();
  return h;
}
// Planung: Regelwoche, Trainingstage (Übungen austauschen, Sätze/Wdh./kg, Woche A/B), Laufband
function planSection() {
  let h = fold('plan', 'Regelwoche', 'welcher Tag was', `<div class="card"><div class="formgrid">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="fld"><span>${WD_LONG[i]}</span><select data-set="weekPlan.${i}">${planOptions().map(([v, l]) => `<option value="${v}" ${S.weekPlan[i] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="last">Gilt für jede Woche. Einzelne Tage tauschst du oben über „Verschieben“.</div></div>`, sym('plan', '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="#fff"/><circle cx="4.5" cy="12" r="1" fill="#fff"/><circle cx="4.5" cy="18" r="1" fill="#fff"/></svg>'));
  let tp = '';
  for (const [k, t] of Object.entries(S.templates)) {
    const g = 'tp' + k, ab = t.ex.some(e => e.wk);
    tp += `<div class="card grp ${UI.open.has(g) ? 'open' : ''}"><h3 data-act="grp" data-g="${g}" role="button" tabindex="0">${sym('gym', '🏋️')} ${esc(t.name)} <small class="muted" style="font-weight:400">· ${t.ex.length} Übungen${ab ? ' · A/B' : ''}</small></h3>
      <label class="fld"><span>Name</span><input type="text" data-set="templates.${k}.name" value="${esc(t.name)}"></label>
      ${t.ex.map((e, i) => `<div class="tpx">
        <div class="tpx-h"><input type="text" data-set="templates.${k}.ex.${i}.name" value="${esc(e.name)}" aria-label="Übung"><button class="mini" data-act="tplexmv" data-k="${k}" data-i="${i}" data-n="-1" title="Nach oben" ${i ? '' : 'disabled'}>↑</button><button class="mini" data-act="tplexdel" data-k="${k}" data-i="${i}" title="Entfernen">✕</button></div>
        <div class="tpx-f">
          <label><small>Sätze</small><input type="number" inputmode="numeric" data-set="templates.${k}.ex.${i}.sets" value="${e.sets}"></label>
          <label><small>Wdh.</small><input type="number" inputmode="numeric" data-set="templates.${k}.ex.${i}.reps" value="${e.reps}"></label>
          <label><small>kg</small><input type="number" inputmode="decimal" step="0.5" data-set="templates.${k}.ex.${i}.kg" value="${e.kg}"></label>
          <label><small>Woche</small><select data-set="templates.${k}.ex.${i}.wk">${[['', 'jede'], ['A', 'A'], ['B', 'B']].map(([v, l]) => `<option value="${v}" ${(e.wk || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div></div>`).join('') || '<div class="empty">Noch keine Übungen.</div>'}
      <div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="tplexadd" data-k="${k}">+ Übung</button><button class="btn sm ghost" data-act="delgymtpl" data-k="${k}">Trainingstag löschen</button></div>
      <p class="muted" style="font-size:12px;margin:8px 0 0">Übung austauschen: Namen überschreiben. Der Verlauf („Letztes Mal“) hängt am Namen und startet beim neuen Namen frisch. Kilos, die du beim Training änderst, landen automatisch hier.</p></div>`;
  }
  tp += `<button class="btn ghost wide" data-act="addgymtpl" style="margin-bottom:12px">+ Neuer Trainingstag (z. B. Ganzkörper)</button>`;
  h += fold('tpls', 'Trainingstage', `${Object.keys(S.templates).length} Pläne · Übungen`, tp, sym('gym', '🏋️'));
  const tm = S.treadmill;
  h += fold('tread', 'Laufband', `${tm.minutes} Min. · ${nf(tm.speed, 1)} km/h`, `<div class="card"><div class="formgrid">
    ${fld('Tempo (km/h)', 'treadmill.speed', tm.speed, 'step="0.1"')}${fld('Steigung (%)', 'treadmill.incline', tm.incline)}
    ${fld('Dauer (Min.)', 'treadmill.minutes', tm.minutes)}${fld('Schrittlänge (m)', 'treadmill.stride', tm.stride, 'step="0.01"')}
  </div><div class="last">= ca. ${nf(treadSteps())} Schritte pro Einheit</div></div>`, sym('tread', '⛰️'));
  return h;
}
// Laufband-Zeile im Trainingsfenster (Bonus an Gym-Tagen)
function treadRow(x) {
  const tm = S.treadmill;
  return `<div class="tread ${x.gym.treadmill ? 'on' : ''}"><button class="chk ${x.gym.treadmill ? 'on' : ''}" data-act="tread" aria-label="Laufband abhaken">${x.gym.treadmill ? '✓' : ''}</button>
      <div class="grow"><b>⛰️ Laufband-Bonus</b><div class="last">${tm.minutes} Min. · ${nf(tm.speed, 1)} km/h · ${tm.incline} % Steigung · +${BONUS_XP} XP am perfekten Tag und +${nf(treadSteps())} Schritte</div></div></div>`;
}
// Optionale Zusatzeinheit am Samstag/Sonntag: zählt für die Woche (gegen den 💀) und bringt XP
// Zusatzeinheit: erst Gym oder Rad, dann welches Training bzw. Draußen/Zwift
const EX_TYPES = [['gym', '🏋️ Gym'], ['rad', '🚴 Rad']];
const exSubs = type => type === 'rad' ? [['outdoor', '🌄 Draußen'], ['zwift', '🖥️ Zwift']] : Object.entries(S.templates).map(([k, t]) => [k, t.name]);
// Welche Gym-Einheit ein Button meint: data-g="x" = Zusatzeinheit, sonst die normale
const gSess = el => el.dataset.g === 'x' ? R(SEL).xgym : R(SEL).gym;
function extraLabel(e) {
  if (!e) return '';
  const ty = EX_TYPES.find(z => z[0] === e.type)?.[1] || '🏃 Einheit', sub = e.sub ? exSubs(e.type).find(z => z[0] === e.sub)?.[1] : '';
  return sub ? `${ty} · ${esc(sub)}` : ty;
}
// Werte einer Rad-Zusatzeinheit kurz zusammengefasst (wie bei der normalen Radeinheit)
const exRideSum = e => e?.type !== 'rad' ? '' : [e.min ? `${nf(e.min)} Min.` : '', e.km ? `${nf(e.km, 1)} km` : '', e.sub === 'outdoor' ? (e.speed ? `Ø ${nf(e.speed, 1)} km/h` : '') : (e.watt ? `Ø ${nf(e.watt)} W` : '')].filter(Boolean).join(' · ');
function extraPicker(d) {
  const e = R(d).extra, xg = R(d).xgym;
  if (xg) { const done = xg.ex.filter(z => z.done).length, ab = S.templates[xg.tpl]?.ex.some(z => z.wk);
    return `<p class="muted" style="margin:0 0 8px;font-size:13px"><b>🏋️ Gym · ${esc(S.templates[xg.tpl]?.name || xg.tpl)}</b>${ab ? ` · <span class="wkab">Woche ${xg.wk}</span>` : ''} · ${done} / ${xg.ex.length} abgehakt${e?.done ? ` · <b class="good">+${EXTRA_XP} XP</b>` : ` · alle abgehakt = +${EXTRA_XP} XP`}</p>${bar(done, xg.ex.length)}`
      + exList(d, xg, 'x')
      + `<div class="btnrow" style="margin-bottom:4px"><button class="btn ghost" data-act="exadd" data-g="x">+ Übung hinzufügen</button><button class="btn sm ghost" data-act="xgymdel">Verwerfen</button></div>`; }
  if (e?.done) return `<p class="muted" style="margin:0 0 12px;font-size:13px"><b>${extraLabel(e)}</b>${exRideSum(e) ? ` · ${exRideSum(e)}` : ''} zählt für diese Woche und bringt <b class="good">+${EXTRA_XP} XP</b>.</p>
    <button class="btn ghost wide" data-act="extra" data-v="">Doch nicht gemacht</button>`;
  const pk = UI.exPick || {}, subs = pk.type ? exSubs(pk.type) : [];
  return `<p class="muted" style="margin:0 0 10px;font-size:13px">Eine Zusatzeinheit bringt +${EXTRA_XP} XP. Sie nimmt einen offenen 💀 weg, sonst zählt sie als Bonus. Gym läuft wie ein normales Training mit Abhaken.</p>
    <div class="seg" style="margin-bottom:10px">${EX_TYPES.map(([v, l]) => `<button class="${pk.type === v ? 'on' : ''}" data-act="expick" data-t="${v}">${l}</button>`).join('')}</div>
    ${pk.type ? `<div class="seg ex-subs" style="margin-bottom:12px;flex-wrap:wrap">${subs.map(([v, l]) => `<button class="${pk.sub === v ? 'on' : ''}" data-act="expick" data-t="${pk.type}" data-s="${v}">${esc(l)}</button>`).join('')}</div>` : ''}
    ${pk.type === 'rad' && pk.sub ? (() => { const out = pk.sub === 'outdoor', v = pk.vals || {};
      const f = (lbl, key, step, ph) => `<label class="fld"><span>${lbl}</span><input type="number" inputmode="decimal" step="${step}" data-chg="exf" data-k="${key}" placeholder="${ph}" value="${v[key] ?? ''}"></label>`;
      return `<div class="grid3" style="margin-bottom:12px">${f('Dauer (Min.)', 'min', '1', '60')}${f('Strecke (km)', 'km', '0.1', out ? '30' : '25')}${out ? f('Ø km/h', 'speed', '0.1', '25') : f('Ø Watt', 'watt', '1', '180')}</div>`; })() : ''}
    ${pk.type === 'gym' ? `<button class="btn wide" data-act="xgymstart" data-s="${pk.sub || ''}" ${pk.sub ? '' : 'disabled'}>Training starten</button>` : `<button class="btn wide" data-act="extra" data-v="${pk.type || ''}" data-s="${pk.sub || ''}" ${pk.type && pk.sub ? '' : 'disabled'}>Zusatzeinheit erledigt</button>`}`;
}
function extraCard(d) {
  const e = R(d).extra, xg = R(d).xgym;
  if (xg) {
    const done = xg.ex.filter(z => z.done).length, n = xg.ex.length, ab = S.templates[xg.tpl]?.ex.some(z => z.wk);
    return `<div class="card extra ${e?.done ? 'on' : ''}" id="sec-extra"><div class="hl"><b>Zusatzeinheit · Gym ${esc(S.templates[xg.tpl]?.name || xg.tpl)}${ab ? ` <span class="wkab">Woche ${xg.wk}</span>` : ''}</b><span>${e?.done ? `<span class="good">✅ +${EXTRA_XP} XP</span>` : `${done} / ${n} abgehakt`}</span></div>${bar(done, n)}
      <div class="last">${e?.done ? 'Alle Übungen erledigt, die Zusatzeinheit zählt.' : `Hak alle Übungen ab, dann zählt die Zusatzeinheit (+${EXTRA_XP} XP).`}</div></div>`
      + exList(d, xg, 'x')
      + `<div class="btnrow" style="margin-bottom:12px"><button class="btn ghost" data-act="exadd" data-g="x">+ Übung hinzufügen</button><button class="btn sm ghost" data-act="xgymdel">Verwerfen</button></div>`;
  }
  return `<div class="card extra ${e?.done ? 'on' : ''}" id="sec-extra"><div class="hl"><b>Zusatzeinheit</b><span>${e?.done ? `<span class="good">✅ +${EXTRA_XP} XP</span>` : `optional · +${EXTRA_XP} XP`}</span></div>
    ${extraPicker(d)}</div>`;
}
function rideCard(x) {
  const r = x.ride || { mode: null };
  const mode = r.mode;
  let h = `<div class="card"><div class="hl"><b>Radeinheit</b>${r.done ? '<span class="good">✅ erledigt</span>' : ''}</div>
    <div class="seg"><button class="${mode === 'outdoor' ? 'on' : ''}" data-act="ridemode" data-m="outdoor">🌄 Draußen</button><button class="${mode === 'zwift' ? 'on' : ''}" data-act="ridemode" data-m="zwift">🖥️ Zwift</button></div>`;
  if (!mode) return h + `<div class="empty">Wo warst du unterwegs? Wähl oben aus.</div></div>`;
  const f = (lbl, key, step = '1') => `<label class="fld"><span>${lbl}</span><input type="number" inputmode="decimal" step="${step}" data-chg="ridef" data-k="${key}" value="${r[key] ?? ''}"></label>`;
  h += `<div class="grid3">${f('Dauer (Min.)', 'min')}${f('Strecke (km)', 'km', '0.1')}${mode === 'outdoor' ? f('Ø km/h', 'speed', '0.1') : f('Ø Watt', 'watt')}</div>`;
  h += `<div class="btnrow">${r.done ? `<button class="btn ghost" data-act="rideundo">Doch nicht erledigt</button>` : `<button class="btn" data-act="ridedone">Einheit abschließen</button>`}</div></div>`;
  return h;
}

/* ----- FORTSCHRITT ----- */
function chart(id, cfg) { CHARTS[id] = cfg; return `<div class="chart" id="${id}"></div>`; }
// Wunschgewichte: kommende Ziele und das Tempo, das jedes davon ab heute verlangt
// Ein Wunschgewicht wird einmal gespeichert und ist dann fest (e.fix = Datum); ältere Werte ohne fix lassen sich noch einmal bestätigen
const wishOpen = () => wishGoals().filter(e => !e.fix);
const wishGoals = () => S.events.filter(e => e.isGoal && e.date > today()).sort((a, b) => a.date < b.date ? -1 : 1);
function wishNeed(e, kg) {
  const last = nowW(), wk = diffDays(today(), e.date) / 7; if (kg == null || !last || !(wk > 0)) return '';
  const v = (last.kg - kg) / wk; return v <= 0 ? 'schon erreicht' : `${nf(v, 2)} kg pro Woche nötig${v > 1 ? ', das ist sehr schnell' : ''}`;
}
document.addEventListener('input', ev => { const i = ev.target.dataset?.wish; if (!i) return; const e = S.events.find(z => z.id === i), o = $$('[data-need]').find(z => z.dataset.need === i); if (e && o) o.textContent = wishNeed(e, num(ev.target.value)); });
// Wochenrückblick: die 7 Tage vor dem Wiegetag und das neue Gewicht. Öffnet sich nach dem Wiegen von selbst.
const recapDate = () => sortedW().filter((w, i) => i && isPhotoDay(w.date)).at(-1)?.date || null;
function maybeRecap() {
  const d = today(); if (recapDate() !== d || S.recapSeen === d) return false;
  S.recapSeen = d; save(); openSheet({ kind: 'recap', date: d }); return true;
}
function recapHTML(d) {
  const st = startDate(), win = o => Array.from({ length: 7 }, (_, i) => addDays(d, i - 7 - o)).filter(z => z >= st), days = win(0), prev = win(7);
  const ws = sortedW(), i = ws.findIndex(w => w.date === d), w = ws[i], b = ws.filter(z => z.date <= addDays(d, -6)).at(-1) || (i > 0 ? ws[0] : null), tr0 = trendAt(d), tr = tr0 && tr0.n > 2 && tr0.span >= 7 ? tr0 : null, df = tr ? r1(tr.week) : w && b ? r1(w.kg - b.kg) : 0;
  const avg = (l, f) => { const v = l.map(f).filter(z => z != null && z > 0); return v.length ? v.reduce((a, z) => a + z, 0) / v.length : null; };
  const pts = days.map(z => [z, dayPoints(z)]), short = z => fmtD(z, { day: 'numeric', month: 'short' });
  const kc = z => R(z).meals.length ? totals(R(z)).kcal : null;
  // Punkte je Tag: erreicht, verpasst oder an dem Tag kein Ziel (Ruhetag, Pause)
  const rows = [['sleep', 'Schlaf', z => R(z).sleepH, v => nf(v, 1) + ' h', .1], ['supps', 'Supplements'], ['kcal', 'Nahrung', kc, v => nf(v) + ' kcal', 25], ['water', 'Wasser', z => R(z).water, v => nf(v / 1000, 1) + ' l', 100], ['steps', 'Schritte', stepsOf, v => nf(v), 250], ['train', 'Sport']].map(([k, l, f, fmt, tol]) => {
    const c = pts.map(([z, p]) => { const it = p.items.find(q => q.key === k && !q.bonus); return !it ? 0 : it.hit ? 2 : 1; }), n = c.filter(Boolean).length, h = c.filter(q => q === 2).length;
    const a = f && avg(days, f), pa = f && avg(prev, f), up = a != null && pa != null && Math.abs(a - pa) >= tol ? (a > pa ? 'mehr' : 'weniger') : '';
    return { l, n, h, html: `<div class="rc-r"><b>${l}</b><span class="rc-d" aria-hidden="true">${c.map(q => `<i class="${['off', '', 'on'][q]}"></i>`).join('')}</span><em>${n ? `${h} von ${n}` : 'frei'}</em>${a != null ? `<small>Ø ${fmt(a)}${up ? `, ${up} als in der Woche davor` : ''}</small>` : ''}</div>` };
  });
  const perf = pts.filter(q => q[1].perfect).length, act = rows.filter(q => q.n), low = act.slice().sort((a, c) => a.h / a.n - c.h / c.n)[0];
  const tip = !low ? '' : low.h === low.n ? 'Du hast jedes Ziel an jedem Tag geschafft.' : `Am meisten Luft nach oben: <b>${low.l}</b>, ${low.h} von ${low.n} ${low.n === 1 ? 'Tag' : 'Tagen'}.`;
  const open = d === today() && !(S.photoDays?.[d] > 0);
  return `<div class="rc-w"><b class="${df < 0 ? 'good' : df > 0 ? 'bad' : ''}">${df < 0 ? '−' : df > 0 ? '+' : '±'}${nf(Math.abs(df), 1)}<i> kg${tr ? ' pro Woche im Trend' : ''}</i></b><span>${w && b ? `${tr ? 'Waage: ' : ''}${nf(w.kg, 1)} kg heute, ${nf(b.kg, 1)} kg am ${esc(short(b.date))}`.replace(' heute', d === today() ? ' heute' : '') : ''}</span>${tr ? `<span>Trendgewicht: <b>${nf(tr.kg, 1)} kg</b></span>` : ''}</div>
    ${days.length ? `<p class="rc-s">${esc(short(days[0]))} bis ${esc(short(days.at(-1)))}: <b>${perf}</b> ${perf === 1 ? 'perfekter Tag' : 'perfekte Tage'}</p>${rows.map(q => q.html).join('')}<p class="rc-tip">${tip}</p>` : ''}
    ${days.some(jHas) ? `<button class="pc-link" data-act="journal">${(z => z ? `An ${z} ${z === 1 ? 'Tag' : 'Tagen'} besser als am Vortag. ` : '')(days.filter(z => jOn(z).b === 1).length)}Antworten ansehen</button>` : ''}
    ${open ? '<button class="btn wide" data-act="camera">Fortschrittsfoto aufnehmen</button>' : ''}
    <div class="btnrow"><button class="btn ghost" data-act="export">Backup speichern</button><button class="btn ${open ? 'ghost' : ''}" data-act="sheetclose">Fertig</button></div>
    <p class="muted" style="font-size:12px;margin:8px 0 0">${S.lastBackup ? `Letztes Backup: ${esc(short(S.lastBackup))}` : 'Noch kein Backup gespeichert'}</p>`;
}
// Monats- und Jahresrückblick: kommt von selbst, sobald der letzte Tag des Monats zu ist (beendet oder nach der Morgenfrist).
// Im Dezember ist es der Jahresrückblick. S.perSeen = letzter gezeigter Zeitraum (sein letzter Tag).
const monthEnd = d => addDays(addDays(d.slice(0, 8) + '01', 31).slice(0, 8) + '01', -1);
const isYearEnd = e => e.slice(5) === '12-31';
const perDays = e => { const st = startDate(); if (!st) return []; const from = isYearEnd(e) ? e.slice(0, 4) + '-01-01' : e.slice(0, 8) + '01', l = []; for (let d = from < st ? st : from; d <= e; d = addDays(d, 1)) l.push(d); return l; };
const perName = e => isYearEnd(e) ? `Jahr ${e.slice(0, 4)}` : fmtD(e, { month: 'long' });
// Letzter abgeschlossener Zeitraum; ganz kurze (weniger als 7 Tage dabei) zählen nicht
function perLast() {
  const t = today(), prev = addDays(t.slice(0, 8) + '01', -1), e = t === monthEnd(t) && R(t).closed ? t : prev;
  return yPending(e) || perDays(e).length < 7 ? null : e;
}
function maybePeriod() {
  const e = perLast(); if (!e || (S.perSeen || '') >= e || UI.sheet || isTyping()) return false;
  S.perSeen = e; save(); openSheet({ kind: 'period', date: e }); return true;
}
// Gewicht zu einem Tag: Trend, sobald er belastbar ist, sonst die Waage
const kgOn = w => { const t = trendAt(w.date); return t && t.n > 2 && t.span >= 7 ? r1(t.kg) : w.kg; };
function periodHTML(e) {
  const yr = isYearEnd(e), ds = perDays(e); if (!ds.length) return '<div class="empty">Für diesen Zeitraum gibt es keine Einträge.</div>';
  const pts = ds.map(d => [d, dayPoints(d)]), perf = pts.filter(q => q[1].perfect).length;
  const ws = sortedW(), a = ws.filter(w => w.date < ds[0]).at(-1) || ws.find(w => w.date <= e), z = ws.filter(w => w.date <= e && w.date >= ds[0]).at(-1);
  let h = '';
  if (a && z && a !== z) {
    const x = kgOn(a), y = kgOn(z), df = r1(y - x);
    h += `<div class="rc-w"><b class="${df < 0 ? 'good' : df > 0 ? 'bad' : ''}">${df < 0 ? '−' : df > 0 ? '+' : '±'}${nf(Math.abs(df), 1)}<i> kg</i></b><span>Von ${nf(x, 1)} kg auf ${nf(y, 1)} kg</span></div>`;
  }
  h += `<p class="rc-s"><b>${perf}</b> ${perf === 1 ? 'perfekter Tag' : 'perfekte Tage'} von ${ds.length}</p>`;
  const avg = (f, l = ds) => { const v = l.map(f).filter(q => q != null && q > 0); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  const rows = [['sleep', 'Schlaf', d => R(d).sleepH, v => nf(v, 1) + ' h'], ['supps', 'Supplements'], ['kcal', 'Nahrung', d => R(d).meals.length ? totals(R(d)).kcal : null, v => nf(v) + ' kcal'], ['water', 'Wasser', d => R(d).water, v => nf(v / 1000, 1) + ' l'], ['steps', 'Schritte', stepsOf, v => nf(v)], ['train', 'Sport']].map(([k, l, f, fm]) => {
    const it = pts.map(q => q[1].items.find(i => i.key === k && !i.bonus)).filter(Boolean), n = it.length, c = it.filter(i => i.hit).length, m = f && avg(f);
    return { l, n, c, html: n ? `<div class="rc-r"><b>${l}</b><span class="pr-b" aria-hidden="true"><i style="width:${c / n * 100}%"></i></span><em>${c} von ${n}</em>${m != null ? `<small>Ø ${fm(m)}</small>` : ''}</div>` : '' };
  });
  h += rows.map(q => q.html).join('');
  const act = rows.filter(q => q.n).sort((p, q) => q.c / q.n - p.c / p.n), top = act[0], low = act.at(-1);
  h += `<p class="rc-tip">${low.c === low.n ? 'Du hast jedes Ziel an jedem Tag geschafft.' : `${top.c && top.c / top.n > low.c / low.n ? `Am stärksten: <b>${top.l}</b>. ` : ''}Am meisten Luft nach oben: <b>${low.l}</b>.`}</p>`;
  if (yr) {
    const ms = [...new Set(ds.map(d => d.slice(0, 7)))].map(m => {
      const p = pts.filter(q => q[0].slice(0, 7) === m), all = p.reduce((n, q) => n + q[1].all, 0), w = ws.filter(q => q.date.slice(0, 7) === m).at(-1);
      return `<tr><td>${esc(fmtD(m + '-01', { month: 'long' }))}</td><td class="r">${all ? nf(p.reduce((n, q) => n + q[1].hit, 0) / all * 100) + ' %' : '–'}</td><td class="r">${w ? nf(kgOn(w), 1) + ' kg' : '–'}</td></tr>`;
    });
    h += `<h4 class="pr-h">Monat für Monat</h4><table><tr><th>Monat</th><th class="r">Ziele geschafft</th><th class="r">Gewicht am Ende</th></tr>${ms.join('')}</table>`;
  }
  const sq = (S.side || []).filter(q => q.done && q.done >= ds[0] && q.done <= e);
  if (sq.length) h += `<h4 class="pr-h">Geschaffte Side Quests</h4><ul class="pr-l">${sq.map(q => `<li>${esc(q.t)}</li>`).join('')}</ul>`;
  const js = ds.filter(jHas);
  if (js.length) {
    const b = js.filter(d => jOn(d).b != null), up = b.filter(d => jOn(d).b === 1).length;
    const wl = (k, t) => { const l = jWords(js, k).slice(0, 4); return l.length ? `<p class="pr-w"><small>${t}</small>${l.map(q => `${esc(q.w)} ${q.n}×`).join(', ')}</p>` : ''; };
    h += `<h4 class="pr-h">Deine Abendfragen</h4>${b.length ? `<p class="pr-w">An <b>${up} von ${b.length} Tagen</b> besser als am Vortag</p>` : ''}${wl('g', 'Oft gut')}${wl('s', 'Oft scheiße')}`;
    // Monat: die letzten 5 Erkenntnisse, Jahr: aus jedem Monat die letzte
    const ll = js.filter(d => jOn(d).l), sh = yr ? ll.filter((d, i) => ll[i + 1]?.slice(0, 7) !== d.slice(0, 7)) : ll.slice(-5);
    if (sh.length) h += `<h4 class="pr-h">${yr ? 'Gelernt, aus jedem Monat eins' : 'Das hast du gelernt'}</h4>${sh.map(d => `<div class="jr-e"><small>${esc(fmtD(d, { day: 'numeric', month: 'long' }))}</small><p>${esc(jOn(d).l)}</p></div>`).join('')}`;
    h += '<button class="btn ghost wide" data-act="percopy" style="margin-top:12px">Alle Antworten als Text kopieren</button>';
  }
  return h + `<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="export">Backup speichern</button><button class="btn" data-act="sheetclose">Fertig</button></div>`;
}
function vFortschritt() {
  const ws = sortedW(), last = ws.at(-1), t = today();
  let h = yearGrid() + secHead('Deine Ziele') + goalsCard().replace('class="card goals', 'id="sec-goals" class="card goals');
  h += sideCard();
  h += section2027();
  h += secHead('Gewicht', hasTargets() ? '' : `−${nf(S.lossPerWeek, 2)} kg/Woche`) + '<div class="card">';
  h += `<div class="inrow"><input type="number" inputmode="decimal" step="0.1" placeholder="kg am ${esc(fmtD(SEL))}" id="wkg"><button class="btn" data-act="addweight">Speichern</button></div>`;
  if (ws.length) {
    const from = ws[0].date;
    const to = [addDays(last.date, 21), addDays(from, 42)].sort().at(-1);
    h += chart('chW', { pts: ws.map(w => ({ d: w.date, y: w.kg })), from, to, refFn: targetAt, unit: 'kg', dec: 1, trend: ws.length > 2 ? ws.map(w => ({ d: w.date, y: trendAt(w.date)?.kg ?? w.kg })) : null });
    h += hint('Was zeigt die Kurve?', `${ws.length > 2 ? 'Dicke Linie = dein Trend, Punkte = Waage, gestrichelt = Zielkurve.' : 'Gestrichelt = Zielkurve. Ab der dritten Wiegung siehst du hier deinen Trend.'} Der Trend glättet Schwankungen durch Wasser und Salz. Zusätzliche Wiegungen trägst du oben ein, sie machen ihn noch genauer.`);
    h += `<details><summary>Alle Einträge (${ws.length})</summary>${ws.slice().reverse().map(w => `<div class="lrow"><span>${fmtD(w.date, { day: '2-digit', month: '2-digit', year: 'numeric' })}</span><span><b>${nf(w.kg, 1)} kg</b> <button class="mini" data-act="delweight" data-d="${w.date}">✕</button></span></div>`).join('')}</details>`;
    if (recapDate()) h += `<button class="btn ghost wide" data-act="recap" style="margin-top:10px">Letzten Wochenrückblick ansehen</button>`;
  } else h += emptyState('⚖️', 'Noch kein Gewicht eingetragen', 'Trag oben dein Startgewicht ein. Damit beginnt die Zielkurve.');
  h += `</div>`;

  h += journalCard();

  // Schritte & Schlaf: Tagesbalken, Ø-Linie, Ziellinie, Zeitraum wählbar
  const rng = UI.rng || 7, rngSel = `<div class="rng">${[[7, '7 T'], [30, '30 T'], [90, '90 T']].map(([v, l]) => `<button class="${rng === v ? 'on' : ''}" data-act="rng" data-n="${v}">${l}</button>`).join('')}</div>`;
  const span = Array.from({ length: rng }, (_, i) => addDays(t, i - rng + 1));
  // Pause-Tage (krank) bleiben im Diagramm sichtbar, zählen aber nicht in Ø, „Ziel erreicht“ und „Bester Tag“
  const stat = (vals, goal, fmt, extra = '') => {
    const v = vals.filter(x => x != null); if (!v.length) return extra ? `<div class="statrow">${extra}</div>` : '';
    const avg = v.reduce((a, x) => a + x, 0) / v.length, hit = v.filter(x => x >= goal).length;
    return `<div class="statrow ${extra ? 'four' : ''}"><div><small>Ø pro Tag</small><b>${fmt(avg)}</b></div><div><small>Ziel erreicht</small><b>${hit} / ${v.length}</b></div><div><small>Bester Tag</small><b>${fmt(Math.max(...v))}</b></div>${extra}</div>`;
  };
  const sDays = span.map(d => ({ d, v: stepsOf(d) || null, pause: !!R(d).pause }));
  const fSteps = v => nf(Math.round(v));
  h += secHead('Aktivität & Erholung') + `<div class="bento2">`;
  h += `<div class="card"><div class="hl"><b>Schritte</b>${rngSel}</div>
    ${stat(sDays.map(x => x.v), S.goals.steps, fSteps)}
    ${chart('chS', { type: 'bar', days: sDays, goal: S.goals.steps, color: '#8F9B78', colorLow: '#D3D9C2', fmt: fSteps, fmtAxis: v => v >= 1000 ? nf(v / 1000) + 'k' : nf(v), label: 'Schritte pro Tag', empty: 'Sobald du Schritte einträgst, siehst du hier deinen Verlauf.' })}
    ${hint('Was zeigen die Balken?', `Balken antippen für den Tageswert. Gestrichelt = Ziel ${nf(S.goals.steps)}, Linie = Durchschnitt, rotes Kreuz = Pause-Tag.`)}</div>`;
  const zDays = span.map(d => ({ d, v: R(d).sleepH ?? null, pause: !!R(d).pause }));
  const fSleep = v => nf(v, 1) + ' h';
  h += `<div class="card"><div class="hl"><b>Schlaf</b>${rngSel}</div>
    ${(() => {
      // Ø Schlafqualität aus den Sternen (1–5) im gewählten Zeitraum
      const q = span.map(d => R(d).sleepQ).filter(Boolean), aq = q.length ? q.reduce((a, x) => a + x, 0) / q.length : null;
      const extra = `<div class="qual"><small>Ø Qualität</small><b>${aq == null ? '–' : nf(aq, 1)}<span class="muted" style="font-size:12px"> / 5</span></b>
        <span class="qstars">${[1, 2, 3, 4, 5].map(i => `<i style="--f:${aq == null ? 0 : clamp(aq - i + 1, 0, 1)}">★</i>`).join('')}</span>
        <small>${q.length ? `${q.length} ${q.length === 1 ? 'Nacht' : 'Nächte'} bewertet` : 'Sterne im Schlaf-Popup vergeben'}</small></div>`;
      return stat(zDays.map(x => x.v), S.goals.sleep, fSleep, extra);
    })()}
    ${chart('chZ', { type: 'bar', days: zDays, goal: S.goals.sleep, color: '#A493A8', colorLow: '#DDD2DC', fmt: fSleep, fmtAxis: v => nf(v), label: 'Schlaf pro Nacht', empty: 'Sobald du deinen Schlaf einträgst, siehst du hier deinen Verlauf.' })}
    ${hint('Was zeigen die Balken?', `Balken antippen für den Tageswert. Gestrichelt = Ziel ${nf(S.goals.sleep, 1)} h, Linie = Durchschnitt, rotes Kreuz = Pause-Tag.`)}</div>`;
  h += `</div>`;


  h += secHead('Serien', 'jede läuft für sich') + `<div class="card" id="sec-streaks">
    <div class="streaks">${streakList().map(([i, l, n]) => { const rec = l === 'Wochen' ? longestWeeks() : longest(l === 'Durchgezogen' ? durchTest : l === 'Perfekt' ? (d => dayPoints(d).perfect) : HT({ Wasser: 'water', Kalorien: 'kcal', Schritte: 'steps', Schlaf: 'sleep', Supplements: 'supps' }[l]));
      return `<div class="stk ${n >= 7 ? 'hot' : n > 0 ? 'warm' : ''}"><span>${i}</span><b>${n}</b><small>${l}</small>${rec != null ? `<small class="${rec > 0 && n >= rec ? 'good' : 'muted'}">${rec > 0 && n >= rec ? 'Rekord!' : `Rekord ${rec}`}</small>` : ''}</div>`; }).join('')}</div>
    ${hint('Wie zählen Serien?', `Die große Zahl ist deine aktuelle Serie, darunter dein Rekord. Verpasst du ein Ziel, startet nur diese eine Serie neu. Gestern gilt erst nach dem Abschließen als verpasst – du kannst also noch nachtragen. „Wochen“ zählt Wochen mit allen geplanten Einheiten. Krank-Tage unterbrechen nichts.`)}</div>`;
  h += secHead('Fotos', 'nur auf deinem Gerät') + `<div class="card">
    <label class="btn wide" style="text-align:center;margin-bottom:10px">Foto für ${esc(fmtD(SEL, { day: '2-digit', month: '2-digit' }))} hinzufügen<input type="file" accept="image/*" hidden data-chg="photo"></label>
    <div id="phbar"></div><div class="photos" id="photos"><div class="empty">Fotos werden geladen …</div></div></div>`;
  return h;
}

/* ----- MEHR ----- */
const fld = (label, path, val, attrs = '') => `<label class="fld"><span>${label}</span><input type="number" inputmode="decimal" data-set="${path}" value="${val ?? ''}" ${attrs}></label>`;
// Zusatzfunktionen: alles, was nicht zur Grundansicht gehört. Ausgeschaltet wird nur ausgeblendet, Einträge bleiben gespeichert.
const EXTRAS = [
  ['Heute', [['hero', 'Datumskarte', 'großes Datum, Tagesring, Tage bis Neujahr'], ['goalcd', 'Countdown zu den Zielen', 'mit Pfeilen durch alle Ziele'],
    ['strip', 'Wochenleiste', 'die letzten Tage mit Ringen'], ['brain', 'Kopf frei', 'Gedanken aufschreiben und einsortieren'], ['top3', 'Top 3', 'die drei wichtigsten Dinge des Tages'],
    ['plan', 'Tagesplan', 'Termine mit Uhrzeit'], ['water', 'Wasser groß', 'Glas zum Auffüllen'], ['sleep', 'Schlaf groß', 'die letzten 7 Nächte'],
    ['move', 'Bewegung', 'Minuten mit Ring'], ['habits', 'Eigene Gewohnheiten', 'täglich abhaken'], ['read', 'Lesen', 'Buch und Seiten'],
    ['check', 'Check-in', 'Stimmung und Energie'], ['streaks', 'Serien', 'Tage seit du etwas durchziehst'], ['line', 'Ein Satz am Tag', 'kurzes Tagebuch']]],
  ['Sport', [['week', 'Wochenkalender', 'Termine und Blöcke der Woche']]],
  ['Fortschritt', [['areas', 'Lebensbereiche', 'acht Bereiche mit Netzdiagramm'], ['motto', 'Jahresmotto und Jahresziele', 'dazu eine Karte auf Heute']]],
];
const extra = k => !!S.show?.[k];
function extrasCard() {
  const all = EXTRAS.flatMap(g => g[1]), n = all.filter(z => extra(z[0])).length;
  return secHead('Zusatzfunktionen', n ? `${n} an` : 'alle aus') + `<div class="card grp ${UI.open.has('gx') ? 'open' : ''}"><h3 data-act="grp" data-g="gx" role="button" tabindex="0">Funktionen ein- und ausschalten</h3>
    <p class="muted" style="font-size:13px;margin:0 0 6px">Ausschalten blendet nur aus. Deine Einträge bleiben gespeichert.</p>
    ${EXTRAS.map(([where, list]) => `<div class="ex-g">${where}</div>${list.map(([k, t, sub]) => `<button class="ex-r" role="switch" aria-checked="${extra(k)}" data-act="extratog" data-k="${k}"><span><b>${t}</b><small>${sub}</small></span><i class="sw ${extra(k) ? 'on' : ''}"></i></button>`).join('')}`).join('')}
    ${n ? '<button class="btn ghost wide" data-act="extraoff" style="margin-top:12px">Alle ausschalten</button>' : ''}</div>`;
}
function vMehr() {
  const g = S.goals, tm = S.treadmill;
  let h = secHead('Deine Ziele', 'was jeden Tag zählt') + `<div class="card grp ${UI.open.has('g1') ? 'open' : ''}"><h3 data-act="grp" data-g="g1" role="button" tabindex="0">Tagesziele</h3><div class="formgrid">
    ${fld('Kalorien mindestens (kcal)', 'goals.kcalMin', kcalMin())}${fld('Kalorien höchstens (kcal)', 'goals.kcal', g.kcal)}${fld('Eiweiß (g)', 'goals.protein', g.protein)}
    ${fld('Fett min (g)', 'goals.fatMin', g.fatMin)}${fld('Fett max (g)', 'goals.fatMax', g.fatMax)}
    ${fld('Wasser (ml)', 'goals.water', g.water, 'step="250"')}${fld('Schlaf (h)', 'goals.sleep', g.sleep, 'step="0.25"')}
    ${fld('Schritte', 'goals.steps', g.steps, 'step="500"')}${fld('FTP-Ziel (W)', 'ftpGoal', S.ftpGoal)}
  </div></div>`;
  h += `<div class="card grp ${UI.open.has('g2') ? 'open' : ''}"><h3 data-act="grp" data-g="g2" role="button" tabindex="0">Zielkurve & Wiegen</h3><div class="formgrid">
    ${fld('Abnahme pro Woche (kg)', 'lossPerWeek', S.lossPerWeek, 'step="0.05"')}
    <label class="fld"><span>Wiegetag mit Foto und Rückblick</span><select data-set="weighDay" data-num>${[1, 2, 3, 4, 5, 6, 0].map(i => `<option value="${i}" ${S.weighDay === i ? 'selected' : ''}>${WD_LONG[i]}</option>`).join('')}</select></label>
    <div class="fld full"><span>Außerdem wiegen am</span><div class="quick wm">${[1, 2, 3, 4, 5, 6, 0].filter(i => i !== S.weighDay).map(i => `<button class="${moreDays(S).includes(i) ? 'on' : ''}" data-act="wmtog" data-i="${i}" aria-pressed="${moreDays(S).includes(i)}" aria-label="${WD_LONG[i]}">${WD[i]}</button>`).join('')}</div></div>
  </div><p class="muted" style="font-size:12px;margin:4px 0 0">Änderungen gelten ab heute. Die Kurve führt vom ersten Gewicht durch die Wunschgewichte deiner Ziele. Die Abnahme pro Woche gilt nur, solange kein Ziel eins hat.</p></div>`;
  h += `<div class="card grp ${UI.open.has('g3') ? 'open' : ''}"><h3 data-act="grp" data-g="g3" role="button" tabindex="0">Deine Termine & Zielgewichte</h3>${S.events.map((e, i) => `<div class="formgrid">
    <div class="fld full evhead"><select data-set="events.${i}.icon" aria-label="Symbol">${[...new Set([e.icon, ...EV_ICONS])].map(ic => `<option ${ic === e.icon ? 'selected' : ''}>${ic}</option>`).join('')}</select>
      <input data-set="events.${i}.name" value="${esc(e.name)}" aria-label="Name"><button class="mini" data-act="delevent" data-i="${i}" aria-label="Ziel löschen">🗑️</button></div>
    <div class="fld full evimg">${evImg(e) ? `<span class="evthumb" style="background-image:url('${evImg(e)}')"></span>` : ''}<label class="btn sm ghost">${evImg(e) ? 'Bild ändern' : 'Hintergrundbild wählen'}<input type="file" accept="image/*" hidden data-chg="evimg" data-id="${esc(e.id)}"></label>${EVIMG[e.id] ? `<button class="mini" data-act="evimgdel" data-id="${esc(e.id)}" aria-label="Bild entfernen">✕</button>` : ''}</div>
    <label class="fld"><span>Datum</span><input type="date" data-set="events.${i}.date" value="${e.date}"></label>
    ${e.isGoal ? `<div class="fld"><span>Wunschgewicht</span>${e.fix ? `<b class="wfix">🔒 ${nf(e.target, 1)} kg</b>` : e.date > today() ? '<button class="btn sm ghost" data-act="sheet" data-k="wish">Festlegen</button>' : `<b class="wfix">${e.target != null ? nf(e.target, 1) + ' kg' : '–'}</b>`}</div>`
      : e.end ? `<label class="fld"><span>Ende</span><input type="date" data-set="events.${i}.end" value="${e.end}"></label>` : '<span></span>'}
  </div>`).join('<hr style="border:0;border-top:1px solid var(--line)">')}
    <button class="btn ghost wide" data-act="addevent" style="margin-top:10px">+ Neues Ziel hinzufügen</button></div>`;
  { const lvN = level(xp()).n, cur = (THEMES.find(z => z.id === S.theme && lvN >= z.lvl) || THEMES[0]).id;
    h += secHead('Spiel & Belohnungen') + `<div class="card grp ${UI.open.has('g5') ? 'open' : ''}"><h3 data-act="grp" data-g="g5" role="button" tabindex="0">Tagesquests</h3><p class="muted" style="font-size:13px;margin:0">Jeden Tag dieselben 3 Aufgaben, je +${QUEST_XP} XP:</p>
      <div class="lrow"><span>📚 30 Minuten lesen</span></div><div class="lrow"><span>🚶 30 Min. spazieren</span></div>
      <div class="lrow"><span>🧹 Aufräumen (Mo–Sa) · 🧽 Putzaufgabe direkt erledigen (So)</span></div></div>`;
    h += `<div class="card grp ${UI.open.has('g6') ? 'open' : ''}"><h3 data-act="grp" data-g="g6" role="button" tabindex="0">Designs</h3><div class="themes">${THEMES.map(th => { const open = lvN >= th.lvl;
      const pv = UI.themePv === th.id;
      return `<button class="theme ${(pv || (!UI.themePv && cur === th.id)) ? 'on' : ''} ${open ? '' : 'locked'}" data-act="${open ? 'settheme' : 'pvtheme'}" data-id="${th.id}" style="--a:${th.acc};--b:${th.acc2}"><i></i><b>${th.name}</b><small>${open ? (cur === th.id && !UI.themePv ? '✓ aktiv' : 'auswählen') : pv ? '👁 Vorschau – nochmal tippen beendet' : `🔒 ab Level ${th.lvl} · antippen zum Testen`}</small></button>`; }).join('')}</div>
      <p class="muted" style="font-size:12px;margin:8px 0 0">Mit jedem neuen Level kommen weitere Designs dazu.</p></div>`; }
  h += extrasCard();
  h += secHead('App & Daten') + `<div class="card grp ${UI.open.has('g7') ? 'open' : ''}"><h3 data-act="grp" data-g="g7" role="button" tabindex="0">Erinnerungen</h3>
    <div class="inrow" style="align-items:center"><span class="grow">Erinnerungen</span>
      <button class="btn sm ${S.remind?.on ? '' : 'ghost'}" data-act="remindtoggle">${S.remind?.on ? '✓ An' : 'Aus'}</button></div>
    ${[['remind.time', S.remind?.time || '22:00', '🌙 Beende deinen Tag', 'ab dann auch der Knopf „Tag beenden“'],
       ['remind.morning', S.remind?.morning || '06:00', '🌅 Gestern abschließen', 'nur wenn gestern noch offen ist'],
       ['remind.lock', yLock(), '🔒 Gestern ist verfallen', 'ab dann ist gestern gesperrt']].map(([k, v, t, sub]) =>
      `<div class="inrow" style="align-items:center;margin-top:8px"><span class="grow">${t}<br><small class="muted">${sub}</small></span><input type="time" data-set="${k}" value="${esc(v)}" style="max-width:110px"></div>`).join('')}
    <p class="muted" style="font-size:12px;margin:6px 0 0">${typeof Notification === 'undefined' ? 'Dein Browser kann leider keine Benachrichtigungen anzeigen.' : Notification.permission === 'denied' ? '⚠️ Benachrichtigungen sind gerade blockiert. Erlaub sie in den Einstellungen deines Handys.' : 'Klappt am zuverlässigsten, wenn Fokus als App auf dem Handy installiert ist.'}</p></div>`;
  h += myListsCard();
  h += `<div class="card grp ${UI.open.has('g9') ? 'open' : ''}"><h3 data-act="grp" data-g="g9" role="button" tabindex="0">Backup & Daten</h3><p class="muted" style="font-size:13px;margin-top:0">Deine Daten liegen nur auf diesem Gerät. Ein Backup enthält alles, auch deine Fotos. Leg es am besten in Google Drive ab.</p>
    <p class="muted" style="font-size:13px">${S.lastBackup ? `Letztes Backup: ${esc(fmtD(S.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' }))}` : 'Noch kein Backup gespeichert'}. Zusätzlich sichert die App täglich einen Stand auf diesem Gerät (ohne Fotos).</p>
    <div class="btnrow"><button class="btn blue" data-act="export">Backup speichern</button><label class="btn ghost" style="text-align:center">Backup laden<input type="file" accept="application/json,.json" hidden data-chg="import"></label></div>
    <button class="btn ghost wide" data-act="snapload" style="margin-top:10px">Letzten gesicherten Stand laden</button>
    ${localStorage.getItem(BEFORE1) ? '<button class="btn ghost wide" data-act="before1" style="margin-top:10px">Einträge von vor dem 1. Januar speichern</button>' : ''}
    <button class="btn danger wide" data-act="reset" style="margin-top:10px">Alles löschen und neu starten</button></div>
    <p class="muted foot">Fokus · ${APP_VERSION} · Stand ${APP_BUILD}<br>Icons: Lucide (ISC) · Schrift: Geist (SIL OFL)</p>`;
  return h;
}

const VIEWS = { heute: vHeute, todo: vTodo, essen: vEssen, training: vTraining, fortschritt: vFortschritt, mehr: vMehr };

/* =========================================================
   Diagramme (SVG, mit Hover/Touch-Tooltip)
   ========================================================= */
function drawCharts() {
  for (const [id, c] of Object.entries(CHARTS)) { const el = document.getElementById(id); if (el) (c.type === 'bar' ? drawBars : drawChart)(el, c); }
  CHARTS = {};
}
// Tagesbalken mit Ziellinie (gestrichelt, gold) und Durchschnittslinie (durchgezogen, hell)
function drawBars(el, c) {
  const days = c.days, all = days.map(d => d.v).filter(v => v != null), vals = all;
  if (!all.length) { el.innerHTML = `<div class="empty">${esc(c.empty || 'Noch keine Daten')}</div>`; return; }
  const Wd = el.clientWidth || 340, H = 180, L = 40, Rr = 10, T = 16, B = 22;
  const avg = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : null;
  let y1 = Math.max(...all, c.goal || 0) * 1.12; const y0 = 0;
  const st = niceStep(y1 / 4); y1 = Math.ceil(y1 / st) * st;
  const n = days.length, slot = (Wd - L - Rr) / n, bw = Math.max(2, Math.min(26, slot - (n > 40 ? 1 : 2)));
  const X = i => L + i * slot + (slot - bw) / 2, Y = v => T + (y1 - v) / (y1 - y0) * (H - T - B);
  let g = '';
  for (let v = 0; v <= y1 + 1e-9; v += st) g += `<line x1="${L}" x2="${Wd - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E9DCCD"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#755743">${c.fmtAxis ? c.fmtAxis(v) : nf(v)}</text>`;
  const every = Math.ceil(n / 7);
  const xl = days.map((d, i) => (i % every === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < every) ? `<text x="${X(i) + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#755743">${n <= 7 ? WD[dow(d.d)] : fmtD(d.d, { day: '2-digit', month: '2-digit' })}</text>` : '').join('');
  const bars = days.map((d, i) => d.v == null ? `<rect x="${X(i)}" y="${Y(0) - 2}" width="${bw}" height="2" rx="1" fill="#E9DCCD"/>`
    : `<path d="M${X(i)},${Y(0)} V${Y(d.v) + Math.min(4, (Y(0) - Y(d.v)) / 2)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 V${Y(0)} Z" fill="${c.goal && d.v >= c.goal ? c.color : c.colorLow}"/>`).join('')
    + days.map((d, i) => { if (!d.pause) return ''; const k = Math.min(1, Math.max(.55, bw / 22));
      return `<g transform="translate(${X(i) + bw / 2},${Y(d.v || 0) - 11}) scale(${k})"><rect x="-8" y="-8" width="16" height="16" rx="4" fill="#B42318"/><circle r="5.6" fill="#fff"/><path d="M-1.2,-3.6h2.4v2.4h2.4v2.4h-2.4v2.4h-2.4v-2.4h-2.4v-2.4h2.4z" fill="#B91C1C"/></g>`; }).join('');
  const goal = c.goal ? `<line x1="${L}" x2="${Wd - Rr}" y1="${Y(c.goal)}" y2="${Y(c.goal)}" stroke="#755743" stroke-width="2" stroke-dasharray="5 5"/>` : '';
  const av = avg == null ? '' : `<line x1="${L}" x2="${Wd - Rr}" y1="${Y(avg)}" y2="${Y(avg)}" stroke="#4A2E1F" stroke-width="1.5" stroke-opacity=".8"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${Wd} ${H}" height="${H}" role="img" aria-label="${esc(c.label || '')}">${g}${xl}${bars}${goal}${av}<rect x="${L}" y="0" width="${Wd - L - Rr}" height="${H}" fill="transparent"/></svg><div class="tip"></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip');
  const move = ev => {
    const r = svg.getBoundingClientRect(), mx = (ev.clientX - r.left) * (Wd / r.width);
    const i = clamp(Math.floor((mx - L) / slot), 0, n - 1), d = days[i];
    tip.innerHTML = `${fmtD(d.d)}<br><b>${d.v == null ? 'kein Eintrag' : c.fmt(d.v)}</b>${d.v != null && c.goal ? (d.v >= c.goal ? ' <span class="good">✓</span>' : '') : ''}${d.pause ? '<br><small>Pause-Tag</small>' : ''}`;
    tip.style.display = 'block';
    tip.style.left = clamp((X(i) + bw / 2) * r.width / Wd, 50, r.width - 50) + 'px';
    tip.style.top = (Y(d.v || 0) * r.height / H) + 'px';
  };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
}
function niceStep(r) { const p = Math.pow(10, Math.floor(Math.log10(r))), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
function drawChart(el, c) {
  const pts = c.pts.slice().sort((a, b) => a.d < b.d ? -1 : 1);
  if (!pts.length) { el.innerHTML = `<div class="empty">${esc(c.empty || 'Noch keine Daten')}</div>`; return; }
  const Wd = el.clientWidth || 340, H = 190, L = 40, Rr = 16, T = 16, B = 24;
  const ms = s => parse(s).getTime();
  let x0 = ms(c.from || pts[0].d), x1 = ms(c.to && c.to > pts.at(-1).d ? c.to : pts.at(-1).d);
  if (x1 - x0 < 14 * 864e5) { x0 -= 7 * 864e5; x1 += 7 * 864e5; }
  const refAt = c.refFn ? t => c.refFn(iso(new Date(t))) : null;
  const ys = pts.map(p => p.y);
  if (refAt) ys.push(refAt(x0), refAt(x1));
  if (c.goalY != null) ys.push(c.goalY);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const py = (y1 - y0) * 0.12 || 2; y0 -= py; y1 += py;
  const X = t => L + (t - x0) / (x1 - x0) * (Wd - L - Rr);
  const Y = v => T + (y1 - v) / (y1 - y0) * (H - T - B);
  const st = niceStep((y1 - y0) / 4);
  let g = '';
  for (let v = Math.ceil(y0 / st) * st; v <= y1; v += st) {
    g += `<line x1="${L}" x2="${Wd - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E9DCCD" stroke-width="1"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#755743">${nf(v, st < 1 ? 1 : 0)}</text>`;
  }
  const xl = [x0, (x0 + x1) / 2, x1].map((t, i) => `<text x="${X(t)}" y="${H - 6}" text-anchor="${['start', 'middle', 'end'][i]}" font-size="11" fill="#755743">${new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })}</text>`).join('');
  // Das letzte Gewicht steht auf der Seite, auf der die Zielkurve nicht verläuft
  const under = !!refAt && pts.at(-1).y <= refAt(ms(pts.at(-1).d));
  let ref = '';
  if (refAt) ref = `<polyline points="${Array.from({ length: 41 }, (_, i) => { const q = x0 + (x1 - x0) * i / 40; return `${X(q).toFixed(1)},${Y(refAt(q)).toFixed(1)}`; }).join(' ')}" fill="none" stroke="#A1A1AA" stroke-width="2" stroke-dasharray="5 5"/>`;
  if (c.goalY != null) ref += `<line x1="${L}" x2="${Wd - Rr}" y1="${Y(c.goalY)}" y2="${Y(c.goalY)}" stroke="#755743" stroke-width="2" stroke-dasharray="5 5"/><text x="${Wd - Rr}" y="${Y(c.goalY) - 7}" text-anchor="end" font-size="11" fill="#755743">${esc(c.goalLabel || 'Ziel')}</text>`;
  const line = c.trend || pts, path = line.map((p, i) => `${i ? 'L' : 'M'}${X(ms(p.d)).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const dots = pts.length <= 60 ? pts.map(p => `<circle cx="${X(ms(p.d))}" cy="${Y(p.y)}" r="${c.trend ? 3 : 4}" style="fill:${c.trend ? '#BA9D89' : 'var(--acc)'}" stroke="#FFFAF3" stroke-width="${c.trend ? 1 : 2}"/>`).join('') : '';
  const lp = pts.at(-1);
  const lastLbl = `<text x="${Math.min(X(ms(lp.d)), Wd - Rr - 14)}" y="${Y(lp.y) + (under ? 18 : -10)}" text-anchor="middle" font-size="12" font-weight="700" fill="#4A2E1F">${nf(lp.y, c.dec)}</text>`;
  el.innerHTML = `<svg viewBox="0 0 ${Wd} ${H}" height="${H}" role="img" aria-label="Verlauf ${esc(c.unit)}">${g}${xl}${ref}<path d="${path}" fill="none" style="stroke:var(--acc)" stroke-width="${c.trend ? 3.5 : 2}" stroke-linejoin="round" stroke-linecap="round"/>${dots}${lastLbl}
    <line class="cx" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="#4A2E1F" stroke-opacity=".35" stroke-width="1" style="display:none"/>
    <rect x="${L}" y="0" width="${Wd - L - Rr}" height="${H}" fill="transparent" class="hit"/></svg><div class="tip"></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), cx = el.querySelector('.cx');
  const move = ev => {
    const r = svg.getBoundingClientRect(), mx = (ev.clientX - r.left) * (Wd / r.width);
    let best = pts[0], bd = Infinity;
    for (const p of pts) { const dd = Math.abs(X(ms(p.d)) - mx); if (dd < bd) { bd = dd; best = p; } }
    const px = X(ms(best.d)), pyy = Y(best.y);
    cx.setAttribute('x1', px); cx.setAttribute('x2', px); cx.style.display = '';
    const rv = refAt ? refAt(ms(best.d)) : null;
    tip.innerHTML = `${fmtD(best.d, { day: '2-digit', month: '2-digit', year: '2-digit' })}<br><b>${nf(best.y, c.dec)} ${esc(c.unit)}</b>${c.trend ? `<br>Trend: ${nf(c.trend.find(z => z.d === best.d)?.y, 1)}` : ''}${rv != null ? `<br><span class="muted">Kurve: ${nf(rv, 1)}</span>` : ''}`;
    tip.style.display = 'block';
    tip.style.left = clamp(px * r.width / Wd, 50, r.width - 50) + 'px';
    tip.style.top = (pyy * r.height / H) + 'px';
  };
  const hide = () => { tip.style.display = 'none'; cx.style.display = 'none'; };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointerleave', hide);
}

/* =========================================================
   Mahlzeiten-Sheet
   ========================================================= */
function openSheet(s) { UI.sheet = s; renderSheet(); }
function closeSheet() { const back = UI.sheet?.fromEnd && UI.cd; if (back && SEL !== today()) { SEL = today(); render(); } UI.sheet = back ? { kind: 'endday', date: UI.cd } : null; renderSheet(); }
function mealCalc(base, factor) { return { kcal: Math.round(base.kcal * factor), p: r1(base.p * factor), f: r1(base.f * factor), c: r1(base.c * factor) }; }
function prevHTML(v) { return `<div class="prev"><div><b>${nf(v.kcal)}</b><small>kcal</small></div><div><b>${nf(v.p, 1)}</b><small>Eiweiß</small></div><div><b>${nf(v.f, 1)}</b><small>Fett</small></div><div><b>${nf(v.c, 1)}</b><small>KH</small></div></div>`; }
function foodListHTML() {
  const q = (UI.sheet.q || '').toLowerCase();
  const list = S.foods.filter(f => f.name.toLowerCase().includes(q));
  return list.map(f => `<button class="pick ${UI.sheet.food === f.id ? 'on' : ''}" data-act="pickfood" data-id="${f.id}"><span>${esc(f.name)}</span><small>${nf(f.kcal)} kcal · ${nf(f.p, 1)} g E /100 g</small></button>`).join('')
    || `<div class="empty">Nichts gefunden. Unter „Neu“ kannst du es selbst anlegen.</div>`;
}
function renderSheet() {
  const el = $('#sheet');
  if (!UI.sheet) { el.className = ''; el.innerHTML = ''; UI.sheetKey = null; return; }
  el.className = 'open';
  const s = UI.sheet;
  let body = '';
  const shHead = t => `<div class="sh-h"><h3>${t}</h3><button class="mini" data-act="sheetclose" style="font-size:22px">✕</button></div>`;
  const dx = R(SEL), dlabel = SEL === today() ? 'heute' : esc(fmtD(SEL));
  if (s.kind === 'steps') {
    const tr = dx.gym?.treadmill ? treadSteps() : 0;
    body = shHead(`Schritte · ${dlabel}`) + `
      <div class="big-in"><input id="stepsIn" type="number" inputmode="numeric" placeholder="0" value="${dx.steps || ''}"><span>Schritte</span></div>
      <div class="last" style="text-align:center">Den Wert findest du auf deinem Handy oder deiner Uhr${tr ? ` · Laufband +${nf(tr)} kommt automatisch dazu` : ''}</div>
      <div class="btnrow"><button class="btn wide" data-act="savesteps">Speichern</button></div>`;
  } else if (s.kind === 'sleep') {
    body = shHead(`Schlaf letzte Nacht · ${dlabel}`) + `
      <div class="quick">${[6, 6.5, 7, 7.5, 8, 8.5, 9].map(v => `<button class="${dx.sleepH === v ? 'on' : ''}" data-act="sleepset" data-n="${v}">${nf(v, v % 1 ? 1 : 0)} h</button>`).join('')}</div>
      <div class="big-in"><input id="sleepIn" type="number" inputmode="decimal" step="0.25" placeholder="0" value="${dx.sleepH ?? ''}"><span>Stunden</span></div>
      <div class="fld" style="align-items:center;margin:8px 0"><span>Wie gut hast du geschlafen?</span><div class="stars">${[1, 2, 3, 4, 5].map(i => `<button class="star ${i <= dx.sleepQ ? 'on' : ''}" data-act="sleepq" data-n="${i}" aria-label="${i} Sterne">⭐</button>`).join('')}</div></div>
      <div class="btnrow"><button class="btn wide" data-act="savesleep">Speichern</button></div>`;
  } else if (s.kind === 'weigh') {
    const ws = sortedW();
    body = shHead(!ws.length ? '⚖️ Startgewicht' : isPhotoDay(SEL) ? '⚖️ Gewicht & Foto' : '⚖️ Gewicht') + (ws.length ? weightCard(SEL) : `<p class="muted" style="margin-top:0">Einmal kurz auf die Waage: Ab diesem Wert startet deine Zielkurve. Danach wiegst du dich am ${weighTxt()}.</p>${weighForm()}`);
  } else if (s.kind === 'wish') {
    const l = wishGoals(), last = nowW();
    body = shHead('Wunschgewichte') + `<p class="muted" style="margin-top:0">Was willst du an dem Tag wiegen?${last ? ` Gerechnet ab heute mit ${nf(last.kg, 1)} kg${last.tr ? ' (Trend)' : ''}.` : ' Das nötige Tempo siehst du nach dem ersten Wiegen.'} ${wishOpen().length ? '<b>Einmal gespeichert, bleibt ein Wunschgewicht fest.</b> Leere Ziele richten sich nach den anderen, du kannst sie später festlegen.' : 'Deine Wunschgewichte stehen fest.'}</p>`
      + (l.map(e => `<label class="ws-g"><span><b>${esc(e.name)}</b><small>${esc(fmtD(e.date, { day: 'numeric', month: 'long', year: 'numeric' }))}</small><em data-need="${esc(e.id)}">${wishNeed(e, e.target)}</em></span>${e.fix ? `<b class="wfix">🔒 ${nf(e.target, 1)} kg</b>` : `<input type="number" inputmode="decimal" step="0.5" data-wish="${esc(e.id)}" value="${e.target ?? ''}" placeholder="${eventTarget(e) != null ? nf(eventTarget(e), 1) : 'kg'}">`}</label>`).join('') || '<div class="empty">Leg zuerst unter „Mehr“ ein Ziel an.</div>')
      + `<div class="btnrow" style="margin-top:14px"><button class="btn wide" data-act="${wishOpen().length ? 'savewish' : 'sheetclose'}">${wishOpen().length ? 'Speichern' : 'Schließen'}</button></div>`;
  } else if (s.kind === 'period') {
    body = shHead(isYearEnd(s.date) ? `Dein Jahr ${s.date.slice(0, 4)}` : `Dein ${perName(s.date)}`) + periodHTML(s.date);
  } else if (s.kind === 'recap') {
    body = shHead('Dein Wochenrückblick') + recapHTML(s.date);
  } else if (s.kind === 'score') {
    const dp = dayPoints(SEL);
    body = shHead(`Deine Ziele ${dlabel} · ${dp.hit} von ${dp.all}`) + dp.items.map(i => `<div class="lrow"><span>${i.icon} ${esc(i.label)}${i.bonus ? ' <small class="muted">Bonus</small>' : ''}</span><b class="${i.hit ? 'good' : 'muted'}">${i.bonus ? (i.hit ? '✓ ' : '') + '+' + i.xp + ' XP' : (i.hit ? '✓' : 'offen')}</b></div>`).join('')
      + (() => { const xi = xpInfo(), px = xi.per[SEL]; return `<div class="xpbox">${px ? `🌟 Perfekter Tag: <b>+${nf(px.xp)} XP</b>${px.mult > 1 ? ` (🔥 Serie ×${mtxt(px.mult)})` : ''}` : `XP gibt es nur für einen <b>perfekten Tag</b>: ${PERFECT_XP} XP${R(SEL).gym ? ` + ${BONUS_XP} Laufband` : ''}, mal Serien-Multiplikator (ab 3 Tagen ×1,5, ab 7 Tagen ×2, ab 20 Tagen ×3).`}</div>`; })();
  } else if (s.kind === 'streaks') {
    body = shHead('Serien') + `<div class="streaks">${streakList().map(([i, l, n]) => `<div class="stk ${n >= 7 ? 'hot' : n > 0 ? 'warm' : ''}"><span>${i}</span><b>${n}</b><small>${l}</small></div>`).join('')}</div>
      <p class="muted" style="font-size:12px">Tage in Folge mit erreichtem Ziel. „Wochen“ = Wochen mit allen geplanten Einheiten. Pause-Tage unterbrechen keine Serie.</p>`;
  } else if (s.kind === 'todo') {
    const z = PL().list.find(y => y.id === s.id) || { t: '' };
    body = shHead('To-do bearbeiten') + `<label class="fld" style="flex-direction:column;align-items:stretch;gap:6px"><span>Was?</span><input id="te-t" value="${esc(z.t)}"></label>
      <div class="formgrid" style="margin:10px 0"><label class="fld">Priorität<select id="te-p">${prioOpts(z.prio || 2)}</select></label><label class="fld">Deadline<input id="te-d" type="date" value="${z.due || ''}"></label></div>
      <div class="btnrow"><button class="btn wide" data-act="todosave">Speichern</button></div>`;
  } else if (s.kind === 'sqform') {
    body = shHead(s.id ? 'Side Quest bearbeiten' : 'Neue Side Quest') + sideForm(s);
  } else if (s.kind === 'side') {
    const q = sideOf(s.id); body = q ? shHead(esc(q.t)) + sideDetail(q) : shHead('Side Quest');
  } else if (s.kind === 'sort') {
    body = shHead('Passt das so?') + s.items.map((it, i) => `<div class="so-r"><div><b>${esc(it.t)}</b><small>${it.kind === 'block' ? `${it.rep ? repTxt(it.rep) : esc(fmtD(it.date))}, ${hmTxt(it.start)} Uhr` : it.kind === 'habit' ? 'täglich abhaken' : 'ohne Datum'}</small></div>
      <select data-chg="sortkind" data-i="${i}" aria-label="Art">${[['block', 'Termin'], ['habit', 'Gewohnheit'], ['task', 'To-do']].map(([k, l]) => `<option value="${k}" ${k === it.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')
      + '<div class="btnrow"><button class="btn wide" data-act="sortsave">Speichern</button></div>';
  } else if (s.kind === 'block') {
    const b = s.id ? PL().blocks.find(z => z.id === s.id) : null, o = b || { t: '', date: s.date || SEL, start: s.start || '09:00', dur: 60, type: 'termin' };
    body = shHead(b ? 'Block bearbeiten' : 'Neuer Block') + `
      <label class="fld" style="flex-direction:column;align-items:stretch;gap:6px"><span>Was?</span><input id="bk-t" value="${esc(o.t)}" placeholder="z. B. Deep Work" enterkeyhint="done"></label>
      <div class="formgrid" style="margin:10px 0"><label class="fld">Tag<input id="bk-d" type="date" value="${o.date}"></label><label class="fld">Beginn<input id="bk-s" type="time" step="900" value="${o.start}"></label>
      <label class="fld">Dauer<select id="bk-u">${[15, 30, 45, 60, 90, 120, 180, 240].map(m => `<option value="${m}" ${m === o.dur ? 'selected' : ''}>${m < 60 ? m + ' min' : nf(m / 60, m % 60 ? 1 : 0) + ' h'}</option>`).join('')}</select></label>
      <label class="fld">Art<select id="bk-y">${blockTypes().map(([k, l]) => `<option value="${k}" ${k === o.type ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld full">Wiederholung<select id="bk-r"><option value="">einmalig</option><option value="w" ${o.rep?.length ? 'selected' : ''}>${o.rep?.length ? repTxt(o.rep) : 'jede Woche'}</option></select></label></div>
      <div class="btnrow"><button class="btn wide" data-act="blksave">Speichern</button></div>${b ? '<div class="btnrow"><button class="btn danger wide" data-act="blkdel">Block löschen</button></div>' : ''}`;
  } else if (s.kind === 'qwater') {
    body = shHead(`Wasser · ${dlabel}`) + waterBar(dx.water, SEL)
      + `<button class="btn wide" data-act="sheetclose" style="margin-top:14px">Fertig</button>`;
  } else if (s.kind === 'qfood') {
    const g = G(SEL), t = totals(dx), y = addDays(SEL, -1), yMeals = R(y).meals.length, std = (S.standardDay || []).length;
    const ok = dx.meals.length > 0 && t.kcal <= g.kcal && t.kcal >= kcalMin(SEL);
    body = shHead(`Essen · ${dlabel}`) + `<div class="qbig ${t.kcal > g.kcal ? 'bad' : ''}">${nf(t.kcal)} <small>/ ${nf(g.kcal)} kcal</small>${ok ? ' <span class="good" style="font-size:16px">✓ im Rahmen</span>' : ''}</div>
      <div class="last" style="text-align:center;margin-top:0">Eiweiß ${nf(t.p)} g · Fett ${nf(t.f)} g · KH ${nf(t.c)} g</div>
      ${dx.meals.length ? dx.meals.map(m => `<div class="lrow"><span>${esc(m.name)}</span><span><b>${nf(m.kcal)}</b> kcal <button class="mini" data-act="delmeal" data-id="${m.id}">✕</button></span></div>`).join('') : '<div class="empty" style="padding:8px">Noch keine Mahlzeit eingetragen.</div>'}
      <div class="btnrow" style="margin-top:10px">${std ? `<button class="btn sm" data-act="stdday">Standard-Tag</button>` : ''}${yMeals ? `<button class="btn sm ghost" data-act="copyday" data-d="${y}">Wie ${SEL === today() ? 'gestern' : 'Vortag'}</button>` : ''}</div>
      ${S.mealTpls.length ? `<div class="last">Schnell hinzufügen</div><div class="quick" style="justify-content:flex-start">${S.mealTpls.map(m => `<button data-act="qtpl" data-id="${m.id}">+ ${esc(m.name.replace(/^[^:]+:\s*/, ''))} · ${nf(m.kcal)}</button>`).join('')}</div>` : ''}
      <details class="manual" ${UI.manOpen ? 'open' : ''}><summary data-act="mantoggle">Manuell eintragen (Kalorien, Makros)</summary>
        <p class="muted" style="font-size:12px;margin:6px 0 8px">Für Tage, an denen du anders isst oder nur grob schätzen kannst. Nur Kalorien reicht auch, Makros zählen dann als 0.</p>
        <div class="grid4">
          <label class="fld"><span>Kalorien</span><input id="mKcal" type="number" inputmode="numeric" placeholder="z. B. 2100"></label>
          <label class="fld"><span>Eiweiß (g)</span><input id="mP" type="number" inputmode="decimal" placeholder="–"></label>
          <label class="fld"><span>KH (g)</span><input id="mC" type="number" inputmode="decimal" placeholder="–"></label>
          <label class="fld"><span>Fett (g)</span><input id="mF" type="number" inputmode="decimal" placeholder="–"></label>
        </div>
        <button class="btn wide" data-act="manmeal" style="margin-top:8px">Eintragen</button></details>
      <div class="btnrow" style="margin-top:10px"><button class="btn sm ghost" data-act="addmeal">+ Andere Mahlzeit oder scannen</button><button class="btn sm" data-act="sheetclose">Fertig</button></div>`;
  } else if (s.kind === 'qsupps') {
    body = shHead(`Supplements · ${dlabel}`) + `<p class="muted" style="margin-top:0">Hast du deine Supplements genommen?</p>
      <div class="btnrow"><button class="btn ${dx.supps ? '' : 'ghost'}" data-act="qsupps" data-v="1">Ja, genommen</button><button class="btn sm ghost" data-act="qsupps" data-v="0">Noch nicht</button></div>`;
  } else if (s.kind === 'qtrain') {
    const st = trainStatus(SEL), p = planInfo(planOf(SEL));
    let inner = '';
    if (st === 'rest') inner = `<div class="empty">😴 Ruhetag – heute darfst du die Füße hochlegen.</div>`;
    else if (p.type === 'gym') {
      ensureGym(SEL); const gx = R(SEL).gym;
      const ab = S.templates[gx?.tpl]?.ex.some(e => e.wk), dn = gx ? gx.ex.filter(e => e.done).length : 0;
      inner = gx && gx.ex.length ? `<div class="last" style="margin-top:0">${ab ? `<span class="wkab">Woche ${gx.wk}</span> · ` : ''}${dn} / ${gx.ex.length} abgehakt · sind alle abgehakt, zählt das Training.</div>${bar(dn, gx.ex.length)}`
          + exList(SEL, gx, '') + `<button class="btn ghost wide" data-act="exadd" data-g="" style="margin-bottom:12px">+ Übung hinzufügen</button>` + treadRow(R(SEL))
        : `<div class="empty">Für diesen Tag sind noch keine Übungen angelegt. Das machst du im Sport-Reiter unter „Trainingstage“.</div>`;
    } else if (p.type === 'rad') {
      // Alle drei Werte wie im Sport-Reiter: Dauer, Strecke und je nach Art Ø Watt (Zwift) bzw. Ø km/h (draußen)
      const r = dx.ride || {}, mode = r.mode || 'zwift', out = mode === 'outdoor';
      const f = (lbl, key, step = '1', ph = '') => `<label class="fld"><span>${lbl}</span><input type="number" inputmode="decimal" step="${step}" data-chg="ridef" data-k="${key}" placeholder="${ph}" value="${r[key] ?? ''}"></label>`;
      const sum = [r.min ? `${nf(r.min)} Min.` : '', r.km ? `${nf(r.km, 1)} km` : '', out ? (r.speed ? `Ø ${nf(r.speed, 1)} km/h` : '') : (r.watt ? `Ø ${nf(r.watt)} W` : '')].filter(Boolean).join(' · ');
      inner = r.done ? `<div class="note">✅ Radeinheit erledigt${sum ? ` · ${sum}` : ''}</div><button class="btn sm ghost" data-act="rideundo">Rückgängig</button>`
        : `<div class="seg" style="margin-bottom:10px">${[['outdoor', '🌄 Draußen'], ['zwift', '🖥️ Zwift']].map(([m, l]) => `<button class="${mode === m ? 'on' : ''}" data-act="ridemode" data-m="${m}">${l}</button>`).join('')}</div>
          <div class="grid3">${f('Dauer (Min.)', 'min', '1', '60')}${f('Strecke (km)', 'km', '0.1', out ? '30' : '25')}${out ? f('Ø km/h', 'speed', '0.1', '25') : f('Ø Watt', 'watt', '1', '180')}</div>
          <button class="btn wide" data-act="ridedone" style="margin-top:10px">Erledigt</button>`;
    } else inner = `<div class="empty">Für heute ist nichts geplant.</div>`;
    body = shHead(`${st === 'rest' ? '😴' : p.icon} ${esc(p.label)} · ${dlabel}`) + inner + (st !== 'rest' && p.type !== 'rad' ? `<button class="btn wide" data-act="sheetclose" style="margin-top:10px">Fertig</button>` : '');
  } else if (s.kind === 'qextra') {
    body = shHead(`Zusatzeinheit · ${dlabel}`) + extraPicker(SEL);
  } else if (s.kind === 'qtread') {
    const gx = R(SEL).gym, tm = S.treadmill;
    body = shHead(`Laufband · ${dlabel}`) + (gx
      ? `<p class="muted" style="margin-top:0">${tm.minutes} Min. · ${nf(tm.speed, 1)} km/h · ${tm.incline} % → +${BONUS_XP} Bonus-XP und +${nf(treadSteps())} Schritte fürs Schrittziel</p>
        <div class="btnrow"><button class="btn ${gx.treadmill ? '' : 'ghost'}" data-act="qtread" data-v="1">Gelaufen</button><button class="btn sm ghost" data-act="qtread" data-v="0">Heute nicht</button></div>`
      : `<div class="empty">Das Laufband gibt es als Bonus an Gym-Tagen.</div>`);
  } else if (s.kind === 'move') {
    const pf = planInfo(planOf(SEL)), t0 = today();
    // Nur innerhalb derselben Woche (Mo–So) – die Woche muss trotzdem komplett werden
    const wsS = weekStart(SEL), days = Array.from({ length: 7 }, (_, i) => addDays(wsS, i)).filter(dd => dd !== SEL);
    body = shHead(`${pf.icon} ${esc(pf.label)} verschieben`) + `<p class="muted" style="margin-top:0">Nur innerhalb dieser Woche (${esc(fmtD(wsS, { day: '2-digit', month: '2-digit' }))} – ${esc(fmtD(addDays(wsS, 6), { day: '2-digit', month: '2-digit' }))}). Der gewählte Tag tauscht mit ${esc(fmtD(SEL))}.</p>
      <div class="movelist">${days.map(dd => { const q = planInfo(planOf(dd)); return `<button class="mv ${dd === t0 ? 'today' : ''}" data-act="moveto" data-d="${dd}"><small>${esc(fmtD(dd))}</small><span>${q.icon}</span><em>${esc(q.label)}</em></button>`; }).join('')}</div>
      ${pf.type !== 'rest' ? `<button class="btn sm ghost wide" data-act="moveskip" style="margin-top:10px">Diese Woche ausfallen lassen (dann ist die Woche nicht komplett)</button>` : ''}`;
  } else if (s.kind === 'levels') {
    // Alle Level mit Titel, nötigen XP und wie viele perfekte Tage (mit 2 Quests, Serie läuft weiter) das ungefähr sind
    const run0 = xpInfo().run, daysFor = miss => { let n = 0, r = run0, sum = 0; while (sum < miss && n < 5000) { r++; n++; sum += PERFECT_XP * multOf(r) + QUEST_MAX * QUEST_XP; } return n; };
    const lv = level(xp()), rows = [];
    for (let n = 1; n <= 30; n++) {
      const need = 50 * n * (n - 1), t = TITLES.find(z => z[0] === n), done = lv.n > n, cur = lv.n === n;
      const missing = Math.max(0, need - lv.x), days = daysFor(missing);
      rows.push(`<div class="lvrow ${done ? 'done' : ''} ${cur ? 'cur' : ''} ${t ? 'ttl' : ''}">
        <span class="lv-n">${n}</span>
        <div class="grow"><b>${esc(TITLES.filter(z => z[0] <= n).pop()[1])}</b>${t && n > 1 ? ' <small class="lv-new">neuer Titel</small>' : ''}
          ${cur ? `<div class="xpbar" style="height:6px;margin-top:4px"><i style="width:${lv.pct * 100}%"></i></div>` : ''}</div>
        <span class="lv-xp">${done || (cur && n > 1) ? '✓' : `${nf(need)} XP`}${!done && !cur ? `<small>≈ ${nf(days)} perfekte Tage</small>` : cur ? `<small>noch ${nf(lv.next - lv.x)} XP bis ${n + 1}</small>` : ''}</span></div>`);
    }
    body = shHead(`Level ${lv.n} · ${esc(lv.title)}`)
      + `<p class="muted" style="margin-top:0;font-size:13px">XP gibt es nur für <b>perfekte Tage</b>: ${PERFECT_XP} XP (+${BONUS_XP} mit ⛰️ Laufband), mal 🔥 Serie (ab 3 Tagen ×1,5, ab 7 ×2, ab 20 ×3). Jede verpasste Einheit kostet 💀 −${SKULL_XP} XP (bezahlt zum Wochenende), jede Zusatzeinheit (an jedem Tag möglich) bringt ➕ +${EXTRA_XP} XP. Aktuell <b>${nf(lv.x)} XP</b>.</p><div class="tierrow">${RING_TIERS.map((n, k) => `<span class="${ringTier(lv.n) >= k ? 'on' : ''}"><i class="ring t${k}" style="--p:1"><div></div></i>${n}<small>ab Lvl ${[1, 5, 10, 15, 20, 25][k]}</small></span>`).join('')}</div><div class="lvlist">${rows.join('')}</div>`;
  } else if (s.kind === 'endday') {
    UI.cd = s.date; body = endDaySheet(s.date, shHead);
  } else if (s.kind === 'journal') {
    body = journalHTML(shHead);
  } else if (s.kind === 'cmp') {
    body = `<div class="sh-h"><h3>Vorher / Nachher</h3><button class="mini" data-act="sheetclose" style="font-size:22px">✕</button></div>
      <div class="cmp">${s.items.map(p => `<div><img src="${p.url}" alt=""><div>${fmtD(p.date, { day: '2-digit', month: '2-digit', year: 'numeric' })}</div></div>`).join('')}</div>`;
  } else {
    body = `<div class="sh-h"><h3>Mahlzeit · ${s.date && s.date !== today() ? (s.date === addDays(today(), -1) ? 'gestern, ' : '') + esc(fmtD(s.date)) : esc(fmtD(SEL))}</h3><button class="mini" data-act="sheetclose" style="font-size:22px">✕</button></div>
      <div class="seg seg4"><button class="${s.tab === 'scan' ? 'on' : ''}" data-act="sheettab" data-t="scan">📷 Scan</button><button class="${s.tab === 'food' ? 'on' : ''}" data-act="sheettab" data-t="food">🥗 Lebensm.</button><button class="${s.tab === 'tpl' ? 'on' : ''}" data-act="sheettab" data-t="tpl">⭐ Vorlagen</button><button class="${s.tab === 'new' ? 'on' : ''}" data-act="sheettab" data-t="new">+ Neu</button></div>`;
    if (s.tab === 'scan') {
      body += scanHTML(s);
    } else if (s.tab === 'food') {
      const f = S.foods.find(z => z.id === s.food);
      body += `<input placeholder="Wonach suchst du?" data-inp="q" value="${esc(s.q || '')}" style="margin-bottom:8px">`;
      if (f) body += `<div class="card" style="border-color:var(--acc)"><div class="hl"><b>${esc(f.name)}</b><span>pro 100 g: ${nf(f.kcal)} kcal</span></div>
        <div class="inrow"><input type="number" inputmode="decimal" data-inp="grams" value="${s.grams}" aria-label="Menge in Gramm"><span class="muted">g</span><button class="btn" data-act="addfood">Hinzufügen</button></div>
        <div id="prev">${prevHTML(mealCalc(f, s.grams / 100))}</div></div>`;
      body += `<div id="foodList">${foodListHTML()}</div>`;
    } else if (s.tab === 'tpl') {
      const t = S.mealTpls.find(z => z.id === s.tpl);
      if (t) body += `<div class="card" style="border-color:var(--acc)"><div class="hl"><b>${esc(t.name)}</b></div>
        <div class="inrow"><span class="muted">Portion ×</span><input type="number" inputmode="decimal" step="0.25" data-inp="portion" value="${s.portion}"><button class="btn" data-act="addtpl">Hinzufügen</button></div>
        <div id="prev">${prevHTML(mealCalc(t, s.portion))}</div></div>`;
      body += S.mealTpls.map(z => `<button class="pick ${s.tpl === z.id ? 'on' : ''}" data-act="picktpl" data-id="${z.id}"><span>${esc(z.name)}</span><small>${nf(z.kcal)} kcal · ${nf(z.p)} g E</small></button>`).join('')
        || `<div class="empty">Noch keine Vorlagen. Leg unter „Neu“ ein Gericht an oder tipp ⭐ bei einer Mahlzeit.</div>`;
    } else {
      const isFood = s.newType !== 'tpl';
      body += `<div class="seg"><button class="${isFood ? 'on' : ''}" data-act="newtype" data-t="food">Lebensmittel (pro 100 g)</button><button class="${!isFood ? 'on' : ''}" data-act="newtype" data-t="tpl">Gericht (pro Portion)</button></div>
        <div class="formgrid">
          <label class="fld full"><span>Name</span><input id="nName" placeholder="${isFood ? 'z. B. Körniger Frischkäse' : 'z. B. Skyr-Bowl mit Beeren'}"></label>
          <label class="fld"><span>kcal ${isFood ? '/100 g' : ''}</span><input id="nK" type="number" inputmode="decimal"></label>
          <label class="fld"><span>Eiweiß (g)</span><input id="nP" type="number" inputmode="decimal"></label>
          <label class="fld"><span>Fett (g)</span><input id="nF" type="number" inputmode="decimal"></label>
          <label class="fld"><span>Kohlenhydrate (g)</span><input id="nC" type="number" inputmode="decimal"></label>
        </div>
        <div class="btnrow"><button class="btn ghost" data-act="savenew" data-add="0">Speichern</button><button class="btn" data-act="savenew" data-add="1">${isFood ? 'Speichern & Menge wählen' : 'Speichern & hinzufügen'}</button></div>`;
    }
  }
  // Gleiches Fenster schon offen (z. B. Übung abgehakt): nur den Inhalt tauschen –
  // keine Einblend-Animation, Scrollposition bleibt, nichts springt
  const key = `${s.kind}|${s.date || ''}|${s.tab || ''}|${SEL}`, prev = el.querySelector('.sh');
  if (prev && UI.sheetKey === key) { const st = prev.scrollTop; prev.innerHTML = body; prev.scrollTop = st; }
  else el.innerHTML = `<div class="sh-bg" data-act="sheetclose"></div><div class="sh">${body}</div>`;
  UI.sheetKey = key;
  // Kamera nur laufen lassen, solange der Scan-Reiter offen ist
  if (s.kind === 'meal' && s.tab === 'scan' && s.scan === 'cam') startScan(); else stopScan();
}

/* =========================================================
   Barcode-Scanner (Kamera + Open Food Facts)
   ========================================================= */
const SCAN = { stream: null, timer: null, det: null, busy: false };
const canScan = () => 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
const r1o = v => v == null || v === '' || isNaN(v) ? '' : r1(+v);
function scanHTML(s) {
  const st = s.scan || 'cam';
  const manual = `<div class="inrow" style="margin-top:10px"><input id="scanEan" type="text" inputmode="numeric" placeholder="oder Nummer unterm Strichcode eintippen" value="${esc(s.ean || '')}"><button class="btn sm" data-act="scanlookup">Suchen</button></div>`;
  if (st === 'cam' || st === 'idle') {
    if (!canScan()) return `<div class="note">Kamera-Scan wird in diesem Browser nicht unterstützt (auf Android mit Chrome klappt es). Du kannst die Nummer unter dem Strichcode eintippen.</div>${manual}`;
    if (s.camErr) return `<div class="note">${esc(s.camErr)}. Erlaube den Kamerazugriff in den Browser-Einstellungen oder tippe die Nummer ein.</div><button class="btn wide" data-act="scanstart">Nochmal versuchen</button>${manual}`;
    if (st === 'idle') return `<button class="btn wide" data-act="scanstart">Kamera einschalten</button>${manual}`;
    return `<div class="scanbox"><video id="scanVid" playsinline muted autoplay></video><div class="scanline"></div></div>
      <div class="last" style="text-align:center">Halt den Strichcode ins Bild, die App erkennt ihn automatisch</div>${manual}`;
  }
  if (st === 'loading') return `<div class="empty">Produkt wird gesucht …</div>`;
  if (st === 'error') return `<div class="note">Gerade komme ich nicht an die Produkt-Datenbank. Check kurz dein Internet und versuch es nochmal – oder trag die Werte unter „Neu“ selbst ein.</div>
    <div class="btnrow"><button class="btn" data-act="scanlookup" data-ean="${esc(s.ean)}">Nochmal suchen</button><button class="btn ghost" data-act="scanstart">Neu scannen</button></div>`;
  const p = s.prod || {}, found = st === 'found';
  return `<div class="card" style="border-color:${found ? 'var(--acc)' : 'var(--warn)'}">
    <div class="hl"><b>${found ? '✓ Gefunden' : 'Dieses Produkt kenne ich noch nicht'}</b><span>EAN ${esc(s.ean)}</span></div>
    ${found ? '' : '<p class="muted" style="margin:0 0 8px;font-size:13px">Trag die Werte einmal von der Packung ein – beim nächsten Scan kennt die App es, sogar offline.</p>'}
    <div class="formgrid">
      <label class="fld full"><span>Name</span><input id="sN" value="${esc(p.name)}"></label>
      <label class="fld"><span>kcal / 100 g</span><input id="sK" type="number" inputmode="decimal" value="${p.kcal}"></label>
      <label class="fld"><span>Eiweiß / 100 g</span><input id="sP" type="number" inputmode="decimal" value="${p.p}"></label>
      <label class="fld"><span>Fett / 100 g</span><input id="sF" type="number" inputmode="decimal" value="${p.f}"></label>
      <label class="fld"><span>KH / 100 g</span><input id="sC" type="number" inputmode="decimal" value="${p.c}"></label>
      <label class="fld full"><span>Deine Menge (g)</span><input id="sG" type="number" inputmode="decimal" value="${s.grams || 100}"></label>
    </div>
    ${found ? '<div class="last">Quelle: Open Food Facts – Werte kurz mit der Packung abgleichen.</div>' : ''}
    <div class="btnrow"><button class="btn ghost" data-act="scanstart">Neu scannen</button><button class="btn" data-act="scanadd">Hinzufügen</button></div></div>`;
}
async function startScan() {
  if (SCAN.stream) return attachScan();
  if (!canScan() || SCAN.starting) return;
  SCAN.starting = true;
  try {
    SCAN.det = SCAN.det || new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    if (!(UI.sheet && UI.sheet.tab === 'scan' && UI.sheet.scan === 'cam')) { stream.getTracks().forEach(t => t.stop()); return; }
    SCAN.stream = stream; attachScan();
    SCAN.timer = setInterval(scanTick, 300);
  } catch (e) {
    if (UI.sheet) { UI.sheet.camErr = e.name === 'NotAllowedError' ? 'Kamerazugriff wurde nicht erlaubt' : 'Kamera nicht verfügbar'; renderSheet(); }
  } finally { SCAN.starting = false; }
}
function attachScan() {
  const v = $('#scanVid');
  if (v && SCAN.stream && v.srcObject !== SCAN.stream) { v.srcObject = SCAN.stream; v.play().catch(() => { }); }
}
async function scanTick() {
  const v = $('#scanVid');
  if (!v || v.readyState < 2 || SCAN.busy) return;
  SCAN.busy = true;
  try {
    const codes = await SCAN.det.detect(v);
    if (codes.length) { if (navigator.vibrate) navigator.vibrate(60); lookupEAN(codes[0].rawValue); }
  } catch (e) { }
  SCAN.busy = false;
}
function stopScan() {
  clearInterval(SCAN.timer); SCAN.timer = null;
  if (SCAN.stream) SCAN.stream.getTracks().forEach(t => t.stop());
  SCAN.stream = null;
}
async function lookupEAN(raw) {
  const s = UI.sheet; if (!s) return;
  const ean = String(raw || '').replace(/\D/g, '');
  if (ean.length < 8 || ean.length > 14) return toast('Die Nummer sieht nicht ganz richtig aus – meist hat sie 8 bis 13 Ziffern.');
  // Schon bekannt? Dann ohne Internet direkt aus den eigenen Lebensmitteln
  const local = S.foods.find(f => f.ean === ean);
  if (local) { stopScan(); Object.assign(s, { tab: 'food', food: local.id, q: '', grams: s.grams || 100 }); renderSheet(); toast('✓ Aus deinen Lebensmitteln', 'pts'); return; }
  Object.assign(s, { scan: 'loading', ean, camErr: null }); renderSheet();
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name,product_name_de,brands,nutriments`);
    const j = await r.json();
    if (UI.sheet !== s) return;
    if (j.status !== 1 || !j.product) { s.scan = 'notfound'; s.prod = { name: '', kcal: '', p: '', f: '', c: '' }; }
    else {
      const n = j.product.nutriments || {};
      const kcal = n['energy-kcal_100g'] ?? (n.energy_100g != null ? n.energy_100g / 4.184 : null);
      const name = [j.product.product_name_de || j.product.product_name, (j.product.brands || '').split(',')[0].trim()].filter(Boolean).join(' – ');
      s.prod = { name: name || 'Produkt ' + ean, kcal: kcal != null ? Math.round(kcal) : '', p: r1o(n.proteins_100g), f: r1o(n.fat_100g), c: r1o(n.carbohydrates_100g) };
      s.scan = 'found';
    }
  } catch (e) { if (UI.sheet === s) s.scan = 'error'; }
  if (UI.sheet === s) renderSheet();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && SCAN.stream) { stopScan(); if (UI.sheet?.scan === 'cam') { UI.sheet.scan = 'idle'; renderSheet(); } }
});
function addMeal(name, v) {
  const d = UI.sheet?.date || SEL, isY = d !== SEL;
  commit(() => { W(d).meals.push({ id: uid(), name, ...v, ts: Date.now() }); }, true, d);
  closeSheet();
  if (isY) yAfter();
}

/* =========================================================
   Fotos (IndexedDB)
   ========================================================= */
const DB = {
  p: null,
  open() { return this.p || (this.p = new Promise((res, rej) => { const r = indexedDB.open('zielkurs', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('photos', mode); const rq = fn(t.objectStore('photos')); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); },
  put(o) { return this.tx('readwrite', s => s.put(o)); },
  all() { return this.tx('readonly', s => s.getAll()); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); },
};
let PHOTOS = [];
const blobToUrl = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => rej(f.error); f.readAsDataURL(b); });
// Automatische Sicherung: ein Stand pro Tag, die letzten 14 bleiben (eigene Datenbank, nur auf diesem Gerät)
const SNAP = {
  p: null,
  open() { return this.p || (this.p = new Promise((res, rej) => { const r = indexedDB.open('zielkurs-sicher', 1); r.onupgradeneeded = () => r.result.createObjectStore('snaps', { keyPath: 'd' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('snaps', mode), rq = fn(t.objectStore('snaps')); t.oncomplete = () => res(rq && rq.result); t.onerror = t.onabort = () => rej(t.error); }); },
  async list() { return (await this.tx('readonly', s => s.getAll())).sort((a, b) => a.d < b.d ? 1 : -1); },
  clear() { return this.tx('readwrite', s => s.clear()); },
};
async function snapNow() {
  if (localStorage.getItem(RESCUE) || NOSAVE || !startDate()) return; // nie einen leeren Notstand über einen guten legen
  await SNAP.tx('readwrite', s => s.put({ d: today(), json: JSON.stringify(S) }));
  const old = (await SNAP.list()).slice(14); if (old.length) await SNAP.tx('readwrite', s => { old.forEach(z => s.delete(z.d)); });
}
// Ersetzt alle Daten. Erst prüfen, dann schreiben: Bei einem Fehler bleibt der bisherige Stand stehen.
function replaceData(json) {
  checkData(JSON.parse(json));
  localStorage.setItem(KEY, json); localStorage.removeItem(RESCUE); NOSAVE = false; SAVEFAIL = false;
  S = load(); UI.sheet = null; SEL = today(); render();
}
async function loadPhotos() {
  const el = $('#photos'), barEl = $('#phbar'); if (!el) return;
  let list = [];
  try { list = await DB.all(); } catch (e) { el.innerHTML = '<div class="empty">Fotos werden in diesem Browser nicht unterstützt.</div>'; return; }
  PHOTOS.forEach(p => URL.revokeObjectURL(p.url));
  PHOTOS = list.sort((a, b) => a.date < b.date ? 1 : -1).map(p => ({ id: p.id, date: p.date, url: URL.createObjectURL(p.blob) }));
  UI.cmp = UI.cmp.filter(id => PHOTOS.some(p => p.id === id));
  if (!$('#photos')) return;
  el.innerHTML = PHOTOS.length ? PHOTOS.map(p => `<figure class="ph ${UI.cmp.includes(p.id) ? 'sel' : ''}" data-act="phsel" data-id="${p.id}"><img src="${p.url}" alt="Foto ${p.date}" loading="lazy"><figcaption>${fmtD(p.date, { day: '2-digit', month: '2-digit', year: '2-digit' })}</figcaption></figure>`).join('')
    : `<div style="grid-column:1/-1">${emptyState('📸', 'Noch keine Fotos', 'Mach ein Startfoto – in ein paar Wochen wirst du froh drüber sein.')}</div>`;
  barEl.innerHTML = UI.cmp.length ? `<div class="btnrow" style="margin:0 0 10px">${UI.cmp.length === 2 ? '<button class="btn blue" data-act="phcmp">Vergleichen</button>' : '<span class="muted" style="align-self:center;font-size:13px">Zweites Foto antippen zum Vergleichen</span>'}<button class="btn danger sm" data-act="phdel">Löschen (${UI.cmp.length})</button></div>` : (PHOTOS.length > 1 ? '<div class="last" style="margin:0 0 8px">Tipp: zwei Fotos antippen → vergleichen</div>' : '');
}
async function addPhoto(file, date = SEL) {
  if (!file) return;
  try {
    const url = URL.createObjectURL(file), im = new Image();
    await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; });
    const sc = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * sc); cv.height = Math.round(im.naturalHeight * sc);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.82));
    await DB.put({ id: uid(), date, blob, ts: Date.now() });
    S.photoCount = (S.photoCount || 0) + 1;
    S.photoDays = S.photoDays || {}; S.photoDays[date] = (S.photoDays[date] || 0) + 1; save();
    toast('📸 Foto gespeichert', 'pts');
    if (date === addDays(today(), -1)) yAfter(); render();
  } catch (e) { toast('Das Foto konnte nicht gespeichert werden. Bitte erneut versuchen.'); }
}

/* =========================================================
   Aktionen
   ========================================================= */
const ACT = {
  tab: b => { TAB = b.dataset.tab; UI.sheet = null; render(); scrollTo(0, 0); },
  day: b => { SEL = clampDay(addDays(SEL, +b.dataset.n)); render(); },
  goday: b => { if (b.dataset.d <= today()) { SEL = b.dataset.d; render(); } },
  water: b => commit(() => { const x = W(SEL); x.water = Math.max(0, x.water + +b.dataset.n); }),
  glass: b => commit(() => { const x = W(SEL), t = (+b.dataset.i + 1) * 250; x.water = Math.floor(x.water / 250) * 250 === t ? t - 250 : t; }),
  sleepq: b => commit(() => { const x = W(SEL), n = +b.dataset.n; x.sleepQ = x.sleepQ === n ? 0 : n; }),
  pause: () => commit(() => { const x = W(SEL); x.pause = !x.pause; }),
  ywater: b => { const y = cdate(); commit(() => { const x = W(y); x.water = Math.max(0, x.water + +b.dataset.n); }, true, y); yAfter(); },
  ymeal: () => openSheet({ kind: 'meal', fromEnd: true, date: cdate(), tab: S.mealTpls.length ? 'tpl' : 'food', q: '', food: null, grams: 100, tpl: null, portion: 1, newType: 'food' }),
  ytrain: () => { SEL = cdate(); TAB = 'heute'; openSheet({ kind: 'qtrain', fromEnd: true }); },
  trainhome: () => { TAB = 'heute'; openSheet({ kind: 'qtrain' }); },
  supps: () => commit(() => { const x = W(SEL); x.supps = !x.supps; }),
  ysupps: () => { const y = cdate(); commit(() => { W(y).supps = true; }, true, y); yAfter(); },
  ytread: () => { const y = cdate(); commit(() => { W(y).gym.treadmill = true; }, true, y); yAfter(); },
  yweight: b => {
    const y = cdate(), kg = num(b.closest('.inrow').querySelector('input').value);
    if (!kg || kg < 30 || kg > 300) return toast('Das Gewicht passt nicht ganz – magst du es nochmal eingeben?');
    commit(() => { S.weights = S.weights.filter(w => w.date !== y); S.weights.push({ date: y, kg }); }, true, y); yAfter();
  },
  cdstep: b => { UI.cdI = Math.max(0, (UI.cdI || 0) + +b.dataset.n); render(); },
  herogoal: b => { UI.heroGoal = b.dataset.id; render(); },
  herostep: b => {
    const t = today(), up = S.events.slice().sort((a, c) => a.date < c.date ? -1 : 1).filter(e => (e.end || e.date) >= t);
    const shown = up.find(e => e.id === UI.heroGoal) || up.find(e => e.isGoal) || up[0];
    const nx = up[clamp(up.indexOf(shown) + +b.dataset.n, 0, up.length - 1)];
    if (nx) { UI.heroGoal = nx.id; render(); }
  },
  sheet: b => openSheet({ kind: b.dataset.k }),
  rng: b => { UI.rng = +b.dataset.n; render(); },
  qtpl: b => { const t = S.mealTpls.find(z => z.id === b.dataset.id); if (t) commit(() => { W(SEL).meals.push({ id: uid(), name: t.name, kcal: t.kcal, p: t.p, f: t.f, c: t.c, ts: Date.now() }); }); },
  qsupps: b => { const v = b.dataset.v === '1'; if (!!R(SEL).supps !== v) commit(() => { W(SEL).supps = v; }); closeSheet(); },
  qtread: b => { const v = b.dataset.v === '1', g = W(SEL).gym; if (g && !!g.treadmill !== v) commit(() => { g.treadmill = v; }); closeSheet(); },
  goto: b => {
    const [where, what] = b.dataset.to.split(':');
    if (where === 'sheet') return openSheet({ kind: what });
    if (where === 'cam') return ACT.camera();
    TAB = where; render();
    const el = what === '#view' ? null : $(what);
    if (!el) { scrollTo(0, 0); return; }
    el.scrollIntoView({ block: 'center' });
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1300);
  },
  pickday: b => { SEL = b.dataset.d; render(); },
  evimgdel: b => { delete EVIMG[b.dataset.id]; localStorage.setItem(EVIMG_KEY, JSON.stringify(EVIMG)); render(); },
  // Fortschrittsfoto: Kamera direkt öffnen (verstecktes Datei-Feld, Speichern läuft über den normalen Foto-Weg)
  camera: () => {
    document.querySelectorAll('input[data-cam]').forEach(z => z.remove());
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'user'); i.hidden = true; i.dataset.chg = 'photo'; i.dataset.cam = '1';
    i.addEventListener('change', () => setTimeout(() => i.remove(), 0));
    document.body.appendChild(i); i.click();
  },
  expick: b => { const o = UI.exPick || {}; UI.exPick = { type: b.dataset.t, sub: b.dataset.s || (o.type === b.dataset.t ? o.sub : null), vals: o.type === b.dataset.t ? o.vals : {} }; render(); },
  extra: b => { const v = b.dataset.v, sub = b.dataset.s || null, vals = v === 'rad' ? { ...(UI.exPick?.vals || {}) } : {};
    // Werte direkt aus den Feldern übernehmen, falls das Feld noch nicht verlassen wurde
    if (v === 'rad') $$('[data-chg="exf"]').forEach(i => { const n = num(i.value); if (n != null) vals[i.dataset.k] = n; });
    UI.exPick = null;
    commit(() => { W(SEL).extra = v ? { type: v, sub, done: true, ...vals } : null; });
    if (v) { toast(`💪 Zusatzeinheit · <b>+${EXTRA_XP} XP</b>`, 'lvl'); if (UI.sheet?.kind === 'qextra') closeSheet(); } },
  grp: b => { const k = b.dataset.g; UI.open.has(k) ? UI.open.delete(k) : UI.open.add(k); render(); },
  wkstep: b => { SEL = clampDay(addDays(SEL, +b.dataset.n)); render(); },
  savesteps: () => { const v = num($('#stepsIn').value); commit(() => { W(SEL).steps = Math.max(0, Math.round(v || 0)); }); closeSheet(); },
  savesleep: () => { const v = num($('#sleepIn').value); commit(() => { W(SEL).sleepH = v == null ? null : clamp(v, 0, 16); }); closeSheet(); },
  sleepset: b => commit(() => { W(SEL).sleepH = +b.dataset.n; }),
  gotoday: () => { SEL = today(); render(); scrollTo(0, 0); },
  endday: b => { UI.ed = 0; openSheet({ kind: 'endday', date: b.dataset.d }); },
  remindtoggle: () => enableReminder(!S.remind?.on),
  settheme: b => { UI.themePv = null; S.theme = b.dataset.id; save(); render(); },
  // Gesperrtes Design nur ansehen: gilt bis zum Neustart, nichts wird gespeichert
  pvtheme: b => { const id = b.dataset.id; UI.themePv = UI.themePv === id ? null : id; render(); if (UI.themePv) toast('👁 Vorschau – freigeschaltet wird es mit dem Level', 'lvl'); },
  questtoggle: b => { const qs = W(SEL).quests || [], q = qs[+b.dataset.i]; if (!q) return;
    const lvB = level(xp()).n; q.done = !q.done; save();
    if (q.done) { toast(`🎯 Quest geschafft · <b>+${QUEST_XP} XP</b>`, 'lvl');
      const lv = level(xp()); if (lv.n > lvB && lv.n > (S.maxLevel || 1)) { S.maxLevel = lv.n; save(); toast(`⬆️ Level ${lv.n}: <b>${esc(lv.title)}</b>`, 'lvl'); confetti(); } }
    render(); },
  yclose: () => {
    const d = UI.sheet?.kind === 'endday' ? UI.sheet.date : addDays(today(), -1), isT = d === today();
    clearTimeout(JT);
    if (!jEdit(d) && !R(d).closed) { closeSheet(); render(); return toast(LOCK_MSG()); }
    if (R(d).closed) { store(); UI.sheet = null; UI.cd = null; return render(), renderSheet(); }
    W(d).closed = true; UI.sheet = null; UI.cd = null; save();
    const dp = dayPoints(d); toast(`${isT ? '🌙 Tag' : '🌅 Gestern'} beendet · ${dp.hit}/${dp.all} Ziele${dp.perfect ? ` · 🌟 +${nf(dayXP(d))} XP` : ''}${durchTest(d) ? ' · 🔥 durchgezogen' : ''}`, 'pts');
    if (durchTest(d)) confetti(); render(); if (!(isT && maybeRecap())) maybePeriod();
  },
  ednext: () => { clearTimeout(JT); store(); edGo(1); },
  edback: () => { clearTimeout(JT); store(); edGo(-1); },
  jbetter: b => { const d = UI.sheet.date; if (!jEdit(d)) return toast(LOCK_MSG()); const j = (W(d).j ||= {}), v = +b.dataset.v; if (j.b === v) delete j.b; else j.b = v; store(); renderSheet(); },
  journal: () => { UI.jt = null; UI.jall = false; openSheet({ kind: 'journal' }); },
  jrange: b => { UI.jrg = b.dataset.v; UI.jt = null; UI.jall = false; renderSheet(); },
  jkind: b => { UI.jk = b.dataset.v; UI.jt = null; UI.jall = false; renderSheet(); },
  jtag: b => { UI.jt = UI.jt === b.dataset.v ? null : b.dataset.v; renderSheet(); },
  jmore: () => { UI.jall = true; renderSheet(); },
  jcopy: async () => { try { await navigator.clipboard.writeText(jText(jRange())); toast('Kopiert', 'pts'); } catch (e) { toast('Kopieren hat nicht geklappt.'); } },
  ytoggle: () => { UI.yExpand = !UI.yExpand; render(); },
  addweight: b => {
    const kg = num(b.closest('.inrow').querySelector('input').value);
    if (!kg || kg < 30 || kg > 300) return toast('Das Gewicht passt nicht ganz – magst du es nochmal eingeben?');
    commit(() => { S.weights = S.weights.filter(w => w.date !== SEL); S.weights.push({ date: SEL, kg }); });
    if (S.weights.length === 1 && wishOpen().length) return openSheet({ kind: 'wish' });
    maybeRecap();
  },
  period: () => { const e = perLast(); if (e) openSheet({ kind: 'period', date: e }); },
  percopy: async () => { try { await navigator.clipboard.writeText(jText(perDays(UI.sheet.date).filter(jHas))); toast('Kopiert', 'pts'); } catch (e) { toast('Kopieren hat nicht geklappt.'); } },
  recap: () => { const d = recapDate(); if (d) openSheet({ kind: 'recap', date: d }); },
  wmtog: b => { const i = +b.dataset.i, l = moreDays(S); freezeRules(); S.weighMore = l.includes(i) ? l.filter(z => z !== i) : [...l, i]; save(); render(); },
  savewish: () => {
    const v = $$('[data-wish]').map(i => [i, i.value.trim() === '' ? null : num(i.value)]), bad = v.find(([, k]) => k != null && (k < 40 || k > 250));
    if (bad) { bad[0].focus(); return toast('Trag bitte ein Gewicht zwischen 40 und 250 kg ein.'); }
    const set = v.map(([i, k]) => [S.events.find(z => z.id === i.dataset.wish), k == null ? null : r1(k)]).filter(([e]) => e && !e.fix), neu = set.filter(([, k]) => k != null);
    if (neu.length && !confirm(`Endgültig festlegen? Danach lässt es sich nicht mehr ändern.\n\n${neu.map(([e, k]) => `${e.name}: ${nf(k, 1)} kg`).join('\n')}`)) return;
    set.forEach(([e, k]) => { e.target = k; if (k != null) e.fix = today(); });
    save(); closeSheet(); render(); if (neu.length) toast(neu.length === 1 ? 'Wunschgewicht steht fest' : 'Wunschgewichte stehen fest', 'pts');
  },
  delweight: b => { if (confirm('Diesen Eintrag löschen?')) commit(() => { S.weights = S.weights.filter(w => w.date !== b.dataset.d); }); },
  addftp: () => {
    const w = num($('#ftpw').value); if (!w || w < 50 || w > 600) return toast('Gib bitte einen Watt-Wert ein.');
    const prev = Math.max(0, ...S.ftp.map(f => f.w));
    commit(() => { S.ftp = S.ftp.filter(f => f.date !== SEL); S.ftp.push({ date: SEL, w: Math.round(w) }); });
    if (w > prev && S.ftp.length > 1) { toast(`⚡ Neuer FTP-Bestwert: ${Math.round(w)} W`, 'lvl'); confetti(); }
  },
  delftp: b => { if (confirm('FTP-Eintrag löschen?')) commit(() => { S.ftp = S.ftp.filter(f => f.date !== b.dataset.d); }); },
  // Zurück zum Wochenplan – bei einem Tausch auch den Partner-Tag zurücksetzen
  planreset: () => commit(() => {
    const back = dd => { const x = W(dd); x.plan = null; x.moved = null; if (x.gym && !x.gym.ex.some(e => e.done)) x.gym = null; };
    const m = R(SEL).moved; back(SEL); if (m && m !== 'skip' && R(m).moved === SEL) back(m);
  }),
  // Training mit einem anderen Tag tauschen (z. B. Rad von Do auf Sa → Do wird Ruhetag, Sa Rad)
  moveto: b => {
    const from = SEL, to = b.dataset.d;
    if (weekStart(from) !== weekStart(to)) return toast('Tauschen klappt nur innerhalb derselben Woche.');
    const hasDone =dd => { const x = R(dd); return x.gym?.ex.some(e => e.done) || x.ride?.done; };
    if ((hasDone(from) || hasDone(to)) && !confirm('An einem der beiden Tage ist schon etwas abgehakt. Trotzdem tauschen?')) return;
    const pf = planOf(from), pt = planOf(to);
    commit(() => {
      const a = W(from), c = W(to);
      a.plan = pt; c.plan = pf; a.moved = to; c.moved = from;
      [a, c].forEach(x => { if (x.gym && !x.gym.ex.some(e => e.done)) x.gym = null; });
    });
    closeSheet(); toast(`↔ ${planInfo(pf).label} jetzt am ${fmtD(to)}`, 'pts');
  },
  // Gym-Zusatzeinheit starten bzw. öffnen: ab ins Abhak-Menü im Sport-Reiter
  xgymstart: b => {
    const tpl = b.dataset.s;
    if (tpl && !R(SEL).xgym) { startXGym(SEL, tpl); save(); }
    UI.exPick = null; render(); // bleibt im Fenster „Zusatzeinheit“ – dort wird abgehakt
  },
  xgymdel: () => { if (!confirm('Gym-Zusatzeinheit verwerfen? Abgehakte Übungen gehen dabei verloren.')) return;
    commit(() => { const x = W(SEL); x.xgym = null; if (x.extra?.type === 'gym') x.extra = null; }); },
  moveskip: () => { commit(() => { const x = W(SEL); x.plan = 'rest'; x.moved = 'skip'; if (x.gym && !x.gym.ex.some(e => e.done)) x.gym = null; }); closeSheet(); },
  exdone: b => {
    const isX = b.dataset.g === 'x', g = isX ? R(SEL).xgym : R(SEL).gym, e = g.ex[+b.dataset.i], had = !!R(SEL).extra?.done;
    const hist = exHistory(e.name, SEL), best = hist.length ? Math.max(...hist.map(h => h.kg)) : null;
    commit(() => { e.done = !e.done; if (isX) syncXGym(SEL); });
    if (isX && !had && R(SEL).extra?.done) toast(`💪 Zusatzeinheit · <b>+${EXTRA_XP} XP</b>`, 'lvl');
    if (e.done && best != null && e.kg > best && e.prShown !== e.kg) { e.prShown = e.kg; save(); toast(`🏆 Neuer Rekord: ${esc(e.name)} ${nf(e.kg, 1)} kg`, 'lvl'); confetti(); }
  },
  exstep: b => commit(() => {
    const g = gSess(b), e = g.ex[+b.dataset.i], f = b.dataset.f, n = +b.dataset.n;
    e[f] = f === 'kg' ? Math.max(0, r1(e[f] + n)) : Math.max(1, e[f] + n);
    syncTpl(SEL, e, g);
  }),
  exadd: b => {
    const name = (prompt('Name der Übung (wird auch für künftige Einheiten gespeichert):') || '').trim(); if (!name) return;
    commit(() => {
      const ex = { name, sets: 3, reps: 10, kg: 20 }, g = gSess(b);
      g.ex.push({ ...ex, done: false }); if (b.dataset.g === 'x') syncXGym(SEL);
      const t = S.templates[g.tpl];
      if (t && !t.ex.some(z => z.name.toLowerCase() === name.toLowerCase())) t.ex.push(ex);
    });
  },
  exren: b => {
    const g = gSess(b), e = g.ex[+b.dataset.i], old = e.name;
    const name = (prompt('Neuer Name:', old) || '').trim(); if (!name || name === old) return;
    commit(() => { e.name = name; const t = S.templates[g.tpl]; const te = t?.ex.find(z => z.name === old); if (te) te.name = name; });
  },
  exdel: b => {
    const g = gSess(b), i = +b.dataset.i, e = g.ex[i];
    if (!confirm(`„${e.name}“ aus dieser Einheit entfernen?`)) return;
    const alsoTpl = confirm('Auch dauerhaft aus dem Trainingstag entfernen?');
    commit(() => { g.ex.splice(i, 1); if (b.dataset.g === 'x') syncXGym(SEL); if (alsoTpl) { const t = S.templates[g.tpl]; if (t) t.ex = t.ex.filter(z => z.name !== e.name); } });
  },
  tread: () => commit(() => { const g = W(SEL).gym; g.treadmill = !g.treadmill; }),
  ridemode: b => commit(() => { const x = W(SEL); x.ride = { ...(x.ride || {}), mode: b.dataset.m }; }),
  ridedone: () => {
    // Gerade getippte Werte mitnehmen, auch wenn das Feld noch nicht verlassen wurde
    const x = W(SEL); x.ride = { mode: 'zwift', ...(x.ride || {}) };
    $$('[data-chg="ridef"]').forEach(i => { const v = num(i.value); if (v != null) x.ride[i.dataset.k] = v; });
    if (!x.ride.min) { save(); return toast('Trag mindestens ein, wie lange du unterwegs warst.'); }
    commit(() => { x.ride.done = true; });
  },
  rideundo: () => commit(() => { R(SEL).ride.done = false; }),
  // Manuelle Eingabe: ein Eintrag mit Kalorien und optional Makros (fehlende Makros = 0)
  mantoggle: () => { UI.manOpen = !UI.manOpen; renderSheet(); if (UI.manOpen) setTimeout(() => $('#mKcal')?.focus(), 50); },
  manmeal: () => {
    const v = id => num($('#' + id)?.value), kcal = v('mKcal');
    if (kcal == null || kcal <= 0) return toast('Trag mindestens die Kalorien ein.');
    const p = v('mP') || 0, c = v('mC') || 0, f = v('mF') || 0, only = !(p || c || f);
    const d = UI.sheet?.date || SEL;
    commit(() => { W(d).meals.push({ id: uid(), name: only ? '✍️ Geschätzt' : '✍️ Manuell', kcal: Math.round(kcal), p, c, f, ts: Date.now(), manual: true }); }, true, d);
    UI.manOpen = false;
  },
  addmeal: () => openSheet({ kind: 'meal', tab: S.mealTpls.length ? 'tpl' : 'food', q: '', food: null, grams: 100, tpl: null, portion: 1, newType: 'food' }),
  sheetclose: () => { const k = UI.sheet?.kind; closeSheet(); if (k === 'recap') maybePeriod(); },
  sqnew: () => openSheet({ kind: 'sqform', f: { type: 'num', from0: 0, per: 2 } }),
  sqopen: b => openSheet({ kind: 'side', id: b.dataset.id }),
  sqtype: b => { sqRead(); UI.sheet.f.type = b.dataset.v; renderSheet(); },
  sqedit: b => { const q = sideOf(b.dataset.id); openSheet({ kind: 'sqform', id: q.id, f: { ...q, steps: (q.steps || []).map(z => z.t).join('\n') } }); },
  sqsave: () => {
    sqRead(); const s = UI.sheet, f = s.f, t = (f.t || '').trim(); if (!t) return toast('Gib deiner Side Quest einen Namen.');
    const q = s.id ? sideOf(s.id) : { id: uid(), type: f.type, start: today() }, n = { t, due: f.due || null };
    if (n.due && n.due <= q.start) return toast('Das Datum muss in der Zukunft liegen.');
    if (f.type === 'num') {
      n.from0 = num(f.from0) ?? 0; n.to = num(f.to); n.unit = (f.unit || '').trim();
      if (n.to == null || n.to === n.from0) return toast('Trag eine Zielzahl ein, die vom Start abweicht.');
      n.val = s.id && !(q.val === q.from0) ? q.val : n.from0; q.log ||= [];
    } else if (f.type === 'freq') { n.per = clamp(+f.per || 1, 1, 7); q.days ||= {}; }
    else {
      const l = (f.steps || '').split('\n').map(z => z.trim()).filter(Boolean); if (!l.length) return toast('Schreib mindestens einen Schritt auf.');
      const old = (q.steps || []).slice(); // Häkchen bleiben, wenn der Text gleich ist
      n.steps = l.map(z => { const i = old.findIndex(o => o.t === z); return i >= 0 ? old.splice(i, 1)[0] : { id: uid(), t: z }; });
    }
    Object.assign(q, n); if (!s.id) sideAll().push(q);
    save(); closeSheet(); render(); toast(s.id ? 'Gespeichert' : `Side Quest gestartet: <b>${esc(t)}</b>`);
  },
  sqval: b => { const v = num($('#sqVal').value); if (v == null) return toast('Trag eine Zahl ein.'); sqSet(sideOf(b.dataset.id), v); },
  sqadd: b => { const q = sideOf(b.dataset.id); sqSet(q, Math.round((q.val + +b.dataset.n) * 100) / 100); },
  sqday: b => { const q = sideOf(b.dataset.id), t = today(); q.days ||= {}; if (q.days[t]) delete q.days[t]; else { q.days[t] = 1; if (sqWeek(q) === q.per) toast(`<b>${esc(q.t)}</b>: Woche geschafft`); } sqDraw(); },
  sqstep: b => { const q = sideOf(b.dataset.id), z = q.steps.find(y => y.id === b.dataset.s); z.on = z.on ? null : today(); if (z.on) toast(`Erledigt: <b>${esc(z.t)}</b>`); sqDraw(); },
  sqdone: b => { const q = sideOf(b.dataset.id); if (q.done) q.done = null; else { q.done = today(); if (UI.sheet) closeSheet(); toast(`Side Quest geschafft: <b>${esc(q.t)}</b>`, 'lvl'); confetti(); } sqDraw(); },
  sqdel: b => { const q = sideOf(b.dataset.id); if (!confirm(`„${q.t}“ mit allen Einträgen löschen?`)) return; S.side = sideAll().filter(z => z !== q); closeSheet(); sqDraw(); },
  sheettab: b => { UI.sheet.tab = b.dataset.t; if (b.dataset.t === 'scan') { UI.sheet.scan = 'cam'; UI.sheet.camErr = null; } renderSheet(); },
  scanstart: () => { Object.assign(UI.sheet, { tab: 'scan', scan: 'cam', camErr: null, prod: null }); renderSheet(); },
  scanlookup: b => lookupEAN(b.dataset.ean || $('#scanEan')?.value),
  scanadd: () => {
    const s = UI.sheet, name = $('#sN').value.trim(), g = num($('#sG').value);
    const v = { kcal: num($('#sK').value), p: num($('#sP').value) || 0, f: num($('#sF').value) || 0, c: num($('#sC').value) || 0 };
    if (!name || v.kcal == null) return toast('Bitte mindestens Name und Kalorien angeben.');
    if (!g) return toast('Wie viel Gramm waren es?');
    let food = S.foods.find(f => f.ean === s.ean);
    if (food) Object.assign(food, { name, ...v }); else { food = { id: uid(), ean: s.ean, name, ...v }; S.foods.push(food); }
    save();
    addMeal(`${name} (${nf(g)} g)`, mealCalc(food, g / 100));
  },
  newtype: b => { UI.sheet.newType = b.dataset.t; renderSheet(); },
  pickfood: b => { UI.sheet.food = b.dataset.id; renderSheet(); const i = $('#sheet [data-inp="grams"]'); if (i) { i.focus(); i.select(); } },
  picktpl: b => { UI.sheet.tpl = b.dataset.id; UI.sheet.portion = 1; renderSheet(); },
  addfood: () => {
    const f = S.foods.find(z => z.id === UI.sheet.food), g = num(UI.sheet.grams);
    if (!f || !g) return toast('Wie viel war es?');
    addMeal(`${f.name} (${nf(g)} g)`, mealCalc(f, g / 100));
  },
  addtpl: () => {
    const t = S.mealTpls.find(z => z.id === UI.sheet.tpl), p = num(UI.sheet.portion);
    if (!t || !p) return;
    addMeal(p === 1 ? t.name : `${t.name} ×${nf(p, 2)}`, mealCalc(t, p));
  },
  savenew: b => {
    const name = $('#nName').value.trim(), v = { kcal: num($('#nK').value) || 0, p: num($('#nP').value) || 0, f: num($('#nF').value) || 0, c: num($('#nC').value) || 0 };
    if (!name || !v.kcal) return toast('Bitte mindestens Name und Kalorien angeben.');
    const item = { id: uid(), name, ...v };
    if (UI.sheet.newType === 'tpl') {
      S.mealTpls.push(item); save();
      if (b.dataset.add === '1') return addMeal(name, mealCalc(item, 1));
      UI.sheet.tab = 'tpl'; UI.sheet.tpl = item.id;
    } else {
      S.foods.push(item); save();
      UI.sheet.tab = 'food'; UI.sheet.food = b.dataset.add === '1' ? item.id : null; UI.sheet.q = '';
    }
    toast('✓ Gespeichert', 'pts'); renderSheet();
  },
  stdday: () => {
    const std = (S.standardDay || []).map(id => S.mealTpls.find(t => t.id === id)).filter(Boolean), x = R(SEL);
    if (!std.length) return;
    if (x.meals.length && !confirm(`Für diesen Tag sind schon ${x.meals.length} Mahlzeiten eingetragen. Den Standard-Tag trotzdem zusätzlich eintragen?`)) return;
    commit(() => { const w = W(SEL); std.forEach(t => w.meals.push({ id: uid(), name: t.name, kcal: t.kcal, p: t.p, f: t.f, c: t.c, ts: Date.now() })); });
    toast('⭐ Standard-Tag eingetragen – Abweichungen mit ✕ löschen oder ergänzen', 'pts');
  },
  togstd: b => {
    const id = b.dataset.id, l = S.standardDay || (S.standardDay = []);
    S.standardDay = l.includes(id) ? l.filter(z => z !== id) : [...l, id];
    save(); render();
  },
  copyday: b => {
    const src = R(b.dataset.d).meals, x = R(SEL);
    if (x.meals.length && !confirm(`Für diesen Tag sind schon ${x.meals.length} Mahlzeiten eingetragen. Die ${src.length} Mahlzeiten trotzdem zusätzlich übernehmen?`)) return;
    commit(() => { const w = W(SEL); src.forEach(m => w.meals.push({ ...m, id: uid(), ts: Date.now() })); });
    toast(`📋 ${src.length} Mahlzeiten übernommen – einzelne mit ✕ löschen, wenn heute etwas anders war`, 'pts');
  },
  delmeal: b => commit(() => { const x = W(SEL); x.meals = x.meals.filter(m => m.id !== b.dataset.id); }),
  starmeal: b => {
    const m = R(SEL).meals.find(z => z.id === b.dataset.id); if (!m) return;
    const name = (prompt('Name der Vorlage:', m.name) || '').trim(); if (!name) return;
    S.mealTpls.push({ id: uid(), name, kcal: m.kcal, p: m.p, f: m.f, c: m.c }); save(); toast('⭐ Als Vorlage gespeichert', 'pts'); render();
  },
  delfood: b => { if (confirm('Dieses Lebensmittel löschen?')) { S.foods = S.foods.filter(f => f.id !== b.dataset.id); save(); render(); } },
  deltpl: b => { if (confirm('Diese Vorlage löschen?')) { S.mealTpls = S.mealTpls.filter(f => f.id !== b.dataset.id); S.standardDay = (S.standardDay || []).filter(z => z !== b.dataset.id); save(); render(); } },
  phsel: b => { const id = b.dataset.id; UI.cmp = UI.cmp.includes(id) ? UI.cmp.filter(z => z !== id) : [...UI.cmp, id].slice(-2); loadPhotos(); },
  phcmp: () => { const items = UI.cmp.map(id => PHOTOS.find(p => p.id === id)).filter(Boolean).sort((a, b) => a.date < b.date ? -1 : 1); openSheet({ kind: 'cmp', items }); },
  phdel: async () => {
    if (!confirm(`${UI.cmp.length} Foto(s) endgültig löschen?`)) return;
    for (const id of UI.cmp) {
      await DB.del(id);
      const p = PHOTOS.find(z => z.id === id);
      if (p && p.date === today() && S.photoDays?.[p.date]) S.photoDays[p.date]--; // frühere Tage bleiben erledigt
    }
    S.photoCount = Math.max(0, (S.photoCount || 0) - UI.cmp.length); UI.cmp = []; save(); loadPhotos();
  },
  tplexadd: b => { const k = b.dataset.k, name = (prompt('Name der Übung:') || '').trim(); if (!name) return;
    S.templates[k].ex.push({ name, sets: 3, reps: 10, kg: 20 }); tplChanged(); },
  tplexdel: b => { const t = S.templates[b.dataset.k], e = t.ex[+b.dataset.i]; if (!confirm(`„${e.name}“ aus „${t.name}“ entfernen?`)) return;
    t.ex.splice(+b.dataset.i, 1); tplChanged(); },
  tplexmv: b => { const t = S.templates[b.dataset.k], i = +b.dataset.i, j = i + +b.dataset.n; if (j < 0 || j >= t.ex.length) return;
    [t.ex[i], t.ex[j]] = [t.ex[j], t.ex[i]]; tplChanged(); },
  addgymtpl: () => {
    const name = (prompt('Name des Trainingstags (z. B. Ganzkörper):') || '').trim(); if (!name) return;
    S.templates['t' + uid()] = { name, ex: [] }; save(); render(); toast('Angelegt. Du findest den Trainingstag jetzt im Wochenplan.', 'pts');
  },
  addevent: () => {
    commit(() => { S.events.push({ id: uid(), name: 'Neues Ziel', date: addDays(today(), 90), icon: '🎯', isGoal: true, target: null }); });
    setTimeout(() => { const ins = $$('[data-set$=".name"]'), el = ins[ins.length - 1]; if (el) { el.scrollIntoView({ block: 'center' }); el.select(); } }, 50);
  },
  delevent: b => {
    const e = S.events[+b.dataset.i]; if (!e || !confirm(`Ziel „${e.name}“ löschen?`)) return;
    commit(() => { S.events.splice(+b.dataset.i, 1); });
  },
  delgymtpl: b => {
    const k = b.dataset.k; if (Object.keys(S.templates).length <= 1) return toast('Ein Trainingstag muss mindestens bleiben.');
    if (!confirm(`Trainingstag „${S.templates[k].name}“ löschen? Im Wochenplan wird er zum Ruhetag.`)) return;
    freezeRules(); (S.tplNames ||= {})[k] = S.templates[k].name;
    delete S.templates[k];
    for (const i in S.weekPlan) if (S.weekPlan[i] === 'gym:' + k) S.weekPlan[i] = 'rest';
    save(); render();
  },
  export: async () => {
    toast('Backup wird erstellt …');
    const parts = [JSON.stringify(S).slice(0, -1), ',"_backup":{"v":2,"evimg":', JSON.stringify(EVIMG), ',"photos":['];
    let n = 0, miss = false;
    try { for (const p of await DB.all()) { parts.push((n++ ? ',' : '') + JSON.stringify({ id: p.id, date: p.date, ts: p.ts || 0, data: await blobToUrl(p.blob) })); } } catch (e) { miss = true; }
    parts.push(']}}');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(parts, { type: 'application/json' }));
    a.download = `fokus-backup-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    if (!miss) S.lastBackup = today(); save(); render();
    toast(miss ? '⚠️ Backup gespeichert, aber die Fotos ließen sich nicht lesen und fehlen darin.' : `Backup gespeichert${n ? ` · ${n} ${n === 1 ? 'Foto' : 'Fotos'} dabei` : ''}`, miss ? 'bad' : 'pts');
  },
  snapload: async () => {
    const l = await SNAP.list().catch(() => []), z = l[0];
    if (!z) return toast('Es gibt noch keinen automatisch gesicherten Stand. Lade bitte dein letztes Backup.');
    if (!confirm(`Stand vom ${fmtD(z.d, { day: 'numeric', month: 'long', year: 'numeric' })} laden? Er ersetzt, was gerade in der App steht.`)) return;
    try { replaceData(z.json); toast('Stand geladen', 'pts'); } catch (e) { toast('Dieser Stand ließ sich nicht laden.', 'bad'); }
  },
  rescuefile: () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem(RESCUE) || localStorage.getItem(KEY) || ''], { type: 'text/plain' }));
    a.download = `fokus-rettung-${today()}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  },
  rescuedrop: () => { if (!confirm('Mit der leeren App weitermachen? Die unlesbaren Daten werden dabei endgültig gelöscht.')) return; localStorage.removeItem(RESCUE); NOSAVE = false; save(); render(); },
  before1: () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem(BEFORE1) || ''], { type: 'application/json' }));
    a.download = 'fokus-vor-dem-start.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  reset: () => {
    if (!confirm('Wirklich alles löschen? Gewicht, Mahlzeiten, Training und XP sind danach weg – das lässt sich nicht rückgängig machen.')) return;
    if (!confirm('Letzte Rückfrage: Hast du ein Backup gespeichert? Dann jetzt endgültig löschen.')) return;
    SNAP.clear().catch(() => { }); localStorage.removeItem(KEY); localStorage.removeItem(EVIMG_KEY); localStorage.removeItem(RESCUE); localStorage.removeItem(BEFORE1); NOSAVE = false; EVIMG = {}; S = defaults(); SEL = today(); TAB = 'heute'; render();
  },
};

const CHG = {
  seldate: t => { if (t.value) { SEL = clampDay(t.value); render(); } },
  steps: t => commit(() => { W(SEL).steps = Math.max(0, Math.round(num(t.value) || 0)); }, false),
  ysteps: t => {
    const y = cdate();
    commit(() => { W(y).steps = Math.max(0, Math.round(num(t.value) || 0)); }, false, y); yAfter();
  },
  ysleep: t => {
    const y = cdate(), v = num(t.value);
    commit(() => { W(y).sleepH = v == null ? null : clamp(v, 0, 16); }, false, y); yAfter();
  },
  sleepH: t => commit(() => { const v = num(t.value); W(SEL).sleepH = v == null ? null : clamp(v, 0, 16); }, false),
  plan: t => {
    const x = R(SEL);
    if (x.gym && x.gym.ex.some(e => e.done) && !confirm('Für diesen Tag sind schon Übungen abgehakt. Trotzdem wechseln? (Die Häkchen gehen verloren.)')) { render(); return; }
    commit(() => { const w = W(SEL); w.plan = t.value === S.weekPlan[dow(SEL)] ? null : t.value; w.gym = null; });
  },
  exkg: t => commit(() => { const g = gSess(t), e = g.ex[+t.dataset.i], v = num(t.value); if (v != null) { e.kg = Math.max(0, v); syncTpl(SEL, e, g); } }, false),
  exf: t => { UI.exPick = UI.exPick || {}; (UI.exPick.vals ||= {})[t.dataset.k] = num(t.value); },
  ridef: t => commit(() => { const x = W(SEL); x.ride = x.ride || { mode: 'zwift' }; x.ride[t.dataset.k] = num(t.value); }, false),
  exsel: t => { UI.exSel = t.value; render(); },
  photo: t => addPhoto(t.files[0]),
  evimg: t => setEvImg(t.dataset.id, t.files[0]),
  yphoto: t => addPhoto(t.files[0], cdate()),
  import: async t => {
    const f = t.files[0]; if (!f) return;
    let obj, extraB;
    try { obj = JSON.parse(await f.text()); extraB = obj._backup; delete obj._backup; checkData(obj); }
    catch (e) { t.value = ''; return toast('Diese Datei ist kein gültiges Backup. Deine Daten sind unverändert.', 'bad'); }
    const ph = Array.isArray(extraB?.photos) ? extraB.photos : [];
    if (!confirm(`Backup laden? Deine aktuellen Daten werden dabei ersetzt.${ph.length ? ` ${ph.length} Fotos aus dem Backup kommen dazu.` : ' Fotos sind in dieser Datei nicht enthalten.'}`)) { t.value = ''; return; }
    await snapNow().catch(() => { });
    try { replaceData(JSON.stringify(obj)); } catch (e) { return toast('Das Backup passt nicht in den Speicher. Deine Daten sind unverändert.', 'bad'); }
    let bad = 0;
    if (isObj(extraB?.evimg)) { try { localStorage.setItem(EVIMG_KEY, JSON.stringify(extraB.evimg)); EVIMG = extraB.evimg; } catch (e) { bad++; } }
    for (const p of ph) { try { if (!/^data:image\//.test(p.data)) throw 0; await DB.put({ id: String(p.id), date: p.date, ts: p.ts, blob: await (await fetch(p.data)).blob() }); } catch (e) { bad++; } }
    render(); toast(bad ? `Backup geladen, ${bad} ${bad === 1 ? 'Bild fehlt' : 'Bilder fehlen'}` : 'Backup geladen', bad ? 'bad' : 'pts');
  },
};
function setSetting(t) {
  const path = t.dataset.set.split('.');
  let o = S; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
  const k = path.at(-1);
  let v = t.value;
  if (t.type === 'number' || 'num' in t.dataset) {
    v = v === '' ? null : num(v);
    if (v == null && !('nullable' in t.dataset)) return;
  } else if ((t.type === 'date' || t.type === 'time') && !v) return;
  if (RULE_KEYS.includes(path[0])) { if (path[0] === 'goals' && !(v > 0) || k === 'stride' && !(v > 0)) { toast('Der Wert muss größer als 0 sein.'); return render(); } freezeRules(); }
  o[k] = v; if (path[0] === 'templates') S.tplRev = (S.tplRev || 0) + 1; save();
  t.tagName === 'SELECT' ? render() : scheduleRender();
}

// Vergangene Tage sind zu. Ausnahme: gestern bis zur Sperrzeit, solange es nicht abgeschlossen ist.
const DAY_ACT = new Set(['manmeal', 'xgymstart', 'xgymdel', 'water', 'glass', 'sleepq', 'pause', 'ywater', 'ymeal', 'ytrain', 'supps', 'ysupps', 'ytread', 'yweight', 'qtpl', 'qsupps', 'qtread', 'camera', 'expick', 'extra',
  'savesteps', 'savesleep', 'sleepset', 'questtoggle', 'ytoggle', 'addweight', 'planreset', 'moveto', 'moveskip', 'exdone', 'exstep', 'exadd', 'exren', 'exdel', 'tread',
  'ridemode', 'ridedone', 'rideundo', 'addmeal', 'pickfood', 'picktpl', 'savenew', 'stdday', 'copyday', 'delmeal']);
const DAY_CHG = new Set(['steps', 'ysteps', 'ysleep', 'sleepH', 'plan', 'exkg', 'ridef', 'photo', 'yphoto']);
// Bis zur Sperrzeit lässt sich gestern komplett nachtragen – nur Planänderungen nicht mehr
const NOLATE = new Set(['planreset', 'moveto', 'moveskip', 'plan']);
function canEdit(d, name) { return d >= today() || (yPending(d) && !NOLATE.has(name)); }
function editDate(name) { return name[0] === 'y' && UI.sheet?.kind === 'endday' ? UI.sheet.date : SEL; }
const LOCK_MSG = () => `🔒 Dieser Tag ist zu. Gestern lässt sich bis ${yLock()} Uhr nachtragen, solange du ihn nicht beendet hast.`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const n = b.dataset.act, fn = ACT[n];
  if (fn && DAY_ACT.has(n) && !canEdit(editDate(n), n)) { e.preventDefault(); return toast(LOCK_MSG()); }
  if (fn) { e.preventDefault(); fn(b, e); }
});
document.addEventListener('change', e => {
  const t = e.target, n = t.dataset.chg;
  if (n && DAY_CHG.has(n) && !canEdit(editDate(n), n)) { toast(LOCK_MSG()); render(); return; }
  if (t.dataset.chg) CHG[t.dataset.chg]?.(t);
  else if (t.dataset.set) setSetting(t);
});
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.inp; if (!k || !UI.sheet) return;
  UI.sheet[k] = t.value;
  if (k === 'q') $('#foodList').innerHTML = foodListHTML();
  if (k === 'grams') { const f = S.foods.find(z => z.id === UI.sheet.food); if (f) $('#prev').innerHTML = prevHTML(mealCalc(f, (num(t.value) || 0) / 100)); }
  if (k === 'portion') { const z = S.mealTpls.find(y => y.id === UI.sheet.tpl); if (z) $('#prev').innerHTML = prevHTML(mealCalc(z, num(t.value) || 0)); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'wkg') ACT.addweight(e.target);
  if (e.key === 'Enter' && e.target.id === 'scanEan') lookupEAN(e.target.value);
  if (e.key === 'Enter' && e.target.dataset?.wish) ACT.savewish();
  if (e.key === 'Enter' && e.target.id === 'stepsIn') ACT.savesteps();
  if (e.key === 'Enter' && e.target.id === 'sleepIn') ACT.savesleep();
  if (e.key === 'Escape' && UI.sheet) closeSheet();
});

/* =========================================================
   Feedback: Toasts & Konfetti
   ========================================================= */
function toast(msg, cls = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + cls; el.innerHTML = msg;
  $('#toasts').append(el);
  if (cls && navigator.vibrate) navigator.vibrate(25);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3100);
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = $('#confetti'), ctx = cv.getContext('2d'), dpr = devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
  const cols = ['#8F9B78', '#8F9B78', '#C99B5B', '#C07A62', '#A493A8'];
  const ps = Array.from({ length: 130 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .3, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 4, s: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], r: Math.random() * 6, vr: (Math.random() - .5) * .4 }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
    if (t - t0 < 2200) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}

/* =========================================================
   Start
   ========================================================= */
// Neuer Kalendertag: Stand die App auf „Heute“, geht sie auf den neuen Tag mit – egal, wie lange sie offen oder im Hintergrund war.
// Wer gerade tippt oder ein Fenster offen hat, wird nicht unterbrochen; beim Zurückkehren in die App gilt der neue Tag sofort.
let DAY = today();
function rollDay(back = false) {
  const t = today(); if (t === DAY || (!back && (UI.sheet || isTyping()))) return;
  if (SEL === DAY || SEL > t) { SEL = t; if (UI.sheet?.kind !== 'endday') UI.sheet = null; }
  DAY = t; render(); checkSkulls(); planReminder(); snapNow().catch(() => { });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rollDay(true); maybePeriod(); } });
setInterval(() => { if (!document.hidden) rollDay(); }, 20000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  // Neue Version übernimmt → Seite einmal neu laden, damit sie sofort zu sehen ist
  const hadCtrl = !!navigator.serviceWorker.controller; let reloaded = false, waiting = false;
  // Nie mitten in einer Eingabe neu laden: dann erst, wenn die App in den Hintergrund geht
  const reload = () => { if (reloaded) return; if (!document.hidden && (UI.sheet || isTyping())) { waiting = true; return; } reloaded = true; location.reload(); };
  document.addEventListener('visibilitychange', () => { if (waiting && document.hidden) reload(); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl) reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    // Beim Zurückkehren in die App nach Updates schauen
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
  }).catch(() => { });
}

/* ---------- Wasser-Leiste: Tippen/Ziehen ---------- */
{
  let drag = null;
  const valAt = (el, e) => { const r = el.getBoundingClientRect(), max = +el.dataset.max; return clamp(Math.round((e.clientX - r.left) / r.width * max / 250) * 250, 0, max); };
  const show = (el, v) => { const max = +el.dataset.max; el.querySelector('.wb-fill').style.width = v / max * 100 + '%'; el.querySelector('.wb-val b').textContent = nf(v / 1000, 2) + ' l'; el.classList.toggle('hit', v >= G(el.dataset.d).water); };
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-wbar]'); if (!el) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId); drag = { el, v: valAt(el, e) }; el.classList.add('drag'); show(el, drag.v);
  });
  document.addEventListener('pointermove', e => { if (!drag) return; const v = valAt(drag.el, e); if (v !== drag.v) { drag.v = v; show(drag.el, v); navigator.vibrate?.(5); } });
  const end = () => {
    if (!drag) return; const { el, v } = drag, d = el.dataset.d; drag = null; el.classList.remove('drag');
    if (R(d).water === v) return;
    if (!canEdit(d, 'water')) { toast(LOCK_MSG()); render(); return; }
    commit(() => { W(d).water = v; }, true, d); if (UI.sheet?.kind === 'endday') yAfter();
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
}

/* ---------- Abend-Erinnerung „Beende deinen Tag“ ---------- */
// Die App merkt dem Service Worker (über den Cache) Uhrzeit + ob heute schon abgeschlossen ist.
// Bei offener/im Hintergrund laufender App feuert ein Timer; zusätzlich prüft Periodic Sync (Android-Chrome, installierte App).
const REM_URL = 'zk-reminder.json';
// Drei Erinnerungen: abends „Beende deinen Tag“ (einstellbar, Standard 22:00),
// 6:00 „Gestern abschließen“, 8:00 „Gestern ist verfallen“ (danach nicht mehr änderbar)
const hm = v => { const [a, b] = v.split(':').map(Number); return a * 60 + b; };
const remKinds = () => [
  { k: 'eve', at: S.remind?.time || '22:00', d: today(), title: '🌙 Beende deinen Tag', url: './#abschluss',
    body: d => { const n = openRows(d).filter(r => !r.bonus).length; return n ? `${n} ${n === 1 ? 'Eintrag' : 'Einträge'} offen, danach deine vier Fragen.` : 'Alles eingetragen. Jetzt noch deine vier Fragen.'; } },
  { k: 'morn', at: S.remind?.morning || '06:00', d: addDays(today(), -1), title: '🌅 Gestern abschließen', url: './#abschluss',
    body: () => `Bis ${yLock()} Uhr kannst du alles von gestern nachtragen und deine Fragen beantworten.` },
  { k: 'lapse', at: yLock(), d: addDays(today(), -1), title: '🔒 Gestern ist verfallen', url: './',
    body: () => 'Gestern wurde nicht abgeschlossen. Die Eingaben bleiben so und lassen sich nicht mehr ändern.' },
];
async function remCache() { try { const c = await caches.open('zielkurs-state'); return { c, old: await (await c.match(REM_URL))?.json().catch(() => null) }; } catch (e) { return null; } }
async function syncReminder() {
  if (!('caches' in window)) return;
  const t = today(), st = startDate(), rc = await remCache(); if (!rc) return;
  const closedDays = [-2, -1, 0].map(i => addDays(t, i)).filter(d => R(d).closed);
  const sent = { ...(rc.old?.sent || {}), ...(S.remind?.sent || {}) };
  const info = { on: !!S.remind?.on, time: S.remind?.time || '22:00', morning: S.remind?.morning || '06:00', lock: yLock(), start: st || null, closedDays, sent };
  try { await rc.c.put(REM_URL, new Response(JSON.stringify(info), { headers: { 'Content-Type': 'application/json' } })); } catch (e) { }
}
let remTimers = [];
function planReminder() {
  remTimers.forEach(clearTimeout); remTimers = []; syncReminder();
  if (!S.remind?.on || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  for (const r of remKinds()) {
    const ms = (hm(r.at) - (now.getHours() * 60 + now.getMinutes())) * 60000 - now.getSeconds() * 1000;
    if (ms >= 0) remTimers.push(setTimeout(() => fireReminder(r.k), Math.min(ms, 2147483000)));
  }
}
async function fireReminder(k) {
  const r = remKinds().find(z => z.k === k), t = today(), st = startDate();
  if (!r || R(r.d).closed || !st || st > r.d) return;
  const rc = await remCache(), sent = { ...(rc?.old?.sent || {}), ...(S.remind.sent || {}) };
  if (sent[k] === t) return;
  S.remind.sent = { ...sent, [k]: t }; save();
  const reg = await navigator.serviceWorker?.getRegistration();
  const opts = { body: r.body(r.d), tag: k === 'lapse' ? 'lapse' : 'endday', icon: 'icons/fokus3-192.png', badge: 'icons/fokus3-192.png', data: { url: r.url } };
  if (reg) reg.showNotification(r.title, opts); else new Notification(r.title, opts);
}
async function enableReminder(on) {
  S.remind = { ...(S.remind || { time: '22:00' }), on };
  if (on) {
    if (!('Notification' in window)) { S.remind.on = false; save(); render(); return toast('Dein Gerät kann leider keine Benachrichtigungen anzeigen.'); }
    const p = await Notification.requestPermission();
    if (p !== 'granted') { S.remind.on = false; save(); render(); return toast('Ohne Erlaubnis für Benachrichtigungen gibt es keine Erinnerung. Du kannst sie in den Einstellungen erteilen.'); }
    try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register('zk-endday', { minInterval: 60 * 60 * 1000 }); } catch (e) { }
    toast(`🔔 Erinnerungen aktiv: ${S.remind.time}, ${S.remind.morning || '06:00'} und ${yLock()} Uhr`, 'pts');
  }
  save(); planReminder(); render();
}
// Link aus der Benachrichtigung: #abschluss öffnet direkt den Abschluss
function openFromHash() {
  if (location.hash !== '#abschluss') return;
  history.replaceState(null, '', location.pathname);
  const t = today(), yo = yesterdayOpen(), d = yo ? yo.y : t;
  TAB = 'heute'; SEL = t; UI.ed = 0; render(); openSheet({ kind: 'endday', date: d });
}
window.addEventListener('hashchange', openFromHash);
navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'abschluss') { location.hash = 'abschluss'; openFromHash(); } else if (e.data === 'open') { TAB = 'heute'; SEL = today(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) planReminder(); });
// Level-30-Test zurückgenommen: falls der Bonus schon angekommen ist, wieder entfernen
if ('xpBoost' in S || 'boost30' in S) { delete S.xpBoost; delete S.boost30; save(); }
BOOTED = true;
/* =========================================================
   Planer: Kopf frei, Top 3, Tagesplan, Wasser, Schlaf, Bewegung, Gewohnheiten,
   Lesen, Check-in, Liste, Serien, Ein Satz am Tag, Jahreskarte, Wochenkalender, 2027
   Neue Daten liegen in S.planner (global) und in den Tagesdaten (top3, moveMin, pages, mood, energy, line, hab)
   ========================================================= */
function PL() {
  const p = S.planner || (S.planner = {});
  p.list ||= []; p.habits ||= []; p.streaks ||= []; p.blocks ||= [];
  p.book ||= { title: '', goal: 20 };
  p.areas ||= { body: 5, mind: 5, work: 5, money: 5, family: 5, love: 5, fun: 5, growth: 5 };
  if (p.moveGoal == null) p.moveGoal = 30;
  if (p.glass == null) p.glass = 500;
  return p;
}
function planAreas() {
  return [['body', 'Körper'], ['mind', 'Kopf'], ['work', 'Arbeit'], ['money', 'Geld'], ['family', 'Familie'], ['love', 'Liebe'], ['fun', 'Spaß'], ['growth', 'Wachstum']];
}
function blockTypes() { return [['fokus', 'Fokus'], ['bewegung', 'Bewegung'], ['termin', 'Termin'], ['privat', 'Privat']]; }
const hmTxt = s => { const [h, m] = (s || '0:0').split(':').map(Number); return `${h}:${pad(m || 0)}`; };
// Karte mit Titelzeile (Icon im roten Quadrat, Titel in Versalien, rechts ein Zähler)
const pc = (k, ic, title, right, body, cls = '') => `<section class="card pc pc-${k} ${cls}"><header class="pc-h"><span class="pc-ic">${ic}</span><h3>${title}</h3>${right ? `<span class="pc-r">${right}</span>` : ''}</header>${body}</section>`;
const ckBtn = (on, act, attrs) => `<button class="ck ${on ? 'on' : ''}" data-act="${act}" ${attrs} aria-pressed="${on}" aria-label="${on ? 'Erledigt' : 'Offen'}">${on ? '✓' : ''}</button>`;

/* ---------- Text sortieren: Termine, Gewohnheiten, Aufgaben ---------- */
function parseThought(line, base) {
  const s = line.trim(); if (!s) return null;
  const low = s.toLowerCase();
  const rec = /(^|\s)(jeden|jede|jeder|täglich|taeglich|immer|every|daily)(\s|$)/.test(low);
  let hh = null, mm = 0, m, timeTxt = '';
  if ((m = low.match(/\b(\d{1,2}):(\d{2})\s*(uhr|h)?\b/) || low.match(/\b(\d{1,2})\.(\d{2})\s*(uhr|h)\b/))) { hh = +m[1]; mm = +m[2]; timeTxt = m[0]; }
  else if ((m = low.match(/\b(\d{1,2})\s*(uhr|h)\b/))) { hh = +m[1]; timeTxt = m[0]; }
  else if ((m = low.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/))) { hh = (+m[1] % 12) + (m[3] === 'pm' ? 12 : 0); mm = +(m[2] || 0); timeTxt = m[0]; }
  if (hh != null && (hh > 23 || mm > 59)) { hh = null; timeTxt = ''; }
  let dur = 60; const dm = low.match(/\b(\d{1,3})\s*(min|minuten)\b/); if (dm) dur = clamp(+dm[1], 5, 600);
  const FULL = { sonntag: 0, montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
  const SHORT = { so: 0, mo: 1, di: 2, mi: 3, do: 4, fr: 5, sa: 6, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  let date = null, dayTxt = '';
  // Datum wie 15.1., 12.01.2027 oder 15. Januar; ohne Jahr das nächste kommende
  const rest = timeTxt ? low.replace(timeTxt, ' ') : low, MON = ['jan', 'feb', 'mär', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];
  const dn = rest.match(/(?:^|\s)((\d{1,2})\.(\d{1,2})\.?(?:(20\d{2}))?)(?=\s|,|$)/), dt = rest.match(/(?:^|\s)((\d{1,2})\.?\s?(jan|feb|mär|apr|mai|jun|jul|aug|sep|okt|nov|dez)[a-zä]*\.?(?:\s(20\d{2}))?)(?=\s|,|$)/);
  // „2.5“ ohne Punkt am Ende ist eher eine Zahl als ein Datum
  const dm2 = dn && (dn[4] || dn[1].endsWith('.') || dn[3].length === 2) ? dn : dt;
  if (dm2) {
    const mo = dm2 === dn ? +dn[3] : MON.indexOf(dt[3]) + 1, da = +dm2[2], mk = y => `${y}-${pad(mo)}-${pad(da)}`, ok = v => mo >= 1 && mo <= 12 && da >= 1 && iso(parse(v)) === v;
    let y = +dm2[4] || +base.slice(0, 4); if (!dm2[4] && mk(y) < base) y++;
    if (ok(mk(y))) { date = mk(y); dayTxt = dm2[1]; }
  }
  const words = low.match(/[a-zäöü]+/g) || [];
  // Kürzel wie „Fr“ zählen mit Uhrzeit, bei Wiederholungen oder am Zeilenende (sonst wäre jedes „so“ ein Sonntag)
  const wdOf = (w, i) => FULL[w] ?? (hh != null || rec || (i > 0 && i === words.length - 1) ? SHORT[w] : undefined);
  const wds = [...new Set(words.map(wdOf).filter(v => v != null))], wdTxt = words.filter((w, i) => wdOf(w, i) != null);
  if (rec && wds.length) { date = Array.from({ length: 7 }, (_, i) => addDays(base, i)).find(z => wds.includes(dow(z))); dayTxt = ''; }
  else if (date) { /* Datum steht fest */ }
  else if (/(^|\s)(heute|today)(\s|$)/.test(low)) { date = base; dayTxt = low.match(/heute|today/)[0]; }
  else if (/übermorgen/.test(low)) { date = addDays(base, 2); dayTxt = 'übermorgen'; }
  else if (!rec && /(^|\s)(morgen|tomorrow)(\s|$)/.test(low)) { date = addDays(base, 1); dayTxt = low.match(/morgen|tomorrow/)[0]; }
  else if (wds.length) date = addDays(base, (wds[0] - dow(base) + 7) % 7);
  let title = s;
  [timeTxt, dm?.[0], dayTxt].filter(Boolean).forEach(x => { title = title.replace(new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' '); });
  if (date) wdTxt.forEach(w => { title = title.replace(new RegExp(`(^|\\s)${w}[.,]?(?=\\s|$)`, 'i'), ' '); });
  title = title.replace(/(^|\s)(um|am|an|at|on|jeden tag|jeden|jede|jeder|täglich|every day|every|daily|immer)(?=\s|$)/gi, ' ').replace(/\s{2,}/g, ' ').trim() || s;
  title = title[0].toUpperCase() + title.slice(1);
  if (rec && wds.length) return { kind: 'block', t: title, date, rep: wds, start: hh != null ? `${pad(hh)}:${pad(mm)}` : '09:00', dur };
  if (rec) return { kind: 'habit', t: title };
  if (hh != null || date) return { kind: 'block', t: title, date: date || base, start: hh != null ? `${pad(hh)}:${pad(mm)}` : '09:00', dur };
  return { kind: 'task', t: s };
}
// Termine eines Tages: einmalige und wöchentliche (rep = Wochentage, erledigt je Datum in doneOn)
const blocksOn = d => PL().blocks.filter(z => z.rep?.length ? d >= z.date && z.rep.includes(dow(d)) : z.date === d)
  .map(z => z.rep?.length ? { ...z, date: d, done: (z.doneOn || []).includes(d) } : z).sort((a, c) => hm(a.start) - hm(c.start));
const repTxt = r => 'jeden ' + r.map(i => WD_LONG[i]).join(', ');
function addParsed(items) {
  const p = PL(), n = { block: 0, habit: 0, task: 0 };
  items.filter(Boolean).forEach(it => {
    n[it.kind]++;
    if (it.kind === 'block') p.blocks.push({ id: uid(), t: it.t, date: it.date, start: it.start, dur: it.dur, type: 'termin', done: false, ...(it.rep ? { rep: it.rep } : {}) });
    else if (it.kind === 'habit') p.habits.push({ id: uid(), name: it.t });
    else p.list.push({ id: uid(), t: it.t, done: false });
  });
  return n;
}
const sortMsg = n => [n.block ? `${n.block} Termin${n.block > 1 ? 'e' : ''}` : '', n.habit ? `${n.habit} Gewohnheit${n.habit > 1 ? 'en' : ''}` : '', n.task ? `${n.task} To-do${n.task > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');

/* ---------- Heute: Karten ---------- */
const planYear = d => { const t = parse(d); return t.getFullYear() + (t.getMonth() === 11 ? 1 : 0); };
function heroCard(d, dp) {
  const dt = parse(d), mon = dt.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '').toUpperCase(), day = dt.getDate();
  const h = new Date().getHours(), name = (PL().name || '').trim();
  const greet = d !== today() ? WD_LONG[dt.getDay()] : (h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : h < 22 ? 'Guten Abend' : 'Gute Nacht') + (name ? `, ${esc(name)}` : '');
  const pct = dp.all ? Math.round(dp.hit / dp.all * 100) : 0;
  const y = dt.getFullYear(), left = diffDays(d, `${y + 1}-01-01`), len = diffDays(`${y}-01-01`, `${y + 1}-01-01`);
  const nx = nextUp(d);
  return `<section class="card pc hero">
    <div class="hero-l"><div class="hero-date"><span>${mon}</span><b>${day}</b></div>
      <p class="hero-g">${greet}.</p><p class="hero-n">${nx ? `Als Nächstes: <b>${esc(nx)}</b>` : 'Für heute ist nichts mehr geplant.'}</p></div>
    <div class="hero-ring"><div class="mring" style="--p:${pct / 100}"><span><b>${pct}<small>%</small></b><em>heute</em></span></div></div>
    <div class="hero-f"><div class="hero-fl"><span><b>${nf(left)}</b> ${left === 1 ? 'Tag' : 'Tage'} bis ${y + 1}</span><span>${esc(dt.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }))}</span></div>
      <div class="pbar"><i style="width:${(1 - left / len) * 100}%"></i></div></div>
  </section>`;
}
function nextUp(d) {
  const now = d === today() ? new Date().getHours() * 60 + new Date().getMinutes() : -1;
  const b = blocksOn(d).filter(z => !z.done && hm(z.start) + z.dur > now)[0];
  if (b) return `${b.t} um ${hmTxt(b.start)}`;
  const t = (R(d).top3 || []).find(z => !z.done);
  return t ? t.t : '';
}
function brainCard() {
  const ex = ['Zahnarzt Di 16 Uhr', 'Mama anrufen Sa 10 Uhr', 'Jeden Tag 18 Uhr spazieren', 'Blumen kaufen'];
  return pc('brain', '🌟', 'Kopf frei', 'ein Gedanke pro Zeile', `
    <textarea id="brain" class="brain" rows="4" data-chg="brain" placeholder="Alles raus, was dir im Kopf herumgeht …">${esc(PL().brain || '')}</textarea>
    <div class="brain-f"><div class="chips2">${ex.map(c => `<button class="chip2" data-act="brainex" data-t="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <button class="btn acc" data-act="brainsort">Sortieren</button></div>
    <p class="pc-hint">Mit Uhrzeit, Datum oder Wochentag wird es ein Termin, mit „täglich“ eine Gewohnheit, alles andere ein To-do. Vor dem Speichern siehst du, was wohin kommt.</p>`, 'w2');
}
function top3Card(d) {
  const it = R(d).top3 || [], n = it.filter(z => z.done).length;
  return pc('top3', '🎯', 'Top 3', `${n}/${Math.max(3, it.length)}`, `<div class="tl">${it.map((z, i) => `<div class="tk ${z.done ? 'on' : ''}">${ckBtn(z.done, 't3tog', `data-i="${i}"`)}<span class="tk-t">${esc(z.t)}</span><button class="tk-x" data-act="t3del" data-i="${i}" aria-label="Entfernen">✕</button></div>`).join('')}</div>
    ${it.length < 3 ? `<div class="pin-row"><input id="t3in" class="pin" placeholder="${it.length ? 'Noch etwas Wichtiges …' : 'Das Wichtigste heute …'}" enterkeyhint="done"><button class="pin-b" data-act="t3add" aria-label="Hinzufügen">+</button></div>` : ''}`);
}
function planCard(d) {
  const bl = blocksOn(d), n = bl.filter(z => z.done).length;
  const grp = [['Morgens', 0, 720], ['Nachmittags', 720, 1020], ['Abends', 1020, 1440]];
  const rows = grp.map(([lbl, a, b]) => { const g = bl.filter(z => hm(z.start) >= a && hm(z.start) < b); return g.length ? `<div class="pl-g">${lbl}</div>` + g.map(z => `<div class="pl-r ${z.done ? 'on' : ''}"><span class="pl-t">${hmTxt(z.start)}</span><i class="pl-dot t-${z.type}"></i><button class="pl-n" data-act="blkedit" data-id="${z.id}"><b>${esc(z.t)}</b><small>${z.dur} min</small></button>${ckBtn(z.done, 'pltog', `data-id="${z.id}"`)}</div>`).join('') : ''; }).join('');
  return pc('plan', '📅', 'Tagesplan', bl.length ? `${n} von ${bl.length}` : '', `${rows || '<p class="pc-empty">Noch nichts geplant. Schreib unten einen Termin mit Uhrzeit hinein.</p>'}
    <div class="pin-row"><input id="planin" class="pin" placeholder="Zu heute: Mittag mit Sam 13 Uhr" enterkeyhint="done"><button class="pin-b" data-act="planadd" aria-label="Hinzufügen">+</button></div>`, 'tall');
}
function waterCard2(d, x, g) {
  const gl = PL().glass, goalN = Math.max(1, Math.round(g.water / gl)), cnt = x.water / gl, fill = clamp(x.water / g.water, 0, 1), hit = x.water >= g.water;
  return pc('water', '💧', 'Wasser', hit ? '<b class="pc-ok">✓</b>' : '', `
    <div class="wt2"><button class="glass2" data-act="goto" data-to="sheet:qwater" aria-label="Wasser genau eintragen" style="--f:${fill}"><i></i></button>
      <div class="wt2-r"><div class="pnum">${nf(cnt, cnt % 1 ? 1 : 0)}<small>/${goalN}</small></div><small class="pc-sub">${nf(x.water / 1000, 1)} von ${nf(g.water / 1000, 1)} l</small>
        <div class="dots">${Array.from({ length: goalN }, (_, i) => `<i class="${i < Math.floor(cnt + 1e-9) ? 'on' : ''}"></i>`).join('')}</div>
        <div class="pm"><button class="pmb" data-act="water" data-n="-${gl}" aria-label="Ein Glas weniger">−</button><button class="pmb acc" data-act="water" data-n="${gl}" aria-label="Ein Glas mehr">+</button></div></div></div>`);
}
function sleepCard2(d, x, g) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(d, i - 6)), vals = days.map(z => R(z).sleepH), have = vals.filter(v => v != null);
  const avg = have.length ? have.reduce((a, b) => a + b, 0) / have.length : null, mx = Math.max(10, ...have), hit = x.sleepH != null && x.sleepH >= g.sleep;
  const LET = ['S', 'M', 'D', 'M', 'D', 'F', 'S'];
  return pc('sleep', '🌙', 'Schlaf', avg == null ? '' : `<span title="Durchschnitt der letzten 7 Nächte">Ø ${nf(avg, 1)} h</span>`, `
    <div class="sl-top"><div class="pnum">${x.sleepH == null ? '–' : nf(x.sleepH, x.sleepH % 1 ? 1 : 0)}<small>h</small></div>${hit ? '<b class="pc-ok">✓ Ziel</b>' : ''}
      <div class="pm"><button class="pmb" data-act="sleepstep" data-n="-0.5" aria-label="Eine halbe Stunde weniger">−</button><button class="pmb acc" data-act="sleepstep" data-n="0.5" aria-label="Eine halbe Stunde mehr">+</button></div></div>
    <div class="sl-bars" style="--g:${g.sleep / mx * 100}%">${days.map((z, i) => `<div class="sl-b ${z === d ? 'cur' : ''}"><i style="height:${vals[i] == null ? 4 : vals[i] / mx * 100}%" title="${vals[i] == null ? 'kein Eintrag' : nf(vals[i], 1) + ' h'}"></i><small>${LET[parse(z).getDay()]}</small></div>`).join('')}</div>
    <button class="pc-link" data-act="goto" data-to="sheet:sleep">Qualität eintragen</button>`);
}
function moveCard(d, x) {
  const goal = PL().moveGoal, m = x.moveMin || 0;
  return pc('move', '🏃', 'Bewegung', `Ziel ${goal} min`, `
    <div class="mv2"><div class="mring" style="--p:${clamp(m / goal, 0, 1)}"><span><b>${m}</b><em>min</em></span></div>
      <div class="mv2-b"><button class="btn acc big" data-act="movep" data-n="10">+ 10 Minuten</button><button class="btn ghost" data-act="movep" data-n="5">+ 5</button>
      ${(x.moveLog || []).length ? '<button class="pc-link" data-act="moveundo">Rückgängig</button>' : ''}</div></div>`);
}
function habDone(z, dd) {
  if (z.q) return !!questsOf(dd).find(q => q.id === z.id)?.done;
  return (R(dd).hab || []).includes(z.id);
}
function habStreak(z, d) { let k = habDone(z, d) ? d : addDays(d, -1), n = 0; while (n < 400 && habDone(z, k)) { n++; k = addDays(k, -1); } return n; }
function habitsCard(d) {
  const list = PL().habits;
  const days = Array.from({ length: 7 }, (_, i) => addDays(d, i - 6)), n = list.filter(z => habDone(z, d)).length;
  const rows = list.map(z => { const on = habDone(z, d); return `<div class="hb ${on ? 'on' : ''}">${z.q ? ckBtn(on, 'questtoggle', `data-i="${z.i}"`) : ckBtn(on, 'habtog', `data-id="${z.id}"`)}
      <span class="hb-n">${esc(z.name)}${z.q ? ` <em>+${QUEST_XP} XP</em>` : ''}</span><span class="hb-dots">${days.map(k => `<i class="${habDone(z, k) ? 'on' : ''} ${k === d ? 'cur' : ''}"></i>`).join('')}</span><b class="hb-s">${habStreak(z, d)}T</b>
      ${z.q ? '' : `<button class="tk-x" data-act="habdel" data-id="${z.id}" aria-label="Gewohnheit löschen">✕</button>`}</div>`; }).join('');
  return pc('habits', '✅', 'Gewohnheiten', `${n}/${list.length} heute`, `${rows ? `<div class="hbl">${rows}</div>` : '<p class="pc-empty">Noch keine Gewohnheit angelegt.</p>'}
    <div class="pin-row"><input id="habin" class="pin" placeholder="Neue Gewohnheit, z. B. Handy um 22 Uhr weg" enterkeyhint="done"><button class="pin-b" data-act="habadd" aria-label="Hinzufügen">+</button></div>`, 'w2');
}
function readCard(d, x) {
  const b = PL().book, pg = x.pages || 0;
  return pc('read', '📚', 'Lesen', '', `<input class="bk-title" data-chg="book" value="${esc(b.title || '')}" placeholder="Welches Buch liest du gerade?">
    <div class="pnum">${pg}<small>/${b.goal} Seiten</small></div><div class="pbar"><i style="width:${clamp(pg / b.goal, 0, 1) * 100}%"></i></div>
    <div class="pm"><button class="pmb" data-act="pagep" data-n="-1" aria-label="Eine Seite weniger">−</button><button class="pmb acc" data-act="pagep" data-n="1" aria-label="Eine Seite mehr">+</button><button class="pmb wide" data-act="pagep" data-n="5">+5</button></div>`);
}
function checkinCard(d, x) {
  const row = (k, lbl, names) => `<div class="ci-l">${lbl}</div><div class="ci-r">${names.map((nm, i) => `<button class="ci ${x[k] === i + 1 ? 'on' : ''}" data-act="ci" data-k="${k}" data-v="${i + 1}" aria-pressed="${x[k] === i + 1}"><span class="ci-bars">${[1, 2, 3, 4, 5].map(j => `<i class="${j <= i + 1 ? 'f' : ''}"></i>`).join('')}</span><small>${nm}</small></button>`).join('')}</div>`;
  return pc('check', '⚡', 'Check-in', '', row('mood', 'Stimmung', ['Mies', 'Schwach', 'Okay', 'Gut', 'Super']) + row('energy', 'Energie', ['Leer', 'Niedrig', 'Stabil', 'Hoch', 'Voll']));
}
// Jahreskacheln: jede Kachel ein Tag, vergangene Tage füllen sich von selbst (laufendes Jahr)
function yearGrid() {
  const t = today(), y = parse(t).getFullYear(), len = diffDays(`${y}-01-01`, `${y + 1}-01-01`), past = diffDays(`${y}-01-01`, t);
  return secHead(`Dein Jahr ${y}`, `Tag ${past + 1} von ${len}`) + `<div class="card" role="img" aria-label="${past} von ${len} Tagen geschafft"><div class="yg">${Array.from({ length: len }, (_, i) => `<i class="${i < past ? 'on' : i === past ? 'now' : ''}"></i>`).join('')}</div></div>`;
}
// To-do-Reiter: Liste mit Priorität (1 hoch, 2 normal, 3 niedrig) und Deadline (S.planner.list).
// Sortiert nach Priorität, dann nach Deadline; ohne Deadline zuletzt.
const PRIOS = [[1, 'Hoch'], [2, 'Normal'], [3, 'Niedrig']];
const prioOpts = v => PRIOS.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('');
function dueTxt(due) {
  const n = diffDays(today(), due);
  return n < 0 ? `überfällig seit ${fmtD(due, { day: 'numeric', month: 'short' })}` : n === 0 ? 'heute fällig' : n === 1 ? 'morgen fällig'
    : `bis ${fmtD(due, { weekday: 'short', day: 'numeric', month: 'short', ...(due.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) })}`;
}
function vTodo() {
  const l = PL().list, done = l.filter(z => z.done);
  const open = l.filter(z => !z.done).sort((a, b) => (a.prio || 2) - (b.prio || 2) || (a.due || '9999').localeCompare(b.due || '9999'));
  const late = open.filter(z => z.due && z.due < today()).length;
  const row = z => { const pr = z.prio || 2, meta = [pr !== 2 ? `<em class="td-p p${pr}">${pr === 1 ? 'Hoch' : 'Niedrig'}</em>` : '', z.due ? `<em class="${!z.done && z.due <= today() ? 'late' : ''}">${esc(dueTxt(z.due))}</em>` : ''].join('');
    return `<div class="tk ${z.done ? 'on' : ''}">${ckBtn(z.done, 'listtog', `data-id="${z.id}"`)}<button class="tk-t td-e" data-act="todoedit" data-id="${z.id}">${esc(z.t)}${meta && !z.done ? `<small>${meta}</small>` : ''}</button><button class="tk-x" data-act="listdel" data-id="${z.id}" aria-label="Löschen">✕</button></div>`; };
  return secHead('To-dos', open.length ? `${open.length} offen${late ? `, ${late} überfällig` : ''}` : '') + `<div class="card todo"><div class="pin-row"><input id="listin" class="pin" placeholder="Was steht an?" aria-label="Neues To-do" enterkeyhint="done" autocomplete="off"><button class="pin-b" data-act="listadd" aria-label="Hinzufügen">+</button></div>
    <div class="td-new"><label class="fld"><span>Priorität</span><select id="tdprio">${prioOpts(2)}</select></label><label class="fld"><span>Deadline</span><input id="tddue" type="date"></label></div>
    ${open.length ? `<div class="tl">${open.map(row).join('')}</div>` : `<p class="pc-empty">${done.length ? 'Alles erledigt.' : 'Noch nichts notiert.'}</p>`}</div>`
    + (done.length ? secHead('Erledigt', String(done.length)) + `<div class="card todo"><div class="tl">${done.map(row).join('')}</div><button class="pc-link" data-act="listclear">Erledigte entfernen</button></div>` : '');
}
function listCard(d) {
  const l = PL().list, open = l.filter(z => !z.done), done = l.filter(z => z.done);
  const row = z => `<div class="tk ${z.done ? 'on' : ''}">${ckBtn(z.done, 'listtog', `data-id="${z.id}"`)}<span class="tk-t">${esc(z.t)}</span>${z.done ? '' : `<button class="tk-x up" data-act="list2top" data-id="${z.id}" title="In die Top 3 von heute">↑</button>`}<button class="tk-x" data-act="listdel" data-id="${z.id}" aria-label="Löschen">✕</button></div>`;
  return pc('list', '📋', 'Die Liste', `${open.length} offen`, `<div class="pin-row"><input id="listin" class="pin" placeholder="Etwas ohne feste Uhrzeit …" enterkeyhint="done"><button class="pin-b" data-act="listadd" aria-label="Hinzufügen">+</button></div>
    <div class="tl">${open.map(row).join('')}${done.map(row).join('')}</div>${done.length ? `<button class="pc-link" data-act="listclear">Erledigte entfernen (${done.length})</button>` : ''}`);
}
function nextMark(n) { return [3, 7, 14, 21, 30, 60, 90, 180, 365, 730].find(m => m > n) || n + 365; }
function streakCard(d) {
  const st = PL().streaks;
  const rows = st.map(z => { const n = Math.max(0, diffDays(z.start, d)), nx = nextMark(n), prev = [0, 3, 7, 14, 21, 30, 60, 90, 180, 365].filter(m => m <= n).at(-1) || 0;
    return `<div class="sk"><b class="pnum sm">${n}</b><div class="grow"><span class="sk-n">${esc(z.name)}</span><small>Tage · nächste Marke bei ${nx}</small><div class="pbar"><i style="width:${(n - prev) / (nx - prev) * 100}%"></i></div></div>
      <button class="pmb" data-act="strreset" data-id="${z.id}" title="Zurücksetzen" aria-label="Serie zurücksetzen">↺</button><button class="tk-x" data-act="strdel" data-id="${z.id}" aria-label="Serie löschen">✕</button></div>`; }).join('');
  return pc('streaks', '🔥', 'Serien', '', `${rows || '<p class="pc-empty">Eine Serie zählt die Tage, seit du etwas durchziehst – z. B. „Kein Handy im Bett“.</p>'}
    <div class="pin-row"><input id="strin" class="pin" placeholder="Neue Serie, z. B. Kein Zucker unter der Woche" enterkeyhint="done"><button class="pin-b" data-act="stradd" aria-label="Hinzufügen">+</button></div>`);
}
function lineCard(d, x) {
  const prev = Array.from({ length: 30 }, (_, i) => addDays(d, -i - 1)).filter(z => R(z).line).slice(0, 4);
  return pc('line', '✍️', 'Ein Satz am Tag', '', `<input id="pline" class="pin line" data-chg="pline" value="${esc(x.line || '')}" placeholder="Was ist heute erinnernswert?">
    ${prev.length ? `<div class="ln-l">${prev.map(z => `<p><b>${esc(fmtD(z, { weekday: 'short', day: 'numeric' }))}</b> ${esc(R(z).line)}</p>`).join('')}</div>` : ''}`, 'w2');
}
function yearCard(d) {
  const y = planYear(d), p = PL(), last = nowW(), t = today();
  const evs = S.events.filter(e => e.isGoal && (e.end || e.date) >= t).sort((a, b) => a.date < b.date ? -1 : 1);
  const reached = e => { const tg = eventTarget(e); return tg != null && last && last.kg <= tg; };
  return pc('year', '🏁', String(y), '', `<div class="yr-w" style="--n:${Math.max(6, (p.word || 'Konsequent').length)}">${esc((p.word || 'Konsequent').toUpperCase())}</div>
    <p class="yr-g">${evs[0] ? esc(evs[0].name) : 'Leg unter Fortschritt dein Ziel fest.'}</p>
    ${evs.slice(0, 3).map(e => `<div class="yr-m ${reached(e) ? 'on' : ''}"><i></i><span>${esc(e.name)}</span><small>${esc(fmtD(e.date, { day: 'numeric', month: 'short' }))}</small></div>`).join('')}
    <button class="pc-link" data-act="goto" data-to="fortschritt:#sec-2027">Wort und Ziele bearbeiten</button>`);
}

/* ---------- Wochenkalender ---------- */
function weekCal(d) {
  const ws = addDays(weekStart(d), 7 * (UI.wkOff || 0)), days = Array.from({ length: 7 }, (_, i) => addDays(ws, i)), H0 = 6, H1 = 23, t = today();
  const bl = days.flatMap(blocksOn);
  const head = days.map(z => `<div class="wc-h ${z === t ? 'now' : ''}"><small>${esc(fmtD(z, { weekday: 'short' }).replace('.', '').toUpperCase())}</small><b>${parse(z).getDate()}</b></div>`).join('');
  const all = days.map(z => { const p = planInfo(planOf(z)); return `<div class="wc-a">${p.type !== 'rest' ? `<span>${esc(p.label)}</span>` : ''}</div>`; }).join('');
  const cols = days.map(z => `<div class="wc-c ${z === t ? 'now' : ''}" data-act="wkslot" data-d="${z}">${bl.filter(b => b.date === z).map(b => { const top = (hm(b.start) - H0 * 60) / 60, h = Math.max(.5, b.dur / 60);
    return top + h < 0 || top > H1 - H0 ? '' : `<button class="wc-b t-${b.type} ${b.done ? 'done' : ''} ${b.dur < 75 ? 'short' : ''}" data-act="blkedit" data-id="${b.id}" style="top:calc(${Math.max(0, top)} * var(--hh));height:calc(${h} * var(--hh) - 3px)"><b>${esc(b.t)}</b><small>${hmTxt(b.start)}</small></button>`; }).join('')}</div>`).join('');
  const hours = Array.from({ length: H1 - H0 }, (_, i) => `<span>${H0 + i}</span>`).join('');
  // Woche in Zahlen
  const mins = bl.reduce((a, b) => a + b.dur, 0), dn = bl.filter(b => b.done).length;
  const past = days.filter(z => z <= t), sl = past.map(z => R(z).sleepH).filter(v => v != null), wa = past.map(z => R(z).water);
  const tr = days.filter(z => planInfo(planOf(z)).type !== 'rest'), trd = tr.filter(z => trainStatus(z) === 'done').length;
  const lbl = UI.wkOff ? `${esc(fmtD(ws, { day: 'numeric', month: 'short' }))} – ${esc(fmtD(days[6], { day: 'numeric', month: 'short' }))}` : 'Diese Woche';
  return pc('week', '📆', 'Woche', `<span class="wc-nav"><button class="pmb" data-act="wkoff" data-n="-1" aria-label="Vorige Woche">‹</button>${lbl}<button class="pmb" data-act="wkoff" data-n="1" aria-label="Nächste Woche">›</button></span>`, `
    <div class="pin-row"><input id="wkin" class="pin" placeholder="Schreib es einfach hin: Zahnarzt Fr 15 Uhr" enterkeyhint="done"><button class="pin-b" data-act="wkadd" aria-label="Eintragen">+</button></div>
    <div class="wc-wrap"><div class="wc" style="--rows:${H1 - H0}"><div class="wc-corner"></div>${head}<div class="wc-corner"></div>${all}<div class="wc-hours">${hours}</div>${cols}</div></div>
    <p class="pc-hint">Tippe in eine freie Stelle, um einen Block anzulegen, oder auf einen Block, um ihn zu ändern.</p>
    <div class="wn"><div class="wn-h">Die Woche in Zahlen</div><div class="wn-g">
      <div><b class="pnum sm">${nf(mins / 60, mins % 60 ? 1 : 0)}</b><small>Stunden geplant</small></div>
      <div><b class="pnum sm">${bl.length ? Math.round(dn / bl.length * 100) : 0}<em>%</em></b><small>Blöcke erledigt</small></div>
      <div><b class="pnum sm">${trd}<em>/${tr.length}</em></b><small>Trainings</small></div>
      <div><b class="pnum sm">${sl.length ? nf(sl.reduce((a, b) => a + b, 0) / sl.length, 1) : '–'}<em>h</em></b><small>Ø Schlaf</small></div>
      <div><b class="pnum sm">${wa.length ? nf(wa.reduce((a, b) => a + b, 0) / wa.length / 1000, 1) : '–'}<em>l</em></b><small>Ø Wasser</small></div></div></div>`, 'wfull');
}

/* ---------- 2027: Lebensbereiche, Jahresraster, Ziele ---------- */
function radarSVG(vals) {
  const A = planAreas(), cx = 150, cy = 140, r = 100, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / A.length; return [cx + Math.cos(a) * r * v / 10, cy + Math.sin(a) * r * v / 10]; };
  const ring = v => A.map((_, i) => pt(i, v).map(n => n.toFixed(1)).join(',')).join(' ');
  const poly = A.map(([k], i) => pt(i, vals[k]).map(n => n.toFixed(1)).join(',')).join(' ');
  return `<svg class="radar" viewBox="0 0 300 280" role="img" aria-label="Lebensbereiche im Überblick">
    ${[2.5, 5, 7.5, 10].map(v => `<polygon class="rd-g" points="${ring(v)}"/>`).join('')}
    ${A.map((_, i) => { const [x, y] = pt(i, 10); return `<line class="rd-g" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('')}
    <polygon class="rd-p" points="${poly}"/>
    ${A.map(([k], i) => { const [x, y] = pt(i, vals[k]); return `<circle class="rd-d" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }).join('')}
    ${A.map(([k, l], i) => { const [x, y] = pt(i, 12.6); return `<text class="rd-t" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${l.toUpperCase()} ${vals[k]}</text>`; }).join('')}</svg>`;
}
function section2027() {
  if (!extra('areas') && !extra('motto')) return '';
  const p = PL(), A = planAreas(), ny = planYear(today());
  const low = A.reduce((m, a) => p.areas[a[0]] < p.areas[m[0]] ? a : m, A[0]);
  const avg = A.reduce((s, [k]) => s + p.areas[k], 0) / A.length;
  const rows = A.map(([k, l]) => `<div class="ab"><span class="ab-l">${l}</span><div class="ab-segs" data-k="${k}">${Array.from({ length: 10 }, (_, i) => `<button class="ab-seg ${i < p.areas[k] ? 'on' : ''}" data-act="areaset" data-k="${k}" data-v="${i + 1}" aria-label="${l} auf ${i + 1}"></button>`).join('')}</div><b class="ab-v">${p.areas[k]}</b></div>`).join('');
  return secHead(`Dein Plan für ${ny}`).replace('class="sec"', 'id="sec-2027" class="sec"') + `<div class="y27">
    ${!extra('areas') ? '' : pc('areas', '📈', 'Lebensbereiche', `Ø ${nf(avg, 1)}`, `<p class="pc-hint top">Tippe auf ein Segment oder zieh über die Leiste.</p><div class="abl">${rows}</div>`)
    + pc('radar', '🎯', 'Rad des Lebens', '', `${radarSVG(p.areas)}<p class="rd-low">Am niedrigsten gerade: <b>${low[1]}</b>. Fang dort an.</p>`)}
    ${!extra('motto') ? '' : pc('ygoals', '🏁', `Ziele für ${ny}`, '', `<div class="formgrid"><label class="fld">Dein Name<input data-chg="pname" value="${esc(p.name || '')}" placeholder="für die Begrüßung"></label><label class="fld">Dein Wort für ${ny}<input data-chg="pword" value="${esc(p.word || '')}" placeholder="z. B. Konsequent"></label>
      <label class="fld full">Was willst du ${ny} erreichen?<textarea class="brain" rows="5" data-chg="pgoals" placeholder="Ein Ziel pro Zeile, z. B. Halbmarathon laufen">${esc(p.goals || '')}</textarea></label></div>
      <p class="pc-hint">Füg deine Ziele ein und kopier sie mit dem Button als Prompt. Claude stellt dir dann die Rückfragen, die sie konkret machen.</p>
      <button class="btn acc" data-act="goalprompt">Als Prompt für Claude kopieren</button>`, 'wfull')}
  </div>`;
}

/* ---------- Aktionen ---------- */
Object.assign(ACT, {
  extratog: b => { const k = b.dataset.k; (S.show ||= {})[k] = !S.show[k]; save(); render(); },
  extraoff: () => { S.show = {}; save(); render(); },
  brainex: b => { const ta = $('#brain'); if (!ta) return; ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + b.dataset.t; PL().brain = ta.value; save(); ta.focus(); },
  brainsort: () => {
    const ta = $('#brain'), txt = ta ? ta.value : (PL().brain || '');
    const items = txt.split('\n').map(l => parseThought(l, SEL)).filter(Boolean);
    if (!items.length) return toast('Schreib zuerst ein paar Gedanken hinein – einen pro Zeile.');
    openSheet({ kind: 'sort', items, base: SEL });
  },
  sortsave: () => {
    const n = addParsed(UI.sheet.items), sh = (S.show ||= {}), neu = [];
    // Damit nichts verschwindet: die passende Ansicht einschalten
    if (n.block && !sh.plan) { sh.plan = true; neu.push('Tagesplan'); }
    if (n.block && !sh.week) { sh.week = true; neu.push('Wochenkalender'); }
    if (n.habit && !sh.habits) { sh.habits = true; neu.push('Gewohnheiten'); }
    PL().brain = ''; UI.sheet = null; save(); render();
    toast(`Gespeichert: ${sortMsg(n)}${neu.length ? ` · eingeschaltet: ${neu.join(', ')}` : ''}`);
  },
  t3add: () => { const i = $('#t3in'), v = i?.value.trim(); if (!v) return i?.focus(); commit(() => { const x = W(SEL); (x.top3 ||= []).push({ t: v, done: false }); }); setTimeout(() => $('#t3in')?.focus(), 0); },
  t3tog: b => commit(() => { const z = W(SEL).top3?.[+b.dataset.i]; if (z) z.done = !z.done; }),
  t3del: b => commit(() => { W(SEL).top3?.splice(+b.dataset.i, 1); }),
  planadd: () => {
    const i = $('#planin'), v = i?.value.trim(); if (!v) return i?.focus();
    const it = parseThought(v, SEL), nh = d => d === today() ? `${pad(Math.min(23, new Date().getHours() + 1))}:00` : '09:00';
    const b = it.kind === 'block' ? it : { t: it.t, date: SEL, start: nh(SEL), dur: 60 };
    addParsed([{ ...b, kind: 'block' }]); if (b.date !== SEL) toast(`Eingetragen für ${esc(fmtD(b.date))}`); save(); render(); setTimeout(() => $('#planin')?.focus(), 0);
  },
  pltog: b => { const z = PL().blocks.find(y => y.id === b.dataset.id); if (z?.rep?.length) { const l = z.doneOn || []; z.doneOn = l.includes(SEL) ? l.filter(y => y !== SEL) : [...l, SEL]; } else if (z) z.done = !z.done; if (z) { save(); render(); } },
  blkedit: b => openSheet({ kind: 'block', id: b.dataset.id }),
  wkslot: (b, e) => { const y = e.clientY - b.getBoundingClientRect().top, hh = parseFloat(getComputedStyle(b).getPropertyValue('--hh')) || 34; openSheet({ kind: 'block', date: b.dataset.d, start: `${pad(clamp(6 + Math.floor(y / hh), 0, 23))}:00` }); },
  wkoff: b => { UI.wkOff = (UI.wkOff || 0) + +b.dataset.n; render(); },
  wkadd: () => { const i = $('#wkin'), v = i?.value.trim(); if (!v) return i?.focus(); const it = parseThought(v, today()); const n = addParsed([it.kind === 'habit' ? it : it]); save(); toast(`Eingetragen: ${sortMsg(n)}`); render(); },
  blksave: () => {
    const s = UI.sheet, p = PL(), t = $('#bk-t').value.trim() || 'Block', o = { t, date: $('#bk-d').value || today(), start: $('#bk-s').value || '09:00', dur: +$('#bk-u').value, type: $('#bk-y').value };
    const old = s.id && p.blocks.find(z => z.id === s.id);
    // Wöchentlich: die gewählten Wochentage behalten, bei geändertem Startdatum gilt dessen Wochentag
    o.rep = $('#bk-r').value === 'w' ? (old?.rep?.length && old.date === o.date ? old.rep : [dow(o.date)]) : null;
    if (s.id) Object.assign(p.blocks.find(z => z.id === s.id) || {}, o); else p.blocks.push({ id: uid(), done: false, ...o });
    save(); UI.sheet = null; render();
  },
  blkdel: () => { const p = PL(); p.blocks = p.blocks.filter(z => z.id !== UI.sheet.id); save(); UI.sheet = null; render(); },
  sleepstep: b => commit(() => { const x = W(SEL); x.sleepH = clamp(Math.round(((x.sleepH ?? 7) + +b.dataset.n) * 4) / 4, 0, 14); }),
  movep: b => commit(() => { const x = W(SEL), n = +b.dataset.n; x.moveMin = (x.moveMin || 0) + n; (x.moveLog ||= []).push(n); }),
  moveundo: () => commit(() => { const x = W(SEL), n = (x.moveLog || []).pop(); if (n) x.moveMin = Math.max(0, (x.moveMin || 0) - n); }),
  habtog: b => commit(() => { const x = W(SEL), h = (x.hab ||= []), id = b.dataset.id; x.hab = h.includes(id) ? h.filter(z => z !== id) : [...h, id]; }),
  habadd: () => { const i = $('#habin'), v = i?.value.trim(); if (!v) return i?.focus(); PL().habits.push({ id: uid(), name: v }); save(); render(); },
  habdel: b => { const p = PL(), z = p.habits.find(y => y.id === b.dataset.id); if (z && confirm(`Gewohnheit „${z.name}“ löschen?`)) { p.habits = p.habits.filter(y => y !== z); save(); render(); } },
  pagep: b => commit(() => { const x = W(SEL); x.pages = Math.max(0, (x.pages || 0) + +b.dataset.n); }),
  ci: b => commit(() => { const x = W(SEL), k = b.dataset.k, v = +b.dataset.v; x[k] = x[k] === v ? null : v; }),
  listadd: () => { const i = $('#listin'), v = i?.value.trim(); if (!v) return i?.focus(); PL().list.unshift({ id: uid(), t: v, done: false, prio: +$('#tdprio')?.value || 2, due: $('#tddue')?.value || '' }); save(); render(); setTimeout(() => $('#listin')?.focus(), 0); },
  todoedit: b => openSheet({ kind: 'todo', id: b.dataset.id }),
  todosave: () => { const z = PL().list.find(y => y.id === UI.sheet.id), t = $('#te-t').value.trim(); if (!t) return $('#te-t').focus(); if (z) Object.assign(z, { t, prio: +$('#te-p').value, due: $('#te-d').value }); save(); UI.sheet = null; render(); },
  listtog: b => { const z = PL().list.find(y => y.id === b.dataset.id); if (z) { z.done = !z.done; save(); render(); } },
  listdel: b => { const p = PL(); p.list = p.list.filter(y => y.id !== b.dataset.id); save(); render(); },
  listclear: () => { const p = PL(); p.list = p.list.filter(y => !y.done); save(); render(); },
  list2top: b => {
    if (!canEdit(SEL)) return toast(LOCK_MSG());
    const p = PL(), z = p.list.find(y => y.id === b.dataset.id), x = W(SEL); if (!z) return;
    if ((x.top3 || []).length >= 3) return toast('Deine Top 3 sind schon voll.');
    (x.top3 ||= []).push({ t: z.t, done: false }); p.list = p.list.filter(y => y !== z); save(); toast('In die Top 3 verschoben'); render();
  },
  stradd: () => { const i = $('#strin'), v = i?.value.trim(); if (!v) return i?.focus(); PL().streaks.push({ id: uid(), name: v, start: today() }); save(); render(); },
  strreset: b => { const z = PL().streaks.find(y => y.id === b.dataset.id); if (z && confirm(`„${z.name}“ wieder bei 0 beginnen?`)) { z.start = today(); save(); render(); } },
  strdel: b => { const p = PL(), z = p.streaks.find(y => y.id === b.dataset.id); if (z && confirm(`Serie „${z.name}“ löschen?`)) { p.streaks = p.streaks.filter(y => y !== z); save(); render(); } },
  areaset: b => { PL().areas[b.dataset.k] = +b.dataset.v; save(); render(); },
  goalprompt: async () => {
    const p = PL(), ny = planYear(today()), g = (p.goals || '').trim();
    if (!g) return toast('Schreib zuerst deine Ziele in das Feld.');
    const txt = `Hier sind meine Ziele für ${ny}:\n${g}\n\nMein Wort für das Jahr: ${p.word || '–'}\nMeine Lebensbereiche (1–10): ${planAreas().map(([k, l]) => `${l} ${p.areas[k]}`).join(', ')}\n\nStell mir bitte nacheinander Rückfragen, bis jedes Ziel konkret, messbar und mit einem Datum versehen ist. Danach schlag mir für jedes Ziel den ersten kleinen Schritt für diese Woche vor.`;
    try { await navigator.clipboard.writeText(txt); toast('Prompt kopiert – jetzt in Claude einfügen.'); } catch (e) { toast('Kopieren hat nicht geklappt. Markier den Text im Feld und kopier ihn selbst.'); }
  },
});
Object.assign(CHG, {
  brain: t => { PL().brain = t.value; save(); },
  sortkind: t => {
    const it = UI.sheet.items[+t.dataset.i]; it.kind = t.value;
    if (it.kind === 'block') { it.date ||= UI.sheet.base; it.start ||= '09:00'; it.dur ||= 60; }
    renderSheet();
  },
  book: t => { PL().book.title = t.value.trim(); save(); },
  pline: t => { W(SEL).line = t.value.trim(); save(); render(); },
  pname: t => { PL().name = t.value.trim(); save(); },
  pword: t => { PL().word = t.value.trim(); save(); },
  pgoals: t => { PL().goals = t.value; save(); },
});
['t3add', 't3tog', 't3del', 'sleepstep', 'movep', 'moveundo', 'habtog', 'pagep', 'ci', 'planadd'].forEach(a => DAY_ACT.add(a));
DAY_CHG.add('pline');
// Enter in den Eingabezeilen fügt hinzu
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  const m = { t3in: 't3add', planin: 'planadd', listin: 'listadd', habin: 'habadd', strin: 'stradd', wkin: 'wkadd' }[e.target.id];
  if (!m) return;
  e.preventDefault();
  if (DAY_ACT.has(m) && !canEdit(SEL)) return toast(LOCK_MSG());
  ACT[m](e.target, e);
});
// Lebensbereiche: über die Segmente ziehen
document.addEventListener('pointerdown', e => { const s = e.target.closest('.ab-segs'); if (s) UI.areaDrag = s.dataset.k; });
document.addEventListener('pointermove', e => {
  if (!UI.areaDrag) return;
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ab-seg');
  if (el && el.dataset.k === UI.areaDrag && PL().areas[UI.areaDrag] !== +el.dataset.v) { PL().areas[UI.areaDrag] = +el.dataset.v; save(); render(); }
});
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { UI.areaDrag = null; }));

render();
// Neuer Totenkopf seit dem letzten Öffnen? Einmal deutlich melden
checkSkulls();
planReminder();
openFromHash();
maybePeriod();
// Speicher als dauerhaft anmelden (Chrome entscheidet selbst) und den heutigen Stand sichern
navigator.storage?.persist?.().catch(() => { });
snapNow().catch(() => { });
document.addEventListener('visibilitychange', () => { if (document.hidden) snapNow().catch(() => { }); });
