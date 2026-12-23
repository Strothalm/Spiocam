'use strict';
/* Spiellogik, Steuerung und Darstellung. */
const DEV = !!window.GAME_DEV, KEY = DEV ? 'funke.dev' : 'funke.save';
let G = null, M = null, EARTH = null;                 // Spielstand, aktuelle Karte, Oberflaeche
const P = { x: 0, y: 0, dir: 0, fr: 0, hp: 100, hurt: 0, swing: 0, path: null, target: null, auto: null, lag: 0, use: null };
const D = { spd: 1, free: false, god: false };        // Entwickler-Schalter
let build = null, scene = null, started = false, npcs = [], parts = [], texts = [], pathTiles = new Set(), mult = null;
const now = () => G.time;

/* ---------- Spielstand ---------- */
function newGame(name, town, hair) {
  return { v: 1, name, town, hair, seed: (Math.random() * 2e9) | 0, time: 0, age: 0, res: { nahrung: 30 }, seen: { holz: 1, stein: 1, nahrung: 1 }, b: [{ id: 1, t: 'zentrum', x: CX - 1, y: CY - 1, l: 1 }], nid: 2, cit: [], citT: 0,
    line: { sied: 0, natur: 0, berg: 0, hand: 0, wiss: 0, ener: -1, raum: -1 }, gear: { tool: 0, weapon: 0, armor: 0 }, tech: {}, ex: '0'.repeat(576), dest: {}, sats: 0, opened: {}, st: { rune: 0, chest: 0, kill: 0, depth: 0 }, q: 0, req: [], reqT: 60, won: false, px: 0, py: 0, last: Date.now(), mute: false };
}
function save() { if (!G || !started) return; if (M === EARTH) { G.px = P.x; G.py = P.y; } G.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { /* Speicher gesperrt: Spielcode bleibt als Sicherung */ } }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
function start(state) {
  G = state; EARTH = genEarth(G.seed); M = EARTH; started = true; npcs = [];
  P.x = G.px || EARTH.sx; P.y = G.py || EARTH.sy; P.hp = maxHp(); rebuild();
  const away = Math.min(8 * 3600, (Date.now() - G.last) / 1000);
  if (away > 120 && G.cit.length) { const before = { ...G.res }; for (let i = 0; i < 60; i++) economy(away / 60 * .5); const gain = Object.keys(RES).filter(r => (G.res[r] || 0) - (before[r] || 0) >= 1).map(r => [r, G.res[r] - (before[r] || 0)]); if (gain.length) UI.away(away, gain); }
  unstick(); save();
}

/* ---------- Wirtschaft ---------- */
const have = r => G.res[r] || 0;
function gain(r, n, quiet) { G.res[r] = have(r) + n; if (!G.seen[r]) { G.seen[r] = 1; if (!quiet) UI.toast('Neues Material: ' + RES[r].n, r); } }
function effSum(k) { let s = 0; for (const t of TECHS) if (G.tech[t.id] && t.eff && t.eff[k]) s += t.eff[k]; return s; }
const disc = c => { if (!mult.c) return c; const o = {}; for (const r in c) o[r] = r === 'wissen' ? c[r] : Math.max(1, Math.round(c[r] * (1 - mult.c))); return o; };
const can = c => D.free || Object.keys(c).every(r => have(r) >= c[r]);
function pay(c) { if (!can(c)) return false; if (!D.free) for (const r in c) G.res[r] -= c[r]; return true; }
const maxHp = () => 100 + (mult ? mult.h : 0);
function recalc() { let boost = effSum('p') + G.sats * .01; for (const b of G.b) if (BUILD[b.t].boost) boost += BUILD[b.t].boost * b.l; mult = { p: 1 + boost, g: 1 + effSum('g'), s: 1 + effSum('s'), h: effSum('h'), l: 1 + effSum('l'), w: 1 + effSum('w'), c: effSum('c') }; }
const best = t => G.b.reduce((m, b) => b.t === t ? Math.max(m, b.l) : m, 0);
const countB = t => G.b.filter(b => b.t === t).length;
const lineOf = t => G.line[BUILD[t].line];
const capB = t => lineOf(t) < BUILD[t].u ? 0 : BUILD[t].max(lineOf(t));
const capCit = () => G.b.reduce((n, b) => n + (b.t === 'haus' ? homeCap(b.l) : 0), 0);
const skill = c => Math.min(10, Math.floor(Math.sqrt(c.xp / 6)));
const workersOf = b => G.cit.filter(c => c.j === b.id);
const isProd = t => !!BUILD[t].pick;
const effOf = b => workersOf(b).reduce((s, c) => s + .7 + .06 * skill(c), 0) / slots(b.l);
const perMin = b => { const r = b.p; return prodPerMin(b.t, b.l, r) * effOf(b) * mult.p * (r === 'wissen' ? mult.w : 1) * (G.hungry ? .5 : 1); };
const eatPerMin = () => G.cit.length * .006 * rate(Math.max(0, G.age));
function pickList(b) {
  return BUILD[b.t].pick.filter(r => r === 'wissen' || (RECIPES[r] ? RES[r].e <= lineOf(b.t) && Object.keys(RECIPES[r]).every(k => G.seen[k]) : G.seen[r] && RES[r].e <= Math.max(1, lineOf(b.t))));
}
const reserve = r => amount(r, 1, G.age);   // so viel lassen Betriebe zum Bauen uebrig
function economy(dt) {
  const m = dt / 60, by = new Map(); for (const c of G.cit) if (c.j) by.set(c.j, (by.get(c.j) || 0) + 1);
  for (const b of G.b) {
    if (!isProd(b.t) || !by.get(b.id) || b.off) { b.idle = 0; continue; }
    if (!b.p) { b.p = pickList(b)[0]; if (!b.p) continue; }
    let n = perMin(b) * m; const rec = RECIPES[b.p];
    if (rec) { for (const k in rec) n = Math.min(n, Math.max(0, have(k) - reserve(k)) / rec[k]); for (const k in rec) G.res[k] = have(k) - n * rec[k]; b.idle = n < 1e-6 ? 1 : 0; }
    gain(b.p, n);
  }
  for (const d in G.dest) { const o = G.dest[d]; if (o.post) DEST[d].res.forEach((r, i) => gain(r, postProd(d, o.post, i) * mult.p * m)); }
  const food = eatPerMin() * m, hungry = have('nahrung') < food && G.cit.length > 3; G.res.nahrung = Math.max(0, have('nahrung') - food);
  if (hungry && !G.hungry) UI.toast('Deine Bürger haben Hunger! Sie arbeiten nur halb so schnell.', 'nahrung'); G.hungry = hungry;
  const learn = m * (1 + .1 * best('schule')); for (const c of G.cit) if (c.j) c.xp += learn;
  G.citT += dt; const cap = capCit();
  if (G.cit.length < cap && G.citT > 14 && !hungry && have('nahrung') > 3) { G.citT = 0; addCitizen(); } else if (G.cit.length >= cap) G.citT = 0;
  G.reqT -= dt; if (G.reqT <= 0 && G.req.length < 3 && G.cit.length > 1) { G.reqT = 240; addRequest(); }
}
function addCitizen() {
  const used = new Set(G.cit.map(c => c.n)), pool = NAMES.filter(n => !used.has(n)), n = pool.length ? pool[Math.random() * pool.length | 0] : NAMES[Math.random() * NAMES.length | 0] + ' ' + (G.nid % 90 + 2);
  const c = { id: G.nid++, n, h: Math.random() * 4 | 0, j: null, xp: 0 }; G.cit.push(c);
  if (G.autoJob) autoAssign(); UI.toast(c.n + ' zieht nach ' + G.town, 'people');
}
function assign(b, d) {
  if (d > 0) { if (workersOf(b).length >= slots(b.l)) return UI.toast('Alle Arbeitsplätze sind besetzt.'); const c = G.cit.filter(c => !c.j).sort((a, b) => b.xp - a.xp)[0]; if (!c) return UI.toast('Kein freier Bürger da. Baue mehr Wohnraum.', 'people'); c.j = b.id; }
  else { const c = workersOf(b).pop(); if (c) c.j = null; }
}
function autoAssign() {
  const list = G.b.filter(b => isProd(b.t)).map(b => ({ b, n: workersOf(b).length })); let free = G.cit.filter(c => !c.j);
  const food = x => x.b.p === 'nahrung' && x.n === 0 ? -1 : 0;
  while (free.length) { const t = list.filter(x => x.n < slots(x.b.l)).sort((a, b) => food(a) - food(b) || a.n / slots(a.b.l) - b.n / slots(b.b.l))[0]; if (!t) break; free.shift().j = t.b.id; t.n++; }
}
function addRequest() {
  const opts = Object.keys(RES).filter(r => G.seen[r] && r !== 'wissen' && RES[r].e <= G.age), c = G.cit[Math.random() * G.cit.length | 0]; if (!opts.length || !c) return;
  const r = opts[Math.random() * opts.length | 0], min = (1 + Math.random() * 2) * Math.sqrt(timeFactor(G.age)); let o = opts.filter(x => x !== r)[Math.random() * (opts.length - 1) | 0] || 'holz';
  G.req.push({ who: c.n, h: c.h, r, n: amount(r, min, G.age), g: { wissen: amount('wissen', min * .8, G.age), [o]: amount(o, min * 1.1, G.age) } });
  UI.toast(c.n + ' hat eine Bitte an dich', 'scroll');
}
function doRequest(i, drop) { const q = G.req[i]; if (!q) return; if (!drop) { if (!pay({ [q.r]: q.n })) return; for (const r in q.g) gain(r, q.g[r]); G.reqs = (G.reqs || 0) + 1; snd('good'); } G.req.splice(i, 1); }
function craft(r, n) { const rec = RECIPES[r]; if (!D.free) for (const k in rec) n = Math.min(n, Math.floor(have(k) / rec[k])); if (n < 1) return; if (!D.free) for (const k in rec) G.res[k] -= n * rec[k]; gain(r, n); snd('craft'); }
const tradeRate = () => .4 + .5 * (1 - Math.exp(-best('markt') / 14));
function trade(a, b, share) { const n = Math.floor(have(a) * share); if (n < 1 || a === b) return; G.res[a] -= n; gain(b, n * RES[b].r / RES[a].r * tradeRate()); snd('craft'); }

/* ---------- Fortschritt ---------- */
function lineVal(l) {
  const s = G.line[l]; if (s < 0) return null; let f = 0, n = 0;
  for (const t in BUILD) { const b = BUILD[t]; if (b.line !== l || t === 'zentrum' || b.maxL || b.u > s) continue; f += Math.max(0, Math.min(1, (best(t) - (s - b.u) * LV) / LV)); n++; }
  if (l === 'hand') { f += G.gear.tool > s ? 1 : 0; n++; }
  return s + (n ? f / n : 0);
}
function devVal() { const core = ['sied', 'natur', 'berg', 'hand', 'wiss'].map(lineVal), m = core.reduce((a, b) => a + b) / 5, e = lineVal('ener'), r = lineVal('raum'); return (core.reduce((a, b) => a + b) + (e == null ? Math.min(4.9, m) : e) + (r == null ? Math.min(6.9, m) : r)) / 7; }
const kNow = () => G.won ? 3 : Math.min(2.99, kOf(devVal()));
function lineReq(l) {   // offene Voraussetzungen fuer den naechsten Schritt
  const s = G.line[l], o = []; if (s >= 11) return o;
  if (s < 0) { for (const k in LINES[l].need) o.push([LINES[k].n + ': ' + LINES[k].st[LINES[l].need[k]], G.line[k] >= LINES[l].need[k]]); return o; }
  if (l === 'hand') o.push([GEAR.tool.names[s + 1] + ' besitzen', G.gear.tool > s]);
  else if (l === 'berg' && s === 0) o.push(['Faustkeil besitzen', G.gear.tool > 0]);
  else { const ok = Object.keys(BUILD).filter(t => BUILD[t].line === l && t !== 'zentrum' && BUILD[t].u <= s && !BUILD[t].maxL), w = t => (s - BUILD[t].u) * LV + 3, t = ok.find(t => best(t) >= w(t)) || ok[0]; o.push([buildName(t, w(t)) + ' auf Stufe ' + w(t) + (ok.length > 1 ? ' (oder ein anderes ' + LINES[l].n + '-Gebäude)' : ''), best(t) >= w(t)]); }
  return o;
}
function advance(l) {
  const s = G.line[l]; if (s >= 11 || !(D.free || lineReq(l).every(r => r[1])) || !pay(disc(lineCost(l, s)))) return;
  G.line[l] = s < 0 ? LINES[l].start : s + 1; window.WORKSHOP_STYLE = G.line.hand; snd('level'); UI.toast(LINES[l].n + ': ' + LINES[l].st[G.line[l]], LINES[l].i); refreshAge();
}
function refreshAge() {
  const a = Math.min(11, Math.floor(devVal() + 1e-6)); recalc();
  if (a > G.age) { G.age = a; G.b[0].l = a + 1; UI.era(a); snd('era'); rebuild(); }
}
function buyTech(t) { if (G.tech[t.id] || G.line.wiss < t.e || !pay(techCost(t))) return; G.tech[t.id] = 1; recalc(); P.hp = maxHp(); snd('level'); UI.toast('Erforscht: ' + t.n, 'wissen'); }
function buyGear(g) { const t = G.gear[g] + 1; if (t > 12 || t > G.line.hand + 1 || !best('werkstatt') || !pay(disc(gearCost(g, t)))) return; G.gear[g] = t; snd('level'); UI.toast(GEAR[g].names[t] + ' hergestellt', 'pick'); refreshAge(); }
function upgrade(b, n) { let k = 0; while (k < n && b.l < maxLevel(b.t, lineOf(b.t)) && pay(disc(levelCost(b.t, b.l + 1)))) { b.l++; k++; } if (k) { snd('build'); burst((b.x + BUILD[b.t].s / 2) * 16, (b.y + BUILD[b.t].s) * 16, '#f6edd2', 14); refreshAge(); } }

/* ---------- Quests ---------- */
function qProg(n) {
  if (n.res) return [Math.floor(have(n.res)), n.n];
  if (n.b) return [best(n.b), n.l]; if (n.gear) return [G.gear[n.gear], n.l]; if (n.cit) return [G.cit.length, n.cit]; if (n.work) return [G.cit.filter(c => c.j).length, n.work];
  if (n.line) return [Math.max(0, G.line[n.line]), n.l]; if (n.post) return [(G.dest[n.post] || {}).post || 0, n.l]; if (n.dest) return [(G.dest[n.dest] || {}).visited ? 1 : 0, 1]; if (n.sat) return [G.sats, n.sat]; if (n.final) return [G.won ? 1 : 0, 1];
  for (const k of ['rune', 'chest', 'depth', 'kill']) if (n[k]) return [G.st[k], n[k]];
  return [0, 1];
}
function checkQuest() {
  const q = STORY[G.q]; if (!q) return; const [a, b] = qProg(q.need); if (a < b) return;
  const e = Math.max(0, G.age), k = Math.sqrt(timeFactor(e)) * 1.6, rew = { wissen: amount('wissen', q.r * k, e) }; for (const [r, w] of Object.entries(MATS[e]).slice(0, 2)) rew[r] = amount(r, q.r * w * k, e);
  for (const r in rew) gain(r, rew[r], true); G.q++; snd('good'); UI.questDone(q, rew);
  if (STORY[G.q]) UI.story(STORY[G.q]);
}
const finalCost = () => matCost(11.8, 6, 'ende', 6);
function finale() { if (G.won || !STORY[G.q] || !STORY[G.q].end || !pay(finalCost())) return; G.won = true; scene = { k: 'end', t: 0 }; UI.close(); snd('era'); }

/* ---------- Karte, Kollision, Wege ---------- */
let occ = new Map();
function rebuild() {
  recalc(); window.WORKSHOP_STYLE = G.line.hand; occ = new Map(); pathTiles = new Set();
  for (const b of G.b) for (let y = 0; y < BUILD[b.t].s; y++) for (let x = 0; x < BUILD[b.t].s; x++) occ.set((b.y + y) * WORLD + b.x + x, b);
  for (const b of G.b.slice(1)) { let x = b.x + (BUILD[b.t].s >> 1), y = b.y + BUILD[b.t].s; const tx = CX, ty = CY + 2; const add = () => { const k = y * WORLD + x; if (EARTH.g[k] > 1) pathTiles.add(k); }; add(); while (y !== ty) { y += Math.sign(ty - y); add(); } while (x !== tx) { x += Math.sign(tx - x); add(); } }
  for (let x = CX - 3; x <= CX + 3; x++) for (let y = CY - 2; y <= CY + 3; y++) if (Math.abs(x - CX) + Math.abs(y - CY) < 6) pathTiles.add(y * WORLD + x);
}
const townR = () => 11 + G.age;
const nodeAt = (x, y) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return null; const n = M.o[y * M.w + x]; if (!n || n.dead > now()) return null; if (n.dead) { n.dead = 0; n.hp = NODES[n.k].hp; } return M === EARTH && (occ.has(y * M.w + x) || pathTiles.has(y * M.w + x)) ? null : n; };
function solid(x, y) {
  if (x < 0 || y < 0 || x >= M.w || y >= M.h) return true; const i = y * M.w + x, g = M.g[i]; if (g < 2 || g === 12) return true;
  if (nodeAt(x, y)) return true; if (M === EARTH) { const b = occ.get(i); if (b && b.t !== 'feld') return true; } return false;
}
const hits = (x, y) => solid((x - 4) >> 4, (y - 3) >> 4) || solid((x + 4) >> 4, (y - 3) >> 4) || solid((x - 4) >> 4, (y + 2) >> 4) || solid((x + 4) >> 4, (y + 2) >> 4);
function unstick() { if (!hits(P.x, P.y)) return; for (let r = 1; r < 30; r++) for (let a = 0; a < 24; a++) { const x = ((P.x + Math.cos(a / 24 * 6.283) * r * 16) >> 4) * 16 + 8, y = ((P.y + Math.sin(a / 24 * 6.283) * r * 16) >> 4) * 16 + 8; if (!hits(x, y)) { P.x = x; P.y = y; return; } } }
function findPath(goal, lim = 7000) {
  const sx = P.x >> 4, sy = P.y >> 4, s = sy * M.w + sx, prev = new Map([[s, -1]]), q = [s];
  for (let i = 0; i < q.length && i < lim; i++) {
    const c = q[i], cx = c % M.w, cy = c / M.w | 0;
    if (goal(cx, cy)) { const path = []; for (let k = c; k !== s; k = prev.get(k)) path.push(k); return path.reverse(); }
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = cx + dx, y = cy + dy, k = y * M.w + x; if (!prev.has(k) && !solid(x, y)) { prev.set(k, c); q.push(k); } }
  }
  return null;
}
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const toolOk = n => n.k !== 'block' && G.gear.tool >= nodeTier(n);
const nodeTier = n => NODES[n.k].wall ? M.tier : NODES[n.k].tier;
function goNode(x, y) { const path = findPath((a, b) => Math.abs(a - x) + Math.abs(b - y) === 1); if (path) { P.path = path; P.target = [x, y]; return true; } return false; }
function goAuto() {
  let hit = null; const path = findPath((a, b) => { for (const [dx, dy] of DIRS) { const n = nodeAt(a + dx, b + dy); if (n && n.res === P.auto && n.k !== 'block' && toolOk(n)) { hit = [a + dx, b + dy]; return true; } } return false; }, 16000);
  if (!path) { UI.toast('Hier gibt es nichts mehr davon.'); P.auto = null; return; } P.path = path; P.target = hit;
}
function enter(m, x, y) { M = m; P.x = x; P.y = y; stop(); parts = []; texts = []; unstick(); cam.x = P.x; cam.y = P.y; UI.place(); }
function stop() { P.hunt = null; P.path = null; P.target = null; P.auto = null; P.use = null; }
function goHome() { if (M !== EARTH) P.back = null; enter(EARTH, EARTH.sx, EARTH.sy); }
function nearFeature() { let b = null, bd = 22; for (const f of M.f) { if (f.t === 'chest' && (f.open || G.opened[f.id])) continue; const d = Math.hypot(f.x - P.x, f.y + (f.t === 'cave' ? 6 : 0) - P.y); if (d < bd) { bd = d; b = f; } } return b; }
function nearBuilding() { if (M !== EARTH) return null; for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) { const b = occ.get(((P.y >> 4) + dy) * WORLD + (P.x >> 4) + dx); if (b) return b; } return null; }
function useFeature(f) {
  stop(); snd('door');
  if (f.t === 'cave') { P.cave = f; toCave(1); }
  else if (f.t === 'down') { if (G.gear.tool < DEPTH[M.depth + 1].tier) return UI.toast('Das Gestein dort ist zu hart. Du brauchst: ' + GEAR.tool.names[DEPTH[M.depth + 1].tier], 'pick'); toCave(M.depth + 1); }
  else if (f.t === 'up') { if (M.depth > 1) toCave(M.depth - 1); else enter(EARTH, P.cave.x, P.cave.y + 10); }
  else if (f.t === 'chest') openChest(f);
  else goHome();
}
function toCave(d) { if (G.gear.tool < DEPTH[d].tier) return UI.toast('Du brauchst zuerst: ' + GEAR.tool.names[DEPTH[d].tier], 'pick'); G.st.depth = Math.max(G.st.depth, d); const m = genCave(G.seed + P.cave.id, d); m.theme = d - 1; enter(m, m.sx, m.sy); }
function openChest(f) {
  if (f.id) G.opened[f.id] = 1; f.open = true; G.st.chest++; const e = M === EARTH ? G.age : Math.min(11, M.lv), k = 1.2 + Math.random(), l = { wissen: amount('wissen', k * 1.5, e) };
  const pool = M.depth ? Object.keys(DEPTH[M.depth].ores) : DEST[M.kind] ? DEST[M.kind].res : Object.keys(MATS[e]).filter(r => G.seen[r]); for (let i = 0; i < 2 && pool.length; i++) { const r = pool[Math.random() * pool.length | 0]; l[r] = amount(r, k, e); }
  let i = 0; for (const r in l) { gain(r, l[r]); float(f.x, f.y - 10 - i++ * 9, '+' + fmt(l[r]), r); } snd('good'); burst(f.x, f.y - 6, '#ffd45c', 16);
}

/* ---------- Abbau und Kampf ---------- */
const hitGain = r => RES[r].r * Math.pow(GROWTH, G.gear.tool - 1) * mult.g * (G.gear.tool ? 1 : 1.1) * D.spd;
const frac = {}; const whole = (r, n) => { frac[r] = (frac[r] || 0) + n; const w = Math.floor(frac[r]); frac[r] -= w; return w; };
function strike() {
  if (P.swing > 0) return; const atk = 4 * Math.pow(1.5, G.gear.weapon);
  let mb = null, bd = 27; for (const m of M.mobs) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; mb = m; } }
  if (mb) { P.swing = .32; face(mb.x - P.x, mb.y - P.y); mb.hp -= atk * (D.god ? 50 : 1); mb.hurt = .15; const d = Math.hypot(mb.x - P.x, mb.y - P.y) || 1; mb.vx = (mb.x - P.x) / d * 130; mb.vy = (mb.y - P.y) / d * 130; mb.angry = 1; float(mb.x, mb.y - 12, fmt(Math.max(1, atk)), null, '#ffd45c'); snd('hit'); if (mb.hp <= 0) killMob(mb); return; }
  let t = P.target && nodeAt(...P.target) && Math.hypot(P.target[0] * 16 + 8 - P.x, P.target[1] * 16 + 8 - P.y) < 27 ? P.target : null;
  if (!t) { let b = 1e9; const px = P.x >> 4, py = P.y >> 4, fd = [[0, 1], [0, -1], [1, 0], [-1, 0]][P.dir]; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const n = nodeAt(px + x, py + y); if (!n || n.k === 'block') continue; const c = Math.hypot((px + x) * 16 + 8 - P.x, (py + y) * 16 + 8 - P.y) - (x * fd[0] + y * fd[1]) * 9 + (toolOk(n) ? 0 : 20); if (c < b) { b = c; t = [px + x, py + y]; } } }
  P.swing = .36; if (!t) { P.hitting = false; return; }
  const n = nodeAt(...t), I = NODES[n.k], X = t[0] * 16 + 8, Y = t[1] * 16 + 8; face(X - P.x, Y - P.y);
  if (!toolOk(n)) { if (!P.warn || now() - P.warn > 2) { P.warn = now(); UI.toast('Dafür brauchst du: ' + GEAR.tool.names[nodeTier(n)], 'pick'); } stop(); return; }
  n.shake = .15; n.hp -= n.k === 'fels' ? 1 + (G.gear.tool - M.tier) * .5 : 1; snd(n.k === 'baum' || n.k === 'busch' || n.k === 'schilf' ? 'chop' : 'mine');
  let g = whole(n.res, hitGain(n.res) * (n.res === 'wissen' ? 2 : n.k === 'fels' ? .6 : 1)); if (g) { gain(n.res, g); float(X, Y - 10, '+' + fmt(g), n.res); }
  if (I.extra) { g = whole(I.extra[0], hitGain(I.extra[0]) * I.extra[1] * 1.6); if (g) { gain(I.extra[0], g); float(X + 6, Y - 18, '+' + fmt(g), I.extra[0]); } }
  burst(X, Y, RES[n.res].c[0], 4);
  if (n.hp <= 0) { n.dead = I.wall ? 1e15 : now() + 70 + Math.random() * 50; if (n.k === 'rune') { G.st.rune++; n.dead = now() + 400; } burst(X, Y, RES[n.res].c[1], 9); if (P.target) { P.target = null; if (P.auto) goAuto(); } }
}
function killMob(m) {
  M.mobs.splice(M.mobs.indexOf(m), 1); G.st.kill++; burst(m.x, m.y, '#e8604c', 12); const e = Math.min(11, Math.max(M.lv, 0)), drop = (r, k, i) => { const n = Math.max(1, Math.round(hitGain(r) * k)); gain(r, n); float(m.x, m.y - 8 - i * 9, '+' + fmt(n), r); };
  if (M === EARTH) { drop('nahrung', m.k === 'hase' ? 3 : 6, 0); drop('fell', m.k === 'hase' ? 3 : 7, 1); } else { drop(M.res, 6, 0); if (Math.random() < .4) drop('wissen', 6, 1); }
}
function hurt(m) {
  if (P.hurt > 0 || D.god) return; const d = MOBINFO[m.k].dmg * 9 * Math.pow(1.28, m.lv) / Math.pow(1.28, G.gear.armor); P.hp -= d; P.hurt = .7; float(P.x, P.y - 18, '-' + Math.ceil(d), null, '#ff7d6b'); snd('ouch');
  if (P.hp <= 0) { P.hp = maxHp(); UI.toast('Du bist umgekippt. Deine Leute haben dich nach Hause getragen.', 'home'); goHome(); }
}
function face(dx, dy) { P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 3) : dy > 0 ? 0 : 1; }
const burst = (x, y, c, n) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 90, t: .3 + Math.random() * .4, c }); };
const float = (x, y, s, r, c) => { texts.push({ x, y, s, r, c, t: 1 }); if (texts.length > 40) texts.shift(); };

/* ---------- Bauen ---------- */
function startBuild(t, move) {
  if (M !== EARTH) goHome(); if (!move && (countB(t) >= capB(t) || !can(disc(levelCost(t, 1))))) return; stop();
  build = { t, move, x: 0, y: 0 }; const s = BUILD[t].s; let bd = 1e9;
  for (let y = CY - 22; y < CY + 22; y++) for (let x = CX - 22; x < CX + 22; x++) { const d = Math.hypot(x + s / 2 - CX - .5, (y + s / 2 - CY - .5) * 1.1); if (d < bd && canPlace(t, x, y, move)) { let gap = true; for (let a = -1; a <= s && gap; a++) for (let b = -1; b <= s && gap; b++) if (occ.has((y + b) * WORLD + x + a)) gap = false; if (gap) { bd = d; build.x = x; build.y = y; } } }
  if (bd > 1e8) { build.x = CX + 3; build.y = CY + 4; } UI.close(); UI.buildBar();
}
function canPlace(t, x, y, move) { const s = BUILD[t].s, r = townR(); for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const X = x + a, Y = y + b, o = occ.get(Y * WORLD + X); if ((o && o !== move) || EARTH.g[Y * WORLD + X] < 2 || Math.hypot(X - CX, Y - CY) > r) return false; if (Y > CY && Y < CY + 4 && Math.abs(X - CX) < 2) return false; } return true; }
function confirmBuild() {
  const { t, x, y, move } = build; if (!canPlace(t, x, y, move)) return UI.toast('Hier ist kein Platz.');
  if (move) { move.x = x; move.y = y; } else { if (countB(t) >= capB(t) || !pay(disc(levelCost(t, 1)))) return; const b = { id: G.nid++, t, x, y, l: 1 }; G.b.push(b); if (isProd(t)) { b.p = pickList(b)[0]; if (G.autoJob) autoAssign(); } }
  build = null; rebuild(); refreshAge(); unstick(); burst((x + BUILD[t].s / 2) * 16, (y + BUILD[t].s) * 16, '#d9c39a', 24); snd('build'); UI.buildBar(); save();
}
function demolish(b) { if (b.t === 'zentrum') return; for (const c of G.cit) if (c.j === b.id) c.j = null; G.b.splice(G.b.indexOf(b), 1); const c = levelCost(b.t, b.l); for (const r in c) gain(r, Math.floor(c[r] / 2)); rebuild(); while (G.cit.length > Math.max(capCit(), 0)) { const i = G.cit.findIndex(c => !c.j); G.cit.splice(i < 0 ? 0 : i, 1); } }

/* ---------- Raumfahrt ---------- */
const D_ = d => G.dest[d] || (G.dest[d] = { parts: 0, visited: 0, post: 0 });
const destOpen = d => best(DEST[d].via) >= DEST[d].pl;
function buyPart(d) { const o = D_(d); if (!destOpen(d) || o.parts >= 3 || !pay(disc(partCost(d, o.parts)))) return; o.parts++; snd('build'); }
function launch(d) {
  if (d === 'sat') { if (best('rampe') < 1 || G.sats >= best('rampe') * 2 || !pay(disc(satCost(G.sats)))) return; UI.close(); scene = { k: 'launch', t: 0, d }; return; }
  if (!destOpen(d) || (DEST[d].via === 'rampe' && D_(d).parts < 3) || !pay(fuelCost(d))) return; UI.close(); scene = { k: DEST[d].via === 'tor' ? 'warp' : 'launch', t: 0, d };
}
function endScene() {
  const s = scene; scene = null; if (s.k === 'end') { checkQuest(); UI.ending(); return; }
  if (s.d === 'sat') { G.sats++; recalc(); UI.toast('Satellit ' + G.sats + ' ist im Orbit: +1 % Produktion', 'rocket'); return; }
  D_(s.d).visited = 1; const m = genPlanet(G.seed, s.d); enter(m, m.sx, m.sy);
}
function buyPost(d) { const o = D_(d), mx = (11 - DEST[d].e + 1) * LV; if (!o.visited || o.post >= mx || !pay(disc(postCost(d, o.post + 1)))) return; o.post++; snd('build'); }

/* ---------- Klang ---------- */
let AC = null;
function snd(k) {
  if (!G || G.mute) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
  const n = { chop: [[180, .05, 'triangle']], mine: [[320, .04, 'square']], hit: [[140, .07, 'sawtooth']], ouch: [[110, .15, 'sawtooth']], door: [[200, .08, 'triangle'], [150, .1, 'triangle']], craft: [[500, .05, 'square'], [650, .06, 'square']], build: [[220, .06, 'square'], [330, .06, 'square'], [440, .1, 'square']], good: [[523, .08, 'square'], [659, .08, 'square'], [784, .14, 'square']], level: [[392, .07, 'square'], [523, .07, 'square'], [659, .12, 'square']], era: [[392, .14, 'square'], [523, .14, 'square'], [659, .14, 'square'], [784, .3, 'square']] }[k];
  let t = AC.currentTime; for (const [f, d, w] of n) { const o = AC.createOscillator(), g = AC.createGain(); o.type = w; o.frequency.value = f * (.96 + Math.random() * .08); g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); t += d * .9; }
}

/* ---------- Eingabe ---------- */
const keys = {}, cv = document.getElementById('game'), cx = cv.getContext('2d'); let joy = null, act = false, SC = 3, VW = 0, VH = 0;
const cam = { x: 0, y: 0 };
function resize() { const w = innerWidth, h = innerHeight; SC = Math.max(2, Math.round(Math.min(w / 190, h / 170))); if (Math.min(w, h) < 520) SC = 2; VW = Math.ceil(w / SC); VH = Math.ceil(h / SC); cv.width = VW; cv.height = VH; cv.style.width = VW * SC + 'px'; cv.style.height = VH * SC + 'px'; cx.imageSmoothingEnabled = false; }
addEventListener('resize', resize);
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
const blocked = () => !started || scene || UI.modal();
addEventListener('keydown', e => {
  if (typing(e) || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase();
  if (k === 'escape') { if (build) { build = null; UI.buildBar(); } else UI.close(); return; }
  if (!started) return; if (scene && (k === ' ' || k === 'enter')) { scene.t = 99; e.preventDefault(); return; }
  if (UI.talking() && (k === ' ' || k === 'enter')) { e.preventDefault(); if (!e.repeat) UI.nextLine(); return; }
  if (UI.modal()) return; if (/^arrow| $/.test(k) || k === ' ') e.preventDefault();
  if (build) { const d = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]; if (d) { build.x += d[0]; build.y += d[1]; } if ((k === 'enter' || k === ' ') && !e.repeat) confirmBuild(); return; }
  if (!e.repeat && (k === 'e' || k === 'enter')) return interact(); if (!e.repeat && k === ' ') pressAct(true);
  const m = { b: 'bauen', f: 'fort', c: 'leute', m: 'karte', q: 'story' }[k]; if (m && !e.repeat) UI.open(m); keys[k] = true;
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === ' ') act = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; act = false; joy = null; });
function interact() { const f = nearFeature(); if (f) return useFeature(f); const b = nearBuilding(); if (b) UI.open('geb', b); }
function pressAct(v) { if (v && !blocked()) { const f = nearFeature(); if (f && !(M.mobs.some(m => Math.hypot(m.x - P.x, m.y - P.y) < 27))) { useFeature(f); return; } } act = v; }
const world = e => [(e.clientX / SC) + cam.x - VW / 2, (e.clientY / SC) + cam.y - VH / 2];
cv.addEventListener('pointerdown', e => { if (scene) { if (scene.t > 1) scene.t = 99; return; } if (blocked()) return; joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
cv.addEventListener('pointermove', e => { if (!joy || joy.id !== e.pointerId) return; const dx = e.clientX - joy.x, dy = e.clientY - joy.y, l = Math.hypot(dx, dy); if (l > 14) joy.on = true; if (joy.on) { joy.dx = dx / Math.max(l, 1) * Math.min(1, l / 45); joy.dy = dy / Math.max(l, 1) * Math.min(1, l / 45); } });
const up = e => { if (!joy || joy.id !== e.pointerId) return; const j = joy; joy = null; if (!j.on && !blocked() && e.type === 'pointerup') tap(...world(e)); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function tap(x, y) {
  const tx = x >> 4, ty = y >> 4;
  if (build) { const s = BUILD[build.t].s; build.x = Math.round(x / 16 - s / 2); build.y = Math.round(y / 16 - s / 2); return; }
  stop();
  for (const m of M.mobs) if (Math.hypot(m.x - x, m.y - 6 - y) < 16) { P.hunt = m; P.huntT = 0; return; }
  for (const f of M.f) if (Math.abs(f.x - x) < 16 && y < f.y + 6 && y > f.y - 28) { if (nearFeature() === f) return useFeature(f); const gx = f.x >> 4, gy = (f.y >> 4), p = findPath((a, b) => Math.hypot(a * 16 + 8 - f.x, b * 16 + 8 - f.y - (f.t === 'cave' ? 6 : 0)) < 18); if (p) { P.path = p; P.use = f; } return; }
  if (M === EARTH) { const b = occ.get(ty * WORLD + tx) || (occ.get((ty + 1) * WORLD + tx)); if (b) return UI.open('geb', b); }
  let n = nodeAt(tx, ty), nx = tx, ny = ty; if ((!n || n.k === 'block') && !NODES.fels[M.kind]) { const m = nodeAt(tx, ty + 1); if (m && m.k !== 'block' && !NODES[m.k].wall) { n = m; ny = ty + 1; } }
  if (n && n.k !== 'block') { if (!toolOk(n)) return UI.toast(NODES[n.k].n + ' braucht: ' + GEAR.tool.names[nodeTier(n)], 'pick'); if (goNode(nx, ny)) { if (G.tech.auto && n.k !== 'fels') P.auto = n.res; return; } }
  const p = findPath((a, b) => a === tx && b === ty); if (p) P.path = p;
}

/* ---------- Simulation ---------- */
function update(dt) {
  G.time += dt; P.swing -= dt * (D.spd > 1 ? 3 : 1); P.hurt -= dt; let vx = 0, vy = 0;
  if (keys.w || keys.arrowup) vy--; if (keys.s || keys.arrowdown) vy++; if (keys.a || keys.arrowleft) vx--; if (keys.d || keys.arrowright) vx++;
  if (joy && joy.on) { vx = joy.dx; vy = joy.dy; }
  const manual = vx || vy; if (manual) stop(); const sp = 74 * mult.s * (D.spd > 1 ? 2 : 1);
  if (P.hunt) chase(dt);
  if (P.path && P.path.length) { const k = P.path[0], X = (k % M.w) * 16 + 8, Y = (k / M.w | 0) * 16 + 9, d = Math.hypot(X - P.x, Y - P.y); if (d < Math.max(1.5, sp * dt)) { P.x = X; P.y = Y; P.path.shift(); P.lag = 0; } else { vx = (X - P.x) / d; vy = (Y - P.y) / d; P.lag += dt; if (P.lag > 1.5) { P.lag = 0; const a = P.auto; stop(); P.auto = a; if (a) goAuto(); } } }
  else if (P.path) { P.path = null; if (P.use) { const f = P.use; P.use = null; if (nearFeature() === f) useFeature(f); } }
  const l = Math.hypot(vx, vy); if (l > 1) { vx /= l; vy /= l; }
  if (l) { face(vx, vy); const nx = P.x + vx * sp * dt, ny = P.y + vy * sp * dt; if (!hits(nx, P.y)) P.x = nx; else if (manual && Math.abs(vx) > .5 && !vy) slide('y', nx, dt * sp); if (!hits(P.x, ny)) P.y = ny; else if (manual && Math.abs(vy) > .5 && !vx) slide('x', ny, dt * sp); P.fr += dt * 9; } else P.fr = 0;
  P.moving = !!l; if (!l && P.target && !P.path) { if (nodeAt(...P.target)) strike(); else { P.target = null; if (P.auto) goAuto(); } }
  if (act) strike(); if (P.hurt < -4) P.hp = Math.min(maxHp(), P.hp + dt * maxHp() * .05);
  if (M === EARTH) { const i = (P.y >> 7) * 24 + (P.x >> 7); for (const d of [0, 1, -1, 24, -24, 25, 23, -25, -23]) { const j = i + d; if (j >= 0 && j < 576 && G.ex[j] === '0') G.ex = G.ex.slice(0, j) + '1' + G.ex.slice(j + 1); } animals(); }
  for (const m of [...M.mobs]) mobAI(m, dt);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0); for (const t of texts) { t.y -= 16 * dt; t.t -= dt * 1.1; } texts = texts.filter(t => t.t > 0);
  if (M === EARTH) walkers(dt);
  if (build) { const s = BUILD[build.t].s; cam.x += ((build.x + s / 2) * 16 - cam.x) * Math.min(1, dt * 5); cam.y += ((build.y + s / 2) * 16 - cam.y) * Math.min(1, dt * 5); } else { cam.x += (P.x - cam.x) * Math.min(1, dt * 9); cam.y += (P.y - 6 - cam.y) * Math.min(1, dt * 9); }
}
// Verfolgt ein angetipptes Tier oder Wesen; mit "Routine" danach gleich das naechste derselben Art
function chase(dt) {
  if (!M.mobs.includes(P.hunt)) { const k = P.hunt.k, wild = MOBINFO[k].flee; P.hunt = G.tech.auto ? M.mobs.filter(m => (wild ? MOBINFO[m.k].flee : m.k === k) && Math.hypot(m.x - P.x, m.y - P.y) < 260).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0] || null : null; P.path = null; P.huntT = 0; if (!P.hunt) return; }
  const m = P.hunt; if (Math.hypot(m.x - P.x, m.y - P.y) < 26) { P.path = null; strike(); return; }
  if ((P.huntT -= dt) <= 0) { P.huntT = .35; const tx = m.x >> 4, ty = m.y >> 4; P.path = findPath((a, b) => Math.abs(a - tx) + Math.abs(b - ty) <= 1, 2500); if (P.path && !P.path.length) P.path = [ty * M.w + tx]; if (!P.path) { P.miss = (P.miss || 0) + 1; if (P.miss > 5) { P.miss = 0; P.hunt = null; } } else P.miss = 0; }
}
function slide(ax, v, st) { for (const d of [st, -st]) { const o = 9 * Math.sign(d); if (ax === 'y' ? !hits(v, P.y + o) && !hits(P.x, P.y + d) : !hits(P.x + o, v) && !hits(P.x + d, P.y)) { P[ax] += d; return; } } }
let spawnT = 0;
function animals() {
  if ((spawnT += 1) % 50) return; M.mobs = M.mobs.filter(m => { const d = Math.hypot(m.x - P.x, m.y - P.y); return d < 420 && !(m.an > 45 && d > 110); }); if (M.mobs.length > 8) return;
  const a = Math.random() * 6.283, r = 190 + Math.random() * 120, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r, tx = x >> 4, ty = y >> 4; if (solid(tx, ty) || Math.hypot(tx - CX, ty - CY) < 10) return; const g = M.g[ty * WORLD + tx];
  M.mobs.push(mkMob(g === 6 ? 'wolf' : g === 4 && Math.random() < .55 ? 'hirsch' : Math.random() < .3 ? 'hirsch' : 'hase', x, y, g === 6 ? 1 : 0));
}
function mobAI(m, dt) {
  const I = MOBINFO[m.k], dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy) || 1; m.hurt -= dt; m.t -= dt; m.an = (m.an || 0) + dt; if (d > 330) return;
  if (m.hurt > 0) { /* Rueckstoss laeuft aus */ } else if (I.flee && d < 58) { m.vx = -dx / d * I.sp; m.vy = -dy / d * I.sp; m.t = .5; } else if (!I.flee && (d < 95 || m.angry && d < 170)) { m.vx = dx / d * I.sp; m.vy = dy / d * I.sp; } else if (m.t <= 0) { m.t = 1 + Math.random() * 2; const a = Math.random() * 6.283, s = Math.random() < .5 ? 0 : I.sp * .4; m.vx = Math.cos(a) * s; m.vy = Math.sin(a) * s; }
  if (m.vx) m.flip = m.vx < 0; const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt; if (!solid(nx >> 4, m.y >> 4)) m.x = nx; else m.t = 0; if (!solid(m.x >> 4, ny >> 4)) m.y = ny; else m.t = 0; if (I.dmg && d < 13) hurt(m);
}
function walkers(dt) {
  const want = Math.min(30, G.cit.length); while (npcs.length < want) npcs.push({ x: CX * 16 + 8, y: (CY + 2) * 16 + 8, k: (CY + 2) * WORLD + CX, d: 0, w: Math.random() * 4, fr: 0 }); npcs.length = Math.min(npcs.length, want);
  npcs.forEach((n, i) => { n.c = G.cit[i]; if (n.w > 0) { n.w -= dt; n.mv = 0; return; } const X = (n.k % WORLD) * 16 + 8, Y = (n.k / WORLD | 0) * 16 + 9, d = Math.hypot(X - n.x, Y - n.y); if (d < 1) { const o = [1, -1, WORLD, -WORLD].map(q => n.k + q).filter(k => pathTiles.has(k) && !(occ.get(k)) && k !== n.pk), nk = o.length ? o[Math.random() * o.length | 0] : n.pk; if (!nk || !pathTiles.has(nk) || occ.get(nk)) { n.w = 1; n.pk = 0; if (!pathTiles.has(n.k) || occ.get(n.k)) { n.k = (CY + 2) * WORLD + CX; n.x = CX * 16 + 8; n.y = (CY + 2) * 16 + 8; } return; } n.pk = n.k; n.k = nk; if (Math.random() < .12) n.w = 1 + Math.random() * 4; } else { const vx = (X - n.x) / d, vy = (Y - n.y) / d; n.x += vx * 24 * dt; n.y += vy * 24 * dt; n.d = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1; n.fr += dt * 6; n.mv = 1; } });
}

/* ---------- Darstellung ---------- */
const dark = document.createElement('canvas'), dx2 = dark.getContext('2d');
function chunk(cxn, cyn) { const k = cyn * 64 + cxn; let c = M.chunks.get(k); if (!c) { c = Sprites.mk(256, 256, (p, x) => { for (let y = 0; y < 16; y++) for (let a = 0; a < 16; a++) { const X = cxn * 16 + a, Y = cyn * 16 + y; if (X < M.w && Y < M.h) Sprites.groundTile(x, M, X, Y, a * 16, y * 16); else p('#0b0c14', a * 16, y * 16, 16, 16); } }); M.chunks.set(k, c); } return c; }
function text(s, x, y, c) { cx.font = '8px Silkscreen,monospace'; cx.textAlign = 'center'; cx.fillStyle = '#15110e'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.fillText(s, x + a, y + b); cx.fillStyle = c; cx.fillText(s, x, y); }
function render(t) {
  if (scene) return renderScene();
  const ox = Math.round(cam.x - VW / 2), oy = Math.round(cam.y - VH / 2); cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = M === EARTH ? '#235a7d' : '#0b0c14'; cx.fillRect(0, 0, VW, VH); cx.translate(-ox, -oy);
  const x0 = Math.max(0, ox >> 4), y0 = Math.max(0, oy >> 4), x1 = Math.min(M.w - 1, (ox + VW) >> 4), y1 = Math.min(M.h - 1, (oy + VH + 24) >> 4);
  for (let b = y0 >> 4; b <= y1 >> 4; b++) for (let a = x0 >> 4; a <= x1 >> 4; a++) cx.drawImage(chunk(a, b), a * 256, b * 256);
  const list = [], add = (y, f) => list.push([y, f]);
  if (M === EARTH) {
    const pc = G.age < 3 ? ['#b08e5c', '#c2a06c'] : G.age < 5 ? ['#a7a18c', '#bab49f'] : G.age < 8 ? ['#72777a', '#83898c'] : ['#cfdad8', '#e4ecea'];
    for (const k of pathTiles) { const x = k % WORLD, y = k / WORLD | 0; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const X = x * 16, Y = y * 16; cx.fillStyle = pc[0]; const l = pathTiles.has(k - 1), r = pathTiles.has(k + 1), u = pathTiles.has(k - WORLD), d = pathTiles.has(k + WORLD); cx.fillRect(X + (l ? 0 : 2), Y + (u ? 0 : 2), 16 - (l ? 0 : 2) - (r ? 0 : 2), 16 - (u ? 0 : 2) - (d ? 0 : 2)); cx.fillStyle = pc[1]; cx.fillRect(X + 4 + (x * 7 + y * 3) % 6, Y + 5, 3, 1); cx.fillRect(X + 3 + (x + y * 5) % 8, Y + 11, 3, 1); }
    for (let i = 0; i < 26; i++) { const x = x0 + (i * 37 + (t * .5 | 0) * 13) % (x1 - x0 + 1), y = y0 + (i * 53 + (t * .5 | 0) * 7) % (y1 - y0 + 1); if (M.g[y * WORLD + x] < 2) { cx.fillStyle = 'rgba(220,245,250,.55)'; cx.fillRect(x * 16 + 4, y * 16 + 7, 5, 1); } }
    for (const b of G.b) { const s = BUILD[b.t].s; if (b.x > x1 + 1 || b.x + s < x0 || b.y - 2 > y1 || b.y + s < y0 || (build && build.move === b)) continue; const im = Sprites.building(b.t, b.l), Y = (b.y + s) * 16; add(b.t === 'feld' || b.t === 'rampe' ? b.y * 16 : Y - 3, () => { cx.drawImage(im, b.x * 16, Y - im.height); extra(b, Y, t, im); }); }
    for (const n of npcs) if (n.c) add(n.y, () => cx.drawImage(Sprites.person(G.age, n.d, n.mv ? n.fr % 4 | 0 : 0, n.c.h), Math.round(n.x - 7), Math.round(n.y - 16)));
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const n = M.o[y * M.w + x]; if (!n || (n.k === 'block' && !n.wall) || !nodeAt(x, y)) continue; const sh = n.shake > 0 ? (n.shake -= .016, Math.random() * 2 - 1 | 0) : 0;
    if (n.wall || NODES[n.k].wall) { const b = M.o[(y + 1) * M.w + x], im = Sprites.wall(M.theme % 8, n.k === 'erz' ? n.res : null, (x * 7 + y * 13) % 4, !(b && b.dead <= now() && (b.wall || NODES[b.k]?.wall))); add(y * 16 + 8, () => cx.drawImage(im, x * 16 + sh, y * 16)); }
    else { const im = Sprites.node(n.k === 'baum' ? 'baum' + (n.v || 0) : n.k); add(y * 16 + 14, () => cx.drawImage(im, x * 16 + 8 - (im.width >> 1) + sh, y * 16 + 16 - im.height)); }
  }
  for (const f of M.f) { const open = f.open || G.opened[f.id], im = Sprites.feature(f.t === 'chest' && open ? 'chestopen' : f.t); add(f.t === 'down' || f.t === 'up' ? f.y - 14 : f.y - 2, () => cx.drawImage(im, f.x - (im.width >> 1), f.y - im.height)); }
  for (const m of M.mobs) { const im = Sprites.mob(m.k, m.an * 6 % 2 | 0, m.flip); add(m.y, () => { cx.drawImage(im, Math.round(m.x - im.width / 2), Math.round(m.y - im.height + 3 - (MOBINFO[m.k].fly ? 5 + Math.sin(m.an * 6) * 2 : 0))); if (m.hp < m.max) { cx.fillStyle = '#15110e'; cx.fillRect(m.x - 9, m.y - im.height - 4, 18, 3); cx.fillStyle = '#e8604c'; cx.fillRect(m.x - 8, m.y - im.height - 3, 16 * Math.max(0, m.hp / m.max), 1); } }); }
  add(P.y, () => { if (P.hurt > 0 && (P.hurt * 14 | 0) % 2) return; const x = Math.round(P.x), y = Math.round(P.y); cx.fillStyle = 'rgba(20,16,12,.3)'; cx.fillRect(x - 5, y - 1, 10, 3); cx.drawImage(Sprites.person(G.age, P.dir, P.moving ? P.fr % 4 | 0 : 0, G.hair, !!DEST[M.kind]), x - 7, y - 17); if (P.swing > .12) tool(x, y); });
  list.sort((a, b) => a[0] - b[0]); for (const e of list) e[1]();
  if (P.target) { cx.strokeStyle = '#f6edd2'; cx.strokeRect(P.target[0] * 16 + .5, P.target[1] * 16 + .5, 15, 15); }
  for (const p of parts) { cx.fillStyle = p.c; cx.fillRect(p.x | 0, p.y | 0, 2, 2); }
  lighting(ox, oy, t);
  if (build) { const s = BUILD[build.t].s, ok = canPlace(build.t, build.x, build.y, build.move), im = Sprites.building(build.t, build.move ? build.move.l : 1); cx.fillStyle = ok ? 'rgba(120,220,110,.45)' : 'rgba(232,80,70,.5)'; cx.fillRect(build.x * 16, build.y * 16, s * 16, s * 16); cx.globalAlpha = .85; cx.drawImage(im, build.x * 16, (build.y + s) * 16 - im.height); cx.globalAlpha = 1; cx.strokeStyle = 'rgba(246,237,210,.6)'; cx.setLineDash([4, 4]); cx.beginPath(); cx.arc(CX * 16 + 8, CY * 16 + 8, townR() * 16 + 8, 0, 7); cx.stroke(); cx.setLineDash([]); }
  for (const s of texts) { cx.globalAlpha = Math.min(1, s.t * 2); text(s.s, s.x + (s.r ? 6 : 0), s.y, s.c || '#f6edd2'); if (s.r) cx.drawImage(Sprites.icon(s.r), Math.round(s.x - 14), Math.round(s.y - 9)); cx.globalAlpha = 1; }
  if (joy && joy.on) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = .4; cx.strokeStyle = '#f6edd2'; cx.beginPath(); cx.arc(joy.x / SC, joy.y / SC, 45 / SC, 0, 7); cx.stroke(); cx.fillStyle = '#f6edd2'; cx.beginPath(); cx.arc(joy.x / SC + joy.dx * 45 / SC, joy.y / SC + joy.dy * 45 / SC, 16 / SC, 0, 7); cx.fill(); cx.globalAlpha = 1; }
}
function tool(x, y) { const a = [[7, -4], [-9, -12], [9, -8], [-11, -8]][P.dir], k = P.swing > .24 ? -4 : 2, c = ['#8a5a33', '#8d9490', '#8d9490', '#c08a34', '#b9c0bf', '#d9e6ec', '#e8853d', '#6db6f2', '#ffffff', '#ff8a3d', '#e64a8b', '#8fd0ea', '#ffd45c'][G.gear.tool]; cx.fillStyle = '#5b3820'; cx.fillRect(x + a[0], y + a[1] + k, 2, 7); cx.fillStyle = c; cx.fillRect(x + a[0] - 2, y + a[1] + k - 2, 6, 3); }
function extra(b, Y, t, im) {
  const X = b.x * 16, st = buildStyle(b.t, b.l), busy = !isProd(b.t) || (G.cit.some(c => c.j === b.id) && !b.off && !b.idle);
  if (b.t === 'zentrum' && st === 0) { cx.fillStyle = ['#ffd45c', '#e8853d', '#fff3b0'][t * 9 % 3 | 0]; cx.fillRect(X + 20 + (t * 7 % 6 | 0), Y - 34 + (t * 11 % 4 | 0), 3, 3); }
  if (busy && (b.t === 'schmelze' || b.t === 'kraftwerk' || b.t === 'chemie' || (st === 5 && b.t !== 'feld'))) for (let i = 0; i < 4; i++) { const q = (t * .4 + i / 4 + b.id * .13) % 1; cx.fillStyle = `rgba(${b.t === 'kraftwerk' && st > 5 ? '240,245,245' : '120,116,112'},${.5 * (1 - q)})`; const r = 2 + q * 4 | 0; cx.fillRect(X + 22 + Math.sin(q * 5 + i) * 3 - r / 2 | 0, Y - 44 - q * 20 | 0, r, r); }
  if (b.t === 'rampe' && Object.values(G.dest).some(d => d.parts)) { const r = Sprites.feature('rocket'); cx.drawImage(r, X + 16, Y - 14 - r.height); }
  if (b.t === 'tor' || b.t === 'fusion') { cx.fillStyle = `rgba(200,255,250,${.15 + .12 * Math.sin(t * 4)})`; cx.beginPath(); cx.arc(X + BUILD[b.t].s * 8, Y - 26, BUILD[b.t].s * 5, 0, 7); cx.fill(); }
  if (isProd(b.t) && !busy) { const yy = Y - im.height - 4 + (t * 2 % 2 | 0); cx.fillStyle = '#15110e'; cx.fillRect(X + 11, yy - 1, 10, 9); cx.fillStyle = b.off ? '#9aa39f' : '#f4d35e'; cx.fillRect(X + 12, yy, 8, 7); cx.fillStyle = '#15110e'; cx.fillRect(X + 15, yy + 1, 2, 3); cx.fillRect(X + 15, yy + 5, 2, 1); }
}
const dayDark = () => { const p = (G.time / 480) % 1; return Math.max(0, Math.min(.5, (Math.abs(p - .5) < .5 ? Math.cos((p - .75) * 6.283) : 0) * .75)); };
function lighting(ox, oy, t) {
  const a = M === EARTH ? dayDark() : M.dark; if (!a || a < .02) return; if (dark.width !== VW || dark.height !== VH) { dark.width = VW; dark.height = VH; }
  dx2.globalCompositeOperation = 'source-over'; dx2.clearRect(0, 0, VW, VH); dx2.fillStyle = M === EARTH ? `rgba(16,22,58,${a})` : `rgba(10,8,18,${a})`; dx2.fillRect(0, 0, VW, VH); dx2.globalCompositeOperation = 'destination-out';
  const L = Sprites.light, put = (x, y, r) => { if (x + r > ox && y + r > oy && x - r < ox + VW && y - r < oy + VH) dx2.drawImage(L, x - ox - r, y - oy - r, r * 2, r * 2); };
  put(P.x, P.y - 8, (M === EARTH ? 58 : 84) * mult.l * (1 + Math.sin(t * 7) * .015)); if (M === EARTH) for (const b of G.b) if (b.t !== 'feld') put((b.x + BUILD[b.t].s / 2) * 16, (b.y + BUILD[b.t].s) * 16 - 12, b.t === 'zentrum' ? 86 : 38);
  for (const f of M.f) if (f.t !== 'cave' && !f.open) put(f.x, f.y - 8, f.t === 'chest' ? 20 : 46);
  if (M !== EARTH || a > .1) { const x0 = ox >> 4, y0 = oy >> 4; for (let y = Math.max(0, y0); y < Math.min(M.h, y0 + (VH >> 4) + 2); y++) for (let x = Math.max(0, x0); x < Math.min(M.w, x0 + (VW >> 4) + 2); x++) { const n = M.o[y * M.w + x]; if (n && n.dead <= now() && (n.k === 'rune' || n.res === 'uran' || n.res === 'exo')) put(x * 16 + 8, y * 16 + 8, 26); } }
  cx.drawImage(dark, ox, oy);
}

/* ---------- Zwischenszenen ---------- */
const mix = (a, b, f) => { f = Math.max(0, Math.min(1, f)); const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f))})`; };
function stars(a, off = 0) { for (let i = 0; i < 130; i++) { const x = Sprites.hash(i, 1) * VW | 0, y = (Sprites.hash(i, 2) * VH + off * (1 + Sprites.hash(i, 3))) % VH | 0; cx.fillStyle = `rgba(255,250,235,${a * (.3 + Sprites.hash(i, 4) * .7)})`; cx.fillRect(x, y, Sprites.hash(i, 5) > .9 ? 2 : 1, off > 40 ? 3 : 1); } }
function renderScene() {
  const s = scene, t = s.t, mx = VW >> 1; cx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.k === 'launch') {
    const h = Math.max(0, t - 2), alt = h * h * 34, f = alt / 520; cx.fillStyle = mix('#7cc4e0', '#0b0c14', f); cx.fillRect(0, 0, VW, VH); stars(Math.max(0, f - .4), alt);
    for (let i = 0; i < 9; i++) { const y = (Sprites.hash(i, 7) * VH * 2 - VH + alt * 1.2); if (y < VH && f < 1) { cx.fillStyle = 'rgba(255,255,255,.75)'; const x = Sprites.hash(i, 8) * VW | 0; cx.fillRect(x, y, 36, 6); cx.fillRect(x + 7, y - 5, 20, 6); } }
    const gy = VH * .78 + alt; if (gy < VH + 40) { cx.fillStyle = '#6fa644'; cx.fillRect(0, gy, VW, VH); cx.fillStyle = '#7c8584'; cx.fillRect(mx - 40, gy - 4, 80, 10); cx.fillStyle = '#c9412f'; cx.fillRect(mx + 18, gy - 66, 4, 64); }
    if (t > 5.4) { const r = (t - 5.4) * 34, pl = { mond: '#a9a8a4', mars: '#c0613c', astro: '#6b625e' }[s.d]; if (pl) { Sprites.blob((c, x, y, w, q) => { cx.fillStyle = c; cx.fillRect(x, y, w, q); }, mx, VH * .2 | 0, Math.max(4, r | 0), pl); } }
    const im = Sprites.feature('rocket'), ry = Math.round(VH * .78 - im.height * 2 - 4 - Math.min(h * 14, VH * .22)), sh = t > 1 && t < 4 ? Math.random() * 2 - 1 | 0 : 0; cx.drawImage(im, mx - 16 + sh, ry, 32, 88);
    if (t > 1) for (let i = 0; i < 46; i++) { cx.fillStyle = ['#ffd45c', '#e8853d', '#fff3b0', '#c9412f'][i % 4]; const l = Math.random() * 34; cx.fillRect(mx - 7 + Math.random() * 12, ry + 84 + l, 4, 5); }
    if (t < 2) { cx.save(); cx.scale(3, 3); text(String(Math.max(1, 3 - (t * 1.5 | 0))), mx / 3, VH * .3 / 3, '#f6edd2'); cx.restore(); } if (t > 8) endScene();
  } else if (s.k === 'warp') {
    cx.fillStyle = '#0b0c14'; cx.fillRect(0, 0, VW, VH); for (let i = 0; i < 150; i++) { const a = Sprites.hash(i, 1) * 6.283, r = ((Sprites.hash(i, 2) + t * .5) % 1) ** 2 * VW * .8; cx.fillStyle = ['#a8f3fb', '#46c6dc', '#ffd45c', '#f6edd2'][i % 4]; const l = 1 + r / 40; cx.fillRect(mx + Math.cos(a) * r, VH / 2 + Math.sin(a) * r, l * 2, l); } if (t > 4.4) { cx.fillStyle = `rgba(255,255,255,${Math.min(1, (t - 4.4) * 1.6)})`; cx.fillRect(0, 0, VW, VH); } if (t > 5.2) endScene();
  } else {
    cx.fillStyle = '#0d1230'; cx.fillRect(0, 0, VW, VH); stars(.9); const on = Math.sin(t * 5) > -.2, sy = VH * .22 | 0; cx.fillStyle = on ? '#fffbe0' : '#6a6a88'; cx.fillRect(mx - 1, sy - 5, 3, 11); cx.fillRect(mx - 5, sy - 1, 11, 3); if (on) { cx.fillStyle = 'rgba(255,240,180,.16)'; cx.beginPath(); cx.arc(mx, sy, 22, 0, 7); cx.fill(); }
    const gy = VH * .74 | 0; cx.fillStyle = '#1d3326'; cx.fillRect(0, gy, VW, VH); cx.fillStyle = '#142519'; for (let i = 0; i < 24; i++) { const x = Sprites.hash(i, 21) * VW | 0, h = 14 + Sprites.hash(i, 22) * 26 | 0; for (let j = 0; j < h; j++) cx.fillRect(x - (j >> 2), gy - h + j, (j >> 1) + 1, 1); }
    cx.fillStyle = 'rgba(232,133,61,.18)'; cx.beginPath(); cx.arc(mx, gy + 14, 44, 0, 7); cx.fill(); const c = Sprites.building('zentrum', 1); cx.drawImage(c, mx - 24, gy - 26); cx.drawImage(Sprites.person(0, 1, 0, 2), mx - 34, gy + 4);
    const L = ['Irgendwo, auf einer jungen Welt …', 'Ein Feuer ist fast aus.', 'Und über ihm flackert ein Stern.', 'Immer im selben Takt.']; if (t > 1) text(L[Math.min(3, (t - 1) / 3 | 0)], mx, VH * .46, '#f6edd2'); if (t > 14) endScene();
  }
}

/* ---------- Hauptschleife ---------- */
let lastT = 0, ecoT = 0, saveT = 0;
function loop(ms) {
  const dt = Math.min(.05, (ms - lastT) / 1000) || 0; lastT = ms;
  if (started) {
    if (scene) scene.t += dt * (D.spd > 1 ? 2 : 1); else if (!UI.pause()) update(dt);
    if ((ecoT += dt) > .25) { economy(ecoT * D.spd); ecoT = 0; if (!scene && !UI.talking()) checkQuest(); UI.tick(); } if ((saveT += dt) > 10) { saveT = 0; save(); } render(ms / 1000);
  }
  requestAnimationFrame(loop);
}
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
