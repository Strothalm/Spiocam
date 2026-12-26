'use strict';
/* Spiellogik und Steuerung. Gezeichnet wird in render.js, Jahreszeiten stehen in season.js. */
const DEV = !!window.GAME_DEV;
let G = null, M = null, EARTH = null;                 // Spielstand, aktuelle Karte, Oberflaeche
const P = { x: 0, y: 0, dir: 0, fr: 0, hp: 100, hurt: 0, swing: 0, path: null, target: null, auto: null, lag: 0, use: null };
const D = { spd: 1, free: false, god: false };        // Entwickler-Schalter
let OM = null;                                         // Karte, auf der Gebaeude stehen (Heimat oder fremde Welt)
let build = null, scene = null, started = false, npcs = [], parts = [], texts = [], pathTiles = new Set(), mult = null;
const now = () => G.time;

/* ---------- Spielstand ---------- */
function newGame(name, town, hair) {
  return { v: 1, name, town, hair, seed: (Math.random() * 2e9) | 0, time: 0, age: 0, res: { nahrung: 30 }, seen: { holz: 1, stein: 1, nahrung: 1 }, bs: 3, b: [{ id: 1, t: 'zentrum', x: CX - 2, y: CY - 2, l: 1 }], nid: 2, cit: [], citT: 0,
    line: { sied: 0, natur: 0, berg: 0, hand: 0, wiss: 0, ener: -1, raum: -1 }, gear: { tool: 0, weapon: 0, armor: 0 }, tech: {}, kt: {}, wv: 1, dest: {}, sats: 0, opened: {}, st: { rune: 0, chest: 0, kill: 0, depth: 0 }, q: 0, req: [], reqT: 60, won: false, px: 0, py: 0, last: Date.now(), mute: false };
}
/* Sechs Plaetze. Der alte Einzelstand (funke.save) wird beim ersten Start auf Platz 1 kopiert und bleibt als Sicherung liegen. */
const Slots = (() => {
  const N = 6, pre = DEV ? 'demiurge.d' : 'demiurge.s', old = DEV ? 'funke.dev' : 'funke.save', mem = {}; let now_ = 1, full = false;
  const rd = k => { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }, wr = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); full = false; return true; } catch (e) { if (!full && started) { full = true; UI.toast('Speichern klappt gerade nicht. Sichere dich mit dem Spielcode im Menü.'); } return false; } };
  const ok = s => s && s.v === 1 && s.b && s.line && s.cit ? s : null, get = i => { for (const k of [pre + i, pre + i + '.alt']) try { const s = ok(JSON.parse(rd(k))); if (s) return s; } catch (e) { /* beschaedigt: Sicherung versuchen */ } return null; };
  function init() { if (!rd(pre + 'mig')) { const o = rd(old); if (o && !rd(pre + 1)) wr(pre + 1, o); wr(pre + 'mig', '1'); } now_ = +rd(pre + 'cur') || 1; }
  let bak = 0; const put = (i, s) => { const t = JSON.stringify(s); if (Date.now() - bak > 3e5) { bak = Date.now(); const a = rd(pre + i); if (a) wr(pre + i + '.alt', a); } return wr(pre + i, t); };
  const del = i => { for (const k of [pre + i, pre + i + '.alt']) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* egal */ } } };
  return { N, init, get, put, del, ok, use: i => { now_ = i; bak = 0; wr(pre + 'cur', String(i)); }, cur: () => now_, all: () => Array.from({ length: N }, (_, i) => get(i + 1)) };
})();
function save() { if (!G || !started) return; if (Netz.an) return Netz.ich(); if (M === EARTH) { G.px = P.x; G.py = P.y; } G.pw = M.welt ? [M.id, Math.round(P.x), Math.round(P.y)] : Verlies.ort(); G.last = Date.now(); G.addons = Addons.active(); Slots.put(Slots.cur(), G); }
/* Unbekanntes aus nicht geladenen Erweiterungen wird beiseitegelegt und kommt zurueck, sobald sie wieder da sind */
function tidy(g) {
  if (!g.kt) g.kt = {};   const L = g.lost || { b: [], towns: [], res: {} }; delete g.lost; g.b.push(...L.b.splice(0)); if (g.towns) g.towns.push(...L.towns.splice(0)); for (const r in L.res) { g.res[r] = L.res[r]; } L.res = {};
  const okT = t => t.m === 'erde' || WELT[t.m] || /^(x|a\d)/.test(t.m); if (g.towns) { L.towns = g.towns.filter(t => !okT(t)); g.towns = g.towns.filter(okT); } const okB = b => BUILD[b.t] && (!b.m || okT({ m: b.m })); L.b = g.b.filter(b => !okB(b)); g.b = g.b.filter(okB);
  for (const r in g.res) if (!RES[r]) { L.res[r] = g.res[r]; delete g.res[r]; } else if (!isFinite(g.res[r]) || g.res[r] < 0) g.res[r] = 0; for (const r in g.seen) if (!RES[r]) delete g.seen[r]; for (const b of g.b) if (b.p && !RES[b.p]) b.p = null; g.req = (g.req || []).filter(q => RES[q.r] && Object.keys(q.g).every(r => RES[r]));
  const ids = new Set(g.b.map(b => b.id)); for (const c of g.cit) if (c.j > 0 && !ids.has(c.j)) c.j = null; if (g.gt) { const w = id => id === 'erde' || WELT[id] || /^(x|a\d)/.test(id); g.gt.sq = (g.gt.sq || []).filter(s => w(s.w) && (!s.r || RES[s.r])); for (const k of ['ships']) for (const x in g.gt[k]) if (!SHIPS[x]) delete g.gt[k][x]; if (g.gt.ship && !SHIPS[g.gt.ship]) g.gt.ship = null; const q = new Set(g.gt.sq.map(s => -10 - s.id)); for (const c of g.cit) if (c.j <= -10 && !q.has(c.j)) c.j = null; }
  if (L.b.length || L.towns.length || Object.keys(L.res).length) g.lost = L; return g;
}
function start(state) {
  G = tidy(verschiebe(state)); spuren.clear(); build = null; act = false; EARTH = earthExtras(genEarth(G.seed), G.seed); M = OM = EARTH; Gate.init(); Season.init(); Wander.init(); Dorf.init(); Neben.init(); Freizeit.init(); Koenig.init(); Verlies.kern(); Krieg.init(); Politik.init(); Angeln.init(); Tiere.init(); Schutz.init(); Not.init(); Versorg.init(); Militaer.init(); Anfang.init(); Tutor.init(); Bauzeit.init(); started = true; npcs = [];
  P.x = G.px || EARTH.sx; P.y = G.py || EARTH.sy; P.hp = maxHp(); EARTH.weit.wach(P.x, P.y, true); regrow(); rebuild();
  Netz.betrete(EARTH); const away = Math.min(8 * 3600, (Date.now() - G.last) / 1000);
  if (away > 120 && G.cit.length) { G.quiet = 1; const before = { ...G.res }; for (let i = 0; i < 60; i++) economy(away / 60 * .5); G.quiet = 0; const gain = Object.keys(RES).filter(r => (G.res[r] || 0) - (before[r] || 0) >= 1).map(r => [r, G.res[r] - (before[r] || 0)]); if (gain.length) UI.away(away, gain); }
  if (!Netz.an && G.pw && Gate.addrOk(G.pw[0])) { const [w, x, y] = G.pw; enter(Gate.mapOf(w), x, y); } unstick(); save();
}

/* ---------- Wirtschaft ---------- */
const have = r => G.res[r] || 0;
function gain(r, n, quiet) { G.res[r] = have(r) + n; if (!G.seen[r]) { G.seen[r] = 1; if (!quiet && started && G.play > 1) Fund.material(r); } }
function effSum(k) { let s = (window.Tempel && G.tp ? Tempel.eff(k) : 0) + (G.vl ? Verlies.eff(k) : 0) + (k === 'p' ? kleineSchritte() * STEPP : 0); for (const t of TECHS) if (G.tech[t.id] && t.eff && t.eff[k]) s += t.eff[k]; for (const b of G.b) { const e = BUILD[b.t].eff; if (e && e[k] && imDienst(b)) s += e[k] * b.l; } return s + (window.Gate ? Gate.eff(k) : 0); }
const disc = c => { if (!mult.c) return c; const o = {}; for (const r in c) o[r] = r === 'wissen' ? c[r] : Math.max(1, Math.round(c[r] * (1 - mult.c))); return o; };
const can = c => D.free || Object.keys(c).every(r => have(r) >= c[r]);
function pay(c) { if (!can(c)) return false; if (!D.free) for (const r in c) G.res[r] -= c[r]; return true; }
const maxHp = () => (100 + (mult ? mult.h : 0)) * (M && M.ship ? SHIPS[M.ship].hp : 1);
function recalc() { let boost = effSum('p') + G.sats * .01 + (window.Wander ? Wander.boost() : 0) + Politik.eff('prod') + Freizeit.laune(); for (const b of G.b) if (BUILD[b.t].boost && !rohbau(b)) boost += BUILD[b.t].boost * b.l; mult = { p: 1 + boost, g: 1 + effSum('g'), s: 1 + effSum('s'), h: effSum('h'), l: 1 + effSum('l'), w: 1 + effSum('w') + Politik.eff('wissen') + Versorg.summe('w'), c: Math.min(.5, effSum('c') + Politik.eff('bau')), a: 1 + effSum('a'), n: 1 + effSum('n') }; }
const best = t => G.b.reduce((m, b) => b.t === t && !rohbau(b) ? Math.max(m, b.l) : m, 0), neuName = t => buildName(t, 1, zeitMax()), baustelle = t => G.b.find(b => b.t === t && rohbau(b));
const countB = (t, c = town().id) => G.b.reduce((n, b) => n + (b.t === t && (UNIQUE.has(t) || (b.c || 0) === c) ? 1 : 0), 0);
/* Staedte: jede hat Mittelpunkt x, y auf einer Karte m. Stadt 0 ist die Hauptstadt. */
const onMap = b => (b.m || 'erde') === OM.id;
const townsOn = id => G.towns.filter(t => t.m === id);
function town(x = P.x / 16, y = P.y / 16) { let b = null, bd = 1e9; if (M && M.home) for (const t of G.towns) if (t.m === M.id) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; b = t; } } return b || G.towns[0]; }
const townOf = b => G.towns.find(t => t.id === (b.c || 0)) || G.towns[0];
const lineOf = t => G.line[BUILD[t].line];
// Bis zu welcher Stufe darf gerade gebaut werden? Nichts vor seinem Zeitalter. Was in alten Spielstaenden schon weiter ist, bleibt stehen und wartet.
const zeitMax = () => Math.max(0, G.age), bauStufe = t => Math.min(lineOf(t), zeitMax()), maxOf = b => maxLevel(b.t, bauStufe(b.t));
// u = Zeitalter, ab dem ein Gebaeude zaehlt (Stufen, Namen, Aussehen), ab = Zeitalter, ab dem man es wirklich bauen darf. Raeuber, Koenige und Krieg gibt es erst ab UNRUHE.
const abZeit = t => Math.max(BUILD[t].u, BUILD[t].ab || 0), zeitDa = t => bauStufe(t) >= BUILD[t].u && Math.max(0, G.age) >= abZeit(t), UNRUHE = 2, unruhig = () => G.age >= UNRUHE;
const capB = (t, c = town().id) => { if (!zeitDa(t) || (t === 'bunker' && G.gt.ring < 2)) return 0; const n = BUILD[t].max(bauStufe(t)); return c && !UNIQUE.has(t) ? Math.ceil(n * .6) : n; };
const capCit = () => G.b.reduce((n, b) => n + (b.t === 'haus' && !rohbau(b) ? homeCap(b.l) : 0), 0) + Math.round(Politik.eff('wohn'));
/* Aussehen der Buerger: aus der Kennung gewuerfelt, dadurch steht nichts Zusaetzliches im Spielstand */
const LOOKS = new Map(); function lookOf(c) { if (typeof c.h === 'string') return c.h; const k = (c.id * 7 + strHash(c.n || '')) % 160; let l = LOOKS.get(k); if (!l) { let s = k * 7919 + 13; LOOKS.set(k, l = Figures.randomLook(() => (s = s * 16807 % 2147483647) / 2147483647, true)); } if (c.kid) { const v = l.split('-'); v[3] = 0; return v.join('-'); } return l; }
const skill = c => Math.min(10, Math.floor(Math.sqrt(c.xp / 6)));
const workersOf = b => G.cit.filter(c => c.j === b.id);
const isProd = t => !!BUILD[t].pick;
// Der erste Arbeiter traegt den Betrieb, jeder weitere legt etwas drauf. So wird ein Betrieb durch Ausbauen nie schlechter.
const effOf = b => workersOf(b).sort((a, c) => c.xp - a.xp).reduce((s, c, i) => s + (.7 + .06 * skill(c)) * (i ? ZWEITE : 1), 0);
const komfort = () => { let n = 0, s = 0; for (const b of G.b) if (b.t === 'haus' && !rohbau(b)) { n++; s += b.l; } return n ? s / n * .01 : 0; };
/* Was eine Stufe bringt: [Text, jetzt, danach, gross]. "gross" sind die Spruenge, auf die man hinarbeitet. */
function nutzen(b) {
  const t = b.t, l = b.l, B = BUILD[t], o = [], z = (n, a, c, g) => { if (a !== c) o.push([n, a, c, g]); }, pc = x => String(Math.round(x * 1000) / 10).replace('.', DEC()) + ' %', nk = n => n < 10 ? n.toFixed(1).replace('.', DEC()) : fmt(n);
  if (B.pick) { const r = b.p || B.pick[0], q = perMin(b) || prodPerMin(t, l, r) * mult.p, f = prodPerMin(t, l + 1, r) / prodPerMin(t, l, r); z(RES[r].n + ' pro Minute', nk(q), nk(q * f)); z('Arbeitsplätze', slots(l), slots(l + 1), 1); }
  if (t === 'haus') { z('Platz für Bürger', homeCap(l), homeCap(l + 1), 1); z('Bewohner lernen schneller', '+' + l + ' %', '+' + (l + 1) + ' %'); }
  if (B.eff || B.pe) nutzenListe(t, l + 1).forEach((n, i) => z('Wirkung', nutzenListe(t, l)[i], n));
  if (B.boost) z('Alle Betriebe', '+' + pc(B.boost * l), '+' + pc(B.boost * (l + 1)));
  if (t === 'markt') { const k = x => Math.round((.4 + .5 * (1 - Math.exp(-x / 14))) * 1000) / 10; z('Kurs beim Tauschen', String(k(l)).replace('.', DEC()) + ' %', String(k(l + 1)).replace('.', DEC()) + ' %'); }
  if (t === 'schule') z('Bürger lernen schneller', '+' + l * 10 + ' %', '+' + (l + 1) * 10 + ' %'); if (t === 'rampe') z('Platz für Satelliten', l * 2, l * 2 + 2);
  if (t === 'bauhuette' && imDienst(b)) z('Neue Gebäude: Bauzeit', '−' + pc(Bauzeit.ersparnis()), '−' + pc(Bauzeit.ersparnis(1)));
  if (B.schutz) for (const [n, a, c] of Schutz.nutzen(b)) z(n, String(a), String(c));
  if (t === 'kaserne') { z('Platz für Soldaten', Krieg.platzVon(l), Krieg.platzVon(l + 1)); z('Stärke der Soldaten', '', '+9 %'); }
  if (buildName(t, l, b.ae) !== buildName(t, l + 1, b.ae)) o.push(['Neuer Name und neues Aussehen', '', tr(buildName(t, l + 1, b.ae)), 1]); else if (buildStyle(t, l, b.ae) !== buildStyle(t, l + 1, b.ae)) o.push(['Neues Aussehen', '', '', 1]);
  for (const d in DEST) if (DEST[d].via === t && DEST[d].pl === l + 1) o.push(['Neues Ziel', '', tr(DEST[d].n), 1]); return o;
}
// Der naechste grosse Sprung, damit man weiss, worauf man hinarbeitet
function grosserSchritt(b) { const B = BUILD[b.t], f = B.pick ? slots : b.t === 'haus' ? homeCap : null; if (!f) return null; for (let l = b.l + 1; l < b.l + 12; l++) if (f(l) > f(b.l)) return [l, B.pick ? 'ein Arbeitsplatz mehr' : 'Platz für einen Bürger mehr']; return null; }
const perMin = b => { const r = b.p; if (!r) return 0; return prodPerMin(b.t, b.l, r) * effOf(b) * mult.p * (r === 'wissen' ? mult.w : r === 'nahrung' ? mult.n : 1) * (G.hungry ? .5 : 1) * Season.factor(b) * Krieg.lauf(b) * Versorg.faktor(b) * Verbund.faktor(b); };
const eatPerMin = () => (G.cit.length - Versorg.abgeschnitten()) * .006 * rate(Math.max(0, G.age)) * (1 - Math.min(.6, Politik.eff('essen') + Angeln.spart()));
// Kupfer und Zinn schafft schon die erste Grube, sonst haette sie bis zur Bronzezeit nichts zu tun. Ziegel brennt schon die erste Toepferei.
const zweig = t => Math.max(t === 'mine' || t === 'werk' ? 2 : 1, bauStufe(t));
function pickList(b) {
  return BUILD[b.t].pick.filter(r => r === 'wissen' || (RECIPES[r] ? RES[r].e <= zweig(b.t) && Object.keys(RECIPES[r]).every(k => G.seen[k]) : G.seen[r] && RES[r].e <= zweig(b.t)));
}
// Warum ein Betrieb noch nichts zu tun hat
function wasFehlt(b) {
  const l = zweig(b.t), L = BUILD[b.t].pick.filter(r => RES[r].e <= l), r = L[0] || BUILD[b.t].pick[0]; if (!L.length) return [r, 'Entwickle zuerst diesen Zweig weiter: ' + LINES[BUILD[b.t].line].n];
  return [r, 'Finde zuerst selbst: ' + (RECIPES[r] ? Object.keys(RECIPES[r]).filter(k => !G.seen[k]) : [r]).map(k => RES[k].n).join(' und ')];
}
const reserve = r => amount(r, 1, G.age);   // so viel lassen Betriebe zum Bauen uebrig
function economy(dt) {
  Bauzeit.takt(dt); const m = dt / 60, by = new Map(); for (const c of G.cit) if (c.j) by.set(c.j, (by.get(c.j) || 0) + 1);
  for (const b of G.b) {
    if (!isProd(b.t) || !by.get(b.id) || b.off) { b.idle = 0; continue; }
    if (!b.p) { b.p = pickList(b)[0]; if (!b.p) continue; }
    let n = perMin(b) * m; const rec = RECIPES[b.p];
    if (rec) { for (const k in rec) n = Math.min(n, Math.max(0, have(k) - reserve(k)) / rec[k]); for (const k in rec) G.res[k] = have(k) - n * rec[k]; b.idle = n < 1e-6 ? 1 : 0; }
    Versorg.liefere(b, n);
  }
  for (const d in G.dest) { const o = G.dest[d]; if (o.post) DEST[d].res.forEach((r, i) => gain(r, postProd(d, o.post, i) * mult.p * m)); }
  Gate.economy(m); Selbst.takt(dt); Dorf.wirtschaft(m);
  const food = eatPerMin() * m, hungry = have('nahrung') < food && G.cit.length > 3; G.res.nahrung = Math.max(0, have('nahrung') - food);
  if (hungry && !G.hungry) UI.toast('Deine Bürger haben Hunger! Sie arbeiten nur halb so schnell.', 'nahrung'); G.hungry = hungry;
  const learn = m * (1 + .1 * best('schule') + Politik.eff('lern') + komfort()); for (const c of G.cit) if (c.j) c.xp += learn;
  G.citT += dt * (1 + Politik.eff('zuzug')); const cap = capCit() - Wander.hold(), full = G.cit.length >= cap;   // die letzten Plaetze fuellen sich langsam: Raum fuer Leute von draussen
  if (!full && !G.wd.still && G.citT > (G.cit.length < cap * .6 ? 14 : 75) && !hungry && have('nahrung') > 3) { G.citT = 0; addCitizen(); } else if (full) G.citT = 0;
  G.reqT -= dt; if (G.reqT <= 0 && G.req.length < 3 && G.cit.length > 1) { G.reqT = 240; addRequest(); }
}
function addCitizen() {
  const used = new Set(G.cit.map(c => c.n)), pool = NAMES.filter(n => !used.has(n)), n = pool.length ? pool[Math.random() * pool.length | 0] : NAMES[Math.random() * NAMES.length | 0] + ' ' + (G.nid % 90 + 2);
  const c = { id: G.nid++, n, h: Math.random() * 4 | 0, j: null, xp: 0 }; G.cit.push(c);
  if (G.autoJob) autoAssign(); UI.toast(c.n + ' zieht nach ' + G.town, 'people');
}
function assign(b, d) {
  if (rohbau(b)) return UI.toast('Hier wird noch gebaut.');
  if (d > 0) { if (workersOf(b).length >= slots(b.l)) return UI.toast('Alle Arbeitsplätze sind besetzt.'); const c = G.cit.filter(c => !c.j).sort((a, b) => b.xp - a.xp)[0]; if (!c) return UI.toast('Kein freier Bürger da. Baue mehr Wohnraum.', 'people'); c.j = b.id; }
  else { const c = workersOf(b).pop(); if (c) c.j = null; }
}
function autoAssign() {
  const list = G.b.filter(b => isProd(b.t) && pickList(b).length && Krieg.lauf(b)).map(b => ({ b, n: workersOf(b).length })); let free = G.cit.filter(c => !c.j);
  const food = x => x.b.p === 'nahrung' && x.n === 0 ? -1 : 0;
  while (free.length) { const t = list.filter(x => x.n < slots(x.b.l)).sort((a, b) => food(a) - food(b) || a.n / slots(a.b.l) - b.n / slots(b.b.l))[0]; if (!t) break; free.shift().j = t.b.id; t.n++; }
}
function addRequest() {
  const opts = Object.keys(RES).filter(r => G.seen[r] && r !== 'wissen' && RES[r].e <= G.age), c = G.cit[Math.random() * G.cit.length | 0]; if (!opts.length || !c) return;
  const r = opts[Math.random() * opts.length | 0], min = (1 + Math.random() * 2) * Math.sqrt(timeFactor(G.age)); let o = opts.filter(x => x !== r)[Math.random() * (opts.length - 1) | 0] || 'holz';
  G.req.push({ id: G.nid++, who: c.n, h: lookOf(c), r, n: amount(r, min, G.age), g: { wissen: amount('wissen', min * .8, G.age), [o]: amount(o, min * 1.1, G.age) } });
  UI.toast(c.n + ' hat eine Bitte an dich', 'scroll');
}
function doRequest(i, drop) { const q = G.req[i]; if (!q) return; if (!drop) { if (!pay({ [q.r]: q.n })) return; for (const r in q.g) gain(r, q.g[r]); G.reqs = (G.reqs || 0) + 1; snd('good'); } G.req.splice(i, 1); }
function craft(r, n) { const rec = RECIPES[r]; if (!D.free) for (const k in rec) n = Math.min(n, Math.floor(have(k) / rec[k])); if (n < 1) return; if (!D.free) for (const k in rec) G.res[k] -= n * rec[k]; gain(r, n); snd('craft'); }
const tradeRate = () => .4 + .5 * (1 - Math.exp(-best('markt') / 14)) + Politik.eff('handel') + Versorg.summe('h');
function trade(a, b, share, still) { const n = Math.floor(have(a) * share); if (n < 1 || a === b) return; G.res[a] -= n; gain(b, n * RES[b].r / RES[a].r * tradeRate(), still); if (!still) snd('craft'); }

/* ---------- Fortschritt ---------- */
function lineVal(l) {
  const s = G.line[l]; if (s < 0) return null; let f = 0, n = 0;
  for (const t in BUILD) { const b = BUILD[t]; if (b.line !== l || t === 'zentrum' || b.maxL || b.zus || b.u > s) continue; f += Math.max(0, Math.min(1, (best(t) - (s - b.u) * LV) / LV)); n++; }
  if (l === 'hand') { f += G.gear.tool > s ? 1 : 0; n++; }
  return s + (n ? f / n : 0);
}
function devVal() { const core = ['sied', 'natur', 'berg', 'hand', 'wiss'].map(lineVal), m = core.reduce((a, b) => a + b) / 5, e = lineVal('ener'), r = lineVal('raum'); return (core.reduce((a, b) => a + b) + (e == null ? Math.min(4.9, m) : e) + (r == null ? Math.min(6.9, m) : r)) / 7; }
const kNow = () => G.won ? 3 : Math.min(2.99, kOf(devVal()));
// Zweige, auf die das naechste Zeitalter noch wartet
const nachzuegler = (e = Math.max(0, G.age) + 1) => zeitZweige(Math.min(11, e)).filter(l => G.line[l] < e);
const zuFrueh = s => s > Math.max(0, G.age);
/* Kleine Schritte: G.ls[Zweig] = 0..2, der wievielte Schritt gerade dran ist. ab(l) = Zeitalter, in dem der Zweig gerade steckt (vor dem Freischalten das davor). */
const schritt = l => Math.min(STEPS - 1, (G.ls || {})[l] || 0), schrittZeit = l => G.line[l] < 0 ? LINES[l].start - 1 : G.line[l], kleineSchritte = () => { let n = 0; for (const l in LINES) if (G.line[l] >= 0 || schritt(l)) n += (schrittZeit(l) - Math.max(0, LINES[l].start - 1)) * (STEPS - 1) + schritt(l); return n; };
const schrittPreis = l => { const c = lineCost(l, G.line[l]), o = {}; for (const r in c) o[r] = Math.max(1, Math.round(c[r] * STEPW[schritt(l)])); return o; };
const fehlErf = (e = Math.max(0, G.age)) => TECHS.filter(t => t.e === e && !G.tech[t.id]);
// Ist in einem Zeitalter alles geschafft? Zweige und Erfindungen, als [fertig, alle]
function zeitStand(e) { let n = 0, z = 0; for (const l of e < 11 ? zeitZweige(e + 1) : []) { z += STEPS; n += schrittZeit(l) > e || G.line[l] > e ? STEPS : schrittZeit(l) === e ? schritt(l) : 0; } for (const t of TECHS) if (t.e === e) { z++; if (G.tech[t.id]) n++; } return [n, z]; }
// Wie weit ist es bis zum naechsten Zeitalter? 0 bis 1
function zeitWeg() { const a = Math.max(0, G.age); if (a >= 11) return 1; const [n, z] = zeitStand(a), Z = zeitZweige(a + 1); return Math.min(1, (n / z * .7 + .3 * Z.reduce((s, l) => s + Math.max(0, Math.min(1, G.line[l] > a ? 1 : G.line[l] < 0 ? 0 : lineVal(l) - a)), 0) / Z.length)); }
// Voraussetzungen fuer den naechsten Schritt. Die ersten beiden kosten nur Material, erst der dritte will ein Gebaeude oder Werkzeug sehen. alle = was der dritte braucht
function lineReq(l, alle) {
  const s = G.line[l], o = []; if (s >= 11) return o; if (!alle && schritt(l) < STEPS - 1 && !zuFrueh(schrittZeit(l))) return o;
  if (s < 0) { for (const k in LINES[l].need) o.push([LINES[k].n + ': ' + LINES[k].st[LINES[l].need[k]], G.line[k] >= LINES[l].need[k]]); return o; }
  if (zuFrueh(s)) { o.push(['Zeitalter ' + ERAS[s].n + '. Es fehlen noch: ' + nachzuegler(s).map(k => LINES[k].n).join(', '), false]); return o; }
  if (l === 'hand') o.push([GEAR.tool.names[s + 1] + ' besitzen', G.gear.tool > s]);
  else if (l === 'berg' && s === 0) o.push(['Faustkeil besitzen', G.gear.tool > 0]);
  else { const ok = Object.keys(BUILD).filter(t => BUILD[t].line === l && t !== 'zentrum' && BUILD[t].u <= s && !BUILD[t].maxL && !BUILD[t].zus), w = t => (s - BUILD[t].u) * LV + 3, t = ok.find(t => best(t) >= w(t)) || ok[0]; o.push([buildName(t, w(t)) + ' auf Stufe ' + w(t) + (ok.length > 1 ? ' (oder ein anderes ' + LINES[l].n + '-Gebäude)' : ''), best(t) >= w(t)]); }
  return o;
}
function advance(l) {
  const s = G.line[l], i = schritt(l); if (s >= 11 || zuFrueh(schrittZeit(l)) || !(D.free || lineReq(l).every(r => r[1])) || !pay(disc(schrittPreis(l)))) return; if (!G.ls) G.ls = {};
  if (i < STEPS - 1) { G.ls[l] = i + 1; snd('good'); burst(P.x, P.y - 10, '#ffd45c', 14); UI.toast(tr(LINES[l].n) + ': ' + tr(STEP[l][schrittZeit(l)][i]), LINES[l].i); return recalc(); } G.ls[l] = 0;
  G.line[l] = s < 0 ? LINES[l].start : s + 1; window.WORKSHOP_STYLE = G.line.hand; snd('level'); UI.toast(LINES[l].n + ': ' + LINES[l].st[G.line[l]], LINES[l].i); refreshAge();
}
function refreshAge() {
  let a = zeitVon(G.line); recalc(); for (let e = Math.max(0, G.age); e < a; e++) if (fehlErf(e).length) a = e;   // auch die Erfindungen eines Zeitalters gehoeren dazu
  if (a > G.age) { if (G.age < 2 && a > 1) UI.toast('Regen hat draußen einen Hügel freigespült. Darunter liegt ein alter Tempel!', 'star'); G.age = a; for (const b of G.b) if (b.t === 'zentrum') b.l = a + 1; Films.era(a); snd('era', a); rebuild(); }
}
function buyTech(t) { if (G.tech[t.id] || G.line.wiss < t.e || t.e > zeitMax() || !pay(techCost(t))) return; G.tech[t.id] = 1; recalc(); P.hp = maxHp(); snd('level'); UI.toast('Erforscht: ' + t.n, 'wissen'); refreshAge(); }
const gearMax = () => Math.min(G.line.hand, Math.max(0, G.age)) + 1;
const gearOk = g => { const t = G.gear[g] + 1; return t <= 12 && t <= gearMax() && best('werkstatt') && can(disc(gearCost(g, t))) ? t : 0; };
// In der Werkstatt baut man selbst: erst das kleine Bauspiel, dann ist das Stueck fertig
function buyGear(g) { const t = gearOk(g); if (!t) return; UI.close(); Spiel.los({ titel: GEAR[g].names[t], phasen: Spiel.schritte(g, t), fertig: q => baueGear(g, t, q) }); }
function baueGear(g, t, q = 0) {
  const c = disc(gearCost(g, t)); if (gearOk(g) !== t || !pay(c)) return UI.toast('Dafür fehlt noch Material.'); G.gear[g] = t; const gut = q > .92; if (gut && !D.free) for (const r in c) gain(r, Math.round(c[r] * .15), true);
  snd(Opt.get('films') ? 'craft' : 'held'); refreshAge(); Fund.zeige({ bild: 'g:' + g + ':' + t, n: GEAR[g].names[t], d: gut ? 'Ein Meisterstück! Du hast so sauber gearbeitet, dass Material übrig ist.' : 'Selbst gebaut. Das hält.', lied: 'held' }); save();
}
function upgrade(b, n) { let k = 0; if (rohbau(b)) return; while (k < n && b.l < maxOf(b) && pay(disc(levelCost(b.t, b.l + 1)))) { b.l++; k++; } if (k) { snd('build'); burst((b.x + BUILD[b.t].s / 2) * 16, (b.y + BUILD[b.t].s) * 16, '#f6edd2', 14); refreshAge(); } }

/* ---------- Quests ---------- */
function qProg(n) {
  if (n.res) return [Math.floor(have(n.res)), n.n]; if (n.zw) return [Anfang.st(n.zw) ? 1 : 0, 1];
  if (n.b) return [best(n.b), n.l]; if (n.gear) return [G.gear[n.gear], n.l]; if (n.cit) return [G.cit.length, n.cit]; if (n.work) return [G.cit.filter(c => c.j && c.j !== Wander.KIND).length, n.work];
  if (n.line) return [Math.max(0, G.line[n.line]), n.l]; if (n.post) return [(G.dest[n.post] || {}).post || 0, n.l]; if (n.dest) return [(G.dest[n.dest] || {}).visited ? 1 : 0, 1]; if (n.sat) return [G.sats, n.sat]; if (n.final) return [G.won ? 1 : 0, 1];
  for (const k of ['rune', 'chest', 'depth', 'kill']) if (n[k]) return [G.st[k], n[k]];
  return [0, 1];
}
function checkQuest() {
  const q = Anfang.jetzt(); if (!q) return; const [a, b] = qProg(q.need); if (a < b) return;
  if (!Netz.leiter()) return; const e = Math.max(0, G.age), k = Math.sqrt(timeFactor(e)) * 1.6, rew = { wissen: amount('wissen', q.r * k, e) }; for (const [r, w] of Object.entries(MATS[e]).slice(0, 2)) rew[r] = amount(r, q.r * w * k, e);
  for (const r in rew) gain(r, rew[r], true); if (q.need.zw) G.zw[q.id] = 2; else G.q++; snd('good'); UI.questDone(q, rew);
  if (Anfang.jetzt()) UI.story(Anfang.jetzt());
}
const finalCost = () => matCost(11.8, 6, 'ende', 6);
function finale() { if (G.won || !STORY[G.q] || !STORY[G.q].end || !pay(finalCost())) return; G.won = true; scene = { k: 'end', t: 0 }; UI.close(); snd('era', 11); }

/* ---------- Karte, Kollision, Wege ---------- */
let occ = new Map(), fremd = [];   // fremd: Haeuser der anderen Koenigreiche
// Kommt beim Wandern nur ein neues Dorf dazu (nur = 1), bleiben die Wege aller anderen Orte, wie sie sind
let netzAlt = new Map();
function rebuild(nur) {
  const NZ = nur && netzAlt.m === OM ? netzAlt : new Map(), neuNZ = new Map(), je = (id, mach) => { let q = NZ.get(id); if (!q) { q = [new Set(), new Map()]; mach(q[0], q[1]); } neuNZ.set(id, q); for (const k of q[0]) pathTiles.add(k); for (const [k, v] of q[1]) OM.tuer.set(k, v); };
  const pz = (id, mach) => { const k = 'p' + id, q = NZ.get(k) || mach(); neuNZ.set(k, q); return q; };
  if (M && M.home) OM = M; recalc(); window.WORKSHOP_STYLE = G.line.hand; occ = new Map(); const old = OM.pt || new Set(), W = OM.w; pathTiles = OM.pt = new Set(); const alt = OM.tuer || new Map(); OM.tuer = new Map(); const altH = OM.haupt || new Map();
  fremd = OM.weit ? Koenig.haeuser() : [];
  for (const b of fremd.length ? G.b.concat(fremd) : G.b) if (onMap(b)) for (let y = 0; y < BUILD[b.t].s; y++) for (let x = 0; x < BUILD[b.t].s; x++) occ.set((b.y + y) * W + b.x + x, b);
  for (const T of townsOn(OM.id)) {
    je(T.id, (pathTiles, tuer) => Wege.netz(OM, T, townR(T), G.b.filter(b => onMap(b) && (b.c || 0) === T.id), k => { const b = occ.get(k); return (!b || feuer(b) && !sperrt(b, k % W, k / W | 0)) && !SOLID.has(gB(OM, k)) && !(oB(OM, k) && oB(OM, k).k === 'block'); }, k => occ.has(k) && !feuer(occ.get(k)), k => !!oB(OM, k) && !occ.has(k), pathTiles, tuer));
  }
  if (fremd.length) for (const id of Koenig.alle()) { const T = { ...Koenig.hol(id), id: strHash(id) % 9e5 + 1e5 }, L = fremd.filter(b => b.kg === id); if (L.length) je(id + L.map(b => b.t + b.x + ',' + b.y), (pathTiles, tuer) => Wege.netz(OM, T, 13, L, k => { const b = occ.get(k); return !b && !SOLID.has(gB(OM, k)) && !(oB(OM, k) && oB(OM, k).k === 'block'); }, k => occ.has(k), k => !!oB(OM, k) && !occ.has(k), pathTiles, tuer)); }
  if (fremd.length) for (const D_ of Dorf.alle()) { const L = fremd.filter(b => b.kg === D_.id); if (L.length) je(D_.id + L.map(b => b.t + b.x + ',' + b.y), (pathTiles, tuer) => Wege.netz(OM, { ...D_, id: strHash(D_.id) % 9e5 + 1e5 }, 9, L, k => { const b = occ.get(k); return !b && !SOLID.has(gB(OM, k)) && !(oB(OM, k) && oB(OM, k).k === 'block'); }, k => occ.has(k), k => !!oB(OM, k) && !occ.has(k), pathTiles, tuer)); }
  if (window.Verbund) Verbund.strassen();
  // Spielart je Haus (Form und Farbe), Strassenschmuck
  for (const b of G.b) if (b.v == null) newLook(b); const st = Math.max(0, Math.min(11, G.age)); OM.putz = [];
  for (const T of [...townsOn(OM.id), ...(fremd.length ? Koenig.alle().filter(i => Koenig.hol(i).st < 2).map(i => ({ ...Koenig.hol(i), b: 1 })) : [])]) OM.putz.push(...pz(T.id, () => Forms.setze(T, T.b ? 13 : townR(T), st, (x, y) => { const k = y * W + x; return x > 1 && y > 1 && x < W - 2 && y < OM.h - 2 && !occ.has(k) && !SOLID.has(gB(OM, k)) && (!oB(OM, k) || pathTiles.has(k)); }, (x, y) => pathTiles.has(y * W + x), (x, y) => occ.has(y * W + x))));
  neuNZ.m = OM; netzAlt = neuNZ;
  if (window.View) View.paths(old, alt, altH);
}
function newLook(b) { const near = []; for (const q of G.b) if (q !== b && q.t === b.t && q.v != null && (q.c || 0) === (b.c || 0)) near.push([q.v, Math.hypot(q.x - b.x, q.y - b.y) / 4]); return b.v = Forms.waehle(b.t, near, b.id); }
const townR = (t = town()) => t.id ? 13 + Math.ceil(G.age * .8) : 14 + Math.ceil(G.age * 1.3);
const nodeAt = (x, y) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return null; const n = oB(M, y * M.w + x); if (!n || n.dead > now()) return null; if (n.dead) { n.dead = 0; n.hp = NODES[n.k].hp; } return M === OM && (occ.has(y * M.w + x) || pathTiles.has(y * M.w + x)) ? null : n; };
// Am Lagerfeuer der Steinzeit ist nur die Glut im Weg, nicht der ganze Bauplatz
const feuer = b => b.t === 'zentrum' && buildStyle(b.t, b.l) === 0, FX = b => b.x * 16 + 32, FY = b => b.y * 16 + 35;
const sperrt = (b, x, y) => b.t !== 'feld' && (!feuer(b) || y === b.y + 2 && (x === b.x + 1 || x === b.x + 2)), amHaus = (b, x, y) => M === OM && occ.get(y * M.w + x) === b && (!feuer(b) || sperrt(b, x, y));
function solid(x, y) {
  if (x < 0 || y < 0 || x >= M.w || y >= M.h) return true; const i = y * M.w + x, g = gB(M, i); if (SOLID.has(g)) return true;
  if (nodeAt(x, y)) return true; if (M === OM) { const b = occ.get(i); if (b && sperrt(b, x, y)) return true; } return false;
}
/* Haeuser mit Innenraum: duenne Waende, vorn in der Mitte die Tuer. Drinnen kann man sich frei bewegen. */
const hohl = b => !rohbau(b) && b.t !== 'wache' && b.t !== 'kaserne' && b.t !== 'bunker' && !BUILD[b.t].frei && !BUILD[b.t].schutz && !BUILD[b.t].kunst && Houses.hohl(b.t, buildStyle(b.t, b.l, b.ae));
const raumAt = (tx, ty) => { const b = M === OM ? occ.get(ty * M.w + tx) : null; return b && hohl(b) ? b : null; };
const tuerX = b => b.x * 16 + BUILD[b.t].s * 8, tuerY = b => (b.y + BUILD[b.t].s) * 16, istTuer = (b, tx, ty) => ty === b.y + BUILD[b.t].s - 1 && tx === b.x + (BUILD[b.t].s >> 1);
function drin(x = P.x, y = P.y) { const b = raumAt(x >> 4, y >> 4); return b && y < tuerY(b) - 1 ? b : null; }
function fest(x, y) { const b = raumAt(x >> 4, y >> 4); if (!b) { const q = M === OM && occ.get((y >> 4) * M.w + (x >> 4)); if (q && feuer(q)) return Math.hypot((x - FX(q)) / 12, (y - FY(q)) / 7) < 1; return solid(x >> 4, y >> 4); } const z = BUILD[b.t].s * 16, a = x - b.x * 16, c = y - b.y * 16; return a < 4 || a > z - 4 || c < 13 || c >= z - 4 && Math.abs(a - z / 2) > 7; }
const hits = (x, y) => fest(x - 4, y - 3) || fest(x + 4, y - 3) || fest(x - 4, y + 2) || fest(x + 4, y + 2);
function unstick() { if (!hits(P.x, P.y)) return; for (let r = 1; r < 30; r++) for (let a = 0; a < 24; a++) { const x = ((P.x + Math.cos(a / 24 * 6.283) * r * 16) >> 4) * 16 + 8, y = ((P.y + Math.sin(a / 24 * 6.283) * r * 16) >> 4) * 16 + 8; if (!hits(x, y)) { P.x = x; P.y = y; return; } } }
// Wege fuehren nur durch Tueren. In ein Haus geht es nur, wenn es das Ziel ist (H); hinaus immer.
let wegV = new Int32Array(0);   // Vorgaenger je Kachel, wird wiederverwendet. Auf weitem Land zaehlt nur ein Ausschnitt um den Spieler.
const WEGF = 768;
function findPath(goal, lim = 7000, H = null) {
  const w = !!M.weit, W = w ? WEGF : M.w, Hh = w ? WEGF : M.h, X0 = w ? (P.x >> 4) - WEGF / 2 : 0, Y0 = w ? (P.y >> 4) - WEGF / 2 : 0, s = ((P.y >> 4) - Y0) * W + (P.x >> 4) - X0, q = [s]; if (wegV.length < W * Hh) wegV = new Int32Array(W * Hh); const V = wegV; V.fill(0, 0, W * Hh); V[s] = -1;
  for (let i = 0; i < q.length && i < lim; i++) {
    const c = q[i], cx = c % W + X0, cy = (c / W | 0) + Y0, cb = raumAt(cx, cy); if ((!cb || cb === H) && goal(cx, cy)) { const path = []; for (let k = c; k !== s; k = V[k] - 1) path.push(((k / W | 0) + Y0) * M.w + k % W + X0); return gerade(path.reverse()); }
    for (let j = 0; j < 4; j++) { const dx = j === 2 ? 1 : j === 3 ? -1 : 0, dy = j === 0 ? 1 : j === 1 ? -1 : 0, x = cx + dx, y = cy + dy, lx = x - X0, ly = y - Y0, k = ly * W + lx; if (lx < 0 || ly < 0 || lx >= W || ly >= Hh || V[k]) continue; const nb = raumAt(x, y); if (nb !== cb && (cb && !(istTuer(cb, cx, cy) && dy === 1) || nb && !(nb === H && istTuer(nb, x, y) && dy === -1))) continue; if (nb ? y > nb.y : !solid(x, y)) { V[k] = c + 1; q.push(k); } }
  }
  return null;
}
/* Weite Wege ueber Land: sucht zielgerichtet (A*) und kommt deshalb auch hunderte Kacheln weit, ohne zu stocken. Liegt das Ziel ausserhalb des Ausschnitts,
   fuehrt der Weg so nah wie moeglich heran; P.fern merkt sich das Ziel, und unterwegs geht es von dort weiter. */
function weitWeg(tx, ty, nah = 1) {
  const W = WEGF, X0 = (P.x >> 4) - W / 2, Y0 = (P.y >> 4) - W / 2, s = W / 2 * W + W / 2; if (wegV.length < W * W) wegV = new Int32Array(W * W); const V = wegV; V.fill(0, 0, W * W); V[s] = -1;
  const h = (x, y) => Math.abs(tx - x) + Math.abs(ty - y), eimer = [], g = new Map([[s, 0]]); let min = 0, n = 0, best = s, bd = h(X0 + W / 2, Y0 + W / 2), b0 = bd; const rein = (k, f) => { const i = Math.max(0, f - b0 + 600 | 0); (eimer[i] || (eimer[i] = [])).push(k); if (i < min) min = i; }; min = 600; rein(s, bd);
  while (n < 42000) {
    while (min < eimer.length && !(eimer[min] && eimer[min].length)) min++; if (min >= eimer.length) break; const c = eimer[min].pop(), cx = c % W + X0, cy = (c / W | 0) + Y0, d = h(cx, cy), gc = g.get(c); n++; if (d < bd) { bd = d; best = c; } if (d <= nah) break; const cb = raumAt(cx, cy);
    for (let j = 0; j < 4; j++) { const dx = j === 2 ? 1 : j === 3 ? -1 : 0, dy = j === 0 ? 1 : j === 1 ? -1 : 0, x = cx + dx, y = cy + dy, lx = x - X0, ly = y - Y0, k = ly * W + lx; if (lx < 1 || ly < 1 || lx >= W - 1 || ly >= W - 1 || V[k]) continue; const nb = raumAt(x, y); if (nb !== cb && !(cb && istTuer(cb, cx, cy) && dy === 1)) continue; if (nb ? y > nb.y : !solid(x, y)) { V[k] = c + 1; g.set(k, gc + 1); rein(k, gc + 1 + h(x, y)); } }
  }
  if (best === s) return bd <= nah ? [] : null; const path = []; for (let k = best; k !== s; k = V[k] - 1) path.push(((k / W | 0) + Y0) * M.w + k % W + X0); return { weg: gerade(path.reverse()), da: bd <= nah, rest: bd };
}
// Aus Schritten von Kachel zu Kachel wird der direkte Weg: Zwischenpunkte fallen weg, solange die gerade Linie frei ist. Tueren bleiben.
function sichtlinie(x, y, X, Y) { const n = Math.ceil(Math.hypot(X - x, Y - y) / 3), r = raumAt(x >> 4, y >> 4); for (let i = 1; i <= n; i++) { const a = x + (X - x) * i / n, b = y + (Y - y) * i / n; if (hits(a, b) || raumAt(a >> 4, b >> 4) !== r) return false; } return true; }
function gerade(path) {
  const o = []; let x = P.x, y = P.y; for (let i = 0; i < path.length;) { let j = i; while (j + 1 < path.length && j - i < 16 && sichtlinie(x, y, ...wegpunkt(path[j + 1]))) j++; if (j > i && !sichtlinie(x, y, ...wegpunkt(path[j]))) j = i; o.push(path[j]); [x, y] = wegpunkt(path[j]); i = j + 1; }
  return o;
}
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const toolOk = n => n.k !== 'block' && G.gear.tool >= nodeTier(n);
const nodeTier = n => NODES[n.k].wall ? M.tier : n.lvl || NODES[n.k].tier;
function goNode(x, y) { const path = findPath((a, b) => Math.abs(a - x) + Math.abs(b - y) === 1); if (path) { P.path = path; P.target = [x, y]; return true; } return false; }
function goAuto() {
  let hit = null; const path = findPath((a, b) => { for (const [dx, dy] of DIRS) { const n = nodeAt(a + dx, b + dy); if (n && n.res === P.auto && n.k !== 'block' && toolOk(n)) { hit = [a + dx, b + dy]; return true; } } return false; }, 16000);
  if (!path) { UI.toast('Hier gibt es nichts mehr davon.'); P.auto = null; return; } P.path = path; P.target = hit;
}
// Hoehlen und Planeten werden beim Betreten neu aufgebaut. Was abgebaut und besiegt ist, bleibt es trotzdem, bis die Zeit zum Nachwachsen um ist.
const spuren = new Map(), RUHE = 240;
function merkeKarte(m) { if (!m || !m.wk) return; const q = spuren.get(m.wk) || { m: {} }; q.n = []; if (m.weit) { for (const [i, t] of m.weit.tote) if (t > now()) q.n.push([i, t]); } else for (let i = 0; i < m.o.length; i++) if (m.o[i] && m.o[i].dead > now()) q.n.push([i, m.o[i].dead]); spuren.set(m.wk, q); }
function erinnere(m) { if (!m.wk) return; const q = spuren.get(m.wk) || { m: {} }; spuren.set(m.wk, q); const L = (q.n || []).filter(e => e[1] > now()); if (m.weit) m.weit.merke(L); else for (const [i, t] of L) if (m.o[i]) { m.o[i].dead = t; m.o[i].hp = 0; } m.mobs.forEach((x, i) => { x.mi = i; }); m.mobs = m.mobs.filter(x => !(q.m[x.mi] > now())); }
function enter(m, x, y) { if (M !== m) { merkeKarte(M); erinnere(m); } const wasShip = M && M.ship; if (M && M !== m && M !== EARTH) M.chunks.clear(); P.fern = null; M = m; if (m.weit) m.weit.wach(x, y, true); if (m.home && (OM !== m || m.weit && Koenig.neu())) { npcs = []; rebuild(); } if (wasShip && !m.ship) P.hp = maxHp(); P.x = x; P.y = y; stop(); parts = []; texts = []; Netz.betrete(m); unstick(); cam.x = P.x; cam.y = P.y; Gate.arrive(m); View.fade(); UI.place(); }
function stop() { P.fern = null; P.hunt = null; P.path = null; P.target = null; P.auto = null; P.use = null; P.haus = null; P.dann = null; P.bau = 0; }
// Zu einem Gebaeude laufen, hineingehen und es dort bedienen
function geheZu(b) {
  UI.close(); if (!b || !G.b.includes(b)) return; if (!onMap(b) || !M.home) { if (b.m) return UI.toast(tr(buildName(b.t, b.l, b.ae)) + tr(' steht in ') + townOf(b).n + tr('. Reise zuerst dorthin.'), 'home'); goHome(); }
  stop(); if (bei(b)) return UI.open('geb', b); const s = BUILD[b.t].s, h = hohl(b), tx = b.x + (s >> 1), ty = b.y + s - 2;
  const p = h ? findPath((x, y) => x === tx && y === ty, 3e5, b) : findPath((x, y) => y >= b.y + s - 1 && [[0, -1], [1, 0], [-1, 0], [0, 0]].some(([a, c]) => amHaus(b, x + a, y + c)), 3e5);
  if (!p) return UI.toast('Von hier führt kein Weg dorthin.'); P.path = p; P.haus = b;
}
// Wegpunkt: an der Tuer geht es genau durch die Mitte
function wegpunkt(k) { const x = k % M.w, y = k / M.w | 0; for (const c of [0, -1]) { const b = raumAt(x, y + c); if (b && istTuer(b, x, y + c)) return [tuerX(b), y * 16 + 9]; if (b) break; } return [x * 16 + 8, y * 16 + 9]; }
function goHome() { if (M !== EARTH) P.back = null; enter(EARTH, EARTH.sx, EARTH.sy); }
function nearFeature() { let b = null, bd = 1; for (const f of M.f) { if (f.t === 'chest' ? f.open || G.opened[f.id] : Gate.hidden(f)) continue; const d = Math.hypot(f.x - P.x, f.y + (f.t === 'cave' ? 6 : 0) - P.y) / (f.r || 22); if (d < bd) { bd = d; b = f; } } return b; }
const NEBEN = [[0, 0], [0, -1], [0, 1], [1, 0], [-1, 0]];
// Bedienbar ist ein Haus nur von innen. Felder, Rampen und andere Anlagen ohne Raum bedient man direkt davor.
function nearBuilding() { if (M !== OM) return null; const h = raumAt(P.x >> 4, P.y >> 4); if (h) return drin() && !h.kg ? h : null; for (const [dx, dy] of NEBEN) { const x = (P.x >> 4) + dx, y = (P.y >> 4) + dy, b = occ.get(y * M.w + x); if (b && !b.kg && !hohl(b) && amHaus(b, x, y)) return b; } return null; }
const bei = b => !!b && (hohl(b) ? drin() === b : NEBEN.some(([dx, dy]) => amHaus(b, (P.x >> 4) + dx, (P.y >> 4) + dy)));
function vorHaus() { if (M !== OM || raumAt(P.x >> 4, P.y >> 4)) return null; for (const [dx, dy] of NEBEN) { const b = raumAt((P.x >> 4) + dx, (P.y >> 4) + dy); if (b && !b.kg) return b; } return null; }
function useFeature(f) {
  stop(); if (Gate.use(f)) return; snd('door');
  if (f.t === 'cave') { P.cave = f; toCave(1); }
  else if (f.t === 'down') { if (G.gear.tool < DEPTH[M.depth + 1].tier) return UI.toast('Das Gestein dort ist zu hart. Du brauchst: ' + GEAR.tool.names[DEPTH[M.depth + 1].tier], 'pick'); toCave(M.depth + 1); }
  else if (f.t === 'up') { if (M.depth > 1) toCave(M.depth - 1); else enter(Gate.mapOf(P.cave.mw || 'erde'), P.cave.x, P.cave.y + 10); }
  else if (f.t === 'chest') openChest(f);
  else goHome();
}
function toCave(d) { if (G.gear.tool < DEPTH[d].tier) return UI.toast('Du brauchst zuerst: ' + GEAR.tool.names[DEPTH[d].tier], 'pick'); G.st.depth = Math.max(G.st.depth, d); const m = genCave(G.seed + P.cave.id, d, P.cave.id); m.theme = d - 1; m.wk = P.cave.id + '.' + d; Grotte.ausbau(m, d, P.cave.id); enter(m, m.sx, m.sy); }
function openChest(f) {
  if (f.id) G.opened[f.id] = 1; f.open = true; Netz.truhe(f); G.st.chest++; Neben.melde('truhe'); const e = M === EARTH ? G.age : Math.min(11, M.lv), k = 1.2 + Math.random(), l = { wissen: amount('wissen', k * 1.5, e), ...(M.welt ? { sonnenerz: amount('sonnenerz', k, e), relikt: 1 + (Math.random() * 3 | 0) } : {}) };
  const pool = M.depth ? Object.keys(DEPTH[M.depth].ores) : DEST[M.kind] ? DEST[M.kind].res : M.welt ? weltOf(M.id).res : Object.keys(MATS[e]).filter(r => G.seen[r]); for (let i = 0; i < 2 && pool.length; i++) { const r = pool[Math.random() * pool.length | 0]; l[r] = amount(r, k, e); }
  for (const r in l) gain(r, l[r], true); burst(f.x, f.y - 6, '#ffd45c', 16); if (Spiel.auto) snd('good'); Fund.zeige({ truhe: l, gross: G.st.chest === 1 || M.depth > 1 || G.st.chest % 10 === 0, kopf: 'Truhe geöffnet', n: Object.keys(l).map(r => tr(RES[r].n)).join(', ') });
}

/* ---------- Abbau und Kampf ---------- */
const hitGain = r => Season.pick(r) * RES[r].r * Math.pow(GROWTH, G.gear.tool - 1) * mult.g * (G.gear.tool ? 1 : 1.1) * D.spd;
const frac = {}; const whole = (r, n) => { frac[r] = (frac[r] || 0) + n; const w = Math.floor(frac[r]); frac[r] -= w; return w; };
// Geraeusch eines Treffers: nach Waffe und danach, woraus der Gegner ist
const KOERPER = { schleim: 'schleim', golem: 'stein', alien: 'schleim', koloss: 'metall', kaefer: 'metall', garde: 'panzer', lanze: 'panzer', krone: 'metall', splitter: 'metall', dorn: 'metall', fuerst: 'panzer', raeuber: 'fell', bogner: 'fell', soldat: 'panzer', schuetz: 'fell', koenig: 'panzer', koenigin: 'panzer' };
function schlag(m, gun) { const w = gun ? 3 : G.gear.weapon; snd('hit', { w: gun ? 3 : w < 1 ? 0 : w < 3 ? 1 : w < 7 ? 2 : 3, m: KOERPER[m.k] || Arten.KOERPER[m.k] || (M.ship ? 'metall' : 'fell'), z: m.hp <= 0 ? 1 : 0 }); if (!KOERPER[m.k] && !Arten.KOERPER[m.k] && !MOBINFO[m.k].man && m.hp > 0) snd('quiek', { hase: 1150, maus: 1500, spinne: 1000, wolf: 480, hirsch: 620 }[m.k] || 380); }
function strike() {
  if (P.swing > 0) return; const atk = 4 * Math.pow(1.5, G.gear.weapon) * mult.a * (M.ship ? SHIPS[M.ship].dmg : 1);
  let mb = null, bd = 27; for (const m of M.mobs) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; mb = m; } }
  if (Gate.gun() && !(P.target && !P.hunt)) { const e = Gate.aim(mb); if (e) return Gate.fire(e, atk); }
  if (!mb && !P.target && Bauzeit.schlag()) return;
  if (mb) { P.swing = .32; face(mb.x - P.x, mb.y - P.y); const d = Math.hypot(mb.x - P.x, mb.y - P.y) || 1; if (mb.ow) Netz.treffer(mb, atk, (mb.x - P.x) / d * 130, (mb.y - P.y) / d * 130); else { mb.hp -= atk * (D.god ? 50 : 1); mb.hurt = .15; mb.vx = (mb.x - P.x) / d * 130; mb.vy = (mb.y - P.y) / d * 130; mb.angry = 1; } float(mb.x, mb.y - 12, fmt(Math.max(1, atk)), null, '#ffd45c'); schlag(mb); if (mb.hp <= 0 && !mb.ow) killMob(mb); return; }
  let t = P.target && nodeAt(...P.target) && Math.hypot(P.target[0] * 16 + 8 - P.x, P.target[1] * 16 + 8 - P.y) < 27 ? P.target : null;
  if (!t) { let b = 1e9; const px = P.x >> 4, py = P.y >> 4, fd = [[0, 1], [0, -1], [1, 0], [-1, 0]][P.dir]; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const n = nodeAt(px + x, py + y); if (!n || n.k === 'block') continue; const c = Math.hypot((px + x) * 16 + 8 - P.x, (py + y) * 16 + 8 - P.y) - (x * fd[0] + y * fd[1]) * 9 + (toolOk(n) ? 0 : 20); if (c < b) { b = c; t = [px + x, py + y]; } } }
  if (M.ship && !t) return Gate.fire(null, atk); P.swing = .36; if (!t) { P.hitting = false; return; }
  const n = nodeAt(...t), I = NODES[n.k], X = t[0] * 16 + 8, Y = t[1] * 16 + 8; face(X - P.x, Y - P.y);
  if (!toolOk(n)) { if (!P.warn || now() - P.warn > 2) { P.warn = now(); UI.toast('Dafür brauchst du: ' + GEAR.tool.names[nodeTier(n)], 'pick'); } stop(); return; }
  n.shake = .15; n.hp -= n.k === 'fels' ? 1 + (G.gear.tool - M.tier) * .5 : 1; { const ende = n.hp <= 0; snd(n.k === 'baum' ? ende ? 'falle' : 'chop' : n.k === 'busch' || n.k === 'schilf' ? 'rasch' : ende ? 'bruch' : 'mine'); }
  let g = whole(n.res, hitGain(n.res) * (n.res === 'wissen' ? 2 : n.k === 'fels' ? .6 : 1)); if (g) { gain(n.res, g); float(X, Y - 10, '+' + fmt(g), n.res); }
  if (I.extra) { g = whole(I.extra[0], hitGain(I.extra[0]) * I.extra[1] * 1.6); if (g) { gain(I.extra[0], g); float(X + 6, Y - 18, '+' + fmt(g), I.extra[0]); } }
  burst(X, Y, RES[n.res].c[0], 4);
  if (n.hp <= 0) { Neben.melde('ernte', n.res); n.dead = I.wall ? 1e15 : now() + 70 + Math.random() * 50; if (n.k === 'rune') { G.st.rune++; n.dead = now() + 400; } stirbt(M, t[1] * M.w + t[0], n.dead); Netz.knotenWeg(M, t[1] * M.w + t[0], n.dead); burst(X, Y, RES[n.res].c[1], 9); if (P.target) { P.target = null; if (P.auto) goAuto(); } }
}
function killMob(m) {
  if (!M.mobs.includes(m) || m.ow) return; M.mobs.splice(M.mobs.indexOf(m), 1); Netz.tot(m); G.st.kill++; Neben.melde('tot', m.k); if (m.mi != null && spuren.has(M.wk)) spuren.get(M.wk).m[m.mi] = now() + RUHE; if (P.hunt === m && MOBINFO[m.k].boss) P.hunt = null; Krieg.gegnerTot(m); if (Gate.kill(m)) return; burst(m.x, m.y, '#e8604c', 12); const e = Math.min(11, Math.max(M.lv, 0)), drop = (r, k, i) => { const n = Math.max(1, Math.round(hitGain(r) * k)); gain(r, n); float(m.x, m.y - 8 - i * 9, '+' + fmt(n), r); };
  if (M === EARTH) { drop('nahrung', m.k === 'hase' ? 3 : 6, 0); drop('fell', m.k === 'hase' ? 3 : 7, 1); } else { drop(M.res, 6, 0); if (Math.random() < .4) drop('wissen', 6, 1); }
}
function hurt(m) {
  if (P.hurt > 0 || P.sicher || D.god) return; const d = MOBINFO[m.k].dmg * 9 * Math.pow(1.28, m.lv) / Math.pow(1.28, G.gear.armor) * ((Gate.raidJetzt() || {}).fest ? .4 : 1); P.hp -= d; P.hurt = .7; float(P.x, P.y - 18, '-' + Math.ceil(d), null, '#ff7d6b'); snd('ouch'); if (!/^(garde|lanze|raeuber|bogner|fuerst|krone|splitter|golem|soldat|schuetz|koenig|koenigin)$/.test(m.k) && !MOBINFO[m.k].man) snd('knurr', { maus: 210, spinne: 170, wolf: 70 }[m.k] || 95);
  if (P.hp <= 0) { if (Gate.down()) return; P.hp = maxHp(); UI.toast('Du bist umgekippt. Deine Leute haben dich nach Hause getragen.', 'home'); goHome(); }
}
function face(dx, dy) { P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 3) : dy > 0 ? 0 : 1; }
const burst = (x, y, c, n) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 90, t: .3 + Math.random() * .4, c }); };
const float = (x, y, s, r, c) => { texts.push({ x, y, s, r, c, t: 1 }); if (texts.length > 40) texts.shift(); };

/* ---------- Bauen ---------- */
function startBuild(t, move) {
  if (!M.home || !townsOn(M.id).length) goHome(); if (!move && (countB(t) >= capB(t) || !can(disc(levelCost(t, 1))))) return; stop();
  const T = move ? townOf(move) : town(); build = { t, move, x: 0, y: 0, T, t0: performance.now() }; const at = findSpot(t, T, move); build.x = at ? at[0] : T.x + 3; build.y = at ? at[1] : T.y + 4; UI.close(); UI.buildBar();
}
const hash2 = (x, y, s) => Art.hash(x, y, s % 9973);
function findSpot(t, T, move, tight) {
  const s = BUILD[t].s, W = OM.w; let bd = 1e9, at = null;
  const R = townR(T) + 1; for (let y = T.y - R; y < T.y + R; y++) for (let x = T.x - R; x < T.x + R; x++) { let d = Math.hypot(x + s / 2 - T.x - .5, (y + s / 2 - T.y - .5) * 1.1); if ((d += hash2(x, y, G.seed) * 2.6) < bd && canPlace(t, x, y, move, T)) { let gap = true; if (!tight) for (let a = -1; a <= s && gap; a++) for (let b = -1; b <= s && gap; b++) if (occ.has((y + b) * W + x + a)) gap = false; if (gap) { bd = d; at = [x, y]; } } }
  return at;
}
/* Alte Spielstaende: die Haeuser sind groesser geworden. Jede Stadt wird einmal neu aufgestellt, moeglichst am alten Platz. */
function regrow() {
  if (G.bs === 3) return; if (G.bs === 2) return tuerenFrei(); const kM = M, kO = OM, late = [];
  for (const T of G.towns) {
    const m = Gate.mapOf(T.m); if (!m) continue; const L = G.b.filter(b => (b.c || 0) === T.id), z = L.find(b => b.t === 'zentrum'), rest = L.filter(b => b !== z).sort((a, b) => Math.hypot(a.x - T.x, a.y - T.y) - Math.hypot(b.x - T.x, b.y - T.y));
    G.b = G.b.filter(b => !rest.includes(b)); if (z) { z.x = T.x - 2; z.y = T.y - 2; } M = OM = m; rebuild();
    for (const b of rest) { let at = null, bd = 1e9; for (let q = -3; q <= 3; q++) for (let a = -3; a <= 3; a++) { const d = Math.hypot(a, q), s = BUILD[b.t].s; if (d >= bd || !canPlace(b.t, b.x + a, b.y + q, null, T)) continue; let gap = true; for (let u = -1; u <= s && gap; u++) for (let v = -1; v <= s && gap; v++) if (occ.has((b.y + q + v) * OM.w + b.x + a + u)) gap = false; if (gap) { bd = d; at = [b.x + a, b.y + q]; } } at = at || findSpot(b.t, T) || findSpot(b.t, T, null, 1); if (at) { b.x = at[0]; b.y = at[1]; G.b.push(b); for (let v = 0; v < BUILD[b.t].s; v++) for (let u = 0; u < BUILD[b.t].s; u++) occ.set((b.y + v) * OM.w + b.x + u, b); } else late.push(b); }
  }
  for (const b of late) { const c = levelCost(b.t, b.l); for (const r in c) G.res[r] = have(r) + c[r]; for (const q of G.cit) if (q.j === b.id) q.j = null; }   // kein Platz mehr: Kosten zurueck
  G.b.sort((a, b) => a.id - b.id); G.bs = 3; M = kM; OM = kO;
}
// Frueher durfte man Tueren zubauen. Das Haus davor rueckt einmalig an den naechsten Platz, der alle Tueren frei laesst.
function tuerenFrei() {
  const kM = M, kO = OM; for (const T of G.towns) {
    const m = Gate.mapOf(T.m); if (!m) continue; M = OM = m; rebuild(); const L = G.b.filter(b => onMap(b) && (b.c || 0) === T.id);
    for (let n = 0; n < 40; n++) {
      const zu = L.find(b => { const q = b.t !== 'feld' && occ.get(vorTuer(b)); return q && !feuer(q); }); if (!zu) break; let b = occ.get(vorTuer(zu)); if (b.t === 'zentrum') b = zu;
      let at = null, bd = 1e9; for (let q = -9; q <= 9; q++) for (let a = -9; a <= 9; a++) { const d = Math.hypot(a, q); if (d && d < bd && canPlace(b.t, b.x + a, b.y + q, b, T)) { bd = d; at = [b.x + a, b.y + q]; } } at = at || findSpot(b.t, T, b, 1); if (!at) break; b.x = at[0]; b.y = at[1]; rebuild();
    }
  }
  G.bs = 3; M = kM; OM = kO;
}
const vorTuer = (b, x = b.x, y = b.y) => (y + BUILD[b.t].s) * OM.w + x + (BUILD[b.t].s >> 1);
function canPlace(t, x, y, move, T = build && build.T || town()) { const s = BUILD[t].s, r = townR(T), W = OM.w; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const X = x + a, Y = y + b, o = occ.get(Y * W + X); if ((o && o !== move) || X < 1 || Y < 1 || X >= W - 1 || Y >= OM.h - 1 || SOLID.has(gB(OM, Y * W + X)) || Math.hypot(X - T.x, Y - T.y) > r) return false; const n = oB(OM, Y * W + X); if (n && n.k === 'block') return false; if (Y > T.y && Y < T.y + 4 && Math.abs(X - T.x) < 2) return false; } return !tuerZu(t, x, y, move); }
// Vor jeder Tuer bleibt eine Kachel frei: vor der eigenen und vor denen der Nachbarn
function tuerZu(t, x, y, move) {
  const s = BUILD[t].s, W = OM.w, v = (y + s) * W + x + (s >> 1), o = occ.get(v), n = oB(OM, v); if (t !== 'feld' && (o && o !== move && !feuer(o) || SOLID.has(gB(OM, v)) || n && n.k === 'block')) return true;
  for (const b of G.b) { if (b === move || b.t === 'feld' || !onMap(b)) continue; const k = vorTuer(b), X = k % W, Y = k / W | 0; if (X >= x && X < x + s && Y >= y && Y < y + s) return true; } return false;
}
// Kaeme nach diesem Bau noch jeder von jeder Tuer zum Dorfplatz?
function sperrtAus(t, x, y, move, T) {
  const s = BUILD[t].s, W = OM.w, R = townR(T) + 8, im = k => { const X = k % W, Y = k / W | 0; return X >= x && X < x + s && Y >= y && Y < y + s; }, lauf = neu => { const z = (T.y + 2) * W + T.x, S = new Set([z]), Q = [z]; while (Q.length) { const k = Q.pop(); for (const d of [1, -1, W, -W]) { const n = k + d, X = n % W, Y = n / W | 0, b = occ.get(n), g = oB(OM, n); if (S.has(n) || X < 1 || Y < 1 || X > W - 2 || Y > OM.h - 2 || Math.hypot(X - T.x, Y - T.y) > R || SOLID.has(gB(OM, n)) || g && g.k === 'block' || b && !(neu && b === move) && sperrt(b, X, Y) || neu && t !== 'feld' && im(n)) continue; S.add(n); Q.push(n); } } return S; };
  const a = lauf(false), n = lauf(true); if (t !== 'feld' && !n.has((y + s) * W + x + (s >> 1))) return true; return G.b.some(b => b !== move && b.t !== 'feld' && onMap(b) && (b.c || 0) === T.id && a.has(vorTuer(b)) && !n.has(vorTuer(b)));
}
function whyNot() { const { t, x, y, T } = build, s = BUILD[t].s, r = townR(T); for (const [a, b] of [[0, 0], [s - 1, 0], [0, s - 1], [s - 1, s - 1]]) if (Math.hypot(x + a - T.x, y + b - T.y) > r) return 'Zu weit weg vom Dorf. Bleib im gestrichelten Kreis.'; return tuerZu(t, x, y, build.move) ? 'Vor jeder Tür muss ein Feld frei bleiben. Sonst kommt niemand mehr hinein.' : 'Hier ist kein Platz.'; }
function confirmBuild() {
  const { t, x, y, move, T } = build; if (!canPlace(t, x, y, move, T)) return UI.toast(whyNot()); if (sperrtAus(t, x, y, move, T)) return UI.toast('So wäre ein Haus eingesperrt. Lass einen Weg zum Dorfplatz frei.');
  if (move) { move.x = x; move.y = y; } else { const c = disc(levelCost(t, 1)); if (countB(t, T.id) >= capB(t, T.id) || !pay(c)) return; const b = { id: G.nid++, t, x, y, l: 1 }; if (t === 'garten') b.ga = [0, 0, 0, 0]; if (T.id) { b.c = T.id; b.m = T.m; } G.b.push(b); if (isProd(t)) b.p = pickList(b)[0]; Bauzeit.beginne(b, D.free ? {} : c); if (!rohbau(b)) Bauzeit.fertig(b); }
  build = null; rebuild(); refreshAge(); unstick(); burst((x + BUILD[t].s / 2) * 16, (y + BUILD[t].s) * 16, '#d9c39a', 24); snd('build'); UI.buildBar(); save();
}
function demolish(b) { if (b.t === 'zentrum') return; if (rohbau(b)) return Bauzeit.abbruch(b); for (const c of G.cit) if (c.j === b.id) c.j = null; G.b.splice(G.b.indexOf(b), 1); const c = levelCost(b.t, b.l); for (const r in c) gain(r, Math.floor(c[r] / 2)); rebuild(); while (G.cit.length > Math.max(capCit(), 0)) { const i = G.cit.findIndex(c => !c.j); G.cit.splice(i < 0 ? 0 : i, 1); } }

/* ---------- Raumfahrt ---------- */
const D_ = d => G.dest[d] || (G.dest[d] = { parts: 0, visited: 0, post: 0 });
const destOpen = d => best(DEST[d].via) >= DEST[d].pl;
function buyPart(d) { const o = D_(d); if (!destOpen(d) || o.parts >= 3 || !pay(disc(partCost(d, o.parts)))) return; o.parts++; snd('build'); }
function launch(d) {
  if (d === 'sat') { if (best('rampe') < 1 || G.sats >= best('rampe') * 2 || !pay(disc(satCost(G.sats)))) return; UI.close(); scene = { k: 'launch', t: 0, d }; return; }
  if (!destOpen(d) || (DEST[d].via === 'rampe' && D_(d).parts < 3) || !pay(fuelCost(d))) return; UI.close(); scene = { k: DEST[d].via === 'tor' ? 'warp' : 'launch', t: 0, d };
}
function endScene() { Stimme.stop();
  const s = scene; scene = null; if (s.alle) Netz.film(s.alle, 0); if (s.film) { if (s.done) s.done(); if (!scene) Films.next(); return; } if (s.k === 'end') { checkQuest(); UI.ending(); return; }
  if (s.d === 'sat') { G.sats++; recalc(); UI.toast('Satellit ' + G.sats + ' ist im Orbit: +1 % Produktion', 'rocket'); return; }
  D_(s.d).visited = 1; const m = genPlanet(G.seed, s.d); m.wk = s.d; enter(m, m.sx, m.sy);
}
function buyPost(d) { const o = D_(d), mx = postMax(d, zeitMax()); if (!o.visited || o.post >= mx || !pay(disc(postCost(d, o.post + 1)))) return; o.post++; snd('build'); }

/* ---------- Eingabe ---------- */
const keys = {}, cv = document.getElementById('game'); let joy = null, act = false;
const cam = { x: 0, y: 0 };
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
const blocked = () => !started || scene || UI.modal();
addEventListener('keydown', e => {
  if (typing(e) || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase();
  if (k === 'escape') { if (!started) return Menu.back(); if (scene) return Films.skip(true); if (!UI.modal() && !build) return UI.open('menu'); if (build) { build = null; UI.buildBar(); } else UI.close(); return; }
  if (!started) return; if (scene && (k === ' ' || k === 'enter')) { if (!e.repeat) Films.skip(); e.preventDefault(); return; }
  if (UI.talking() && (k === ' ' || k === 'enter')) { e.preventDefault(); if (!e.repeat) UI.nextLine(); return; }
  if (UI.modal()) return; if (/^arrow| $/.test(k) || k === ' ') e.preventDefault();
  if (build) { const d = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]; if (d) { build.x += d[0]; build.y += d[1]; } if ((k === 'enter' || k === ' ') && !e.repeat) confirmBuild(); return; }
  if (k === '+' || k === '-') return View.zoom(k === '+' ? 1 : -1);
  if (!e.repeat && (k === 'e' || k === 'enter')) return interact(); if (!e.repeat && k === ' ') pressAct(true);
  const m = { b: 'bauen', f: 'fort', c: 'leute', m: 'karte', q: 'story', j: 'jahr', v: 'reich', h: 'hilfe', n: 'lex', ...(Netz.an ? { t: 'mehr' } : {}) }[k]; if (m === 'lex' && !e.repeat) { e.preventDefault(); return Lexikon.oeffne(); } if (m && !e.repeat) { UI.open(m); if (m === 'mehr') { e.preventDefault(); const l = UI.kit.$('#plaud'); if (l) l.focus(); return; } } keys[k] = true;
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === ' ') act = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; act = false; joy = null; });
const nodeNear = () => { const x = P.x >> 4, y = P.y >> 4; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const n = nodeAt(x + a, y + b); if (n && n.k !== 'block') return true; } return false; };
function interact() { if (Schutz.laeute() || Not.los() || Agenten.los()) return; const f = nearFeature(); if (f) return useFeature(f); if (Anfang.los() || Malstein.los() || Stuben.los()) return; const b = nearBuilding(); if (b) return UI.open('geb', b); const v = vorHaus(); if (v) return geheZu(v); if (Angeln.ufer() && !nodeNear() && !M.mobs.some(m => m.angry)) return Angeln.los(); const c = Wander.nearNpc(); if (c) { stop(); Wander.villager(c); } }
function pressAct(v) { if (v && !blocked()) { const f = nearFeature(); if (f && !(M.mobs.some(m => Math.hypot(m.x - P.x, m.y - P.y) < 27))) { useFeature(f); return; } } act = v; }
const world = e => View.world(e.clientX, e.clientY);
cv.addEventListener('pointerdown', e => { if (scene) { if (scene.t > 1) Films.skip(); return; } if (blocked()) return; joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
cv.addEventListener('pointermove', e => { if (!joy || joy.id !== e.pointerId) return; const dx = e.clientX - joy.x, dy = e.clientY - joy.y, l = Math.hypot(dx, dy); if (l > 14) joy.on = true; if (joy.on) { joy.dx = dx / Math.max(l, 1) * Math.min(1, l / 45); joy.dy = dy / Math.max(l, 1) * Math.min(1, l / 45); } });
const up = e => { if (!joy || joy.id !== e.pointerId) return; const j = joy; joy = null; if (!j.on && !blocked() && e.type === 'pointerup') tap(...world(e)); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function tap(x, y) {
  const tx = x >> 4, ty = y >> 4;
  if (build) { if (performance.now() - build.t0 < 450) return; const s = BUILD[build.t].s; build.x = Math.round(x / 16 - s / 2); build.y = Math.round(y / 16 - s / 2); return; }
  stop();
  for (const m of M.mobs) if (Math.hypot(m.x - x, m.y - 6 - y) < 16) { P.hunt = m; P.huntT = 0; return; }
  for (const f of M.f) if (!Gate.hidden(f) && Math.abs(f.x - x) < (f.r ? f.r * .8 : 16) && y < f.y + 8 && y > f.y - (f.r > 30 ? 60 : 28)) { if (nearFeature() === f) return useFeature(f); const gx = f.x >> 4, gy = (f.y >> 4), p = findPath((a, b) => Math.hypot(a * 16 + 8 - f.x, b * 16 + 8 - f.y - (f.t === 'cave' ? 6 : 0)) < (f.r || 22) - 4); if (p) { P.path = p; P.use = f; } return; }
  if (Not.tipp(x, y) || Agenten.tipp(x, y)) return; if (Wander.tapNpc(x, y)) return; if (Anfang.tipp(x, y) || Stuben.tipp(x, y)) return;
  if (M === OM) { let b = occ.get(ty * M.w + tx) || (occ.get((ty + 1) * M.w + tx)); if (b && feuer(b) && (Math.abs(x - FX(b)) > 17 || y > FY(b) + 10 || y < FY(b) - 30)) b = null; if (b && b.kg) b = null; if (b) { const h = drin(); if (rohbau(b)) return Bauzeit.geh(b); if (h !== b || !hohl(b)) return geheZu(b); if (ty > b.y) { const p = findPath((x, y) => x === tx && y === ty, 60, b); if (p && p.length) { P.path = p; return; } } return UI.open('geb', b); } }
  let n = nodeAt(tx, ty), nx = tx, ny = ty; if ((!n || n.k === 'block') && !NODES.fels[M.kind]) { const m = nodeAt(tx, ty + 1); if (m && m.k !== 'block' && !NODES[m.k].wall) { n = m; ny = ty + 1; } }
  if (n && n.k !== 'block') { if (!toolOk(n)) return UI.toast(NODES[n.k].n + ' braucht: ' + GEAR.tool.names[nodeTier(n)], 'pick'); if (goNode(nx, ny)) { if (G.tech.auto && n.k !== 'fels') P.auto = n.res; return; } }
  const p = findPath((a, b) => a === tx && b === ty); if (p) P.path = p;
}

/* ---------- Simulation ---------- */
// Karte aufdecken: Felder zu 8 x 8 Kacheln im Umkreis r
let ktRev = 0; const kartenStand = () => ktRev;
function aufdecken(x, y, r, m = M) { let n = 0; const w = m.id || 'erde'; for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (a >= 0 && b >= 0 && a < 8192 && b < 8192 && (r < 2 || Math.hypot(a - x, b - y) < r + .4) && zeigeZelle(G, w, a, b)) n++; if (n) ktRev++; return n; }
function update(dt) {
  G.time += dt; G.play = (G.play || 0) + dt; P.swing -= dt * (D.spd > 1 ? 3 : 1); P.hurt -= dt; let vx = 0, vy = 0; P.sicher = Netz.an && (!!scene || UI.pause()); if (P.sicher) { act = false; joy = null; for (const k in keys) keys[k] = false; }
  if (keys.w || keys.arrowup) vy--; if (keys.s || keys.arrowdown) vy++; if (keys.a || keys.arrowleft) vx--; if (keys.d || keys.arrowright) vx++;
  if (joy && joy.on) { vx = joy.dx; vy = joy.dy; }
  const manual = vx || vy; if (manual) stop(); const sp = (M.ship ? 125 * SHIPS[M.ship].sp : 74 * mult.s) * (D.spd > 1 ? 2 : 1);
  if (P.hunt) chase(dt);
  if (P.path && P.path.length) { const k = P.path[0], [X, Y] = wegpunkt(k), d = Math.hypot(X - P.x, Y - P.y); if (d < Math.max(1.5, sp * dt)) { P.x = X; P.y = Y; P.path.shift(); P.lag = P.eck = 0; P.nah = 1e9; } else { vx = (X - P.x) / d; vy = (Y - P.y) / d; if (P.ziel !== k || d < P.nah - 6) { P.ziel = k; P.nah = d; P.lag = 0; } P.lag += dt; if (P.lag > .7 && !P.eck) { P.eck = 1; P.path.unshift((P.y >> 4) * M.w + (P.x >> 4)); } if (P.lag > 1.5) { P.lag = 0; const a = P.auto; stop(); P.auto = a; if (a) goAuto(); } } }
  else if (P.path) { P.path = null; if (P.dann) { const d = P.dann; P.dann = null; d(); } else if (P.use) { const f = P.use; P.use = null; if (nearFeature() === f) useFeature(f); } else if (P.haus) { const b = P.haus; P.haus = null; if (bei(b)) { P.dir = 1; UI.open('geb', b); } } }
  const l = Math.hypot(vx, vy); if (l > 1) { vx /= l; vy /= l; }
  if (P.bau && !l && !P.path) Bauzeit.weiter(); if (l) { face(vx, vy); P.vx = vx; P.vy = vy; const n_ = Math.ceil(sp * dt / 3), st = sp * dt / n_; for (let i = 0; i < n_; i++) { const nx = P.x + vx * st, ny = P.y + vy * st; if (!hits(nx, P.y)) P.x = nx; else if (manual && Math.abs(vx) > .5 && !vy) slide('y', nx, st); if (!hits(P.x, ny)) P.y = ny; else if (manual && Math.abs(vy) > .5 && !vx) slide('x', ny, st); } P.fr += dt * 9; } else P.fr = 0;
  { const h = drin(); if (h !== P.in) { if (h || P.in) snd('door'); P.in = h; } } P.moving = !!l; if (!l && P.target && !P.path) { if (nodeAt(...P.target)) strike(); else { P.target = null; if (P.auto) goAuto(); } }
  if (act) strike(); if (P.hurt < -4) P.hp = Math.min(maxHp(), P.hp + dt * maxHp() * .05 * (1 + .4 * Gate.room('kranken'))); Gate.update(dt); Neben.update(dt); Anfang.update(dt); Selbst.update(dt); Not.update(dt); Tempel.laufend(dt);
  if (M.weit) land(l ? vx : 0, l ? vy : 0);
  Netz.takt(dt); if (!Netz.wartet()) for (const m of [...M.mobs]) m.ow ? Netz.geist(m, dt) : mobAI(m, dt); Krieg.update(dt);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0); for (const t of texts) { t.y -= 16 * dt; t.t -= dt * 1.1; } texts = texts.filter(t => t.t > 0);
  Wander.update(dt); Bauzeit.update(dt); if (M === OM) { walkers(dt); Wander.chat(dt); }
  if (build) { const s = BUILD[build.t].s; cam.x += ((build.x + s / 2) * 16 - cam.x) * Math.min(1, dt * 5); cam.y += ((build.y + s / 2) * 16 - cam.y) * Math.min(1, dt * 5); } else { cam.x += (P.x - cam.x) * Math.min(1, dt * 9); cam.y += (P.y - 6 - Gate.pan() - cam.y) * Math.min(1, dt * 9); }
}
// Verfolgt ein angetipptes Tier oder Wesen; mit "Routine" danach gleich das naechste derselben Art
function chase(dt) {
  if (!M.mobs.includes(P.hunt)) { const k = P.hunt.k, wild = MOBINFO[k].flee; P.hunt = G.tech.auto ? M.mobs.filter(m => (wild ? MOBINFO[m.k].flee : m.k === k) && Math.hypot(m.x - P.x, m.y - P.y) < 260).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0] || null : null; P.path = null; P.huntT = 0; if (!P.hunt) return; }
  const m = P.hunt; if (Math.hypot(m.x - P.x, m.y - P.y) < (Gate.gun() ? 112 : 26)) { P.path = null; strike(); return; }
  if ((P.huntT -= dt) <= 0) { P.huntT = .35; const tx = m.x >> 4, ty = m.y >> 4; P.path = findPath((a, b) => Math.abs(a - tx) + Math.abs(b - ty) <= 1, 2500); if (P.path && !P.path.length) P.path = [ty * M.w + tx]; if (!P.path) { P.miss = (P.miss || 0) + 1; if (P.miss > 5) { P.miss = 0; P.hunt = null; } } else P.miss = 0; }
}
function slide(ax, v, st) { for (const d of [st, -st]) { const o = 9 * Math.sign(d); if (ax === 'y' ? !hits(v, P.y + o) && !hits(P.x, P.y + d) : !hits(P.x + o, v) && !hits(P.x + d, P.y)) { P[ax] += d; return; } } }
let spawnT = 0, landT = 0, vorB = null;
// Neue Orte in Reichweite: erst den Boden darunter Stueck fuer Stueck erzeugen, dann Haeuser und Wege
function orteVor() { const L = []; for (const [T, r] of [...Koenig.alle().map(i => [Koenig.hol(i), 18]), ...Dorf.alle().map(d => [d, 14])]) if (T) for (let y = (T.y - r) >> 6; y <= (T.y + r) >> 6; y++) for (let x = (T.x - r) >> 6; x <= (T.x + r) >> 6; x++) if (!M.weit.seiten.has(y * 1024 + x)) L.push([x, y]); vorB = { m: M, L }; }

// Auf weitem Land: aufdecken, Umgebung wachhalten, Tiere, lange Wege fortsetzen
function land(vx, vy) {
  aufdecken(P.x >> 7, P.y >> 7, 1); animals(); if ((landT = (landT + 1) % 6) === 0) M.weit.voraus(P.x, P.y, vx, vy);
  if (landT === 3 && M.weit.wach(P.x, P.y) && M === OM && Koenig.neu()) orteVor(); else if (vorB && landT & 1) { if (vorB.m !== M || M !== OM) vorB = null; else if (vorB.L.length) { if (M.weit.vor(...vorB.L[0])) vorB.L.shift(); } else { vorB = null; if (Koenig.neu()) rebuild(1); } }
  if (P.fern && !P.path && M === P.fern.m) { const f = P.fern; P.fern = null; laufe(f.x, f.y, f.use, f.n + 1); }
}
/* Laeuft zu einem Punkt der Karte, egal wie weit weg. Endet der Weg vorher, geht es von dort weiter. */
function laufe(x, y, use = null, n = 0) {
  const d0 = Math.hypot(x - P.x, y - P.y), w = weitWeg(x >> 4, y >> 4, 1); if (!w) { if (!n) UI.toast('Dorthin führt kein Weg.'); return false; } if (Array.isArray(w)) { if (use && nearFeature() === use) useFeature(use); return true; }
  if (!w.weg.length || !w.da && (n > 80 || w.rest * 16 > d0 - 40)) { if (!n) UI.toast('Dorthin führt kein Weg.'); else UI.toast('Näher komme ich von hier nicht heran.'); return false; }
  P.path = w.weg; if (w.da) P.use = use; else { P.path = w.weg.slice(0, Math.max(1, w.weg.length * .8 | 0)); P.fern = { x, y, m: M, use, n }; } return true;
}
function animals() {
  if ((spawnT += 1) % 50) return; if (M !== EARTH) return wildnis(); landstrichHier(); M.mobs = M.mobs.filter(m => { const d = Math.hypot(m.x - P.x, m.y - P.y); return m.ow || m.feind && !(m.wd && d > 900) || d < 420 && !(m.an > 45 && d > 110); }); if (M.mobs.length > 8) return;
  const a = Math.random() * 6.283, r = 190 + Math.random() * 120, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r, tx = x >> 4, ty = y >> 4; if (solid(tx, ty) || G.towns.some(t => t.m === 'erde' && Math.hypot(tx - t.x, ty - t.y) < 10) || Koenig.nah(tx, ty, 13)) return; const g = gB(M, ty * WORLD + tx), wk = Arten.wild(g, Math.min(...G.towns.filter(t => t.m === 'erde').map(t => Math.hypot(tx - t.x, ty - t.y)))); if (wk) return M.mobs.push(mkMob(wk, x, y, Math.max(0, Math.min(G.age, G.gear.weapon) - (Math.random() < .5 ? 1 : 0))));
  M.mobs.push(mkMob(g === 6 ? 'wolf' : g !== 2 && G.gear.weapon && Math.random() < .14 ? 'eber' : g === 4 && Math.random() < .55 ? 'hirsch' : Math.random() < .3 ? 'hirsch' : 'hase', x, y, g === 6 ? 1 : 0)); const nm = M.mobs[M.mobs.length - 1]; if (nm.k === 'eber') { nm.lv = 1; nm.hp = nm.max = MOBINFO.eber.hp * 15; }
}
// Fremde Welten: abseits der Mitte streifen Tiere und Gegner umher, solange du in der Naehe bist
function wildnis() {
  M.mobs = M.mobs.filter(m => !m.wi || m.ow || Math.hypot(m.x - P.x, m.y - P.y) < 640); if (Math.hypot(P.x / 16 - WEIT / 2, P.y / 16 - WEIT / 2) < 74) return; const n = M.mobs.filter(m => m.wi).length; if (n > 9) return;
  const a = Math.random() * 6.283, r = 230 + Math.random() * 130, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r, W = weltOf(M.id); if (solid(x >> 4, y >> 4) || townsOn(M.id).some(t => Math.hypot((x >> 4) - t.x, (y >> 4) - t.y) < 24) || Koenig.nah(x >> 4, y >> 4, 20)) return;
  const wild = M.frei_ || Math.random() < .55, k = wild ? ['hirsch', 'hase', 'eber'][Math.random() * 3 | 0] : W.mobs[Math.random() * W.mobs.length | 0], m = mkMob(k, x, y, wild ? Math.max(0, W.lv - 4) : W.lv); m.wi = 1; if (!wild) m.feind = 1; M.mobs.push(m);
}
function mobAI(m, dt) {
  const I = MOBINFO[m.k], Z = Krieg.ziel(m, Netz.ziel(m)), dx = Z.x - m.x, dy = Z.y - m.y, d = Math.hypot(dx, dy) || 1; m.hurt -= dt; m.t -= dt; m.an = (m.an || 0) + dt; if (Gate.ai(m, dt, dx, dy, d, Z === P)) return; if (d > 330) return;
  if (m.hurt > 0) { /* Rueckstoss laeuft aus */ } else if (I.flee && d < 58) { m.vx = -dx / d * I.sp; m.vy = -dy / d * I.sp; m.t = .5; } else if (!I.flee && (d < 95 || m.angry && d < 170)) { m.vx = dx / d * I.sp; m.vy = dy / d * I.sp; } else if (m.t <= 0) { m.t = 1 + Math.random() * 2; const a = Math.random() * 6.283, s = Math.random() < .5 ? 0 : I.sp * .4; m.vx = Math.cos(a) * s; m.vy = Math.sin(a) * s; }
  if (m.vx) m.flip = m.vx < 0; const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt; if (!solid(nx >> 4, m.y >> 4)) m.x = nx; else m.t = 0; if (!solid(m.x >> 4, ny >> 4)) m.y = ny; else m.t = 0; if (I.dmg && d < 13 && Z === P) hurt(m);
}
let wT = 0, wPool = [], wTown = null;
function walkers(dt) {
  const T = town(), W = OM.w, sx = T.x * 16 + 8, sy = (T.y + 2) * 16 + 8, sk = (T.y + 2) * W + T.x; if (!townsOn(M.id).length || Math.hypot(P.x / 16 - T.x, P.y / 16 - T.y) > 46) { npcs = []; return; }
  if (wTown !== T || (wT -= dt) <= 0) { if (wTown !== T) npcs = []; wTown = T; wT = 1; const L = Gate.folkOf(T).filter(c => Familie.draussen(c) && !Bauzeit.baut(c)), idle = L.filter(c => !c.j), busy = L.filter(c => c.j); wPool = idle.concat(busy).slice(0, Math.ceil(Math.min(View.crowd(), idle.length + Math.ceil(busy.length * .35)) * (View.night() > .6 ? .3 : 1))); }
  const pool = wPool, want = pool.length; while (npcs.length < want) npcs.push({ x: sx, y: sy, k: sk, d: 0, w: Math.random() * 4, fr: 0 }); npcs.length = Math.min(npcs.length, want);
  npcs.forEach((n, i) => { n.c = pool[i]; if (n.w > 0) { n.w -= dt; n.mv = 0; return; } const X = n.in ? n.tx : (n.k % W) * 16 + 8, Y = (n.k / W | 0) * 16 + 9, d = Math.hypot(X - n.x, Y - n.y); if (d < 1) { if (n.in === 1) { n.in = 2; n.w = 4 + Math.random() * 8; return; } if (n.in) { n.in = 0; n.k = n.pk; n.pk = 0; return; } { const h = raumAt(n.k % W, (n.k / W | 0) - 1); if (h && n.pk && istTuer(h, n.k % W, (n.k / W | 0) - 1) && Math.random() < .35) { n.in = 1; n.pk = n.k; n.k -= W * 2; n.tx = tuerX(h); return; } } const o = [1, -1, W, -W].map(q => n.k + q).filter(k => pathTiles.has(k) && !solid(k % W, k / W | 0) && k !== n.pk), nk = o.length ? o[Math.random() * o.length | 0] : n.pk; if (!nk || !pathTiles.has(nk) || solid(nk % W, nk / W | 0)) { n.w = 1; n.pk = 0; if (!pathTiles.has(n.k)) { n.k = sk; n.x = sx; n.y = sy; } return; } n.pk = n.k; n.k = nk; if (Math.random() < .12) n.w = 1 + Math.random() * 4; } else { const vx = (X - n.x) / d, vy = (Y - n.y) / d; n.x += vx * 24 * dt; n.y += vy * 24 * dt; n.d = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1; n.fr += dt * 6; n.mv = 1; } });
}

/* ---------- Hauptschleife ---------- */
let lastT = 0, ecoT = 0, saveT = 0;
function loop(ms) {
  requestAnimationFrame(loop); const cap = Opt.get('fps'); if (cap && ms - lastT < 1000 / cap - 3) return;
  const dt = Math.min(.05, (ms - lastT) / 1000) || 0; lastT = ms;
  if (started) {
    Sound.tick(dt); if (scene) Films.step(dt * (D.spd > 1 ? 2 : 1)); if (Netz.an ? started && Netz.laeuft() : !scene && !UI.pause()) update(dt); if (!started) return;
    if ((ecoT += dt) > .25) { const L = Netz.leiter(); if (!Netz.an || Netz.laeuft()) { if (L) economy(ecoT * D.spd); Season.tick(ecoT); Gate.tick(ecoT); if (L) Wander.tick(ecoT); Tutor.tick(ecoT); Fund.tick(ecoT); if (Netz.an || !scene && !UI.talking()) checkQuest(); } ecoT = 0; UI.tick(); } if ((saveT += dt) > 10) { saveT = 0; save(); } View.render(ms / 1000, dt);
  }
}
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
