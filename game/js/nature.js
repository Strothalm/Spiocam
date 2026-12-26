'use strict';
/* Boden und Vorkommen (Baeume, Steine, Erze) fuer alle Jahreszeiten.
   Jahreszeit: 0 Fruehling, 1 Sommer, 2 Herbst, 3 Winter. Eine Kachel hat 32 Bildpunkte. */
const Nature = (() => {
  const { C, RAMP: Q, lev, hash, rnd, noise, Buf, mixc, dark } = Art, T = 32, CH = 8, CP = CH * T;
  const PATH = 13;
  // Hoehenordnung fuer Kanten
  const HGT = [0, 0, 2, 4, 4, 3, 4, 1, 1, 1, 1, 1, -1, 1.5, 1, 1, 1, 1, 1, 1, 2, 0, 3, -1, 2.5, 2.2, 1.6, 1.6, 1.6, 1.6,  3, 2.4, 3.6, 3.8, 3.1, 2.1, 3.3, 2.6, 3.2, 0];   // ab 30: Boeden der Torwelten, 39 schwarzes Wasser
  const LAVA = [Q.red[1], Q.red[2], Q.fallO[3], Q.gold[3], Q.gold[4]], RUST = [Q.brick[1], Q.brick[2], Q.dirt[4], Q.tile[3], Q.tile[4]];
  const PILZ = ['2a1826', '4a2a3c', '6c3f54', '8e586c', 'b07c88', 'd8b0a0'].map(h => C(h)), BLUETE = ['4a3a20', '7a5a3a', 'a8745a', 'd09a86', 'ecc0ac', 'fff0dc'].map(h => C(h)), KORALL = ['5a2418', '8c4430', 'c0704c', 'e09a70', 'f4c498', 'ffe8c8'].map(h => C(h)), HEIDE = ['1e1c16', '37321f', '544a2a', '756338', '9a8248', 'c8ac62'].map(h => C(h)), STERN = ['0e0a1c', '1c1430', '2e2046', '46305e', '644a7c', '9478a4'].map(h => C(h)), TINTE = ['06080e', '0c121c', '14202c', '20343e', '345056', '6a8a86'].map(h => C(h));
  const BRONZE = C('ba7424');
  const GRASS = [Q.grassS, Q.grassU, Q.grassH, Q.grassW];
  const TRITT = ['4a2a18', '6b4022', '8a5a30', 'a87440', 'c08c52', 'd6a86a'].map(h => C(h));
  const PATHS = [Q.dirt, Q.dirt, Q.dirt, Q.rock, Q.stone, Q.stone, Q.slate, Q.slate, Q.stone, Q.stone, Q.marble, Q.marble];
  // Pflaster aus unregelmaessigen Steinen: jeder Stein waechst um einen verrueckten Mittelpunkt. FG = Abstand zur Fuge, FH = Eigenart des Steins
  let FG = 0, FH = 0;
  const steine = (x, y, sx, sy) => { const cx = Math.floor(x / sx), cy = Math.floor(y / sy); let a = 1e9, b = 1e9, h = 0; for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const u = (i + .5 + (hash(i, j, 21) - .5) * .7) * sx - x, v = ((j + .5 + (hash(i, j, 22) - .5) * .7) * sy - y) * sx / sy, d = Math.sqrt(u * u + v * v); if (d < a) { b = a; a = d; h = i * 7 + j * 131; } else if (d < b) b = d; } FG = b - a; FH = hash(h, 0, 5); };
  const pflaster = (x, y, age, n, f) => {
    if (age < 5) { steine(x, y, age < 4 ? 15 : 9, age < 4 ? 11 : 7); return FG < (age < 4 ? 1.7 : 2.1) ? .35 + n * .06 : .47 + FH * .13 + n * .1 + (FG < 3.4 ? -.03 : 0); }
    if (age < 6) { const r = Math.floor(y / 7), o = (r & 1) * 6, a = ((x + o) % 13 + 13) % 13, b = (y % 7 + 7) % 7; return a === 0 || b === 0 ? .38 : .47 + hash(Math.floor((x + o) / 13), r, 5) * .12 + n * .1; }
    if (age < 8) { const g = hash(x >> 6, y >> 5, 8) > .9 && (x & 63) > 9 && (x & 63) < 52 && (y & 31) > 5 && (y & 31) < 25; return (g ? .28 : .37) + f * .08 + n * .05 + (Math.abs(noise(x * .035 + 11, y * .05) - .5) < .004 ? -.12 : 0); }
    return (age < 10 ? .6 : .5) + n * .1 + f * .04 - (x % 64 === 0 || y % 64 === 0 ? .12 : 0) + (hash(x >> 6, y >> 6, 5) - .5) * .06;
  };
  // langsames Rauschen aendert sich kaum: nur alle 4 Bildpunkte neu rechnen
  const SK = new Int32Array(4096).fill(-1), SV = new Float32Array(4096);
  const slow = (x, y) => { const a = x >> 2, b = y >> 2, i = (b & 63) << 6 | (a & 63), k = (b & 32767) << 16 | (a & 65535); if (SK[i] !== k) { SK[i] = k; SV[i] = noise(a * .14, b * .14); } return SV[i]; };
  function color(g, x, y, s, age) {
    const n = slow(x, y), f = noise(x * .16 + 40, y * .16), sp = hash(x, y, 3); if (g > 59) return Biome.farbe(g, x, y, s, n, f, sp);
    switch (g) {
      case 0: return lev(s === 3 ? Q.water : Q.water, .08 + n * .3 + f * .08, x, y, .7);
      case 1: if (s === 3) return lev(Q.waterW, .42 + n * .4 + (Math.abs(noise(x * .05, y * .09) - .5) < .012 ? .4 : 0), x, y, .5); return lev(Q.water, .4 + n * .22 + f * .12, x, y, .7);
      case 2: return lev(Q.sand, .3 + n * .26 + Math.sin(y * .5 + noise(x * .05, y * .05) * 14) * .07 + (sp > .985 ? -.25 : 0), x, y, .6);
      case 3: return lev(GRASS[s], (s === 3 ? .46 : .38) + n * .28 + (f - .5) * .16 + (sp > .975 ? .16 : sp < .025 ? -.16 : 0), x, y, .22);
      case 4: return s === 3 ? lev(Q.grassW, .3 + n * .3 + f * .15, x, y, .6) : lev(GRASS[s], (s === 2 ? .14 : .08) + n * .28 + f * .16 + (sp > .96 ? .16 : 0), x, y, .25);
      case 5: return lev(s === 3 ? Q.moon : Q.rock, .24 + n * .3 + (f - .5) * .28 + (sp > .98 ? .2 : 0), x, y, .2);
      case 6: return lev(Q.snow, .5 + n * .35 + (f - .5) * .12, x, y, .5);
      case 7: return lev(Q.cave, .26 + n * .3 + (f - .5) * .3 + (sp > .985 ? .22 : 0), x, y, .5);
      case 8: return lev(Q.moon, .36 + n * .35 + (f - .5) * .15, x, y, .5);
      case 9: return lev(Q.mars, .32 + n * .35 + Math.sin(y * .32 + n * 18) * .06, x, y, .5);
      case 10: return lev(Q.astro, .26 + n * .4 + (f - .5) * .3, x, y, .5);
      case 11: return lev(Q.exo, .2 + n * .4 + (f - .5) * .3 + (sp > .985 ? .35 : 0), x, y, .5);
      case 20: return lev(Q.dark, .34 + n * .4 + (f - .5) * .34 + (sp > .99 ? .4 : 0), x, y, .4);
      case 21: { const c = Math.abs(noise(x * .06 + n * 2, y * .06) - .5); return lev(LAVA, .95 - c * 4.4 + f * .1, x, y, .6); }
      case 22: return lev(Q.marble, x % 24 === 0 || y % 24 === 0 ? .5 : .7 + n * .16 + ((x / 24 | 0) + (y / 24 | 0)) % 2 * .06, x, y, .3);
      case 23: return lev(Q.snow, .12 + n * .62 + f * .2, x, y, .8);
      case 24: return lev(RUST, .16 + n * .5 + (f - .5) * .3 + (sp > .985 ? .3 : 0), x, y, .4);
      case 25: return lev(Q.leafD, .14 + n * .34 + (f - .5) * .3 + (sp > .98 ? .24 : 0), x, y, .3);
      // Steinplaetze: 26 Sandstein, 27 Schlacke mit Glut, 28 heller Marmor, 29 Bohlen
      case 26: { const r = Math.floor(y / 20), o = (r & 1) * 13, c = Math.floor((x + o) / 26), a = ((x + o) % 26 + 26) % 26, b = (y % 20 + 20) % 20, h = hash(c, r, 5); return h > .93 ? lev(GRASS[s], .3 + n * .3, x, y, .3) : lev(h > .5 ? Q.sand : Q.stone, a < 1 || b < 1 ? .1 : a === 1 || b === 1 ? .8 : .36 + h * .22 + (f - .5) * .3 + (h > .82 && Math.abs(a - 13) + Math.abs(b - 10) < 5 ? .22 : 0), x, y, .35); }
      case 27: { const a = (x % 32 + 32) % 32, b = (y % 32 + 32) % 32, h = hash(x >> 5, y >> 5, 5); return a < 2 || b < 2 ? (noise(x * .05, y * .05) > .52 ? lev(LAVA, .4 + f * .5, x, y, .5) : Q.dark[0]) : lev(Q.dark, .34 + h * .16 + (f - .5) * .3 + (a === 2 || b === 2 ? .25 : 0), x, y, .3); }
      case 28: { const u = x + y & 63, v = x - y & 63; return u < 1 || v < 1 ? BRONZE : lev(Q.marble, .62 + n * .2 + (u < 32 === v < 32 ? .1 : 0) + (u === 1 || v === 1 ? .15 : 0), x, y, .3); }
      case 29: { const r = Math.floor(y / 11), b = (y % 11 + 11) % 11, h = hash(r, 1, 5), e = ((x + h * 60 | 0) % 58 + 58) % 58; return lev(Q.wood, b === 0 || e === 0 ? .1 : (b === 1 ? .7 : .42) + h * .14 + (noise(x * .05, y * .8) - .5) * .3, x, y, .3); }
      // Boeden der Torwelten: 30 Pilzerde, 31 Salz, 32 Bluetenwiese, 33 Herbstlaub, 34 Kristallgrund, 35 Korallensand, 36 Heide, 37 Metall, 38 Sternenstaub, 39 schwarzes Wasser
      case 30: return lev(PILZ, .2 + n * .4 + (f - .5) * .3 + (sp > .985 ? .4 : 0), x, y, .3);
      case 31: { const c = Math.abs(noise(x * .045, y * .06) - .5) < .012 || Math.abs(noise(x * .06 + 50, y * .045) - .5) < .012; return lev(Q.marble, c ? .34 : .74 + n * .22 + (f - .5) * .1, x, y, .3); }
      case 32: return lev(BLUETE, .3 + n * .36 + (f - .5) * .2 + (sp > .96 ? .3 : 0), x, y, .25);
      case 33: return lev(sp > .7 ? Q.fallG : Q.fallO, .24 + n * .4 + (f - .5) * .3 + (sp > .97 ? .26 : 0), x, y, .3);
      case 34: { const u = Math.abs(noise(x * .07 + 20, y * .07) - .5); return lev(Q.exo, .1 + n * .34 + (u < .02 ? .34 : 0) + (sp > .992 ? .5 : 0), x, y, .3); }
      case 35: return lev(KORALL, .4 + n * .3 + Math.sin(y * .4 + noise(x * .05, y * .05) * 12) * .06 + (sp > .985 ? -.25 : 0), x, y, .4);
      case 36: return lev(sp > .82 ? Q.purple : HEIDE, .22 + n * .36 + (f - .5) * .26 + (sp > .97 ? .22 : 0), x, y, .3);
      case 37: { const a = (x % 48 + 48) % 48, b = (y % 32 + 32) % 32, h = hash(Math.floor(x / 48), Math.floor(y / 32), 5), nt = (a === 4 || a === 43) && (b === 4 || b === 27); return lev(Q.metal, nt ? .85 : a < 1 || b < 1 ? .06 : a === 1 || b === 1 ? .62 : .3 + h * .14 + n * .16 + (h > .86 && (a + b >> 2) % 3 === 0 ? .14 : 0), x, y, .3); }
      case 38: return sp > .994 ? C('fff0c0') : sp > .985 ? C('b48ad0') : lev(STERN, .22 + n * .5 + (f - .5) * .2, x, y, .3);
      case 39: { const c = Math.abs(noise(x * .04 + n, y * .1) - .5); return lev(TINTE, .1 + n * .3 + (c < .015 ? .34 : 0) + f * .08, x, y, .5); }
      case PATH: { const r = PATHS[age]; const v = age < 3 ? .27 + n * .24 + (f - .5) * .3 + (sp > .96 ? .2 : 0) : pflaster(x, y, age, n, f); const c = lev(r, v, x, y, .3); return age > 9 && x % 16 === 0 && y % 16 < 8 ? C('7fe0c0') : c; }
      default: { const h = hash(x, y, 9); return h > .9985 ? C('ffe9b0') : h > .997 ? C('8f98b8') : C('0d0a16'); }
    }
  }
  // Wegbelag. t = Abstand zum Rand: ausgetretene Mitte, dunklerer Saum, ab der Antike eine Bordsteinkante
  function weg(x, y, s, age, t) {
    const n = slow(x, y), f = noise(x * .16 + 40, y * .16), sp = hash(x, y, 3), r = PATHS[age]; let c;
    if (age < 3) {   // Trampelpfad: in der Mitte blanke Erde, zum Rand hin frisst sich das Gras hinein
      const m = Math.min(1, t / 7), g = noise(x * .3, y * .3), i = noise(x * .07 + 31, y * .07);
      if (g > .3 + t * .13 || t < 9 && i > .7 && g > .5) c = lev(GRASS[s], .3 + n * .28 + (f - .5) * .16, x, y, .3);
      else c = lev(TRITT, .34 + m * .22 + n * .16 + (f - .5) * .2 + (sp > .98 ? .2 : sp < .02 ? -.18 : 0), x, y, .35);
    } else if (age < 5) {   // Pflaster ohne Bordstein: am Rand fehlen Steine, Gras waechst in den Fugen
      c = color(PATH, x, y, s, age); if (t < 6 && noise(x * .2 + 60, y * .2) > .42 + t * .09) c = lev(GRASS[s], .3 + n * .28, x, y, .3); else if (t < 1.5) c = lev(r, .3, x, y, .3);
    } else { const k = age < 6 ? 4 : 3; if (t < k && t >= 0) c = lev(r, (t < 1 ? .24 : t > k - 1 ? .28 : .58 + n * .1) - ((x + y) % 24 === 0 ? .14 : 0), x, y, .3); else c = color(PATH, x, y, s, age); }
    return s === 3 && f > .55 + Math.min(12, t) * .022 ? lev(Q.snow, .5 + n * .3, x, y) : c;
  }
    // malt ein Bodenstueck von 8 x 8 Kacheln; paths(k) sagt, ob dort ein Weg liegt
  function* chunkJob(m, cx, cy, s, age, paths, tuer) {
    const W = CP + 12, ox = cx * CP - 6, oy = cy * CP - 6, b = new Buf(CP, CP), mw = m.w, mh = m.h, TM = new Uint8Array(W * W);
    const at = (a, c) => { a = a < 0 ? 0 : a >= mw ? mw - 1 : a; c = c < 0 ? 0 : c >= mh ? mh - 1 : c; const g = gS(m, c * mw + a); return s === 3 && g > 29 ? WINTER[g] || g : g; }, belegt = (a, c) => paths && paths.has(c * mw + a), WT = new Float32Array(W * W).fill(-99), hw = [7, 8, 9, 12, 12, 13][age] || 14.5, zack = age < 3 ? .8 : age < 5 ? .4 : age < 6 ? .15 : 0, irr = age < 3 ? 15 : age < 5 ? 6 : 0;   // irr: so weit schlaengelt sich der Weg
    // gleiche Kacheln rundum? Dann entfaellt die Kantenrechnung.
    for (let ty = -1; ty <= CH; ty++) { yield; for (let tx = -1; tx <= CH; tx++) {
      const gx = cx * CH + tx, gy = cy * CH + ty, g = at(gx, gy); let same = true; for (let q = -1; q <= 1 && same; q++) for (let w = -1; w <= 1; w++) if (at(gx + w, gy + q) !== g) { same = false; break; }
      const x0 = Math.max(0, tx * T + 6), y0 = Math.max(0, ty * T + 6), x1 = Math.min(W, tx * T + T + 6), y1 = Math.min(W, ty * T + T + 6);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        if (same) { TM[y * W + x] = g; continue; }
        const ax = x + ox, ay = y + oy, wx = ax + (noise(ax * .075, ay * .075) - .5) * 17 + (noise(ax * .24 + 9, ay * .24) - .5) * 7, wy = ay + (noise(ax * .075 + 70, ay * .075) - .5) * 17 + (noise(ax * .24, ay * .24 + 30) - .5) * 7;
        TM[y * W + x] = at(Math.floor(wx / T), Math.floor(wy / T));
      }
      const L = paths ? Wege.teile(paths, tuer, mw, gx, gy) : []; if (!L.length) continue;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const ax = x + ox, ay = y + oy, i = y * W + x, d = Wege.tiefe(L, irr ? ax + (noise(ax * .024 + 3, ay * .024) - .5) * irr : ax, irr ? ay + (noise(ax * .024, ay * .024 + 60) - .5) * irr : ay, hw) + ((noise(ax * .06, ay * .06 + 20) - .5) * 9 + (noise(ax * .22 + 9, ay * .22) - .5) * 5) * zack; WT[i] = d; if (d > 0 && TM[i] > 1 && TM[i] !== 12) TM[i] = PATH; }
    } }
    const top = GRASS[s];
    for (let y = 0; y < CP; y++) { if (y % 24 === 0) yield; for (let x = 0; x < CP; x++) {
      const i = (y + 6) * W + x + 6, g = TM[i], ax = x + ox + 6, ay = y + oy + 6, h = HGT[g]; let c = g === PATH ? weg(ax, ay, s, age, WT[i]) : color(g, ax, ay, s, age);
      // Kante nach oben: Boeschung und Schatten
      let up = 0; for (let k = 1; k <= 6; k++) if (HGT[TM[i - W * k]] > h) { up = k; break; }
      if (up) {
        const gu = TM[i - W * up];
        if (g < 2 || g === 39) c = up <= 3 ? (gu === 2 ? Q.sand[1] : gu === 5 ? Q.rock[1] : lev(Q.dirt, up === 1 ? .3 : .42 + hash(ax, ay, 2) * .2, ax, ay)) : up === 4 ? dark(c, .62) : up === 5 && s !== 3 ? Q.water[5] : mixc(c, Q.water[4], .4);
        else if (g === 12) c = mixc(color(gu, ax, ay - up, s, age), C('0d0a16'), .35 + up * .1);
        else c = g === PATH && age < 5 ? (up < 2 ? dark(c, .86) : c) : dark(c, up < 3 ? .72 : .86);
      } else {
        const dn = HGT[TM[i + W]], l = HGT[TM[i - 1]], r = HGT[TM[i + 1]], u = HGT[TM[i - W]];
        if (g > 1 && g !== 12) { if (age < 5 && (g === 3 || g === 4) && (TM[i + W] === PATH || TM[i + 1] === PATH || TM[i - 1] === PATH || TM[i - W] === PATH)) { if (hash(ax, ay, 4) > .6) c = top[1]; } else if (dn < h || r < h) c = dark(c, .74); else if (u < h || l < h) c = g === 3 || g === 4 ? top[5] : mixc(c, C('fff2cc'), .4); }
        else if (g < 2 && s !== 3) { let nr = 0; for (const d of [2, 4]) if (HGT[TM[i - d]] > 0 || HGT[TM[i + d]] > 0 || HGT[TM[i + W * d]] > 0) { nr = d; break; } if (nr === 2) c = mixc(c, Q.water[5], .6); else if (nr === 4) c = mixc(c, Q.water[4], .45); }
      }
      b.d[y * CP + x] = c;
    } }
    yield;
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) decal(b, tx * T, ty * T, cx * CH + tx, cy * CH + ty, at, s, belegt);
    return b.canvas();
  }
  function chunk(...a) { const j = chunkJob(...a); for (;;) { const r = j.next(); if (r.done) return r.value; } }
  const FLOW = [['f7d4dc', 'fff7e0', 'f2c84b', 'b99ad8'], ['f2c84b', 'e8604c', 'fff7e0', '7fa6d8'], ['d8512b', 'b9621f', 'f3d358'], ['ffffff']].map(a => a.map(h => C(h)));
  const WINTER = { 32: 3, 33: 4, 36: 3, 30: 4 };   // unter Schnee sehen Bluetenland, Herbstwald, Heide und Pilzwald aus wie Wiese und Wald
  function decal(b, px, py, x, y, at, s, belegt) {
    const g = belegt(x, y) ? PATH : at(x, y), k = i => hash(x, y, 100 + i);
    if (g === 3 || g === 4) {
      const rp = GRASS[s], n = 2 + k(0) * 3 | 0;
      for (let i = 0; i < n; i++) { const a = px + 3 + k(i * 3 + 1) * 24 | 0, c = py + 5 + k(i * 3 + 2) * 22 | 0, hi = s === 3 ? Q.straw[2] : rp[5], lo = s === 3 ? Q.dirt[2] : rp[1]; if (s === 3 && k(i + 30) < .86) continue; b.set(a, c - 3, hi).set(a, c - 2, hi).set(a, c - 1, rp[4]).set(a + 1, c, lo).set(a + 2, c - 2, hi).set(a + 2, c - 1, rp[4]).set(a + 3, c - 4, hi).set(a + 3, c - 3, hi).set(a + 3, c - 2, rp[4]).set(a + 3, c - 1, lo).set(a - 1, c, lo).set(a, c, lo).set(a + 2, c, lo).set(a + 3, c, lo); }
      const q = k(40);
      if (s < 2 && q > (s ? .84 : .72)) { const f = FLOW[s][k(41) * FLOW[s].length | 0]; for (let i = 0; i < 3 + k(42) * 3; i++) { const a = px + 4 + k(50 + i) * 22 | 0, c = py + 5 + k(60 + i) * 20 | 0; b.set(a, c - 1, f).set(a - 1, c, f).set(a + 1, c, f).set(a, c + 1, f).set(a, c, Q.gold[4]).set(a, c + 2, rp[1]).set(a, c + 3, rp[1]); } }
      if (s === 2) for (let i = 0; i < (g === 4 ? 9 : 4); i++) { const a = px + 1 + k(50 + i) * 28 | 0, c = py + 1 + k(70 + i) * 29 | 0, f = [Q.fallR, Q.fallO, Q.fallG][k(90 + i) * 3 | 0]; b.set(a, c, f[4]).set(a + 1, c, f[3]).set(a + 1, c + 1, f[2]); }
      if (g === 4 && s !== 3 && q < .06) { const a = px + 14, c = py + 16; b.rect(a, c, 2, 3, Q.plaster[4]).rect(a - 2, c - 2, 6, 2, Q.red[3]).rect(a - 1, c - 3, 4, 1, Q.red[4]).set(a, c - 2, Q.white[5]); }
      if (q > .4 && q < .47) { const a = px + 6 + k(43) * 16 | 0, c = py + 10 + k(44) * 14 | 0; b.ball(a, c, 3, 2, s === 3 ? Q.snow : Q.stone).rect(a - 3, c + 3, 6, 1, dark(rp[2], .8)); }
    } else if (g === 2) { if (k(1) > .7) { const a = px + k(2) * 24 + 3 | 0, c = py + k(3) * 24 + 3 | 0; b.ball(a, c, 2, 1.5, Q.stone); } if (k(4) > .93) { const a = px + 10, c = py + 16; b.set(a, c, Q.blossom[4]).set(a + 1, c, Q.blossom[5]).set(a + 2, c, Q.blossom[3]).set(a + 1, c - 1, Q.blossom[4]); } }
    else if (g === 5 || g === 7 || g === 10 || g === 20 || g === 24) { for (let i = 0; i < 2; i++) if (k(i) > .55) { const a = px + 4 + k(i + 5) * 22 | 0, c = py + 5 + k(i + 9) * 22 | 0, rp = g === 5 ? (s === 3 ? Q.snow : Q.rock) : g === 7 || g === 20 ? Q.cave : g === 24 ? Q.brick : Q.astro; b.ball(a, c, 2 + k(i + 11) * 3, 2, rp).rect(a - 2, c + 3, 5, 1, rp[0]); } if (g === 5 && k(20) > .8) { const a = px + 6, c = py + 12; b.line(a, c, a + 8, c + 5, Q.rock[1]).line(a + 8, c + 5, a + 16, c + 3, Q.rock[1]).line(a, c + 1, a + 8, c + 6, Q.rock[5]); } }
    else if (g > 29 && g < 39) {
      const a = px + 5 + k(2) * 20 | 0, c = py + 9 + k(3) * 18 | 0, q = k(1);
      if (g === 30 && q > .6) { const rp = q > .85 ? Q.teal : q > .72 ? Q.red : Q.fallO; b.rect(a, c, 2, 4, Q.plaster[3]).rect(a - 2, c - 2, 6, 2, rp[3]).rect(a - 1, c - 3, 4, 1, rp[5]); }
      else if (g === 31 && q > .8) b.ball(a, c, 4, 3, Q.white, { rough: .3 }).rect(a - 3, c + 3, 7, 1, Q.marble[2]);
      else if (g === 32) for (let i = 0; i < 4; i++) { const x = px + 2 + k(i + 10) * 28 | 0, y = py + 2 + k(i + 20) * 28 | 0, f = [Q.blossom, Q.purple, Q.white, Q.gold][k(i + 30) * 4 | 0]; b.set(x, y - 1, f[4]).set(x - 1, y, f[4]).set(x + 1, y, f[4]).set(x, y, f[5]).set(x, y + 1, Q.leafS[2]).set(x, y + 2, Q.leafS[1]); }
      else if (g === 33) for (let i = 0; i < 6; i++) { const x = px + 1 + k(i + 10) * 28 | 0, y = py + 1 + k(i + 20) * 28 | 0, f = [Q.fallR, Q.fallO, Q.fallG][k(i + 30) * 3 | 0]; b.set(x, y, f[5]).set(x + 1, y, f[4]).set(x + 1, y + 1, f[2]); }
      else if (g === 34 && q > .66) { const rp = q > .85 ? Q.purple : Q.teal; for (let i = 0; i < 3; i++) { const h = 4 + k(i + 5) * 7 | 0; b.rect(a + i * 4, c - h, 2, h, rp[4]).rect(a + i * 4, c - h, 1, h, rp[5]).rect(a + i * 4 + 2, c - h + 1, 1, h - 1, rp[2]); } }
      else if (g === 35 && q > .7) { const f = q > .85 ? Q.white : Q.red; b.set(a, c - 2, f[5]).rect(a - 1, c - 1, 3, 1, f[4]).rect(a - 2, c, 5, 1, f[3]).rect(a - 1, c + 1, 3, 1, f[2]); }
      else if (g === 36) for (let i = 0; i < 3; i++) { const x = px + 2 + k(i + 10) * 26 | 0, y = py + 7 + k(i + 20) * 22 | 0; b.rect(x, y - 4, 1, 5, Q.straw[4]).rect(x + 2, y - 5, 1, 6, Q.straw[3]).rect(x + 4, y - 3, 1, 4, Q.straw[2]); if (k(i + 40) > .6) b.set(x + 2, y - 6, Q.purple[4]); }
      else if (g === 37 && q > .9) b.ball(a, c, 4, 4, Q.metal).ball(a, c, 2, 2, [q > .95 ? Q.red[4] : Q.teal[4]]);
      else if (g === 38 && q > .75) { b.set(a, c, Q.white[5]).set(a - 1, c, Q.purple[4]).set(a + 1, c, Q.purple[4]).set(a, c - 1, Q.purple[4]).set(a, c + 1, Q.purple[4]); }
    }
    else if (g > 59) Biome.decal(b, px, py, g, s, k);
    else if ((g === 8 || g === 9) && k(1) > .88) { const rp = g === 8 ? Q.moon : Q.mars, r = 6 + k(2) * 7, a = px + 16, c = py + 16; for (let y = -r | 0; y <= r; y++) for (let x = -r - 3 | 0; x <= r + 3; x++) { const q = Math.hypot(x / 1.25, y) / r; if (q > 1) continue; b.set(a + x, c + y, q > .78 ? (y > r * .1 ? rp[5] : rp[1]) : lev(rp, .18 + (y / r + 1) * .16, x, y)); } }
    else if (g === 11 && k(1) > .8) { const a = px + 8 + k(2) * 12 | 0, c = py + 20; for (let i = 0; i < 3; i++) { const h = 5 + k(i + 3) * 7 | 0; b.rect(a + i * 4, c - h, 1, h, Q.teal[4]); b.rect(a + i * 4 - 1, c - h - 2, 3, 2, i % 2 ? C('ff8fb8') : C('ffe08a')); } }
  }

  /* ---------- Baeume ---------- */
  function trunk(b, cx, y0, y1, w, rp) { for (let y = y0; y <= y1; y++) { const fl = Math.max(0, y - (y1 - 6)) * .55, ww = w + fl * 2; for (let i = 0; i < ww; i++) { const u = i / ww; b.set(cx - ww / 2 + i, y, lev(rp, .82 - u * .75 + (hash(Math.round(cx - ww / 2 + i), y >> 2, 6) - .5) * .28, i, y, .3)); } } }
  // Laubkrone aus vielen Blattbueschen
  function crown(b, cx, cy, rx, ry, rp, seed, n = 26, o = {}) {
    const r = rnd(seed), L = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * .82; L.push([cx + Math.cos(a) * q * rx, cy + Math.sin(a) * q * ry, (o.r || 7.5) + r() * 3.5]); }
    for (let a = 0; a < 6.28; a += .62) L.push([cx + Math.cos(a) * rx * .72, cy + Math.sin(a) * ry * .72, (o.r || 7) + r() * 2]); L.sort((a, b) => a[1] - b[1]);
    for (const [x, y, rr] of L) { const gx = (x - cx) / rx, gy = (y - cy) / ry, base = .52 - gx * .2 - gy * .32;
      for (let v = -rr - 1 | 0; v <= rr + 1; v++) for (let u = -rr - 1 | 0; u <= rr + 1; u++) { const X = Math.round(x) + u, Y = Math.round(y) + v, q = (u * u + v * v) / (rr * rr) + (hash(X >> 1, Y >> 1, seed) - .5) * .5; if (q > 1) continue; const s = (-u * .5 - v * .8) / rr; let l = base * .56 + .2 + s * .4 + (hash(X >> 1, Y >> 1, seed + 3) - .5) * .13; if (q > .7 && v > 0) l -= .24; b.set(X, Y, lev(rp, Math.max(0, Math.min(.99, l)), X, Y, .35)); } }
  }
  function leafy(seed, s, rp, kind) {
    const w = 66, h = 74, b = new Buf(w, h), cx = 31, bk = kind === 1 ? Q.white : Q.wood;
    if (s === 3) { // kahl mit Schnee
      trunk(b, cx, 34, h - 7, 6, bk); const r = rnd(seed), br = (x, y, a, l, t) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; b.line(x, y, X, Y, bk[t > 2 ? 2 : 1], t > 2 ? 3 : t > 1 ? 2 : 1); if (t > 1) b.line(x, y - 1, X, Y - 1, Q.snow[5]); if (t > 0) { br(X, Y, a - .35 - r() * .35, l * .72, t - 1); br(X, Y, a + .3 + r() * .4, l * .72, t - 1); } };
      br(cx - 1, 40, -1.57, 13, 3); br(cx - 2, 44, -2.5, 13, 2); br(cx, 42, -.6, 13, 2); b.outline(.45);
    } else {
      trunk(b, cx, 42, h - 7, 7, bk); if (kind === 1) for (let i = 0; i < 6; i++) b.rect(cx - 2 + hash(i, seed) * 3, 46 + i * 4, 2, 1, Q.dark[1]);
      const wide = kind === 2; crown(b, cx, wide ? 33 : 29, wide ? 27 : kind === 1 ? 17 : 23, wide ? 19 : 26, rp, seed, 26);
      if (s === 0 && kind === 2) for (let i = 0; i < 26; i++) { const a = hash(i, seed, 1) * 6.28, q = Math.sqrt(hash(i, seed, 2)) * .9; b.rect(cx + Math.cos(a) * q * 25, 32 + Math.sin(a) * q * 17, 2, 1, Q.blossom[5]); }
      if (s === 1 && kind === 0 && seed % 2) for (let i = 0; i < 7; i++) { const x = 13 + hash(i, seed, 4) * 34 | 0, y = 18 + hash(i, seed, 5) * 28 | 0; b.rect(x, y, 3, 3, Q.red[3]).set(x, y, Q.red[5]); }
      b.outline(.5);
    }
    return b.shadow(cx + 4, h - 6, 22, 5);
  }
  function pine(seed, s, cold) {
    const w = 48, h = 80, b = new Buf(w, h), cx = 24, snow = s === 3 || cold; trunk(b, cx, 60, h - 7, 6, Q.dwood);
    for (let t = 0; t < 5; t++) { const y0 = 3 + (4 - t) * 0 + t * 12, hh = 21, ww = 8 + t * 4.2; for (let y = 0; y < hh; y++) { const hw = ww * (y + 2) / hh; for (let x = -hw - 2 | 0; x <= hw + 2; x++) { const e = hw + (hash((x + 60) >> 1, t, seed) - .5) * 4 - (y > hh - 4 ? ((x + 60) % 4) * 1.1 : 0); if (Math.abs(x) > e) continue; let v = .56 - x / (hw + 3) * .3 - (y / hh) * .18 + (hash(x >> 1, y >> 1, seed + t) - .5) * .28; if (y < 4 && t) v -= .3; const sn = snow && (y < hh * .5 + hash(x, t, seed) * 6 - 3) && x < hw * .5; b.set(cx + x, y0 + y, sn ? lev(Q.snow, .8 - x / (hw + 3) * .25, x + 90, y) : lev(Q.pine, Math.max(0, v), x + 90, y, .4)); } } }
    b.outline(.5); return b.shadow(cx + 4, h - 6, 18, 5);
  }
  function cactus(seed) {
    const b = new Buf(44, 60); const col = (x, y0, y1, r) => { for (let y = y0; y <= y1; y++) for (let i = -r; i <= r; i++) { const cap = y - y0 < r ? r - (y - y0) : 0; if (Math.abs(i) > r - cap * .6) continue; b.set(x + i, y, lev(Q.cactus, .7 - i / r * .4 + (i % 3 === 0 ? -.16 : 0), i + 20, y, .3)); } };
    if (seed % 2) { col(9, 18, 32, 4); b.tex(9, 29, 12, 8, Q.cactus, (x, y) => .55 - y * .05); col(35, 12, 26, 4); b.tex(24, 23, 11, 8, Q.cactus, (x, y) => .5 - y * .05); col(22, 6, 53, 7); } else { b.ball(16, 40, 12, 13, Q.cactus); b.ball(30, 44, 9, 10, Q.cactus); for (let i = -9; i < 10; i += 4) b.line(16 + i, 31, 16 + i, 50, Q.cactus[1]); }
    for (let i = 0; i < 16; i++) { const x = hash(i, seed) * 40 | 0, y = 8 + hash(i, seed, 1) * 42 | 0; if (b.get(x, y)) b.set(x, y, Q.straw[5]); } b.rect(seed % 2 ? 19 : 14, seed % 2 ? 4 : 26, 5, 3, Q.blossom[3]).rect(seed % 2 ? 20 : 15, seed % 2 ? 3 : 25, 3, 2, Q.blossom[5]);
    b.outline(.45); return b.shadow(25, 54, 16, 4);
  }
  function palm(seed) {
    const b = new Buf(64, 76), cx = 32; for (let y = 24; y < 69; y++) { const x = cx + Math.sin((y - 24) / 26) * 7 - 6; for (let i = 0; i < 6; i++) b.set(x + i, y, lev(Q.log, .75 - i * .12 - (y % 5 === 0 ? .3 : 0), i, y, .2)); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + seed, dx = Math.cos(a), dy = Math.sin(a) * .5; for (let i = 0; i < 26; i++) { const x = cx - 4 + dx * i, y = 22 + dy * i + i * i * .021 - 5, w = Math.sin(Math.min(1, i / 22) * 2.9) * 4 + 1; for (let j = -w; j <= w; j++) b.set(x, y + j, lev(Q.leafU, .72 - (dy > 0 ? .1 : -.05) - j / w * .22 - ((i + (j | 0)) % 3 === 0 ? .22 : 0), i, j + 9, .3)); } }
    b.ball(25, 25, 3, 3, Q.wood).ball(31, 27, 3, 3, Q.wood); b.outline(.45); return b.shadow(cx + 4, 69, 18, 5);
  }
  const TREE_COL = [[Q.leafS, Q.leafS, Q.blossom, Q.leafS], [Q.leafU, Q.leafD, Q.leafU, Q.leafD], [Q.fallO, Q.fallG, Q.fallR, Q.fallB], [0, 0, 0, 0]];
  // biome: 0 Laubwald, 1 Schnee, 2 Wueste; v = Variante 0..7
  // Gewaechse der Torwelten: 3 Riesenpilz, 4 Kristallbaum, 5 Bluetenbaum, 6 Herbstbaum, 7 toter Baum, 8 Koralle, 9 Mast
  function fremd(k, v) {
    if (k === 5) return leafy(v + 3, 0, Q.blossom, v & 1 ? 2 : 0); if (k === 6) return leafy(v + 3, 2, [Q.fallO, Q.fallR, Q.fallG][v % 3], v % 3 ? 0 : 2);
    const b = new Buf(66, 78), cx = 31, r = rnd(v * 7 + k);
    if (k === 3) { const rp = [Q.red, Q.purple, Q.teal, Q.fallO][v % 4], h = 30 + r() * 14, ty = 70 - h; for (let y = ty; y < 71; y++) { const w = 5 + Math.abs(y - ty - h * .4) * .1; b.tex(cx - w, y, w * 2, 1, Q.plaster, x => .85 - x / (w * 2) * .5 - (x % 4 === 0 ? .1 : 0)); } for (let y = 0; y < 22; y++) { const w = Math.sin((y + 2) / 24 * 1.57) * 26; b.tex(cx - w, ty - 18 + y, w * 2, 1, rp, x => .92 - x / (w * 2) * .5 - y * .012); } b.tex(cx - 24, ty + 4, 48, 3, Q.plaster, (x, y) => .5 - y * .1 - (x % 3 === 0 ? .2 : 0)); for (let i = 0; i < 8; i++) b.ball(cx - 18 + r() * 36, ty - 10 + r() * 11, 2.6, 2, [Q.white[4], Q.white[5]]); if (v & 1) b.ball(cx + 17, 65, 6, 4, rp).rect(cx + 15, 67, 4, 5, Q.plaster[3]); }
    else if (k === 4) { const rp = [Q.teal, Q.purple, Q.blossom][v % 3]; trunk(b, cx, 38, 71, 6, Q.slate); for (let i = 0; i < 13; i++) { const a = -1.57 + (i - 6) * .27, L = 20 + r() * 13, x0 = cx, y0 = 42 - Math.abs(i - 6) * .6; for (let q = 0; q < L; q++) { const w = Math.sin(q / L * 3.14) * 3.6 + .6, X = x0 + Math.cos(a) * q, Y = y0 + Math.sin(a) * q; for (let j = -w; j <= w; j++) b.set(X - Math.sin(a) * j, Y + Math.cos(a) * j, j < -w * .3 ? rp[5] : j < w * .3 ? rp[4] : rp[2]); } } }
    else if (k === 7) { const br = (x, y, a, l, t) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; b.line(x, y, X, Y, Q.dwood[t > 2 ? 3 : 2], t > 2 ? 3 : t > 1 ? 2 : 1); if (t > 0) { br(X, Y, a - .4 - r() * .4, l * .74, t - 1); br(X, Y, a + .35 + r() * .4, l * .72, t - 1); } }; trunk(b, cx, 36, 71, 7, Q.dwood); br(cx - 1, 40, -1.57, 13, 3); br(cx - 2, 46, -2.5, 13, 2); br(cx, 44, -.6, 14, 2); }
    else if (k === 8) { const rp = [Q.red, Q.fallO, Q.blossom, Q.purple][v % 4], br = (x, y, a, l, t) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; for (let i = 0; i <= l; i++) b.ball(x + Math.cos(a) * i, y + Math.sin(a) * i, t + 1.6, t + 1.6, rp); if (t > 0) { br(X, Y, a - .5, l * .78, t - 1); br(X, Y, a + .5, l * .78, t - 1); } else b.ball(X, Y, 3, 3, [rp[4], rp[5]]); }; br(cx, 69, -1.57, 16, 3); br(cx - 8, 68, -2.2, 10, 1); br(cx + 8, 68, -.9, 10, 1); }
    else { b.tex(cx - 9, 62, 18, 9, Q.metal, (x, y) => .8 - x * .03 - (y === 0 ? -.15 : 0)); b.tex(cx - 3, 12, 6, 52, Q.metal, x => .85 - x * .1); for (let i = 0; i < 3 + v % 2; i++) { const y = 18 + i * 11, w = 20 - i * 3; b.tex(cx - w, y, w * 2, 3, Q.metal, (x, q) => .7 - q * .15); for (const s of [-1, 1]) b.ball(cx + s * w, y + 1, 3, 3, i & 1 ? Q.teal : Q.gold); } b.ball(cx, 10, 5, 5, Q.red); }
    b.outline(.48); return b.shadow(cx + 4, 71, 20, 5);
  }
  const tree = (biome, v, s) => biome > 9 ? Biome.baum(biome, v, s) : biome > 2 ? fremd(biome, v) : biome === 1 ? pine(v + 1, s, true) : biome === 2 ? (v % 3 === 0 ? palm(v) : cactus(v)) : v > 5 ? pine(v, s) : leafy(v + 3, s, TREE_COL[s][v % 4], [0, 1, 2, 0][v % 4]);

  /* ---------- Steine und Erze ---------- */
  function boulder(rp, s, seed = 1, big = 1) {
    const b = new Buf(42, 36); b.ball(27, 22, 12 * big, 10 * big, rp, { rough: .34, seed, hi: .85 }).ball(15, 20, 13 * big, 12 * big, rp, { rough: .3, seed: seed + 2 }).ball(24, 28, 9, 5, rp, { rough: .3, seed: seed + 5, hi: .8 });
    b.line(14, 14, 18, 20, rp[1]).line(18, 20, 16, 26, rp[1]).line(15, 14, 19, 20, rp[5]).line(27, 16, 30, 22, rp[1]);
    if (s === 3) for (let x = 0; x < 42; x++) { let y = 0; while (y < 30 && !b.get(x, y)) y++; if (y < 21) for (let i = 0; i < 4 + noise(x * .3, seed) * 4; i++) b.set(x, y + i, lev(Q.snow, .9 - i * .08, x, y)); }
    else if (seed % 2) for (let i = 0; i < 30; i++) { const x = 6 + hash(i, seed) * 14 | 0, y = 22 + hash(i, seed, 2) * 8 | 0; if (b.get(x, y)) b.set(x, y, Q.leafU[2 + (i % 3)]); }
    b.outline(.45); return b.shadow(23, 30, 18, 5);
  }
  function crystal(rp, seed = 1, glow) {
    const b = new Buf(44, 48), sh = (x, top, w, bot, lean) => { for (let y = top; y < bot; y++) { const k = Math.min(1, (y - top) / (w * 1.1)), ww = Math.max(1, w * k), xx = x + lean * (bot - y); for (let i = 0; i < ww; i++) { const u = i / ww; b.set(xx - ww / 2 + i, y, u < .1 ? rp[5] : u < .42 ? lev(rp, .82 - (y - top) / (bot - top) * .15, i, y, .4) : u < .5 ? rp[5] : lev(rp, .42 - (y - top) / (bot - top) * .22, i, y, .4)); } } };
    b.ball(22, 40, 17, 5, Q.stone, { rough: .3, hi: .7 }); sh(9, 22, 8, 40, -.12); sh(35, 18, 9, 40, .14); sh(16, 10, 9, 41, -.05); sh(27, 4, 12, 42, .04); sh(20, 27, 8, 43, 0); b.outline(.45); if (glow) b.glow = glow; return b.shadow(24, 42, 18, 4);
  }
  const oreRamp = id => { const c = RES[id].c.map(h => C(h.slice(1))), W = C('fff6d8'); return [dark(c[2], .55), c[2], mixc(c[2], c[0], .55), c[0], mixc(c[0], c[1], .6), mixc(c[1], W, .35)]; };
  function bush(s) {
    const b = new Buf(42, 36); if (s === 3) { for (let i = 0; i < 9; i++) { const x = 8 + i * 3.2; b.line(21 + (i - 4), 30, x, 12 + Math.abs(i - 4) * 2, Q.wood[2]); b.set(x, 12 + Math.abs(i - 4) * 2, Q.snow[5]); } crown(b, 21, 25, 13, 6, Q.snow, 5, 8, { r: 4 }); }
    else { crown(b, 21, 19, 16, 11, [Q.leafS, Q.leafD, Q.fallB][s], 11, 16, { r: 5 }); if (s) for (let i = 0; i < 11; i++) { const a = hash(i, 3) * 6.28, q = Math.sqrt(hash(i, 4)) * .9, x = 20 + Math.cos(a) * q * 14 | 0, y = 18 + Math.sin(a) * q * 10 | 0; b.rect(x, y, 3, 3, Q.red[2]).rect(x, y, 2, 2, Q.red[3]).set(x, y, Q.red[5]); } else for (let i = 0; i < 9; i++) b.rect(8 + hash(i, 5) * 26, 10 + hash(i, 6) * 18, 2, 2, Q.white[5]); }
    b.outline(.45); return b.shadow(23, 30, 17, 4);
  }
  function reed(s) { const b = new Buf(36, 42), rp = [Q.leafS, Q.leafU, Q.fallG, Q.straw][s]; for (let i = 0; i < 15; i++) { const x = 6 + hash(i, 1) * 24, h = 16 + hash(i, 2) * 18, l = (hash(i, 3) - .5) * 10; for (let k = 0; k < h; k++) { const q = k / h; b.set(x + l * q * q, 37 - k, lev(rp, .3 + q * .6, i, k, .3)); if (q < .5) b.set(x + l * q * q + 1, 37 - k, rp[1]); } if (i % 3 === 0) b.rect(x + l - 1, 37 - h - 5, 3, 8, Q.wood[3]).rect(x + l - 1, 37 - h - 5, 1, 8, Q.wood[5]); if (s === 3) b.rect(x + l - 1, 37 - h - 1, 3, 1, Q.snow[5]); } b.outline(.4); return b.shadow(19, 38, 14, 3); }
  function pile(rp, s, wet) { const b = new Buf(44, 30); b.ball(28, 19, 12, 7, rp, { rough: .2, hi: .9 }).ball(16, 17, 13, 9, rp, { rough: .2, seed: 4 }).ball(25, 23, 13, 4, rp, { rough: .3, seed: 7, hi: .75 }); if (wet) { b.ell(19, 23, 9, 2.5, Q.water[2]); b.rect(13, 22, 7, 1, Q.water[4]); } for (let i = 0; i < 9; i++) b.set(6 + hash(i, 8) * 30, 14 + hash(i, 9) * 10, rp[5]); if (s === 3) for (let x = 5; x < 40; x++) { let y = 0; while (y < 26 && !b.get(x, y)) y++; if (y < 17) b.rect(x, y, 1, 3, Q.snow[4]); } b.outline(.45); return b.shadow(23, 25, 18, 4); }
  function oil() { const b = new Buf(48, 28); for (let y = -11; y <= 11; y++) for (let x = -21; x <= 21; x++) { const q = x * x / 441 + y * y / 121 + (noise(x * .2 + 9, y * .3 + 9) - .5) * .5; if (q < 1) b.set(24 + x, 14 + y, q > .78 ? Q.dirt[1] : lev(Q.dark, .06 + noise(x * .16 + 4, y * .3 + 30) * .3, x + 40, y + 20)); } b.rect(14, 9, 10, 1, Q.purple[4]).rect(15, 10, 5, 1, Q.blue[4]).rect(27, 15, 9, 1, Q.teal[3]).rect(29, 16, 4, 1, Q.gold[3]); b.ball(30, 11, 3, 3, Q.dark).set(29, 9, Q.white[5]); return b; }
  function rune() { const b = new Buf(34, 52); b.tex(7, 6, 19, 41, Q.stone, (x, y) => { if (y < 6 && Math.abs(x - 9) > 5 + y) return null; return .72 - x * .028 + (noise(x * .3, y * .3) - .5) * .4; }); b.rect(24, 12, 3, 35, Q.stone[1]); b.ball(8, 46, 7, 3, Q.leafD).ball(25, 47, 6, 3, Q.leafD); const g = C('7be3f0'), k = C('d8fbf4'); for (const [a, c, d, e] of [[12, 14, 12, 26], [12, 14, 19, 18], [19, 18, 12, 21], [16, 24, 20, 30], [13, 32, 20, 32], [16, 32, 16, 40], [13, 40, 20, 36]]) b.line(a, c, d, e, g, 2).line(a, c, d, e, k); b.outline(.45); return b.shadow(18, 47, 14, 4); }

  const ORE = ['titan', 'iridium', 'eis', 'kristall', 'he3', 'deut', 'platin', 'exo'];
  const NODE = { stein: (s, v) => boulder(Q.stone, s, 1 + v), kalk: (s, v) => boulder(Q.marble, s, 4 + v), mstein: (s, v) => boulder(Q.mars, 1, 3 + v), busch: bush, schilf: reed, sand: s => pile(Q.sand, s), lehm: s => pile(Q.tile, s, true), oelq: oil, rune, quarz: () => crystal(oreRamp('silizium'), 2) };
  for (const k of ORE) NODE[k] = () => crystal(oreRamp(k), 1, RES[k].c[1]);

  /* ---------- Hoehlenwaende ---------- */
  const THEME = ['dirt', 'rock', 'stone', 'mars', 'astro', 'exo', 'brick', 'purple'].map(k => { const a = Q[k], v = C('1a1022'); return a.map((c, i) => mixc(c, v, .42 - i * .05)); });
  function wall(th, res, v, open, top) {
    const b = new Buf(32, 32), rp = THEME[th], fh = open ? 17 : 0;
    b.tex(0, 0, 32, 32 - fh, rp, (x, y) => .46 + (noise(x * .2 + v * 9, y * .2 + th * 5) - .5) * .7 + (top && y < 2 ? .4 : 0), .5);
    if (fh) { const y0 = 32 - fh; b.tex(0, y0, 32, fh, rp, (x, y) => { const c = noise(x * .28 + v * 13, y * .12) - .5; return y < 2 ? .95 : .4 - y / fh * .24 + c * .5; }, .4); for (let i = 0; i < 4; i++) { const x = hash(i, v, 4) * 30 | 0; b.rect(x, y0 + 3, 1, 5 + hash(i, v, 5) * 9 | 0, rp[0]); } b.rect(0, 31, 32, 1, C('120b18')); }
    if (res) { const o = oreRamp(res); for (let i = 0; i < 6; i++) { const x = 4 + hash(i, v, 8) * 22 | 0, y = 4 + hash(i, v, 9) * 21 | 0, r = 2.4 + hash(i, v, 10) * 2.4; b.ball(x + 1, y + 1, r + 1, r + 1, [rp[0]]).ball(x, y, r, r, o, { rough: .3, seed: i }).set(x - 1, y - 1, C('fffbe6')); } }
    return b;
  }
  return { chunk, chunkJob, tree, NODE, wall, crystal, oreRamp, CP, CH, T, GRASS, PATHS, HGT, trunk, crown };
})();
