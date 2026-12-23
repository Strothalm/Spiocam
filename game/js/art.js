'use strict';
/* Mal-Werkzeuge fuer die Pixelgrafik: Puffer, Farbverlaeufe, Licht von links oben, Rauschen, Umrisse. */
const Art = (() => {
  const C = (h, a = 255) => { const n = parseInt(h, 16); return ((a << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
  // Zentrale Farbstimmung: mehr Kontrast, Lichter golden, Schatten rotbraun. WARM = 0 waere neutral.
  const WARM = 1, CONTRAST = 1.2;
  const grade = (h, warm = WARM) => {
    const n = parseInt(h, 16); let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255; const l = r * .3 + g * .59 + b * .11, sat = 1.02;
    [r, g, b] = [r, g, b].map(v => { v = l + (v - l) * sat; v = (v - .5) * CONTRAST + .49; return v < .1 ? .1 * Math.exp((v - .1) * 6) : v; });
    r = r * (1 + .07 * warm) + .03 * warm; g = g * (1 + .005 * warm) + .004 * warm; b = b * (1 - .15 * warm) + .012 * warm * (1 - l);
    return [r, g, b].map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
  };
  const N = s => s.split(' ').map(h => C(h));           // unveraendert, von Hand abgestimmt
  const R = (s, warm) => s.split(' ').map(h => C(grade(h, warm)));
  const rgb = c => [c & 255, (c >> 8) & 255, (c >> 16) & 255];
  const pack = (r, g, b, a = 255) => ((a << 24) | (Math.max(0, Math.min(255, b)) << 16) | (Math.max(0, Math.min(255, g)) << 8) | Math.max(0, Math.min(255, r))) >>> 0;
  const mixc = (a, b, f) => { const x = rgb(a), y = rgb(b); return pack(x[0] + (y[0] - x[0]) * f | 0, x[1] + (y[1] - x[1]) * f | 0, x[2] + (y[2] - x[2]) * f | 0); };
  const dark = (c, f = .7) => { const [r, g, b] = rgb(c); return pack(r * f | 0, g * f * .96 | 0, b * f * 1.04 | 0); };

  /* Verlaeufe dunkel -> hell; Schatten kippen ins Violette, Lichter ins Gelbe */
  const RAMP = {
    wood: N('220f0b 41180f 60281a 7f3d20 a45c2e cf8d4a'), dwood: N('1a0b0a 2f1310 471c15 602a1c 834328 ac6a3e'), log: N('2c130c 5a2814 854320 b0682c d89a48 f5cd84'),
    stone: N('271b1c 43302e 64493f 87675a ac8d76 d9bd9a'), slate: N('1d1a24 332d3a 4e4552 6e626a 978782 c9b69e'), marble: N('5c4038 87695a b39279 d8bb98 f0dab6 fff2d6'),
    straw: N('43210a 754010 a8671a cf922a ecbd4a fce38c'), brick: N('240c09 4b170d 6f2014 8e3219 b2502a d98450'), tile: N('330f0a 641c0f 90301a b84c20 dc7a34 f8b468'),
    plaster: N('5c3c2c 8c6446 b98e64 dcb888 f2d9ac fff0d0'), hide: N('32180e 5b301a 844c26 ad7238 d39c58 f0cb90'), dirt: N('28110e 451d16 5f2b1f 7c3e29 9c5836 c68650'),
    soil: N('1c0b0a 341411 4d2019 672f20 84432a a9643a'), red: N('2e080c 5e1012 901c18 bd3620 e4622e fba858'), blue: N('14162e 232c50 314974 4a6e92 7fa0ac c4d4c4'),
    teal: N('0c2628 163f3e 24625a 429080 86bf98 d4e8b8'), gold: N('46200a 7e4309 b8720f e3a022 facc4e fff0a8'), purple: N('1f0f26 381b40 572c5a 7d4a78 ad7c98 dcb8c0'),
    metal: N('1c1720 352d36 554b52 7f7170 b09e90 e6d8bc'), white: N('6a5450 98827a c4afa0 e4d4bc f8ecd4 fffaec'), dark: N('0d070a 1a0f12 2a1a1c 3e2a2a 5a4240 80665a'),
    leafS: N('16290a 24480a 3a6610 5f861a 93a32a d3c448'), leafU: N('1a2606 2f4409 4f5c14 6d7420 9a922c d3b23e'), leafD: N('121f06 203807 365009 536a12 7e8420 b19a34'),
    fallR: N('300c0a 5c160f 8a2414 b83c18 dc6424 f6a044'), fallO: N('34130a 612a0e 97450f c86615 e8902a fbc65a'), fallG: N('36240a 624209 8f6a08 b98f0e dcb52c f8de72'), fallB: N('26120a 43240f 693c18 8e5a24 b58038 dcb060'),
    blossom: R('6e3350 9c4c6a c9718a e89cab f8c6c8 fff0ea'), pine: N('0b1a12 142f16 26451a 3f5c20 66772a a19a45'), snow: N('6a5270 957c90 c2aaa8 e6d2bc f9ebd2 fffaee'), cactus: R('1f3d2c 2f5f38 4a8245 6ea353 9ac36a cfe295'),
    grassS: N('2c3f0c 435616 55691c 667a22 848f2c b9a83c'), grassU: N('303c0c 4b5a18 616f20 727e26 928f2f c4a53c'), grassH: N('33170c 55280f 74401a 945a1f b97b28 dfa63a'), grassW: N('6e5874 98829a c4adb0 e4d2c4 f5e8d4 fff8ea'),
    sand: N('7a4318 a3622a c48340 dba358 efc67c fce6ae'), rock: N('2c1a18 4a302a 6a493c 8d6852 b18e6c d9ba90'), water: N('0a2230 123b4a 1c5a5e 34807a 6cb092 d8e6b0'), waterW: N('4a5870 74808e a09f9c c9bfae ecdcc4 fff6e4'),
    cave: N('140b10 23141a 341f24 4b3030 694840 94705a'), moon: R('55515e 73707a 918e93 adaaaa c8c5bf e2dfd5'), mars: N('3a0f0c 65200f 8f3518 b85220 da7e38 f4b468'), astro: R('2c2530 40363f 574b50 6e6161 877973 a19387'), exo: R('0f3440 17504f 216b61 338871 54a681 8ac79a'),
    skin0: R('7a4030 b06a48 dca070 f2c698'), skin1: R('5a2f26 8a4f36 b87a50 d6a070'), skin2: R('3a201e 5c3428 855038 a87050'), skin3: R('8a4c3c c4805c f0b88c ffdcb4'),
  };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
  // Helligkeit 0..1 -> Farbe; d = Staerke des Rasters
  const lev = (rp, v, x, y, d = .5) => { const n = rp.length; let i = Math.floor(v * n + BAY[(y & 3) * 4 + (x & 3)] * d); return rp[i < 0 ? 0 : i >= n ? n - 1 : i]; };
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const rnd = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const TAB = new Float32Array(65536); for (let i = 0; i < 65536; i++) TAB[i] = hash(i & 255, i >> 8, 91);
  const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, w = y - b; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const p = a & 255, q = (a + 1) & 255, r = (b & 255) << 8, s = ((b + 1) & 255) << 8; const t = TAB[r | p] + (TAB[r | q] - TAB[r | p]) * u, v = TAB[s | p] + (TAB[s | q] - TAB[s | p]) * u; return t + (v - t) * w; };

  class Buf {
    constructor(w, h) { this.w = w = Math.ceil(w); this.h = h = Math.ceil(h); this.d = new Uint32Array(w * h); this.lights = []; }
    set(x, y, c) {
      x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; const i = y * this.w + x, a = c >>> 24;
      if (a === 255) this.d[i] = c; else if (a) { const o = this.d[i], q = o >>> 24; if (!q) this.d[i] = c; else { const f = a / 255, s = rgb(c), t = rgb(o); this.d[i] = pack(t[0] + (s[0] - t[0]) * f | 0, t[1] + (s[1] - t[1]) * f | 0, t[2] + (s[2] - t[2]) * f | 0, Math.min(255, q + a * (1 - q / 255) | 0)); } }
      return this;
    }
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
    rect(x, y, w, h, c) { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.set(x + a, y + b, c); return this; }
    // Flaeche mit Textur: f(x, y) liefert Helligkeit 0..1 (oder null = frei)
    tex(x, y, w, h, rp, f, d = .5) { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const v = f(a, b); if (v != null) this.set(x + a, y + b, lev(rp, v, x + a, y + b, d)); } return this; }
    line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c); return this; }
    ell(cx, cy, rx, ry, c) { for (let y = Math.floor(-ry); y <= ry; y++) for (let x = Math.floor(-rx); x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.set(cx + x, cy + y, c); return this; }
    // Kugel mit Licht von links oben
    ball(cx, cy, rx, ry, rp, o = {}) {
      const k = o.rough || 0, lo = o.lo == null ? .08 : o.lo, hi = o.hi == null ? 1 : o.hi, s = o.seed || 0;
      for (let y = Math.floor(-ry - 2); y <= ry + 2; y++) for (let x = Math.floor(-rx - 2); x <= rx + 2; x++) {
        const nx = x / rx, ny = y / ry; let q = nx * nx + ny * ny; if (k) q += (noise((cx + x) * .35 + s, (cy + y) * .35 + s * 3) - .5) * k; if (q > 1) continue;
        const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, nx * nx + ny * ny))); let v = (-nx * .5 - ny * .68 + nz * .55 + .35) / 1.35; if (k) v += (noise((cx + x) * .3 + s * 7, (cy + y) * .3) - .5) * k * .7;
        this.set(cx + x, cy + y, lev(rp, lo + (hi - lo) * Math.max(0, Math.min(.999, v)), Math.floor(cx + x), Math.floor(cy + y), o.d == null ? .5 : o.d));
      } return this;
    }
    blit(b, x = 0, y = 0, flip) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const c = b.d[j * b.w + i]; if (c >>> 24) this.set(x + (flip ? b.w - 1 - i : i), y + j, c); } return this; }
    // dunkler Rand in der Farbe des Motivs
    outline(f = .42) {
      const { w, h, d } = this, o = d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (d[y * w + x] >>> 24 === 255) continue; let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = this.get(x + a, y + b); if (c >>> 24 === 255) { n = c; if (b) break; } } if (n) o[y * w + x] = dark(n, f); }
      this.d = o; return this;
    }
    shadow(cx, cy, rx, ry, a = 80) { const c = C('1c0f24', a); for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if (x * x / (rx * rx) + y * y / (ry * ry) <= 1) { const X = Math.round(cx + x), Y = Math.round(cy + y); if (!(this.get(X, Y) >>> 24)) this.set(X, Y, c); } return this; }
    flip() { const b = new Buf(this.w, this.h); b.blit(this, 0, 0, true); return b; }
    canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const x = c.getContext('2d'), im = x.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); x.putImageData(im, 0, 0); return c; }
  }
  const css = c => '#' + rgb(c).map(v => v.toString(16).padStart(2, '0')).join('');
  return { C, R, N, RAMP, lev, hash, rnd, noise, Buf, mixc, dark, css, rgb, pack, grade };
})();
