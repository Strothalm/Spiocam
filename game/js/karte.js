'use strict';
/* Die Landkarte: gemalt wie mit Tusche und Wasserfarbe auf Pergament. Man kann sie ziehen, vergroessern und Orte antippen.
   Das Gelaende wird einmal gemalt und nur erneuert, wenn du Neues entdeckst; Haeuser, Orte und Figuren kommen in jedem Bild dazu. */
const Karte = (() => {
  // Rauschen, das sich alle S Punkte ohne sichtbare Naht wiederholt
  const nahtlos = (S, f, s) => { const R = 48, e = t => t * t * (3 - 2 * t), q = (x, y) => Art.noise(x * f + s, y * f + s * 2.3), w = v => v > S - R ? e((v - S + R) / R) : 0; return (x, y) => { const u = w(x), v = w(y), r = b => u ? q(x, b) * (1 - u) + q(x - S, b) * u : q(x, b); return v ? r(y) * (1 - v) + r(y - S) * v : r(y); }; };
  const { $, root, esc, btn, ic, A } = UI.kit, K = 6, N = 256, INK = [42, 19, 10];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), tab = (f, s) => { const a = new Float32Array(N * N), n = nahtlos(N, f, s); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = n(x, y); return a; };
  let T1, T2, T3; const at = (t, x, y) => t[(y & 255) * N + (x & 255)];
  const PAL = { 0: ['#29596a', '#306676', '#387380'], 1: ['#478b90', '#529a9a', '#66aba2'], 2: ['#cc9a50', '#dbae62', '#e8c47c'], 3: ['#8a953c', '#99a546', '#abb553'], 4: ['#66792f', '#728536', '#7e923f'], 5: ['#8d6945', '#a07b54', '#b48f66'], 6: ['#d9cab4', '#eaded0', '#fbf4e6'] };
  for (const k in PAL) PAL[k] = PAL[k].map(rgb);
  const other = new Map(), pal = (g, m) => { if (m === EARTH) return PAL[g] || PAL[3]; if (!other.has(g)) { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = Sprites.GROUND[g] || '#33261f'; c.fillRect(0, 0, 1, 1); const [r, h, b] = c.getImageData(0, 0, 1, 1).data; other.set(g, [.8, 1, 1.18].map(f => [r * f + 14, h * f + 8, b * f].map(v => Math.min(255, v)))); } return other.get(g); };

  /* ---------- Zeichen: Baeume, Berge, Duenen ---------- */
  const icons = {}, mk = (n, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f((co, a, b, q = 1, r = 1) => { x.fillStyle = co; x.fillRect(a, b, q, r); }); return icons[n] = c; };
  function paintIcons() {
    const tree = (n, a, b, c) => mk(n, 13, 14, p => { p('#2a130a55', 2, 12, 10, 2); p('#2a130a', 5, 9, 3, 4); for (let y = 0; y < 10; y++) { const w = Math.round(Math.sqrt(1 - ((y - 4.5) / 5.2) ** 2) * 5.4); p('#2a130a', 6 - w - 1, y, w * 2 + 3, 1); } for (let y = 1; y < 9; y++) { const w = Math.round(Math.sqrt(1 - ((y - 4.5) / 4.6) ** 2) * 4.6); p(b, 6 - w, y, w * 2 + 1, 1); p(a, 7 + (y & 1), y, Math.max(0, w - (y & 1)), 1); p(c, 6 - w + 1, y, Math.max(0, w - 2), y < 5 ? 1 : 0); } });
    tree('b0', '#4b5f22', '#6d8a30', '#95ad45'); tree('b1', '#56631f', '#7f8f2e', '#aebb4c'); tree('b2', '#7e4a1a', '#b8742a', '#dca046');
    const fir = (n, a, b, c) => mk(n, 11, 16, p => { p('#2a130a55', 1, 14, 9, 2); p('#2a130a', 4, 12, 3, 3); for (let y = 0; y < 13; y++) { const w = (y < 5 ? y : y < 9 ? y - 2 : y - 5) * .62 + .6 | 0; p('#2a130a', 5 - w - 1, y, w * 2 + 3, 1); if (y) { p(b, 5 - w, y, w * 2 + 1, 1); p(a, 6, y, w, 1); p(c, 5 - w, y, Math.max(1, w - 1), 1); } } });
    fir('f0', '#33471f', '#4d6a2b', '#6f8f3b'); fir('f1', '#5d7466', '#a9b9a6', '#fffaf0');
    mk('palme', 13, 15, p => { p('#2a130a55', 4, 13, 8, 2); for (let y = 5; y < 14; y++) p('#6f3f1c', 6 + (y > 9 ? 0 : 1), y, 2, 1); for (const [x, y, w] of [[1, 3, 5], [7, 3, 6], [0, 5, 4], [9, 5, 4], [3, 1, 4], [7, 1, 4], [5, 4, 5]]) { p('#2a130a', x, y + 1, w, 1); p('#7f9434', x, y, w, 1); } });
    const peak = (n, w, h, snow, a, b, c) => mk(n, w + 4, h + 3, p => { const m = w * .46; for (let y = 0; y < h; y++) { const l = Math.round(m - y * m / h), r = Math.round(m + y * (w - m) / h), rid = Math.round(m + Math.sin(y * .9) * 1.2 + y * .12); p('#2a130a', l, y, r - l + 3, 1); if (y > 0) { const s = y < h * snow + (y & 1); p(s ? '#fff8ea' : c, l + 1, y, Math.max(0, rid - l), 1); p(s ? '#d8c6b0' : a, rid + 1, y, Math.max(0, r - rid + 1), 1); if (!s && y % 3 === 0) p(b, l + 2, y, Math.max(0, rid - l - 3), 1); if (!s && y % 4 === 1) p('#2a130a55', rid + 2, y, Math.max(0, r - rid - 2), 1); } } p('#2a130a55', 1, h, w + 2, 2); });
    peak('p0', 20, 16, .3, '#6b4527', '#9a7048', '#b98f61'); peak('p1', 14, 11, 0, '#6b4527', '#94693f', '#b08556'); peak('p2', 20, 16, .72, '#8e7a6c', '#bba794', '#d8c8b2');
    mk('duene', 17, 7, p => { for (let x = 0; x < 16; x++) { const y = Math.round(5 - Math.sin(x / 15 * 3.14) * 4); p('#8a5a28', x, y, 2, 1); if (x > 2) p('#f3d592', x, y + 1, 1, 1); } }); mk('gras', 7, 5, p => { p('#5a6a25', 1, 1, 1, 3); p('#5a6a25', 3, 0, 1, 4); p('#5a6a25', 5, 1, 1, 3); p('#c3cb6a', 2, 2, 1, 2); }); mk('fels', 10, 8, p => { p('#2a130a', 1, 1, 7, 6); p('#a98a6a', 2, 2, 5, 4); p('#d4b893', 2, 2, 3, 2); p('#2a130a55', 1, 7, 8, 1); });
    mk('welle', 13, 4, p => { for (let x = 0; x < 13; x++) p('#a6d3c8', x, Math.round(1.4 + Math.sin(x * .95) * 1.3), 1, 1); });
    // Orte
    mk('hoehle', 26, 21, p => { for (let y = 0; y < 19; y++) { const l = 12 - Math.round(Math.sqrt(y / 18) * 12), r = 12 + Math.round(Math.sqrt(y / 18) * 12); p('#2a130a', l, y, r - l + 2, 1); if (y > 1) { p('#b89068', l + 2, y, Math.max(0, (r - l) * .5 | 0), 1); p('#7d5534', 13, y, Math.max(0, r - 14), 1); } } p('#d9b88a', 6, 6, 4, 2); p('#d9b88a', 4, 11, 2, 2); for (let y = 8; y < 19; y++) { const w = Math.min(5, Math.round(Math.sqrt((y - 7) * 5))); p('#0c0608', 12 - w, y, w * 2 + 1, 1); } p('#67c8b8', 11, 15, 1, 2); p('#67c8b8', 14, 13, 1, 1); p('#2a130a66', 1, 19, 25, 2); });
    mk('lager', 24, 22, p => { p('#2a130a66', 2, 20, 21, 2); for (let y = 3; y < 20; y++) { const w = (y - 3) * .55 | 0; p('#2a130a', 11 - w - 1, y, w * 2 + 4, 1); p('#a3341c', 11 - w, y, w + 1, 1); p('#6e1c12', 12, y, w + 1, 1); if (y > 8 && y % 4 < 1) p('#e07a34', 11 - w, y, w, 1); } p('#0c0608', 10, 13, 4, 7); p('#2a130a', 10, 0, 1, 4); p('#2a130a', 13, 0, 1, 4); });
    mk('tor', 27, 28, p => { for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const d = Math.hypot(x, y); if (d < 13 && d > 7) p(d > 12 || d < 8 ? '#2a130a' : x + y < -4 ? '#f0bc58' : x + y < 6 ? '#c17a2c' : '#7c421a', 13 + x, 12 + y); else if (d <= 7) p((x * 3 + y * 5 & 7) < 3 ? '#8fdccb' : '#4c9f98', 13 + x, 12 + y); } p('#2a130a', 5, 24, 17, 4); p('#a98a6a', 6, 25, 15, 2); });
    mk('feuer', 17, 21, p => { p('#2a130a66', 1, 18, 15, 3); p('#2a130a', 2, 15, 13, 4); p('#8a5128', 3, 16, 11, 2); for (let y = 0; y < 14; y++) { const w = Math.round(Math.sin((y + 2) / 15 * 3.1) * 5); p('#2a130a', 8 - w - 1, y + 2, w * 2 + 3, 1); } for (let y = 1; y < 14; y++) { const w = Math.round(Math.sin((y + 2) / 15 * 3.1) * 4.4); p('#e8702a', 8 - w, y + 2, w * 2 + 1, 1); if (y > 4) p('#ffd06a', 8 - (w >> 1), y + 2, (w >> 1) * 2 + 1, 1); if (y > 8) p('#fff6d8', 7, y + 2, 3, 1); } });
    mk('feind', 15, 16, p => { p('#2a130a', 1, 0, 13, 11); p('#2a130a', 3, 11, 9, 4); p('#f3e2c0', 2, 1, 11, 9); p('#f3e2c0', 4, 10, 7, 4); p('#a3231a', 4, 4, 3, 3); p('#a3231a', 9, 4, 3, 3); p('#2a130a', 7, 8, 1, 2); p('#2a130a', 5, 11, 1, 3); p('#2a130a', 7, 11, 1, 3); p('#2a130a', 9, 11, 1, 3); });
    mk('fund', 15, 15, p => { for (let y = -7; y <= 7; y++) { const w = 7 - Math.abs(y); p('#2a130a', 7 - w, 7 + y, w * 2 + 1, 1); if (w > 1) { p('#86f0dc', 7 - w + 1, 7 + y, w * 2 - 1, 1); p('#3f9c94', 7, 7 + y, w, 1); } } });
  }

  /* ---------- Gelaende ---------- */
  const lands = new Map();
  function land(m) {
    const ex = m === EARTH ? G.ex : '', old = lands.get(m.id || 'erde'); if (old && old.ex === ex && old.m === m) return old.c; if (!T1) { T1 = tab(.13, 3); T2 = tab(.13, 41); T3 = tab(.035, 77); paintIcons(); }
    const W = m.w * K, H = m.h * K, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, cl = new Uint8Array(W * H), ds = new Uint8Array(W * H), mask = new Float32Array(W * H).fill(1), CW = 128, cn = m.w >> 3;
    if (ex) { const e = (a, b) => a < 0 || b < 0 || a >= cn || b >= cn ? 0 : +ex[b * cn + a], S = 8 * K; for (let y = 0; y < H; y++) { const v = y / S - .5, b = Math.floor(v), q = v - b; for (let a = 0; a < W; a++) { const u = a / S - .5, i = Math.floor(u), r = u - i; mask[y * W + a] = (e(i, b) * (1 - r) + e(i + 1, b) * r) * (1 - q) + (e(i, b + 1) * (1 - r) + e(i + 1, b + 1) * r) * q; } } }
    if (!ex) for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) mask[y * W + a] = Math.min(1, Math.min(a, y, W - 1 - a, H - 1 - y) / 34 + at(T3, a, y) * .3);
    for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) { const i = y * W + a; if (mask[i] > .02) { const tx = Math.max(0, Math.min(m.w - 1, (a + (at(T1, a, y) - .5) * 11) / K | 0)), ty = Math.max(0, Math.min(m.h - 1, (y + (at(T2, a, y) - .5) * 11) / K | 0)); cl[i] = m.g[ty * m.w + tx]; } }
    const wet = m === EARTH ? g => g < 2 : g => SOLID.has(g);                       // Abstand zur Kueste fuer Tuschelinien
    for (let i = 0; i < cl.length; i++) ds[i] = wet(cl[i]) ? 60 : 0; for (let y = 1; y < H; y++) for (let a = 1; a < W; a++) { const i = y * W + a; if (ds[i]) ds[i] = Math.min(ds[i], ds[i - 1] + 1, ds[i - W] + 1); } for (let y = H - 2; y >= 0; y--) for (let a = W - 2; a >= 0; a--) { const i = y * W + a; if (ds[i]) ds[i] = Math.min(ds[i], ds[i + 1] + 1, ds[i + W] + 1); }
    for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) {
      const i = y * W + a, o = i * 4, f = mask[i] + (at(T1, a * 2, y * 2) - .5) * .34; if (f < .3) continue; let q, al = 255;
      if (f < .43) { q = [110, 64, 30]; al = (f - .3) / .13 * 90 + ((a + y) % 5 === 0 ? 40 : 0); } else if (f < .455) q = INK;
      else {
        const g = cl[i], P_ = pal(g, m), n = at(T3, a, y) * .7 + at(T2, a, y) * .3 + ((a ^ y) & 1) * .05, v = n < .42 ? 0 : n < .6 ? 1 : 2; q = P_[v]; const D = ds[i];
        if (m === EARTH) { if (D && D < 2) q = INK; else if (D === 4 || D === 5) q = [150, 205, 196]; else if (D === 10 && at(T1, a, y) > .4) q = [104, 170, 166]; } else if (D === 1) q = INK;
        if (!D && i > W && ds[i - W]) q = q.map(c => c * .72);
        if (!D && g !== cl[i + 1] && !wet(cl[i + 1]) && (a + y) % 3) q = q.map(c => c * .8);
        if (f < .56) { const k = .72 + (f - .455) * 2.6; q = [q[0] * k + 20 * (1 - k), q[1] * k + 8 * (1 - k), q[2] * k]; }
      }
      d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = al;
    }
    x.putImageData(im, 0, 0);
    const put = (n, a, b) => { const q = icons[n]; x.drawImage(q, Math.round(a - q.width / 2), Math.round(b - q.height)); }, see = (a, b) => (mask[Math.min(H - 1, b | 0) * W + Math.min(W - 1, a | 0)] || 0) > .66, frei = (a, b) => m !== EARTH || !G.towns.some(t => (t.m || 'erde') === 'erde' && Math.hypot(t.x - a, t.y - b) < 13);
    for (let y = 1; y < m.h - 1; y++) for (let a = 1; a < m.w - 1; a++) {
      const g = m.g[y * m.w + a], h = Art.hash(a, y, 5), px = (a + .5 + (Art.hash(a, y, 6) - .5) * .8) * K, py = (y + .9 + (Art.hash(a, y, 7) - .5) * .6) * K; if (!see(px, py)) continue;
      if (m !== EARTH) { const n = m.o[y * m.w + a]; if (n && n.k === 'baum' && h < .6) put(n.v === 1 ? 'f1' : h < .3 ? 'b0' : 'b1', px, py); else if (n && (n.k === 'stein' || n.k === 'mstein' || NODES[n.k] && NODES[n.k].wall) && h < .3) put('fels', px, py); continue; }
      if (g === 0 || g === 1) { if (h < .012 && ds[Math.min(H - 1, py | 0) * W + (px | 0)] > 12) put('welle', px, py); continue; } if (!frei(a, y)) continue;
      if (g === 4) { if (h < .3) put(h < .09 ? 'f0' : h < .2 ? 'b0' : 'b1', px, py); } else if (g === 3) { if (h < .022) put(h < .008 ? 'b1' : h < .01 ? 'b2' : 'b0', px, py); else if (h > .95) put('gras', px, py); }
      else if (g === 5) { if (h < .075) put(h < .035 ? 'p0' : 'p1', px, py); } else if (g === 6) { if (h < .03) put('p2', px, py); else if (h < .13) put('f1', px, py); } else if (g === 2 && ds[Math.max(0, (py | 0) - 12) * W + (px | 0)] === 0) { if (h < .035) put('duene', px, py); else if (h < .045) put('palme', px, py); }
    }
    lands.set(m.id || 'erde', { c, ex, m }); return c;
  }

  /* ---------- Orte ---------- */
  const wo = () => M.welt ? M : EARTH, da = f => G.ex[(f.y >> 7) * 24 + (f.x >> 7)] === '1';
  const ich = () => M === EARTH || M.welt ? P : P.cave && M.depth ? P.cave : { x: CX * 16, y: CY * 16 };
  function orte() {
    const m = wo(), L = []; if (m === EARTH) {
      for (const f of EARTH.f) { if (f.t === 'cave' && da(f)) L.push({ k: 'hoehle', id: 'c' + f.id, x: f.x, y: f.y, n: tr('Höhle ') + (f.id + 1), d: 'Hier geht es unter die Erde, zu Erz und Truhen.', f }); if (f.t === 'camp' && G.age > 0 && da(f) && (G.gt.camps[f.id] || 0) < G.time) L.push({ k: 'lager', id: 'l' + f.id, x: f.x, y: f.y, n: 'Räuberlager', d: 'Hier lauern Räuber. Komm bewaffnet.' }); }
      for (const g of Wander.wait()) L.push({ k: 'feuer', id: 'w' + g.id, x: g.x, y: g.y, n: Wander.ART[g.k].n, d: 'Menschen rasten hier draußen. Rede mit ihnen und lade sie ein.', g }); if (EARTH.ruine && G.age > 4) L.push({ k: 'tor', id: 'tor', x: EARTH.ruine[0] * 16 + 8, y: EARTH.ruine[1] * 16 + 8, n: G.gt.ring < 2 ? 'Vergrabenes Tor' : 'Sternentor', d: G.gt.ring < 2 ? 'Etwas aus Bronze ragt hier aus dem Sand.' : 'Hier wurde das Sternentor gefunden.' });
    } else { L.push({ k: 'tor', id: 'tor', x: m.gx * 16 + 8, y: m.gy * 16 + 8, n: 'Sternentor', d: 'Dein Weg nach Hause.' }); for (const f of m.f) if (f.t === 'teil' || f.t === 'npc' || f.t === 'schrein' && !G.opened[f.id]) L.push({ k: 'fund', id: 'f' + f.x + f.y, x: f.x, y: f.y, n: f.t === 'npc' ? 'Bewohner' : 'Fund', d: f.t === 'npc' ? 'Hier wartet jemand auf dich.' : 'Hier gibt es etwas zu entdecken.' }); }
    for (const t of G.towns) if ((t.m || 'erde') === (m.id || 'erde')) L.push({ k: 'stadt', id: 't' + t.id, x: t.x * 16 + 8, y: (t.y + 2) * 16 + 8, n: t.n, d: `${G.b.filter(b => (b.c || 0) === t.id).length} Gebäude`, own: 1 });
    return L;
  }

  /* ---------- Ansicht ---------- */
  const cv = document.createElement('canvas'), minis = new Map(); cv.id = 'mapc'; cv.tabIndex = 0; let z = 0, vx = 0, vy = 0, last = '', raf = 0, drag = null, sel = null, L = [], ptr = new Map(), pin = 0;
  const mini = b => { const k = b.t + buildStyle(b.t, b.l) + '_' + b.v; if (!minis.has(k)) { const o = Sprites.house(b.t, b.l, 0, b.v).out, s = .3, c = document.createElement('canvas'); c.width = Math.ceil(o.width * s); c.height = Math.ceil(o.height * s); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(o, 0, 0, c.width, c.height); minis.set(k, c); } return minis.get(k); };
  const Z = [.5, 1, 2, 3], dpr = () => Math.max(1, Math.round(devicePixelRatio || 1)), W_ = () => cv.width, clampV = () => { const m = wo(), a = W_() / z / 2, b = cv.height / z / 2, w = m.w * K, h = m.h * K, q = 60 / z; vx = w + 2 * q < 2 * a ? w / 2 : Math.max(a - q, Math.min(w - a + q, vx)); vy = h + 2 * q < 2 * b ? h / 2 : Math.max(b - q, Math.min(h - b + q, vy)); };
  const toMap = e => { const r = cv.getBoundingClientRect(), s = cv.width / r.width; return [((e.clientX - r.left) * s - cv.width / 2) / z + vx, ((e.clientY - r.top) * s - cv.height / 2) / z + vy, s]; };
  function zoom(d, e) { const o = z, i = Z.map(q => q * dpr()).indexOf(z), n = Z[Math.max(0, Math.min(3, i + d))] * dpr(); if (n === o) return; const [mx, my] = e ? toMap(e) : [vx, vy]; vx = mx - (mx - vx) * o / n; vy = my - (my - vy) * o / n; z = n; clampV(); }
  const mitte = () => { const p = ich(); vx = p.x / 16 * K; vy = p.y / 16 * K; clampV(); };
  function label(c, s, x, y, own) { c.font = (own ? 20 : 16) * dpr() + 'px Jersey20,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width / 2 + 8 * dpr() | 0, h = (own ? 13 : 10) * dpr(); x |= 0; y |= 0; if (own) { c.fillStyle = '#2a130a'; c.fillRect(x - w - 2 * dpr(), y - h - 2 * dpr(), w * 2 + 4 * dpr(), h * 2 + 4 * dpr()); c.fillStyle = '#8e2415'; c.fillRect(x - w, y - h, w * 2, h * 2); c.fillStyle = '#c4452a'; c.fillRect(x - w, y - h, w * 2, 2 * dpr()); c.fillStyle = '#fff0cf'; c.fillText(s, x, y + dpr()); } else { c.lineJoin = 'round'; c.lineWidth = 4 * dpr(); c.strokeStyle = '#f3dfb0'; c.strokeText(s, x, y); c.fillStyle = '#2a130a'; c.fillText(s, x, y); } }
  function rose(c, x, y, r) { const u = dpr(); c.save(); c.translate(x, y); c.fillStyle = '#e9cf98e0'; c.beginPath(); c.arc(0, 0, r * 1.12, 0, 7); c.fill(); c.strokeStyle = '#2a130a'; c.lineWidth = u * 1.5; c.beginPath(); c.arc(0, 0, r * .78, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const l = i & 1 ? r * .55 : r; for (const s of [0, 1]) { c.fillStyle = s ? '#2a130a' : i === 0 ? '#c4452a' : '#d8953c'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l); c.lineTo((s ? 1 : -1) * r * .17, -r * .19); c.fill(); } c.rotate(Math.PI / 4); } c.restore(); c.font = 18 * u + 'px Jersey20,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4 * u; c.strokeStyle = '#f3dfb0'; c.strokeText('N', x, y - r - 7 * u); c.fillStyle = '#8e2415'; c.fillText('N', x, y - r - 7 * u); }
  // Papier: nahtlos gekachelt, zwei Groessen uebereinander, damit man die Kachel nicht sieht
  const papiere = {}; const papier = (S, st) => { if (papiere[S]) return papiere[S]; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data, A = nahtlos(S, .02, 300), B = nahtlos(S, .09, 340); for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const o = (b * S + a) * 4, h = Art.hash(a, b, 9), k = 1 + (A(a, b) - .5) * .2 + (B(a, b) - .5) * .12 + (h > .965 ? -.09 : h < .02 ? .05 : 0) + ((a + b) & 1) * .012; d[o] = 214 * k; d[o + 1] = 176 * k; d[o + 2] = 116 * k; d[o + 3] = st; } x.putImageData(im, 0, 0); return papiere[S] = c; };
  function paint(t) {
    const m = wo(), base = land(m), c = cv.getContext('2d'), w = cv.width, h = cv.height, u = dpr(), X = a => (a / 16 * K - vx) * z + w / 2, Y = b => (b / 16 * K - vy) * z + h / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = z < u; const ox = w / 2 - vx * z, oy = h / 2 - vy * z; for (const [S, a] of [[307, 255], [211, 120]]) { const p = c.createPattern(papier(S, a), 'repeat'), q = Math.max(u, z); p.setTransform(new DOMMatrix([q, 0, 0, q, ox, oy])); c.fillStyle = p; c.fillRect(0, 0, w, h); }
    c.drawImage(base, Math.round(ox), Math.round(oy), base.width * z, base.height * z);
    if (OM === m && OM.pt && z >= u) { c.fillStyle = '#7e4c28'; const s = Math.ceil(K * z); for (const k of OM.pt) c.fillRect(X((k % m.w) * 16) | 0, Y((k / m.w | 0) * 16) | 0, s, s); }
    const B = G.b.filter(b => (b.m || 'erde') === (m.id || 'erde')).sort((a, b) => a.y - b.y); for (const b of B) { const i = mini(b), s = z * (z < u ? 1.25 : 1); c.drawImage(i, Math.round(X((b.x + BUILD[b.t].s / 2) * 16) - i.width * s / 2), Math.round(Y((b.y + BUILD[b.t].s) * 16 + 6) - i.height * s), i.width * s, i.height * s); }
    c.imageSmoothingEnabled = false; const sc = Math.max(u, z >= 2 * u ? 1.5 * u : u);
    if (m.welt) for (const q of m.mobs) if (q.feind) { const i = icons.feind, s = MOBINFO[q.k].boss ? 1.6 * u : .8 * u; c.drawImage(i, X(q.x) - i.width * s / 2, Y(q.y) - i.height * s, i.width * s, i.height * s); }
    L = orte(); for (const o of L) if (icons[o.k]) { const i = icons[o.k], s = sc * (z < u ? .8 : 1), bo = o.k === 'feuer' ? Math.sin(t / 180) * u : 0; if (sel && sel.id === o.id) { c.strokeStyle = '#fff3c8'; c.lineWidth = 3 * u; c.beginPath(); c.arc(X(o.x), Y(o.y) - i.height * s / 2, i.width * s * .75 + Math.sin(t / 200) * 2 * u, 0, 7); c.stroke(); } c.drawImage(i, Math.round(X(o.x) - i.width * s / 2), Math.round(Y(o.y) - i.height * s + bo), i.width * s, i.height * s); }
    for (const o of L) if (o.own) label(c, o.n, X(o.x), Y(o.y + 40) + 16 * u, 1); else if (z > u || sel && sel.id === o.id) label(c, tr(o.n), X(o.x), Y(o.y) + 10 * u);
    if (sel && sel.id === 'ziel') { const a = X(sel.x), b = Y(sel.y), q = Math.abs(Math.sin(t / 260)) * 5 * u; c.fillStyle = '#2a130a'; c.fillRect(a - 2 * u, b - 26 * u - q, 4 * u, 26 * u + q); c.fillStyle = '#c4452a'; c.fillRect(a + 2 * u, b - 26 * u - q, 14 * u, 10 * u); c.fillStyle = '#e8702a'; c.fillRect(a + 2 * u, b - 26 * u - q, 14 * u, 3 * u); }
    { const p = ich(), a = Math.round(X(p.x)), b = Math.round(Y(p.y)), i = Sprites.person(Math.max(0, G.age), 0, (t / 160 | 0) % 4, G.hair), r = (t / 1100) % 1; c.strokeStyle = `rgba(255,240,190,${1 - r})`; c.lineWidth = 3 * u; c.beginPath(); c.ellipse(a, b, (6 + r * 24) * u, (3 + r * 13) * u, 0, 0, 7); c.stroke(); c.drawImage(i, a - i.width * u / 2, b - i.height * u + 4 * u, i.width * u, i.height * u); const q = b - (i.height + 8) * u + Math.round(Math.sin(t / 220) * 3) * u; c.fillStyle = '#2a130a'; for (let y = 0; y < 9; y++) c.fillRect(a - (9 - y) * u, q + y * u, (9 - y) * 2 * u, u); c.fillStyle = '#ffcf4a'; for (let y = 1; y < 7; y++) c.fillRect(a - (7 - y) * u, q + y * u, (7 - y) * 2 * u, u); }
    // Rahmen und Kompass
    const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .45, w / 2, h / 2, Math.hypot(w, h) * .56); g.addColorStop(0, 'rgba(60,20,6,0)'); g.addColorStop(1, 'rgba(60,20,6,.5)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a130a'; c.lineWidth = 2 * u; c.strokeRect(7 * u, 7 * u, w - 14 * u, h - 14 * u); c.fillStyle = '#2a130a'; for (let a = 0; a < w; a += 28 * u) { c.fillRect(a, 2 * u, 14 * u, 4 * u); c.fillRect(a, h - 6 * u, 14 * u, 4 * u); } for (let b = 0; b < h; b += 28 * u) { c.fillRect(2 * u, b, 4 * u, 14 * u); c.fillRect(w - 6 * u, b, 4 * u, 14 * u); }
    rose(c, w - 46 * u, h - 44 * u, 26 * u);
  }
  function show() {   // nach jedem Neuzeichnen des Fensters: Leinwand einsetzen
    const b = $('#mapw'); if (!b) return; if (cv.parentNode !== b) b.prepend(cv); const r = b.getBoundingClientRect(), u = dpr(), w = Math.max(64, Math.round(b.clientWidth * u)), h = Math.max(64, Math.round(b.clientHeight * u)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const k = (wo().id || 'erde') + G.seed + u; if (last !== k || !z) { last = k; z = u; if (wo() === EARTH && r.width < 520) z = u; mitte(); sel = null; } clampV(); cancelAnimationFrame(raf); let n = 0; const loop = t => { if (!cv.isConnected || UI.view() !== 'karte') return; raf = requestAnimationFrame(loop); if (drag || t - n > 45) { n = t; paint(t); } }; loop(performance.now());
  }
  cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); if (drag) drag.far = 99; } else drag = { x: e.clientX, y: e.clientY, vx, vy, far: 0 }; e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), at_ = { clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }; if (d > pin * 1.4) { zoom(1, at_); pin = d; } else if (d < pin / 1.4) { zoom(-1, at_); pin = d; } return; } if (!drag) return; const s = cv.width / cv.getBoundingClientRect().width / z, dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (drag.far > 6) { vx = drag.vx - dx * s; vy = drag.vy - dy * s; clampV(); } });
  const up = e => { if (!ptr.delete(e.pointerId)) return; const d = drag; if (!ptr.size) drag = null; if (d && d.far <= 6 && e.type === 'pointerup') tippe(e); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1, e); }, { passive: false });
  function tippe(e) {
    const [x, y, s] = toMap(e), X = x / K * 16, Y = y / K * 16, m = wo(); let b = null, bd = 26 * s / z / K * 16; for (const o of L) { const d = Math.hypot(o.x - X, o.y - (o.own ? 0 : 20) - Y); if (d < bd) { bd = d; b = o; } }
    if (!b) { const tx = X >> 4, ty = Y >> 4; if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h || m === EARTH && !da({ x: X, y: Y })) b = null; else b = { id: 'ziel', x: X, y: Y, n: wet(m, tx, ty) ? 'Wasser' : LANDN[m.g[ty * m.w + tx]] || 'Fremdes Land', d: '', no: wet(m, tx, ty) }; } sel = b; snd('click'); UI.redraw();
  }
  const wet = (m, x, y) => SOLID.has(m.g[y * m.w + x]), LANDN = { 2: 'Sand', 3: 'Wiese', 4: 'Wald', 5: 'Hügel', 6: 'Schnee' };
  Object.assign(A, {
    'k-zoom': v => { if (+v) zoom(+v); else mitte(); }, 'k-geh': () => { const o = sel; if (!o) return; UI.close(); if (o.g) return Wander.walk(o.g); if (M !== wo()) goHome(); stop(); let g = null, bd = 1e9; const p = findPath((x, y) => { const d = Math.hypot(x * 16 + 8 - o.x, y * 16 + 8 - o.y); if (d < bd) { bd = d; g = [x, y]; } return d < 14; }, 40000), q = p || g && bd < 90 && findPath((x, y) => x === g[0] && y === g[1], 40000); if (q && q.length) P.path = q; else if (!q) UI.toast('Dorthin führt kein Weg.'); },
  });
  const leg = (k, n) => `<span class="lg"><canvas data-ico="${k}" width="28" height="28"></canvas>${n}</span>`;
  function view() {
    const m = wo(), o = sel, cave = o && o.f && G.tech.wege; return ['Karte', `<div id="mapw"><div class="mz">${btn('k-zoom', 1, '+')}${btn('k-zoom', -1, '−')}${btn('k-zoom', 0, ic('home') + '<span class="sr">Zu mir</span>')}</div></div>
      <div class="mi">${o ? `<div class="grow"><b${o.own ? ' translate="no"' : ''}>${esc(o.own ? o.n : tr(o.n))}</b> <span class="dim">${esc(tr(o.d))}</span></div>${o.no ? '' : btn('k-geh', '', 'Hinlaufen', { c: 'go' })}${cave ? btn('cave', o.f.id, 'Sofort hinreisen') : ''}` : `<p class="dim grow">Ziehen zum Verschieben, Mausrad oder + und − zum Vergrößern. Tippe auf einen Ort, um hinzulaufen.</p>`}${btn('home', '', 'Nach Hause')}</div>
      <div class="ml">${m === EARTH ? leg('hoehle', 'Höhle') + (G.age > 0 ? leg('lager', 'Räuberlager') : '') + leg('feuer', 'Rastende Menschen') + (G.age > 4 ? leg('tor', 'Sternentor') : '') : leg('tor', 'Sternentor') + leg('feind', 'Gegner') + leg('fund', 'Funde und Bewohner')}</div>`];
  }
  function after() { show(); for (const c of root.querySelectorAll('[data-ico]')) if (!c.done) { c.done = 1; const i = icons[c.dataset.ico], x = c.getContext('2d'); if (i) { x.imageSmoothingEnabled = false; x.drawImage(i, (28 - i.width) >> 1, (28 - i.height) >> 1); } } }
  return { view, after, land };
})();
