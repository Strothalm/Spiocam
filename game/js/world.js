'use strict';
/* Kartengenerator: Oberflaeche, Hoehlen und fremde Welten. */
/* Die Heimatwelt ist WORLD x WORLD Kacheln gross (siehe weite.js). In der Mitte liegt das Kernland (HEIM x HEIM) und darin unveraendert die allererste Karte (ALT x ALT),
   deshalb passen alte Spielstaende weiter: Ihre Orte werden beim Laden nur um OFF Kacheln verschoben (siehe verschiebe). */
const WORLD = 65536, HEIM = 608, ALT = 192, OFF = (WORLD - ALT) / 2, CX = WORLD / 2, CY = WORLD / 2;
const NODES = {
  baum: { res: 'holz', hp: 6, tier: 0, n: 'Baum' }, stein: { res: 'stein', hp: 6, tier: 0, n: 'Felsbrocken', extra: ['feuerstein', .3] }, schilf: { res: 'fasern', hp: 5, tier: 0, n: 'Schilf' }, sand: { res: 'sand', hp: 6, tier: 1, n: 'Sandhaufen' }, kalk: { res: 'kalk', hp: 6, tier: 2, n: 'Kalkstein' }, busch: { res: 'nahrung', hp: 5, tier: 0, n: 'Beerenbusch' },
  lehm: { res: 'lehm', hp: 7, tier: 1, n: 'Lehmgrube' }, quarz: { res: 'silizium', hp: 8, tier: 6, n: 'Quarz' }, oelq: { res: 'oel', hp: 10, tier: 5, n: 'Ölquelle' }, rune: { res: 'wissen', hp: 5, tier: 0, n: 'Runenstein' },
  fels: { res: 'stein', hp: 3, tier: 1, n: 'Gestein', wall: true }, erz: { hp: 6, tier: 1, n: 'Erzader', wall: true },
  mstein: { res: 'stein', hp: 6, tier: 0, n: 'Gestein' }, titan: { res: 'titan', hp: 7, tier: 7, n: 'Titanader' },
  iridium: { res: 'iridium', hp: 7, tier: 8, n: 'Iridium' }, eis: { res: 'eis', hp: 7, tier: 9, n: 'Marseis' }, kristall: { res: 'kristall', hp: 7, tier: 10, n: 'Sternkristall' },
  he3: { res: 'he3', hp: 7, tier: 8, n: 'Helium-3' }, deut: { res: 'deut', hp: 7, tier: 9, n: 'Deuterium-Eis' }, platin: { res: 'platin', hp: 7, tier: 9, n: 'Platin' }, exo: { res: 'exo', hp: 7, tier: 10, n: 'Exotische Materie' },
};
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function noise(seed) {
  const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + seed * 69069) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const v = (x, y) => { const a = Math.floor(x), b = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - a), w = s(y - b); return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - w) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * w; };
  return (x, y) => v(x, y) * .55 + v(x * 2 + 9, y * 2 + 5) * .3 + v(x * 4 + 3, y * 4 + 7) * .15;
}
function blank(kind, w, h, fill) { return { kind, w, h, g: new Uint8Array(w * h).fill(fill), o: new Array(w * h).fill(null), f: [], mobs: [], chunks: new Map(), lv: 0 }; }
const mkNode = (k, res) => ({ k, res: res || NODES[k].res, hp: NODES[k].hp, dead: 0, shake: 0 });
// Alle Kacheln, die man vom Start aus zu Fuss erreicht
function reach(m, x, y, walk) {
  const seen = new Uint8Array(m.w * m.h), q = [y * m.w + x]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) for (const d of [1, -1, m.w, -m.w]) { const n = q[i] + d; if (n < 0 || n >= seen.length || seen[n] || (Math.abs(d) === 1 && (n / m.w | 0) !== (q[i] / m.w | 0)) || !walk(n)) continue; seen[n] = 1; q.push(n); }
  return seen;
}

function genAlt(seed) {   // die erste Karte, genau wie immer
  const WORLD = ALT, CX = ALT / 2, CY = ALT / 2;
  const m = blank('erde', WORLD, WORLD, 0), nh = noise(seed), nf = noise(seed + 1), nr = noise(seed + 2), nt = noise(seed + 3), r = rng(seed);
  for (let y = 0; y < WORLD; y++) for (let x = 0; x < WORLD; x++) {
    const d = Math.hypot(x - CX, y - CY), i = y * WORLD + x;
    let h = nh(x / 26, y / 26) * 1.1 + .22 - Math.pow(d / 92, 3) * .75; if (d < 26) h = Math.max(h, .62);
    const temp = (y - CY) / 96 + (nt(x / 30, y / 30) - .5) * .7, rock = nr(x / 17, y / 17);
    m.g[i] = h < .38 ? 0 : h < .46 ? 1 : h < .5 ? 2 : d < 22 ? 3 : temp < -.42 ? 6 : temp > .38 ? 2 : rock > .63 ? 5 : nf(x / 14, y / 14) > .53 ? 4 : 3;
  }
  const ok = reach(m, CX, CY + 3, n => m.g[n] > 1);
  const near = (x, y, w) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) if (m.g[(y + b) * WORLD + x + a] === w) return true; return false; };
  for (let y = 3; y < WORLD - 3; y++) for (let x = 3; x < WORLD - 3; x++) {
    const i = y * WORLD + x, g = m.g[i], d = Math.hypot(x - CX, y - CY); if (!ok[i] || d < 7) continue;
    const p = r(), town = d < 12 ? .35 : 1; let k = null;
    if (g === 3) k = p < .035 * town ? 'baum' : p < .05 * town ? 'busch' : p < .068 * town ? 'schilf' : p < .08 * town ? 'stein' : p > .9985 ? 'rune' : null;
    else if (g === 4) k = p < .2 ? 'baum' : p < .23 ? 'busch' : p < .24 ? 'stein' : p < .242 ? 'rune' : null;
    else if (g === 5) k = p < .09 ? 'stein' : p < .17 ? 'kalk' : p < .18 ? 'baum' : p < .184 ? 'rune' : null;
    else if (g === 6) k = p < .09 ? 'baum' : p < .12 ? 'stein' : p < .124 ? 'rune' : null;
    else if (g === 2) { const coast = near(x, y, 1); k = coast ? (p < .12 ? 'lehm' : p < .2 ? 'schilf' : null) : p < .025 ? 'quarz' : p < .036 ? 'oelq' : p < .055 ? 'sand' : p < .07 ? 'baum' : p < .09 ? 'stein' : p < .093 ? 'rune' : null; }
    if (k) { const n = m.o[i] = mkNode(k); if (k === 'baum') n.v = g === 6 ? 1 : g === 2 ? 2 : 0; }
  }
  // Startvorrat garantieren: von jedem Grundmaterial etwas direkt am Lager
  [['baum', -8, -3], ['baum', -8, 0], ['baum', -9, 2], ['baum', -7, 5], ['stein', 8, -3], ['stein', 9, 0], ['stein', 8, 3], ['busch', -3, 8], ['busch', 1, 9], ['busch', 4, 8], ['rune', 9, -8], ['rune', -11, -9], ['rune', -12, 8], ['schilf', -5, -8], ['schilf', -3, -9], ['schilf', -6, 8], ['sand', 16, 12], ['sand', 14, 13], ['lehm', 13, 9], ['lehm', 14, 11], ['lehm', 12, 12], ['lehm', 15, 9]]
    .forEach(([k, a, b]) => { const n = m.o[(CY + b) * WORLD + CX + a] = mkNode(k); if (k === 'baum') n.v = 0; });
  // Hoehleneingaenge: einer nah am Lager, der Rest verteilt
  const spots = []; const put = (x, y) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) m.o[(y + b) * WORLD + x + a] = null; for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) m.o[(y + b) * WORLD + x + a] = { k: 'block', dead: 0 }; m.f.push({ t: 'cave', x: x * 16, y: (y + 1) * 16, id: spots.length, tx: x, ty: y }); spots.push([x, y]); };
  put(CX + 2, CY - 19);
  for (let t = 0; t < 9000 && spots.length < 12; t++) { const x = 8 + r() * (WORLD - 16) | 0, y = 8 + r() * (WORLD - 16) | 0; if (!ok[y * WORLD + x] || !ok[(y + 2) * WORLD + x] || Math.hypot(x - CX, y - CY) < 26 || spots.some(s => Math.hypot(s[0] - x, s[1] - y) < 24)) continue; put(x, y); }
  let c = 0;
  for (let t = 0; t < 9000 && c < 26; t++) { const x = 6 + r() * (WORLD - 12) | 0, y = 6 + r() * (WORLD - 12) | 0, i = y * WORLD + x; if (!ok[i] || m.o[i] || Math.hypot(x - CX, y - CY) < 24 || m.f.some(f => Math.hypot(f.x / 16 - x, f.y / 16 - y) < 7)) continue; m.f.push({ t: 'chest', x: x * 16 + 8, y: y * 16 + 14, id: 'e' + c++ }); }
  m.sx = CX * 16 + 8; m.sy = (CY + 3) * 16; m.res = 'holz';
  return m;
}

function genCave(seed, depth, id) {   // id: Nummer der Hoehle. Dieselbe Hoehle sieht immer gleich aus, und ihre Truhen bleiben offen
  const W = 56, D = DEPTH[depth], m = blank('hoehle', W, W, 7), r = rng(seed * 31 + depth * 977 + strHash(id + '.' + depth));
  let a = new Uint8Array(W * W); for (let i = 0; i < a.length; i++) a[i] = r() < .46 ? 1 : 0;
  for (let s = 0; s < 4; s++) { const b = new Uint8Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let n = 0; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const X = x + w, Y = y + q; n += X < 0 || Y < 0 || X >= W || Y >= W ? 1 : a[Y * W + X]; } b[y * W + x] = n > 4 ? 1 : 0; } a = b; }
  const sx = 28, sy = 28; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < 3.6) a[(sy + y) * W + sx + x] = 0;
  const bag = Object.entries(D.ores).flatMap(([k, n]) => Array(n).fill(k)), vein = noise(seed + depth * 13 + (r() * 999 | 0));
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (x < 2 || y < 2 || x > W - 3 || y > W - 3) { m.o[i] = { k: 'block', dead: 0, wall: true }; continue; }
    if (!a[i]) { if (r() < .006) m.o[i] = mkNode('rune'); continue; }
    const v = vein(x / 5, y / 5);
    m.o[i] = v > .6 || r() < .035 ? mkNode('erz', bag[(vein(x / 9 + 50, y / 9) * 3.1 + r() * .3) * bag.length % bag.length | 0]) : mkNode('fels');
  }
  const free = () => { for (;;) { const x = 4 + r() * (W - 8) | 0, y = 4 + r() * (W - 8) | 0, i = y * W + x; if (!a[i] && !m.o[i] && Math.hypot(x - sx, y - sy) > 9) return [x, y]; } };
  m.f.push({ t: 'up', x: sx * 16 + 8, y: sy * 16 + 12 });
  if (depth < DEPTH.length - 1) { const [x, y] = free(); m.f.push({ t: 'down', x: x * 16 + 8, y: y * 16 + 15 }); }
  for (let i = 0; i < 3; i++) { const [x, y] = free(); m.f.push({ t: 'chest', x: x * 16 + 8, y: y * 16 + 14, id: `h${id}.${depth}.${i}` }); }
  const kinds = [['maus', 'schleim'], ['schleim', 'maus'], ['schleim', 'spinne'], ['spinne', 'golem'], ['maus', 'spinne'], ['golem', 'schleim'], ['golem', 'spinne'], ['alien', 'golem']][depth - 1];
  for (let i = 0; i < 11; i++) { const [x, y] = free(); m.mobs.push(mkMob(kinds[i % 3 ? 0 : 1], x * 16 + 8, y * 16 + 8, D.lv)); }
  m.lv = D.lv; m.depth = depth; m.tier = D.tier; m.sx = sx * 16 + 8; m.sy = (sy + 1) * 16 + 8; m.dark = .93; m.res = bag[0]; m.name = D.n + ' · Ebene ' + depth;
  return m;
}

function genPlanet(seed, d) {
  const W = 84, D = DEST[d], gr = { mond: 8, mars: 9, astro: 10, exo: 11 }[d], m = blank(d, W, W, 12), n = noise(seed + D.e * 7), n2 = noise(seed + D.e * 19), r = rng(seed + D.e), c = W / 2;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const q = Math.hypot(x - c, y - c); let land = q < 38 - n(x / 6, y / 6) * 7; if (d === 'astro') land = land && (n(x / 9, y / 9) > .4 || q < 6 || Math.abs(x - c) < 2 || Math.abs(y - c) < 2); if (land) m.g[y * W + x] = gr; }
  const ok = reach(m, c, c, i => m.g[i] === gr);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!ok[i] || Math.hypot(x - c, y - c) < 5) continue; const p = r(), v = n2(x / 7, y / 7); let k = null;
    if (v > .55 && p < .22) k = n(x / 5 + 40, y / 5) > .52 ? D.res[1] : D.res[0]; else if (p < .05) k = 'mstein'; else if (p < .063) k = d === 'exo' ? 'platin' : 'titan'; else if (p < .066) k = 'rune';
    if (k) m.o[i] = mkNode(k); }
  m.f.push({ t: D.via === 'tor' ? 'gate' : 'rocket', k: d, x: c * 16 + 8, y: c * 16 + 8 }); let t = 0;
  while (t < 5) { const x = r() * W | 0, y = r() * W | 0, i = y * W + x; if (ok[i] && !m.o[i] && Math.hypot(x - c, y - c) > 12) { m.f.push({ t: 'chest', x: x * 16 + 8, y: y * 16 + 14, id: `p${d}.${t}` }); t++; } }
  for (let i = 0; i < 14;) { const x = r() * W | 0, y = r() * W | 0; if (ok[y * W + x] && Math.hypot(x - c, y - c) > 10) { m.mobs.push(mkMob(i % 3 ? 'alien' : 'golem', x * 16 + 8, y * 16 + 8, D.lv)); i++; } }
  if (typeof FernVerlies !== 'undefined') FernVerlies.planet(m, d, c); m.lv = D.lv; m.sx = c * 16 + 8; m.sy = c * 16 + 26; m.res = D.res[0]; m.name = D.n; m.dark = d === 'exo' ? .25 : d === 'astro' ? .3 : 0;
  return m;
}
const MOBINFO = { hase: { hp: .6, sp: 46, flee: 1 }, hirsch: { hp: 1.4, sp: 52, flee: 1 }, wolf: { hp: 1.2, sp: 40, dmg: 1 }, maus: { hp: .6, sp: 44, dmg: .7, fly: 1 }, schleim: { hp: 1, sp: 24, dmg: 1 }, spinne: { hp: 1, sp: 40, dmg: 1 }, golem: { hp: 2.2, sp: 20, dmg: 1.6 }, alien: { hp: 1, sp: 36, dmg: 1 } };
function mkMob(k, x, y, lv) { const hp = MOBINFO[k].hp * 10 * Math.pow(1.5, lv); return { k, x, y, hp, max: hp, lv, vx: 0, vy: 0, t: 0, cd: 0, hurt: 0, flip: 0 }; }
