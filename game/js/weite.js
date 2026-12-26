'use strict';
/* Endloses Land. Jede Oberflaeche (Heimatwelt und Torwelten) ist WEIT x WEIT Kacheln gross, das sind zu Fuss gut zwei Stunden von der Mitte bis zum Rand.
   In der Mitte liegt das fertige Kernland (genEarth oder genWelt). Alles ringsum entsteht erst, wenn man hinkommt, und haengt nur von Seed und Lage ab:
   Seiten zu 64 x 64 Kacheln tragen Boden und Knoten, Gebiete zu 256 x 256 Kacheln tragen Orte (Koenigreiche, Tempel, Hoehlen, Vorkommen, Funde).
   Karten ohne .weit (Hoehlen, Bunker, Tempel) sind weiter einfache Felder. Deshalb geht jeder Zugriff ueber gB (Boden) und oB (Knoten). */
const WEIT = 65536, SEITE = 64, GEBIET = 256;
const gB = (m, i) => m.weit ? m.weit.g(i) : m.g[i], oB = (m, i) => m.weit ? m.weit.o(i) : m.o[i];
// Was man sieht: Altes Pflaster ist in Stein- und Jungsteinzeit noch ganz von Gras ueberwachsen
const gS = (m, i) => { const g = gB(m, i); return g === 26 && G && m === EARTH && window.Tempel ? Tempel.decke(i % m.w, i / m.w | 0) : g === 61 || g === 68 ? Biome.sicht(m, i, g) : g; };
// Ein Knoten ist weg bis t: merken, auch wenn seine Seite spaeter aus dem Speicher faellt
const stirbt = (m, i, t) => { if (m.weit) m.weit.tote.set(i, t); };

/* Boden der Heimatwelt weit draussen. X, Y zaehlen von der Ecke der allerersten Karte, damit das Rauschen nahtlos weitergeht. */
function erdBoden(seed) {
  const nh = noise(seed), nf = noise(seed + 1), nr = noise(seed + 2), nt = noise(seed + 3), nb = noise(seed + 51), nk = noise(seed + 52), gr = noise(seed + 71), c = ALT / 2;
  return (x, y) => {
    const X = x - OFF, Y = y - OFF, d = Math.hypot(X - c, Y - c), rand = Math.max(Math.abs(X - c), Math.abs(Y - c)) - (WEIT / 2 - 60);
    const h = nh(X / 26, Y / 26) * 1.1 + .168 + (nb(X / 62 + 500, Y / 62 + 500) - .5) * 1.1 - (rand > 0 ? rand * .05 : 0), dy = (Y - c) / 96 * .16 * Math.max(0, 1 - d / 900);
    if (h < .38) return 0; if (h < .46) return 1; const fz = (nt(X / 30, Y / 30) - .5) * .7, temp = dy + (nk(X / 58 + 300, Y / 58 + 300) - .5) * 2.1 + (nk(X / 25 + 700, Y / 25) - .5) * 1.1 + fz;
    if (d > 380) {   // weit draussen gibt es ganze Landstriche mit eigenem Gesicht
      const a = gr(X / 240 + 60, Y / 240 + 60) + fz * .12, w = Math.min(1, (d - 380) / 60);
      if (a > .66 && w > .5) return h < .5 ? 25 : nf(X / 14, Y / 14) > .5 ? 4 : 25; if (a < .335 && w > .5) return nr(X / 17, Y / 17) > .5 ? 20 : 5;
      if (a > .56 && a < .6 && w > .5) return h < .5 ? 2 : nf(X / 14, Y / 14) > .3 ? 4 : 3;
    }
    return h < .5 ? 2 : temp < -.42 ? 6 : temp > .38 ? 2 : nr(X / 17, Y / 17) > .63 ? 5 : nf(X / 14, Y / 14) > .53 ? 4 : 3;
  };
}
/* Landstriche der Heimatwelt. Sie faerben nur ein, was schon da ist: begehbar bleibt begehbar, Wasser bleibt Wasser, jeder Knoten steht, wo er stand.
   Deshalb passen auch alte Spielstaende. [Name, Baumart, alter Boden zu neuem Boden, ab Entfernung, Satz beim ersten Betreten] */
const STRICHE = [
  ['Blütenland', 5, { 3: 32 }, 0, 'Ein Teppich aus Blüten, so weit man sehen kann.'], ['Herbstwald', 6, { 3: 33, 4: 33 }, 0, 'Hier ist immer Herbst. Goldenes Laub und lange Schatten.'], ['Heide', 7, { 3: 36, 4: 36 }, 0, 'Hohes Gras unter schweren Wolken. In der Ferne grollt es.'],
  ['Altes Pflaster', 0, { 3: 26 }, 0, 'Überall altes Pflaster. Hier haben einmal sehr viele Leute gelebt.'], ['Pilzwald', 3, { 3: 30, 4: 30 }, 120, 'Riesige Pilze stehen hier dicht an dicht. Es riecht nach Regen.'], ['Salzebene', 7, { 2: 31, 3: 31 }, 160, 'Weißes Salz bis zum Horizont. Es knirscht bei jedem Schritt.'],
  ['Korallenland', 8, { 2: 35, 3: 35 }, 200, 'Korallen, die an der Luft wachsen. Hier war einmal ein Meer.'], ['Kristallfelder', 4, { 3: 34, 4: 34, 5: 34 }, 300, 'Alles hier ist aus Kristall. Sogar der Wind klingt.'], ['Sternenstaub', 4, { 3: 38, 4: 38, 2: 38 }, 500, 'Hier ist einmal etwas vom Himmel gefallen. Der Staub leuchtet noch.'],
];
function landstriche(seed) {
  const n1 = noise(seed + 201), n2 = noise(seed + 202), Z = 118, c = WEIT / 2, zufall = (a, b, s) => { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed + s, 69069)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, zellen = new Map();
  const roh = (a, b) => { const x = (a + .15 + zufall(a, b, 1) * .7) * Z, y = (b + .15 + zufall(a, b, 2) * .7) * Z, d = Math.hypot(x - c, y - c), L = STRICHE.filter(s => !s[5] && s[3] <= d), w = zufall(a, b, 3); return { x, y, i: d < 62 || w < .3 ? -1 : STRICHE.indexOf(L[(w - .3) / .7 * L.length | 0]) }; }, neu = Biome.klima(seed, roh, zufall, c, Z);
  const zelle = (a, b) => { const k = b * 4096 + a; let z = zellen.get(k); if (!z) { z = roh(a, b); z.i = neu(a, b, z); if (zellen.size > 4000) zellen.clear(); zellen.set(k, z); } return z; };
  const art = (x, y) => { if (Math.hypot(x - c, y - c) < 74 + n2((x & 8191) / 9, (y & 8191) / 9) * 26) return -1; const X = x + (n1((x & 8191) / 21, (y & 8191) / 21) - .5) * 46, Y = y + (n1((x & 8191) / 21 + 90, (y & 8191) / 21) - .5) * 46, a = X / Z | 0, b = Y / Z | 0; let bd = 1e9, bz = 1e9, i = -1, j = -1; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const z = zelle(a + w, b + q), d = (z.x - X) ** 2 + (z.y - Y) ** 2; if (d < bd) { bz = bd; j = i; bd = d; i = z.i; } else if (d < bz) { bz = d; j = z.i; } }
    return i !== j && (i > 8 || j > 8) && bz - bd < 1300 && n2((x & 8191) / 2.6 + 40, (y & 8191) / 2.6) > .5 + (bz - bd) / 5200 ? j : i; };   // am Rand mischen sich zwei Landschaften
  return { art, boden: (x, y, g, i = -2) => { if (g < 2 || g > 6) return g; if (i < -1) i = art(x, y); if (i < 0) return g; if (i > 8) return Biome.boden(i, x, y, g); const v = STRICHE[i][2][g]; return v == null || i === 3 && n2((x & 8191) / 4, (y & 8191) / 4) < .52 ? g : v; } };
}
/* Boden einer Torwelt: dieselben Regeln wie in ihrer Mitte, dazu grosse Landstriche aus verwandten Landschaften */
function weltBoden(seed, id) {
  const W = weltOf(id), B = BIOM[W.b], sd = (seed + strHash(id)) >>> 0, n = noise(sd), n2 = noise(sd + 5), gr = noise(sd + 71), gn = noise(sd + 91), A = WEIT / 2 - 64, V = (B.nb || []).map(k => BIOM[k]);
  return (x, y) => {
    const X = x - A, Y = y - A, d = Math.hypot(X - 64, Y - 64), rand = Math.max(Math.abs(X - 64), Math.abs(Y - 64)) - (WEIT / 2 - 60), k = Math.max(0, Math.min(1, (d - 60) / 60)), wl = B.wl + (Math.min(B.wl, .33) - B.wl) * k;
    const h = n(X / 13, Y / 13) + (n(X / 47 + 80, Y / 47 + 80) - .5) * .35 * k - (rand > 0 ? rand * .05 : 0); if (h < wl) return B.w;
    let C = B; if (V.length && d > 150) { const a = gr(X / 190 + 60, Y / 190 + 60) + (n2(X / 9, Y / 9) - .5) * .08; if (a > .62) C = V[0]; else if (a < .37 && V[1]) C = V[1]; }
    const u = n2(X / 11, Y / 11) > .58 ? C.b : C.a; return C === B && B.nn && d + (gn(X / 24 + 9, Y / 24) - .5) * 70 > 118 ? Biome.fremd(B, u, gn(X / 150 + 60, Y / 150 + 60) + (n2(X / 5 + 40, Y / 5) - .5) * .07) : u;
  };
}
/* Was auf einer Kachel waechst. p und q sind feste Zufallszahlen dieser Kachel */
function erdKnoten(g, p, kueste) {
  if (g === 3) return p < .038 ? 'baum' : p < .052 ? 'busch' : p < .068 ? 'schilf' : p < .08 ? 'stein' : p > .9985 ? 'rune' : null;
  if (g === 4) return p < .2 ? 'baum' : p < .23 ? 'busch' : p < .24 ? 'stein' : p < .242 ? 'rune' : null;
  if (g === 5) return p < .09 ? 'stein' : p < .16 ? 'kalk' : p < .175 ? 'baum' : p < .179 ? 'rune' : null;
  if (g === 6) return p < .09 ? 'baum' : p < .12 ? 'stein' : p < .123 ? 'rune' : null;
  if (g === 25) return p < .06 ? 'schilf' : p < .1 ? 'baum' : p < .115 ? 'busch' : p < .125 ? 'lehm' : p < .129 ? 'rune' : null;
  if (g === 20) return p < .05 ? 'mstein' : p < .075 ? 'stein' : p < .082 ? 'quarz' : p < .086 ? 'rune' : null;
  if (g === 2) return kueste ? (p < .06 ? 'lehm' : p < .17 ? 'schilf' : null) : p < .016 ? 'quarz' : p < .023 ? 'oelq' : p < .05 ? 'sand' : p < .068 ? 'baum' : p < .088 ? 'stein' : p < .091 ? 'rune' : null;
  return null;
}

/* Setzt ein Kernland k (kleine Karte) in die Mitte einer weiten Karte. boden(x, y): Boden ausserhalb */
function weite(k, seed, id, boden) {
  const A = WEIT / 2 - k.w / 2, S = k.w, P_ = A * 16, erde = id === 'erde', Wl = erde ? null : weltOf(id), sd = (seed + strHash('weit' + id)) >>> 0, m = Object.assign({}, k, { w: WEIT, h: WEIT, g: null, o: null });
  const r01 = (x, y, s) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(sd + s, 69069)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 1911520717); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // Orte des Kernlands an ihre neue Stelle ruecken
  for (const L of [m.f, m.deco || [], m.lights || [], m.vork || [], m.mobs]) for (const q of L) { q.x += P_; q.y += P_; if (q.tx != null) { q.tx += A; q.ty += A; } }
  for (const q of m.folk || []) { q.x += P_; q.y += P_; q.hx += P_; q.hy += P_; } for (const n of ['stadt', 'ruine']) if (m[n]) m[n] = [m[n][0] + A, m[n][1] + A]; m.sx += P_; m.sy += P_; if (m.gx) { m.gx += A; m.gy += A; }

  const seiten = new Map(), gebiete = new Map(), tote = new Map(); let lk = -1, lp = null, uhr = 0, aktiv = '', an = [];
  const drin = (x, y, q = 0) => x >= A - q && y >= A - q && x < A + S + q && y < A + S + q;
  const wasser = erde ? g => g < 2 : g => SOLID.has(g);

  const strich = erde ? landstriche(seed) : null;
  if (erde) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const j = y * S + x, i = k.g[j] > 1 && k.g[j] < 7 ? strich.art(x + A, y + A) : -1; if (i < 0) continue; const v = strich.boden(x + A, y + A, k.g[j], i), n = k.o[j]; if (v !== k.g[j]) { k.g[j] = v; if (n && n.k === 'baum') n.v = STRICHE[i][1]; else if (n) k.o[j] = Biome.statt(v, n, x + A, y + A); } }
  function seite(px, py) {
    const key = py * 1024 + px; if (key === lk) return lp; let p = seiten.get(key); if (!p) { p = mache(px, py); seiten.set(key, p); if (seiten.size > 420) raeume(); } p.u = ++uhr; lk = key; lp = p; return p;
  }
  function raeume() { for (const [k] of [...seiten].sort((a, b) => a[1].u - b[1].u).slice(0, 120)) seiten.delete(k); if (tote.size > 1500) { const t = G ? G.time : 0; for (const [i, d] of tote) if (d < t) tote.delete(i); } }
  function mache(px, py) {
    const g = new Uint8Array(4096), o = new Array(4096).fill(null), x0 = px * 64, y0 = py * 64, B = Wl && BIOM[Wl.b];
    for (let b = 0; b < 64; b++) for (let a = 0; a < 64; a++) { const x = x0 + a, y = y0 + b; g[b * 64 + a] = drin(x, y) ? k.g[(y - A) * S + x - A] : x < 2 || y < 2 || x > WEIT - 3 || y > WEIT - 3 ? (Wl ? B.w : 0) : boden(x, y); }
    for (let b = 0; b < 64; b++) for (let a = 0; a < 64; a++) {
      const x = x0 + a, y = y0 + b, j = b * 64 + a; if (drin(x, y)) { o[j] = k.o[(y - A) * S + x - A]; continue; } const q = g[j]; if (SOLID.has(q)) continue; let t = null, res;
      const p = r01(x, y, 1); if (erde) { let ku = false; if (q === 2) for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) { const u = a + c, w = b + d; if (u >= 0 && w >= 0 && u < 64 && w < 64 && g[w * 64 + u] === 1) ku = true; } t = erdKnoten(q, p, ku); }
      else [t, res] = weltKnoten(x, y, p);
      if (t) o[j] = knoten(t, res, q);
    }
    for (let ry = (y0 - 1) >> 8; ry <= (y0 + 64) >> 8; ry++) for (let rx = (x0 - 1) >> 8; rx <= (x0 + 64) >> 8; rx++) { const R = gebiet(rx, ry), L = R && R.kacheln.get(py * 1024 + px); if (L) for (const [j, v] of L) { if (v.g != null) g[j] = v.g; if (v.o === null) o[j] = null; else if (v.o) o[j] = v.o === 'block' ? { k: 'block', dead: 0 } : knoten(v.o[0], v.o[1], g[j], v.o[2]); } }
    if (erde) for (let j = 0; j < 4096; j++) { const q = g[j]; if (q < 2 || q > 6) continue; const x = x0 + (j & 63), y = y0 + (j >> 6); if (drin(x, y)) continue; const i = strich.art(x, y); if (i < 0) continue; const v = strich.boden(x, y, q, i); if (v === q) continue; g[j] = v; if (o[j]) { if (o[j].k === 'baum') o[j].v = STRICHE[i][1]; else o[j] = Biome.statt(v, o[j], x, y); } }
    const t = typeof G !== 'undefined' && G ? G.time : 0; for (let j = 0; j < 4096; j++) if (o[j]) { const d = tote.get((y0 + (j >> 6)) * WEIT + x0 + (j & 63)); if (d > t) { o[j].dead = d; o[j].hp = 0; } } return { g, o, u: 0 };
  }
  function knoten(t, res, g, lvl) { const n = mkNode(t, res); if (t === 'baum') n.v = erde ? (g === 6 ? 1 : g === 2 || g === 20 ? 2 : 0) : g === 6 ? 1 : Biome.baumVon(g) || BIOM[Wl.b].v; if (lvl) n.lvl = lvl; return n; }
  const n3 = Wl && noise(sd + 11), n4 = Wl && noise(sd + 17);
  function weltKnoten(x, y, p) {
    const v = n3((x & 16383) / 7, (y & 16383) / 7), B = BIOM[Wl.b]; if (v > .64 && p < .2) { const res = Wl.res[n4((x & 16383) / 5, (y & 16383) / 5) > .5 ? 0 : r01(x, y, 2) < .5 ? 1 : 2]; return [NODES[res] ? res : 'erzstein', res]; }
    if (v < .27 && p < .1) return ['sonnenerz']; let a = .2; for (const t in B.n) { if (p >= a && p < a + B.n[t]) return [t]; a += B.n[t]; } return p > .9985 ? ['rune'] : p > .9968 ? ['reliktstein'] : [null];
  }

  /* ---------- Gebiete ---------- */
  const fernVon = (x, y) => Math.hypot(x - WEIT / 2, y - WEIT / 2);
  function gebiet(rx, ry) {
    if (rx < 0 || ry < 0 || rx > 255 || ry > 255) return null; const key = ry * 256 + rx; let R = gebiete.get(key); if (R) return R; if (gebiete.size > 900) for (const k of [...gebiete.keys()].slice(0, 300)) if (!an.includes(gebiete.get(k))) gebiete.delete(k);
    const ganz = drin(rx * 256, ry * 256) && drin(rx * 256 + 255, ry * 256 + 255); R = ganz ? { rx, ry, f: [], deco: [], vork: [], kacheln: new Map() } : Gebiete.mache({ m, id, erde, W: Wl, rx, ry, boden, drin, r: rng((sd + key * 7919) >>> 0), fern: fernVon((rx + .5) * 256, (ry + .5) * 256), wasser }); gebiete.set(key, R); return R;
  }
  // Rund um den Spieler sind neun Gebiete wach; ihre Orte stehen in m.f, m.deco und m.vork. Je Aufruf entsteht hoechstens ein neues.
  function wach(x, y, alles) {
    const rx = x >> 12, ry = y >> 12, z = rx + '.' + ry; if (z === aktiv) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = rx + a, Y = ry + b; if (X < 0 || Y < 0 || X > 255 || Y > 255 || gebiete.has(Y * 256 + X)) continue; gebiet(X, Y); if (!alles) return false; }
    aktiv = z; an = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const R = gebiet(rx + a, ry + b); if (R) an.push(R); }
    for (const [n, l] of [['f', 'f'], ['deco', 'deco'], ['vork', 'vork']]) m[n] = (m[n] || []).filter(q => !q.reg).concat(...an.map(R => R[l])); return true;
  }
  // Eine Seite in kleinen Schritten vorbereiten: je Aufruf hoechstens ein Gebiet oder die Seite selbst. true = fertig
  function vor(X, Y) { const x0 = X * 64, y0 = Y * 64; for (let ry = (y0 - 1) >> 8; ry <= (y0 + 64) >> 8; ry++) for (let rx = (x0 - 1) >> 8; rx <= (x0 + 64) >> 8; rx++) if (rx >= 0 && ry >= 0 && rx < 256 && ry < 256 && !gebiete.has(ry * 256 + rx)) { gebiet(rx, ry); return false; } seite(X, Y); return true; }
  // Naechste Seiten schon vorher erzeugen, hoechstens eine je Bild
  function voraus(x, y, vx, vy) { const px = x >> 10, py = y >> 10; for (const [a, b] of [[Math.sign(vx), Math.sign(vy)], [Math.sign(vx), 0], [0, Math.sign(vy)], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = px + a, Y = py + b; if (X >= 0 && Y >= 0 && X < 1024 && Y < 1024 && !seiten.has(Y * 1024 + X)) { vor(X, Y); return; } } }
  m.weit = {
    k, A, S, tote, strich, boden, drin, wach, vor, voraus, gebiet, an: () => an, bekannt: () => gebiete, seiten,
    g: i => { const x = i & 65535, y = i >>> 16; return seite(x >> 6, y >> 6).g[(y & 63) * 64 + (x & 63)]; }, o: i => { const x = i & 65535, y = i >>> 16; return seite(x >> 6, y >> 6).o[(y & 63) * 64 + (x & 63)]; },
    leer: (x, y) => { if (drin(x, y)) { const j = (y - A) * S + x - A, n = k.o[j]; if (n && n.k !== 'block') k.o[j] = null; } const p = seiten.get((y >> 6) * 1024 + (x >> 6)); if (p) { const j = (y & 63) * 64 + (x & 63), n = p.o[j]; if (n && n.k !== 'block') p.o[j] = null; } },
    merke: L => { for (const [i, t] of L) { tote.set(i, t); const x = i & 65535, y = i >>> 16, p = seiten.get((y >> 6) * 1024 + (x >> 6)), n = p && p.o[(y & 63) * 64 + (x & 63)]; if (n) { n.dead = t; n.hp = 0; } } },
    fern: fernVon,
  };
  return m;
}

/* ---------- Was in einem Gebiet steht ---------- */
const Gebiete = (() => {
  const SORTEN = [['lehm', 14], ['sand', 14], ['kalk', 14], ['kupfer', 13], ['zinn', 13], ['eisen', 13], ['kohle', 13], ['silber', 11], ['gold', 11], ['salz', 11], ['schwefel', 11], ['quarz', 13], ['oelq', 10], ['bauxit', 11]];
  function mache({ id, erde, W, rx, ry, boden, drin, r, fern, wasser }) {
    const X0 = rx * 256, Y0 = ry * 256, rid = rx + '_' + ry, R = { rx, ry, f: [], deco: [], vork: [], kacheln: new Map(), weg: [] }, zw = new Uint8Array(65536).fill(255), mw = erde ? null : id;
    const bo = (x, y) => { const a = x - X0, b = y - Y0; if (a < 0 || b < 0 || a > 255 || b > 255) return boden(x, y); const j = b * 256 + a; return zw[j] !== 255 ? zw[j] : zw[j] = boden(x, y); }, land = (x, y) => !SOLID.has(bo(x, y)) && !drin(x, y, 2);
    const setz = (x, y, v) => { const pk = (y >> 6) * 1024 + (x >> 6), j = (y & 63) * 64 + (x & 63); let M_ = R.kacheln.get(pk); if (!M_) R.kacheln.set(pk, M_ = new Map()); const a = M_.get(j); if (a) Object.assign(a, v); else M_.set(j, { ...v }); }, hat = (x, y) => { const M_ = R.kacheln.get((y >> 6) * 1024 + (x >> 6)), a = M_ && M_.get((y & 63) * 64 + (x & 63)); return a && a.o; };
    const leer = (x, y, a, b) => { for (let q = -b; q <= b; q++) for (let w = -a; w <= a; w++) if (Math.hypot(w / (a + .5), q / (b + .5)) <= 1) setz(x + w, y + q, { o: null }); }, block = (x, y) => setz(x, y, { o: 'block' });
    const flach = (x, y, q, s = 2) => { let c = 0, n = 0; for (let b = -q; b <= q; b += s) for (let a = -q; a <= q; a += s) { n++; if (land(x + a, y + b)) c++; } return c / n; };
    const frei = (x, y, q) => R.weg.every(([a, b, z]) => Math.hypot(a - x, b - y) > q + z), nimm = (x, y, q) => R.weg.push([x, y, q]);
    // Fuehrt von hier ueberhaupt ein Weg weiter weg? (kleine Inseln scheiden aus)
    const offen = (x, y) => { const s = new Set([y * 65536 + x]), q = [[x, y]]; for (let i = 0; q.length && i < 900; i++) { const [a, b] = q.pop(); if (Math.abs(a - x) + Math.abs(b - y) > 44) return true; for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (b + d) * 65536 + a + c; if (!s.has(k) && !SOLID.has(bo(a + c, b + d))) { s.add(k); q.push([a + c, b + d]); } } } return false; };
    const ort = (q, fl, n, rand = 14, tun) => { let best = null; for (let t = 0; t < n; t++) { const x = X0 + rand + (r() * (256 - 2 * rand) | 0), y = Y0 + rand + (r() * (256 - 2 * rand) | 0); if (drin(x, y, 16) || !land(x, y) || !frei(x, y, q)) continue; const v = flach(x, y, fl) + (tun ? tun(x, y) : 0) + r() * .02; if (!best || v > best[2]) best = [x, y, v]; if (v >= 1 && !tun) break; } return best && best[2] > .8 && offen(best[0], best[1]) ? best : null; };
    const F = f => { f.reg = 1; if (mw) f.mw = mw; R.f.push(f); return f; }, D = d => { d.reg = 1; R.deco.push(d); }, nr = ry * 256 + rx;
    const lv = erde ? Math.min(11, Math.max(2, Math.round(3 + Math.min(5, fern / 900) + r() * 4))) : Math.min(11, W.lv + (r() * 2 | 0));

    // Ein Koenigreich. Seine Haeuser liegen fest, Koenig macht daraus eine Stadt.
    if (Koenig.thron(id, rx, ry)) { const b = ort(17, 11, 60, 24); if (b && b[2] > .9) { const [x, y] = b, I = Koenig.wuerfle(id, rx, ry), boden_ = (a, c) => a > 3 && c > 3 && land(a, c); nimm(x, y, 16); for (let b = -2; b <= 5; b++) for (let c = -5; c <= 5; c++) if (Math.hypot(c, b * 1.3 - 1.5) < 5.6) setz(x + c, y + 3 + b, { o: null }); R.kg = { id: (erde ? '' : id) + '~' + rid, w: id, x, y, b: Koenig.plane(x, y, I.h, boden_, () => true, nr) }; } }
    // Ein Dorf, meist eins alle ein bis zwei Minuten Weg
    else if (r() < .44) { const b = ort(13, 8, 30, 20); if (b) { const [x, y] = b, I = Dorf.wuerfle(id, rx, ry), boden_ = (a, c) => a > 3 && c > 3 && land(a, c); nimm(x, y, 12); for (let b = -2; b <= 4; b++) for (let c = -4; c <= 4; c++) if (Math.hypot(c, b * 1.3 - 1) < 4.6) setz(x + c, y + 2 + b, { o: null }); R.df = { id: (erde ? '' : id) + '+' + rid, w: id, x, y, b: Dorf.plane(x, y, I, boden_, nr) }; } }
    // Ein Tempel
    if (erde && r() < .5) {
      const b = ort(13, 7, 14, 18); if (b) { const [x, y] = b, art = r() * 9 | 0; nimm(x, y, 12); leer(x, y - 1, 9, 7); const ug = bo(x, y + 6); for (let b = -7; b <= 4; b++) for (let a = -8; a <= 8; a++) if (land(x + a, y + b) && Math.hypot(a / 5, (b - .5) / 3.4) < 1) setz(x + a, y + b, { g: 26 }); for (let b = -4; b <= -1; b++) for (let a = -4; a <= 4; a++) block(x + a, y + b);
        const i = rid + '_' + lv + '_' + art; const bau = tempelArt(i); F({ t: 'tempel', i, id: 'tempel' + i, x: x * 16 + 8, y: y * 16 + 8, r: 30, ug: ug > 1 && ug < 7 ? ug : 3 }); for (const s of [-1, 1]) { D({ ti: i, k: 'saeule', a: (bau + (s > 0 ? 1 : 0)) % 4, x: (x + s * 6) * 16 + 8, y: (y + 1) * 16 + 12 }); block(x + s * 6, y + 1); D({ ti: i, k: 'feuerschale', a: bau, x: (x + s * 3) * 16 + 8, y: (y + 1) * 16 + 10 }); block(x + s * 3, y + 1); } }
    }
    // Hoehlen
    for (let n = 0; n < (erde ? 5 : 3); n++) { const b = ort(10, 3, 10, 9); if (!b) continue; const [x, y] = b; nimm(x, y, 8); for (let q = -2; q <= 2; q++) for (let a = -2; a <= 2; a++) setz(x + a, y + q, { o: null }); for (let q = -1; q <= 0; q++) for (let a = -1; a <= 0; a++) block(x + a, y + q); F({ t: 'cave', x: x * 16, y: (y + 1) * 16, id: 1000 + (erde ? 0 : strHash(id) % 997 * 1e6 + 1e6) + nr * 8 + n, tx: x, ty: y }); }
    // Lager der Raeuber oder der Fremden
    for (let n = 0; n < 4; n++) { const b = ort(11, 3, 10, 12); if (!b) continue; const [x, y] = b; nimm(x, y, 9); leer(x, y, 4, 3); for (let w = -3; w < 3; w++) block(x + w, y - 2); F({ t: 'camp', x: x * 16 + 8, y: y * 16 + 8, id: 'c' + (erde ? '' : id) + rid + '.' + n, r: 24 }); if (!erde) F({ t: 'chest', x: x * 16 + 8, y: y * 16 + 14, id: 'q' + id + rid + '.' + n }); }
    // Rohstofffelder
    const feld = (k, x, y, n) => {
      const erz = !NODES[k], fest = erde ? k === 'kalk' || erz ? 5 : k === 'lehm' ? 0 : 2 : 0, L = [], zu = new Set(); let z = 0;
      for (let b = -4; b <= 4; b++) for (let a = -5; a <= 5; a++) { const e = Math.hypot(a * .82, b) + (r() - .5) * 1.1; if (e > 4.1 || !land(x + a, y + b) || hat(x + a, y + b) === 'block') continue; setz(x + a, y + b, fest && bo(x + a, y + b) !== 6 && e < 3.7 ? { o: null, g: fest } : { o: null }); if (e < 3.8) L.push([e + r() * 2.6, a, b]); }
      for (const [, a, b] of L.sort((p, q) => p[0] - q[0])) { if (z >= n) break; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([u, v]) => zu.has((b + v) * 99 + a + u)).length > 1) continue; zu.add(b * 99 + a); setz(x + a, y + b, { o: [erz ? 'erzstein' : k, erz ? k : undefined, erz ? (erde ? ERZTIEF[k] || 6 : Math.max(6, W.lv - 1)) : 0] }); z++; }
      if (z) R.vork.push({ reg: 1, r: erz ? k : NODES[k].res, k, x: x * 16 + 8, y: y * 16 + 8, n: z });
    };
    const S = erde ? SORTEN : [...W.res, ...W.res, 'sonnenerz', 'eisen', 'kohle', 'kupfer'].map(k => [k, 12]), s0 = r() * S.length | 0; for (let n = 0; n < 22; n++) { const [k, z] = S[(s0 + n * 5) % S.length]; const b = ort(8, 4, 5, 9); if (!b || b[2] < .85) continue; nimm(b[0], b[1], 6); feld(k, b[0], b[1], z); }
    // Kleine Entdeckungen
    const E = (k, a, x, y) => { D({ k, a, x: x * 16 + 8, y: y * 16 + 14 }); block(x, y); }, BAU = {
      turm: (x, y) => { for (const a of [-1, 0, 1]) for (const b of [-2, -1]) block(x + a, y + b); }, brunnen: (x, y) => { for (const a of [-1, 0, 1]) block(x + a, y - 1); }, statue: (x, y) => { block(x, y - 1); }, grab: (x, y) => { for (const a of [-2, -1, 0, 1, 2]) for (const b of [-2, -1]) block(x + a, y + b); }, karren: (x, y) => { for (const a of [-1, 0, 1]) block(x + a, y - 1); },
      kreis: (x, y) => { for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283 + .39; E('menhir', i % 4, x + Math.round(Math.cos(w) * 3.4), y + Math.round(Math.sin(w) * 2.8)); } }, ruinen: (x, y) => { for (const [a, b, v] of [[-4, -2, 0], [-2, -3, 1], [2, -3, 2], [4, -2, 3], [-4, 1, 3], [4, 1, 0]]) E('saeule', v, x + a, y + b); } };
    const FU = [['turm', 4], ['kreis', 6], ['brunnen', 4], ['statue', 3], ['grab', 5], ['karren', 3], ['ruinen', 6]], f0 = r() * 7 | 0; for (let n = 0; n < 9; n++) {
      const [t, pl] = FU[(f0 + n) % 7], b = ort(8, pl, 8, 10); if (!b || b[2] < .92) continue; const [x, y] = b; nimm(x, y, 7); leer(x, y - 1, pl + 1, pl); BAU[t](x, y); if (t === 'ruinen') for (let b = -2; b <= 1; b++) for (let a = -3; a <= 3; a++) if (r() < .8 && land(x + a, y + b)) setz(x + a, y + b, { g: 26 });
      const fid = (erde ? '' : id) + rid + '.' + n; F(t === 'ruinen' ? { t: 'chest', ru: 1, x: x * 16 + 8, y: y * 16 + 10, id: 'u' + fid } : { t: 'fund', k: t, i: (nr * 9 + n) % 97, id: t + fid, x: x * 16 + 8, y: y * 16 + 8, r: t === 'kreis' ? 30 : 26 });
    }
    for (let n = 0; n < 12; n++) { const b = ort(5, 1, 6, 6); if (!b) continue; nimm(b[0], b[1], 3); setz(b[0], b[1], { o: null }); F({ t: 'chest', x: b[0] * 16 + 8, y: b[1] * 16 + 14, id: 'f' + (erde ? '' : id) + rid + '.' + n }); }
    // Wegweiser zeigen zum naechsten Koenigreich
    const Kg = R.kg || (() => { const q = Koenig.regiert(id, rx, ry); return q && { id: (erde ? '' : id) + '~' + q[0] + '_' + q[1], x: q[0] * 256 + 128, y: q[1] * 256 + 128 }; })(); if (Kg) for (let n = 0; n < (R.kg ? 5 : 2); n++) { const b = ort(6, 1, 6, 8); if (!b || !erde && !W.race && !W.stadt) continue; nimm(b[0], b[1], 3); setz(b[0], b[1], { o: null }); block(b[0], b[1] - 1); F({ t: 'fund', k: 'weiser', id: 'weiser' + rid + '.' + n, i: n, kg: Kg.id, zx: Kg.x, zy: Kg.y, x: b[0] * 16 + 8, y: b[1] * 16 + 8, r: 24 }); }
    if (typeof Verlies !== 'undefined') Verlies.gebiet({ id, W, rid, ort, leer, block, nimm, F, lv });
    delete R.weg; return R;
  }
  return { mache };
})();

/* Hoehle zu ihrer Nummer. Unter 1000 liegt sie im Kernland der Heimat, sonst steckt das Gebiet in der Nummer. Hoehlen fremder Welten nur, wenn man gerade dort ist. */
function hoehleVon(id) {
  let f = EARTH.f.find(f => f.t === 'cave' && f.id === id); if (f || id < 1000) return f; const nr = Math.floor((id - 1000) % 1e6 / 8), m = id < 1e6 ? EARTH : OM; if (!m.weit) return null; const R = m.weit.gebiet(nr & 255, nr >> 8); return R && R.f.find(f => f.t === 'cave' && f.id === id);
}

/* Wer einen Landstrich zum ersten Mal betritt, erfaehrt seinen Namen und lernt etwas dazu. G.ls = { Nummer: 1 } */
function landstrichHier() {
  if (M !== EARTH && M.weit && !P.in) { const g = gB(M, (P.y >> 4) * M.w + (P.x >> 4)); if (g > 69 && Biome.NAMEN[g] && !(G.ls || {})['f' + g]) { G.ls = G.ls || {}; G.ls['f' + g] = 1; const n = amount('wissen', 2.5, Math.max(0, G.age)); gain('wissen', n, true); snd('neu'); UI.toast(`${tr('Neues Land entdeckt:')} ${tr(Biome.NAMEN[g])}. ${tr(Biome.SATZ[g])} +${fmt(n)} ${tr('Wissen')}`, 'map'); save(); } return; }
  if (M !== EARTH || !M.weit || !M.weit.strich || P.in) return; const x = P.x >> 4, y = P.y >> 4, i = M.weit.strich.art(x, y); if (i < 0 || i === 3 && G.age < 2 || (G.ls || {})[i] || M.weit.strich.boden(x, y, 3) === 3) return;
  G.ls = G.ls || {}; G.ls[i] = 1; const n = amount('wissen', 2.5, Math.max(0, G.age)); gain('wissen', n, true); snd('neu'); UI.toast(`${tr('Neues Land entdeckt:')} ${tr(STRICHE[i][0])}. ${tr(STRICHE[i][4])} +${fmt(n)} ${tr('Wissen')}`, 'map'); save();
}
