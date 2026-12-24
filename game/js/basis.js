'use strict';
/* Die Basis unter dem Berg: Grundriss, Boden, Waende und Einrichtung des Torbunkers, dazu Alarm und Angriffe durch das Tor.
   Der Torsaal liegt oben, dahinter der Leitstand mit Fensterfront. Zwei Gaenge verbinden die Raeume, ganz unten liegt der Hangar. */
(() => {
  const { C, RAMP: Q, lev, hash, noise, Buf } = Art, WARM = [255, 190, 110], ROT = [255, 60, 30], COOL = [130, 230, 220];
  // Lage der Raeume in Kacheln. t: Tuer nach unten (1) oder oben (0) zum Gang
  const ORT = {
    tor: [36, 4, 31, 21], leit: [42, 28, 19, 8], quart: [25, 26, 10, 10, 1], waffen: [14, 26, 9, 10, 1], archiv: [3, 26, 9, 10, 1], kranken: [68, 26, 10, 10, 1],
    labor: [3, 44, 9, 10, 0], kern: [14, 44, 9, 10, 0], schild: [25, 44, 10, 10, 0], lift: [46, 44, 11, 7, 0], halle: [68, 44, 12, 10, 0], werft: [30, 59, 43, 13, 0],
  };
  for (const id in ORT) { const [x, y, w, h] = ORT[id]; Object.assign(ROOMS[id], { x, y, w, h }); }
  const NR = { tor: '1', leit: '2', quart: '11', waffen: '12', archiv: '13', kranken: '21', kantine: '22', schiess: '23', labor: '31', kern: '32', schild: '33', lift: '4', halle: '41', fuhr: '42', werft: '5' };
  SOLID.add(43);

  genBunker = function (rooms) {
    const W = 105, H = 74, m = blank('bunker', W, H, 12), fill = (x, y, w, h, g) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) m.g[(y + b) * W + x + a] = g; }; m.deco = []; m.folk = []; m.lights = []; m.alarm = [];
    const block = (x, y, w, h = 1) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) m.o[(y - b) * W + x + a] = { k: 'block', dead: 0 }; }, put = (k, x, y, w, a, h) => { m.deco.push({ k, a, x: (x + w / 2) * 16, y: (y + 1) * 16 }); if (h !== 0) block(x, y, w, h || 1); };
    const licht = (x, y, r, a = .9, c) => { const l = { x: x * 16, y: y * 16, r, a, c, c0: c, a0: a }; m.lights.push(l); return l; }, sirene = (x, y) => { put('sirene', x, y, 1, 0, 0); m.alarm.push(licht(x + .5, y + .6, 150, .01, ROT)); };
    const mann = (x, y, n = 1) => { for (let i = 0; i < n; i++) m.folk.push({ mensch: 1, x: (x + i * 2) * 16, y: y * 16, hx: (x + i * 2) * 16, hy: y * 16, w: 1 + i, vx: 0, vy: 0, fr: 0 }); }, schild = (id, x, y) => m.deco.push({ k: 'nummer', a: NR[id], x: x * 16, y: y * 16 });
    // Gaenge: 13 Beton, 45 mit Leitlinien
    fill(3, 38, 99, 4, 13); fill(3, 40, 99, 1, 45); fill(37, 25, 4, 13, 13); fill(62, 25, 4, 13, 13); fill(59, 42, 4, 17, 13); for (let i = 0; i < 12; i++) licht(7 + i * 8.4, 39.5, 150, .75); licht(39, 31, 130, .7); licht(64, 31, 130, .7); licht(61, 48, 130, .7); licht(61, 55, 130, .7);
    for (const x of [20, 44, 58, 84]) sirene(x, 37); for (const x of [36, 66]) { put('rohr', x - (x < 50 ? 0 : 0), 37, 1, 0, 0); }
    for (const x of [13, 36, 66, 81]) put('spind', x - 1, 38, 2); put('kiste', 100, 38, 2); put('kiste', 3, 41, 2); for (const x of [18, 64, 90]) mann(x, 40, 2);
    for (const id in ROOMS) {
      const R = ROOMS[id], l = rooms[id] || 0, X = R.x, Y = R.y, w = R.w, h = R.h, mid = X + (w >> 1), top = ORT[id][4], yg = id === 'werft' ? 57 : top ? 36 : 42;
      if (id === 'tor' || id === 'leit') continue; const D = { quart: 14, halle: 14, archiv: 18, kranken: 47, werft: 46 }[id] || 40;
      if (!l) { fill(mid - 1, yg, 3, 2, 19); const y = top ? 38 : id === 'werft' ? 56 : 41; m.f.push({ t: 'plan', room: id, x: mid * 16 + 8, y: y * 16 + 14, r: 26 }); m.deco.push({ k: 'schild0', x: mid * 16 + 8, y: (y + (top ? 0 : 1)) * 16 + 6 }); if (id === 'werft') fill(50, 55, 9, 2, 13), licht(54, 56, 110, .7); continue; }
      fill(X, Y, w, h, D); fill(mid - 1, yg, 3, 2, 42); licht(X + w / 2, Y + h / 2, 70 + Math.min(18, w) * 20, 1); if (w > 12) { licht(X + 6, Y + h / 2, 260, .9); licht(X + w - 6, Y + h / 2, 260, .9); } schild(id, mid + 2.6, top ? 38 : Y);
      if (id === 'werft') { fill(50, 55, 9, 2, 13); }
      const f = (t, x, y, o) => m.f.push({ t, room: id, x: x * 16 + 8, y: y * 16 + 14, r: 28, ...o });
      if (id === 'kranken') { for (let i = 0; i < 4; i++) put('liege', X + i * 2.6 | 0, Y + 3, 2); put('regal', X, Y, 4); put('labor', X + 5, Y, 5); f('raum', X + 5, Y + 6); }
      if (id === 'quart') { for (let i = 0; i < 4; i++) put('bett', X + i * 2.6 | 0, Y + 3, 2); for (let i = 0; i < 4; i++) put('bett', X + i * 2.6 | 0, Y + 7, 2); for (let i = 0; i < 4; i++) put('spind', X + i * 2, Y, 2); f('raum', X + 5, Y + 4); }
      if (id === 'waffen') { put('waffen', X, Y, 4); put('waffen', X + 5, Y, 4); put('kiste', X, Y + 6, 2); put('kiste', X + 7, Y + 6, 2); put('kiste', X + 7, Y + 7, 2); put('tisch', X + 3, Y + 6, 3); f('raum', X + 4, Y + 1); }
      if (id === 'archiv') { put('regal', X, Y, 4); put('regal', X + 5, Y, 4); put('regal', X, Y + 8, 4); put('karte', X + 3, Y + 5, 4); f('raum', X + 4, Y + 1); }
      if (id === 'labor') { put('labor', X + 2, Y + 5, 5); put('regal', X, Y, 4); put('server', X + 6, Y, 3); f('raum', X + 4, Y + 6); }
      if (id === 'kern') { put('kern', X + 2, Y + 5, 5, 0, 2); put('server', X, Y, 3); put('server', X + 6, Y, 3); f('raum', X + 4, Y + 6); licht(X + 4.5, Y + 4, 210, 1, [255, 130, 60]); }
      if (id === 'schild') { put('schild', X + 3, Y + 5, 4); put('server', X, Y, 3); put('server', X + 7, Y, 3); f('raum', X + 5, Y + 6); licht(X + 5, Y + 3, 170, .9, COOL); }
      if (id === 'lift') { put('lift', X + 3, Y + 4, 5); f('lift', X + 5, Y + 5); put('spind', X, Y, 2); put('spind', X + 9, Y, 2); m.sx = (X + 5) * 16 + 8; m.sy = (Y + 6) * 16 + 10; }
      if (id === 'halle') { put('tafel', X + 2, Y + 5, 7); for (let i = 0; i < 6; i++) put('fahne', X + [0, 1, 3, 8, 10, 11][i], Y, 1, i); f('raum', X + 5, Y + 6); }
      if (id === 'werft') { put('kran', X + 13, Y + 8, 9); f('raum', X + 17, Y + 9); for (const x of [0, 2, 39, 41]) put('kiste', X + x, Y + 11, 2); put('kiste', X, Y + 10, 2); put('tank', X + 38, Y + 2, 3); put('tank', X + 34, Y + 2, 3); put('server', X + 2, Y, 3); put('server', X + 6, Y, 3); m.werft = { x: (X + 17.6) * 16, y: (Y + 5) * 16 }; mann(X + 8, Y + 7, 3); mann(X + 28, Y + 8, 2); }
      if (id !== 'lift' && id !== 'werft') mann(X + w / 2, Y + h - 1.6);
    }
    // Nur zum Umsehen: Kantine, Schiessstand, Fuhrpark
    { const [X, Y] = [81, 26]; fill(X, Y, 11, 10, 47); fill(X + 4, 36, 3, 2, 42); licht(X + 5.5, Y + 5, 280, 1); schild('kantine', X + 8.1, 38); put('regal', X, Y, 4); put('labor', X + 5, Y, 5); for (const [a, b] of [[1, 4], [6, 4], [1, 7], [6, 7]]) put('tisch', X + a, Y + b, 3, 1); mann(X + 3, Y + 5, 3); }
    { const [X, Y] = [94, 26]; fill(X, Y, 8, 10, 40); fill(X + 3, 36, 3, 2, 42); licht(X + 4, Y + 5, 230, .9); schild('schiess', X + 7.1, 38); for (const a of [1, 4, 6]) put('scheibe', X + a, Y, 1); fill(X, Y + 5, 8, 1, 42); put('waffen', X, Y + 8, 3, 0, 1); mann(X + 5, Y + 7, 2); }
    { const [X, Y] = [83, 44]; fill(X, Y, 19, 12, 46); fill(X + 8, 42, 4, 2, 42); licht(X + 5, Y + 6, 260, .9); licht(X + 14, Y + 6, 260, .9); schild('fuhr', X + 13.2, 44); put('wagen', X + 1, Y + 4, 5, 0, 2); put('wagen', X + 13, Y + 4, 5, 1, 2); put('wagen', X + 1, Y + 9, 5, 1, 2); put('tank', X + 15, Y + 9, 3); put('kiste', X + 12, Y + 10, 2); mann(X + 8, Y + 6, 2); }
    // Torsaal
    { const X = 36, Y = 4; fill(X, Y, 31, 21, 40); fill(47, 11, 9, 11, 42); fill(48, 11, 7, 11, 41); m.gx = 51; m.gy = 10; block(48, 9, 7, 2); m.f.push({ t: 'stor', x: 51 * 16 + 8, y: 10 * 16 + 8, r: 36 });
      for (const x of [X, X + 28]) { put('server', x, Y, 3); } for (const x of [X + 4, X + 24]) put('tank', x, Y + 1, 3); put('geschuetz', 41, 16, 2, 0); put('geschuetz', 60, 16, 2, 1); m.waffe = [[42 * 16, 16 * 16], [61 * 16, 16 * 16]]; for (const x of [40, 58]) put('sperre', x, 20, 4); put('kiste', X, 22, 2); put('kiste', X, 23, 2); put('kiste', X + 29, 23, 2); for (const x of [X + 1, X + 29]) sirene(x, 13); for (const x of [45, 57]) sirene(x, 5);
      licht(51.5, 9, 420, .55); licht(51.5, 17, 360, 1); licht(41, 11, 260, .9); licht(62, 11, 260, .9); licht(41, 21, 220, .85); licht(62, 21, 220, .85); mann(43, 18, 2); mann(59, 18, 2); schild('tor', 41.4, 26); }
    // Leitstand mit Blick auf das Tor
    { const X = 42, Y = 28; fill(X, Y, 19, 8, 44); fill(50, 36, 3, 2, 42); m.fenster = [44, 58]; licht(47, 31, 250, .95); licht(56, 31, 250, .95); put('konsole', X + 1, Y + 1, 5, 0); put('konsole', X + 7, Y + 1, 5, 1); put('konsole', X + 13, Y + 1, 5, 2); put('pult', X + 2, Y + 4, 5); put('pult', X + 12, Y + 4, 5); put('server', X, Y + 6, 1, 1, 1); put('server', X + 18, Y + 6, 1, 1, 1); m.f.push({ t: 'harfe', x: 51 * 16 + 8, y: 30 * 16 + 6, r: 24 }); m.f.push({ t: 'hebel', x: 58 * 16, y: 30 * 16 + 6, r: 22 }); m.f.push({ t: 'hebel', x: 45 * 16, y: 30 * 16 + 6, r: 22 }); mann(47, 32, 2); mann(55, 32, 2); schild('leit', 54.1, 38); }
    return Object.assign(m, { id: 'bunker', paint: 'bunkerJob', name: 'Torbunker', amb: [118, 98, 88], lv: 6, res: 'wissen', gate: { o: 0, lit: 0, on: 0 } });
  };

  /* ---------- Boden und Waende ---------- */
  const BETON = ['2e2320', '4a3a33', '6a564a', '8a7362', 'ac937c', 'd2ba9c'].map(h => C(h)), HELL = ['3a3430', '5c544c', '80766a', 'a0968a', 'c4baa8', 'eae2cc'].map(h => C(h)), STAHL = ['1a1a20', '2c2e36', '44474e', '64666a', '908c86', 'c8bea8'].map(h => C(h)), GELB = C('e4a024'), SCHW = C('1c1414'), LIN = [C('c03a20'), C('d89a24'), C('3a8a86')], INK = C('120a0a');
  WArt.bunkerJob = function* (m, cx, cy) {
    const T = 32, N = 8, b = new Buf(N * T, N * T), at = (x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h ? 12 : m.g[y * m.w + x], fl = g => g > 12 && g !== 19 && g !== 43;
    for (let ty = 0; ty < N; ty++) { yield; for (let tx = 0; tx < N; tx++) {
      const gx = cx * N + tx, gy = cy * N + ty, g = at(gx, gy), px = tx * T, py = ty * T, X = gx * T, Y = gy * T; let f = null;
      const fleck = (x, y) => (noise((X + x) * .05, (Y + y) * .05) - .5) * .22 + (hash(X + x, Y + y) > .985 ? -.13 : 0);
      if (g === 13 || g === 45) f = (x, y) => { const u = (X + x) % 96, v = (Y + y) % 64; if (g === 45) { const z = y - 6; if (z >= 0 && z < 18 && z % 6 < 3 && hash(X + x >> 1, Y + y >> 1, 4) > .06) return LIN[z / 6 | 0]; } return lev(BETON, u < 1 || v < 1 ? .2 : u === 1 || v === 1 ? .62 : .42 + fleck(x, y), x, y, .3); };
      else if (g === 40 || g === 46) f = (x, y) => { const u = (X + x) % 128, v = (Y + y) % 128; if (g === 46 && ((X + x) % 256 < 3 || (Y + y) % 160 < 3) && hash(X + x >> 1, Y + y >> 1, 4) > .1) return GELB; const s = u < 2 || v < 2; return lev(g === 40 ? HELL : BETON, s ? .16 : u === 2 || v === 2 ? .66 : .44 + fleck(x, y) + ((u === 8 || u === 121) && (v === 8 || v === 121) ? -.3 : 0), x, y, .3); };
      else if (g === 41) f = (x, y) => { const z = (Y + y) % 16, q = (X + x + (z > 7 ? 8 : 0)) % 16; return z % 8 === 0 ? STAHL[4] : z % 8 < 6 && q > 3 && q < 13 ? lev(STAHL, .1 + (z % 8) * .02, x, y, .3) : STAHL[z % 8 === 7 ? 1 : 3]; };
      else if (g === 42) f = (x, y) => { const q = (X + x + Y + y) % 24 < 12; return hash(X + x >> 1, Y + y >> 1, 7) > .94 ? BETON[2] : q ? GELB : SCHW; };
      else if (g === 44) f = (x, y) => lev(STAHL, (X + x) % 32 < 1 || (Y + y) % 32 < 1 ? .1 : (X + x) % 32 === 1 || (Y + y) % 32 === 1 ? .55 : .32 + fleck(x, y) * .7, x, y, .3);
      else if (g === 47) f = (x, y) => lev((X + x >> 4) + (Y + y >> 4) & 1 ? HELL : Q.teal, (X + x) % 16 < 1 || (Y + y) % 16 < 1 ? .3 : (X + x >> 4) + (Y + y >> 4) & 1 ? .8 : .5, x, y, .3);
      else if (g === 14) f = (x, y) => lev(Q.red, ((x + y) % 16 === 0 || (x - y + 64) % 16 === 0 ? .32 : .42 + (hash(x, y, 2) - .5) * .06), x, y, .2);
      else if (g === 18) f = (x, y) => lev(Q.log, y % 11 === 0 ? .2 : .5 + (hash(Y + y | 0, 0, (X + x) / 40 | 0) - .5) * .12 + (noise((X + x) * .2, (Y + y) * .9) - .5) * .16, x, y, .3);
      else if (g === 12) {
        const d1 = fl(at(gx, gy + 1)), d2 = !d1 && fl(at(gx, gy + 2)), fe = m.fenster && (gy === 26 || gy === 27) && gx >= m.fenster[0] && gx <= m.fenster[1];
        if (d1 || d2) f = (x, y) => {   // Betonwand mit Stahlkante, Rohren und Sockel
          const q = d1 ? y + 32 : y, u = X + x, pf = u % 128 < 10; if (q < 5) return STAHL[q < 2 ? 5 : q < 4 ? 3 : 1]; if (q > 58) return SCHW;
          if (fe && q > 9 && q < 50) { const r = (u - m.fenster[0] * 32) % 80; if (q < 12 || q > 47 || r < 3) return STAHL[q === 10 || r === 0 ? 5 : 3]; const s = (u + q * 1.2) % 56; return s < 5 || s > 9 && s < 12 ? Q.teal[5] : lev(Q.teal, .5 - q * .006 + (noise(u * .03, q * .1) - .5) * .2, x, q, .4); }
          if (q > 8 && q < 13) return Q.tile[q === 9 ? 4 : q === 12 ? 1 : 3]; if (q > 15 && q < 19) return STAHL[q === 16 ? 5 : q === 18 ? 2 : 4]; if (q > 48 && q < 53) return (u + q) % 20 < 10 ? GELB : SCHW;
          return lev(BETON, pf ? .72 - u % 128 * .035 : (u % 64 === 0 ? .18 : u % 64 === 1 ? .66 : .5 + fleck(x, q)) - q * .002, x, q, .3);
        }; else f = (x, y) => lev(Q.cave, .15 + (noise((X + x) * .06, (Y + y) * .06) - .5) * .3, x, y, .4);
      } else if (g === 19) f = (x, y) => lev(Q.cave, .42 + (noise((X + x) * .12, (Y + y) * .12) - .5) * .7, x, y, .4);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) b.d[(py + y) * N * T + px + x] = f ? f(x, y) : INK;
      if (fl(g)) { if (!fl(at(gx, gy - 1))) for (let q = 0; q < 9; q++) for (let x = 0; x < T; x++) b.set(px + x, py + q, C('100808', 130 - q * 14)); if (!fl(at(gx - 1, gy))) for (let q = 0; q < 6; q++) for (let y = 0; y < T; y++) b.set(px + q, py + y, C('100808', 90 - q * 14)); if (at(gx, gy + 1) === 12) b.rect(px, py + 30, T, 2, STAHL[1]); if (g === 41) { if (at(gx - 1, gy) !== 41) b.rect(px, py, 3, T, STAHL[5]).rect(px + 3, py, 1, T, STAHL[1]); if (at(gx + 1, gy) !== 41) b.rect(px + 29, py, 3, T, STAHL[4]).rect(px + 28, py, 1, T, STAHL[1]); } }
      else if (g === 12) { const r = fl(at(gx + 1, gy)), l = fl(at(gx - 1, gy)), o = fl(at(gx, gy - 1)); if (r) b.rect(px + 27, py, 5, T, STAHL[2]).rect(px + 27, py, 1, T, STAHL[4]).rect(px + 31, py, 1, T, STAHL[0]); if (l) b.rect(px, py, 5, T, STAHL[2]).rect(px, py, 1, T, STAHL[0]).rect(px + 4, py, 1, T, STAHL[4]); if (o) b.rect(px, py, T, 5, STAHL[2]).rect(px, py, T, 1, STAHL[4]); }
    } }
    return b.canvas();
  };

  /* ---------- Einrichtung ---------- */
  const schirm = (b, x, y, w, h, r, k) => { b.rect(x - 2, y - 2, w + 4, h + 4, STAHL[1]).tex(x, y, w, h, r, (a, c) => c % 3 === 0 ? .2 : k === 1 ? (Math.abs(c - h / 2 - Math.sin(a * .5) * h * .3) < 1.2 ? .95 : .3) : k === 2 ? (hash(a >> 2, c >> 1, 3) > .6 ? .85 : .28) : Math.abs(Math.hypot(a - w / 2, (c - h / 2) * 1.2) - h * .36) < 1 ? .95 : .3); };
  Object.assign(WArt.DECO, {
    konsole: a => { const b = new Buf(158, 66); b.tex(2, 34, 154, 28, STAHL, (x, y) => y < 3 ? .95 : .52 - y * .012 - (x % 38 === 0 ? .25 : 0)); for (let i = 0; i < 4; i++) schirm(b, 8 + i * 38, 5, 30, 20, [Q.teal, Q.gold, Q.leafS, Q.tile][(i + a) % 4], (i + a) % 3); b.tex(4, 28, 150, 7, STAHL, (x, y) => .85 - y * .06); for (let i = 0; i < 46; i++) b.rect(7 + (i * 3.2 | 0), 30 + (i & 1) * 2, 2, 1, [Q.red[4], Q.gold[4], Q.teal[4], HELL[4]][hash(i, a) * 4 | 0]); for (let i = 0; i < 4; i++) b.rect(20 + i * 38, 44, 10, 2, Q.gold[4]); b.lights.push([79, 16, 90, COOL, .5]); return b.outline(.36); },
    server: a => { const w = a ? 30 : 94, b = new Buf(w + 2, 74); for (let x = 0; x < w; x += 31) { b.tex(1 + x, 1, 30, 70, STAHL, (u, y) => u < 2 ? .85 : u > 27 ? .2 : y < 3 ? .9 : .32 - (y % 9 === 0 ? .2 : 0)); for (let y = 0; y < 7; y++) for (let i = 0; i < 5; i++) if (hash(x, y, i) > .35) b.rect(6 + x + i * 4, 6 + y * 9, 2, 2, [Q.leafS[5], Q.gold[4], Q.red[4], Q.teal[5]][hash(i, y, x) * 4 | 0]); } return b.outline(.36); },
    spind: () => { const b = new Buf(62, 62); for (const x of [1, 21, 41]) { b.tex(x, 1, 20, 58, Q.teal, (u, y) => u < 1 || y < 2 ? .9 : u > 18 ? .15 : .42 - y * .002).rect(x + 14, 28, 2, 6, STAHL[5]); for (let i = 0; i < 4; i++) b.rect(x + 5, 8 + i * 3, 9, 1, Q.teal[0]); } return b.outline(.38); },
    tisch: a => { const b = new Buf(90, 46); b.shadow(45, 40, 42, 5); for (const x of [8, 78]) b.rect(x, 18, 4, 22, STAHL[2]); b.tex(2, 6, 86, 18, a ? HELL : STAHL, (x, y) => y < 2 ? .98 : y > 14 ? .3 : .66 - y * .01); if (a) for (const [x, r] of [[14, Q.fallO], [38, Q.leafS], [62, Q.red]]) b.ball(x + 4, 13, 7, 4, Q.white).ball(x + 4, 12, 4, 2, r).rect(x + 14, 9, 4, 5, Q.teal[4]); else b.tex(16, 10, 22, 7, STAHL, () => .9).rect(38, 12, 16, 3, STAHL[4]).rect(60, 9, 12, 7, Q.wood[3]); return b.outline(.36); },
    tank: () => { const b = new Buf(94, 84); b.shadow(47, 78, 44, 5); for (const x of [2, 48]) { b.tex(x, 14, 42, 60, STAHL, (u, y) => .95 - Math.abs(u - 13) / 30 - (y % 20 === 0 ? .25 : 0)).ball(x + 21, 14, 21, 9, STAHL, { hi: .95 }).rect(x + 4, 38, 34, 5, GELB); for (let i = 0; i < 6; i++) b.rect(x + 5 + i * 6, 38, 3, 5, SCHW); b.ball(x + 21, 56, 5, 5, HELL).line(x + 21, 56, x + 24, 53, Q.red[4]); } return b.outline(.36); },
    geschuetz: a => { const b = new Buf(74, 66), s = a ? -1 : 1, cx = 37; b.shadow(cx, 60, 28, 5); for (const [x, y] of [[-20, 57], [20, 57], [0, 60]]) b.line(cx, 38, cx + x, y, STAHL[3], 3).line(cx, 37, cx + x, y - 1, STAHL[5]); b.tex(cx - 13, 22, 26, 18, STAHL, (x, y) => .82 - y * .025 - x * .008); for (const q of [0, 6]) b.line(cx + s * 6, 26 + q, cx + s * 32, 12 + q, STAHL[2], 3).line(cx + s * 6, 25 + q, cx + s * 32, 11 + q, STAHL[5]); b.tex(cx - 10, 12, 20, 12, Q.fallO, (x, y) => .6 - y * .02).ball(cx, 31, 4, 4, Q.red); return b.outline(.4); },
    sperre: () => { const b = new Buf(126, 44); b.shadow(63, 38, 58, 4); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) b.ball(9 + i * 13 + (j & 1) * 6, 34 - j * 9, 8, 5, Q.sand, { rough: .2, seed: i + j }); return b.outline(.4); },
    sirene: () => { const b = new Buf(26, 26); b.rect(6, 17, 14, 5, STAHL[2]).ball(13, 12, 7, 8, Q.red).ball(11, 9, 2, 3, [Q.fallO[5]]); return b.outline(.4); },
    rohr: () => { const b = new Buf(26, 70); b.tex(6, 0, 8, 66, Q.tile, x => .9 - x * .1).tex(16, 0, 5, 66, STAHL, x => .9 - x * .12); for (const y of [12, 44]) b.rect(4, y, 19, 4, STAHL[1]); return b.outline(.36); },
    scheibe: () => { const b = new Buf(34, 60); b.rect(15, 26, 4, 30, Q.wood[2]).ball(17, 18, 14, 14, Q.white).ball(17, 18, 10, 10, [Q.red[3]]).ball(17, 18, 6, 6, [Q.white[5]]).ball(17, 18, 3, 3, [Q.red[3]]); return b.outline(.4); },
    wagen: a => { const b = new Buf(160, 92), r = a ? Q.sand : Q.leafD; b.shadow(80, 82, 74, 7); for (const x of [34, 122]) b.ball(x, 72, 15, 15, Q.dark).ball(x, 72, 7, 7, STAHL); b.tex(8, 34, 144, 34, r, (x, y) => y < 2 ? .98 : .72 - y * .012 - (x % 36 === 0 ? .2 : 0)).tex(92, 12, 46, 24, r, (x, y) => .85 - y * .012).tex(98, 16, 34, 16, Q.teal, (x, y) => .8 - y * .03 + ((x + y) % 14 < 3 ? .2 : 0)).tex(10, 14, 76, 22, Q.hide, (x, y) => .75 - y * .02 - (x % 18 < 2 ? .25 : 0)).rect(148, 44, 5, 7, Q.gold[5]).rect(8, 46, 4, 6, Q.red[4]).rect(8, 62, 144, 3, STAHL[1]); b.ball(60, 52, 7, 7, [Q.white[4]]).ball(60, 52, 4, 4, Q.fallO); return b.outline(.4); },
    nummer: a => { const b = new Buf(34, 26), Z = { 0: '757', 1: '262', 2: '617', 3: '717', 4: '551', 5: '747' }; b.rect(1, 1, 32, 22, STAHL[1]).rect(3, 3, 28, 18, GELB); const G5 = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '##.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'] }, t = String(a), x0 = 17 - t.length * 5 + 1; [...t].forEach((q, i) => G5[q].forEach((z, y) => [...z].forEach((p, x) => { if (p === '#') b.rect(x0 + i * 10 + x * 3 - 1, 5 + y * 3, 3, 3, SCHW); }))); return b.outline(.36); },
  });
})();
