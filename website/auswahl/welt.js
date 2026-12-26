{
  /* Eine kleine Landschaft aus Pixeln: Himmel, Berge, Wald, See, Ufer und die Kugel. Alles wird hier gerechnet, es werden keine Bilder geladen.
     Die Tageszeit folgt der Uhr des Besuchers, ein Tipp auf die Kugel stellt sie weiter. */
  /* Dieselbe Datei liegt in theorb/ und auswahl/. Die Auswahl schneidet ueber self.WELT.nach nach jedem Bild ihre Kante hinein. */
  const cv = document.querySelector('#welt'), c = cv.getContext('2d'), knopf = document.querySelector('#orb'), ruhig = matchMedia('(prefers-reduced-motion:reduce)');
  const hex = s => s.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)));
  const ZEIT = {
    tag: { himmel: '3f7fc4 4f93d2 68a9de 88c0e6 aed6ea d2e8e6 f0f0d8', wolke: 'b4cde0 dfecf0 ffffff', fern: '5f86ad 7197b8 8eafc6 b4cad6', schnee: 'c9d9e6 ffffff', nah: '3f6b74 517f7c 6b9684 8cae90', wald: ['24504a 31665a 44806a 5d9a78', '1b4238 28573f 3c7348 5b9252', '12321f 1e4a26 336630 57883a'], wiese: '1c3a1c 2b5424 40722c 5f9236 86b248 b4d468', stamm: '3a2418 553522 76492c 9a683e', laub: '1c4420 2c6428 448632 68a83e 9cca54', see: [40, 110, 150], licht: 'ffffff', stern: 0, funke: 'fffbe0' },
    abend: { himmel: '2a1c4e 46285e 713568 a5456a d9605e f28a54 fbbb64 ffe08c', wolke: '8a3f68 d8685e ffc27a', fern: '55356a 6e4070 94506e c06e6a', schnee: 'd88a78 ffd8a0', nah: '3a2850 4c3258 683e5a 8c5058', wald: ['2c2144 3a2a4a 50364c 704848', '1f1a36 2c2438 42303a 644238', '15142a 201e2a 34302a 585030'], wiese: '1a1a20 2a2c22 444222 6a5e2a 967e34 c8a444', stamm: '22141c 3a2022 5c3226 8c5030', laub: '2a1c26 4a2a28 7c3e28 b45e2c e4943c', see: [90, 44, 92], licht: 'ffe0a0', stern: .35, funke: 'ffe08a' },
    nacht: { himmel: '070b20 0b1230 121c44 1b2b5a 284070 3a5a88', wolke: '1a2750 263866 3a5280', fern: '1a2a50 22365e 30486e 48648a', schnee: '6a88b0 a8c4dc', nah: '12203c 182a48 223a54 325062', wald: ['0e1c34 14263e 1e364a 2c4c5a', '0a162a 101f32 1a303c 2a4a4c', '060e1c 0c1824 162a2c 26443a'], wiese: '08141a 0e2220 183628 285032 40703e 68985a', stamm: '0c0f1c 161a2a 262c3c 3e4854', laub: '081620 0e2628 1a3c32 2c5a40 508458', see: [12, 24, 60], licht: 'b8f0e0', stern: 1, funke: 'c8ff9a' },
  };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], KUGEL = hex('0c2440 124a66 1c7f88 3cc0a4 98f0c8 e8ffe0 ffffff');
  const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y = 0) => { const a = Math.floor(x), b = Math.floor(y), u = (x - a) ** 2 * (3 - 2 * (x - a)), v = (y - b) ** 2 * (3 - 2 * (y - b)), l = (p, q, t) => p + (q - p) * t; return l(l(hash(a, b), hash(a + 1, b), u), l(hash(a, b + 1), hash(a + 1, b + 1), u), v); };
  const farbe = (r, v, x, y) => { const f = Math.max(0, Math.min(r.length - 1.001, v * (r.length - 1))), i = f | 0; return r[f - i > (B[(y & 3) * 4 + (x & 3)] + .5) / 16 ? i + 1 : i]; };
  class Bild {
    constructor(w, h) { this.w = w = Math.max(1, w | 0); this.h = h = Math.max(1, h | 0); this.d = new ImageData(w, h); }
    set(x, y, f, a = 255) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !f) return; const i = (y * this.w + x) * 4; this.d.data[i] = f[0]; this.d.data[i + 1] = f[1]; this.d.data[i + 2] = f[2]; this.d.data[i + 3] = a; }
    fertig() { const k = document.createElement('canvas'); k.width = this.w; k.height = this.h; k.getContext('2d').putImageData(this.d, 0, 0); return k; }
  }
  const RAND = 26; let W, H, S, zeit, Z, E, yL, yB, oy, R;

  function tanne(b, X, Y, t, r) { // Spitze oben, Zweige in Stufen, links heller
    const st = Math.max(4, t / 6); for (let y = 0; y < t; y++) { const q = (y % st) / st, w = (y / t * .27 + q * .11) * t + .6; for (let x = -Math.ceil(w); x <= w; x++) { if (Math.abs(x) > w - hash(X + x, y) * 1.4) continue; b.set(X + x, Y - t + y, farbe(r, .62 - x / w * .34 - q * .38 + (hash(x + X, y + 7) - .5) * .3, X + x, y)); } }
    for (let y = 0; y < t * .1 + 1; y++) b.set(X, Y + y - 1, r[0]);
  }
  function busch(b, X, Y, rx, ry, r, s) { // ein Ballen Laub: Licht von links oben, der Rand ist ausgefranst
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, y / ry), n = noise((x + X) * .42 + s, (y + Y) * .42); if (d > .74 + n * .34) continue; b.set(X + x, Y + y, farbe(r, .52 - (x / rx) * .2 - (y / ry) * .4 + (n - .5) * .75, X + x, Y + y)); }
  }
  const bergH = (x, s, a, f) => { let h = 0, k = 1, q = 0; for (let i = 0; i < 4; i++) { h += (1 - Math.abs(noise(x * f * 2 ** i + s, i * 9) * 2 - 1)) * k; q += k; k *= .48; } return (h / q) ** 1.5 * a; };
  function berge(w, h, s, a, f, r, schnee) {
    const b = new Bild(w, h), L = Array.from({ length: w + 6 }, (_, x) => bergH(x - 3, s, a, f)); for (let x = 0; x < w; x++) { const o = h - L[x + 3], st = L[x + 5] - L[x + 1]; for (let y = Math.max(0, o | 0); y < h; y++) { const d = y - o, grat = noise(x * .11 + d * .09 + s, d * .05), v = .46 + st * .1 + (grat - .5) * .9 - d / a * .12; const g = schnee && d < L[x + 3] * .34 - a * .1 + noise(x * .3 + s, y * .22) * a * .16; b.set(x, y, g ? schnee[v > .38 ? 1 : 0] : farbe(r, v + d / a * .35, x, y)); } } return b.fertig();
  }
  function wald(w, h, s, lo, hi, dicht, r) { const b = new Bild(w, h), T = []; for (let x = -4; x < w + 4; x += dicht * (.5 + hash(x, s) * .8)) T.push([x | 0, lo + (hi - lo) * (noise(x * .05, s) * .6 + hash(x, s + 1) * .4), hash(x, s + 2) * 3]); T.sort((a, b) => b[1] - a[1]); for (const [x, t, d] of T) tanne(b, x, h - 2 + d, t, r); return b.fertig(); }
  function wolke(s, r) { const w = 46 + hash(s) * 50 | 0, h = w * .3 | 0, b = new Bild(w, h), K = Array.from({ length: 7 }, (_, i) => { const u = (i + .5) / 7; return [u * w, h, (Math.sin(u * 3.14) * .62 + hash(s, i) * .3) * h]; }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = -1; for (const [a, q, g] of K) { const d = Math.hypot((x - a) * .82, y - q + 1) / g; if (d < 1) v = Math.max(v, 1 - d * .5 - (y - (q - g)) / g * .55 - (x - a) / g * .15); } if (v > -1) b.set(x, y, farbe(r, v * 1.15, x, y)); } return b.fertig(); }

  function kugel() { // 32 Bilder einer Drehung
    const L = []; for (let n = 0; n < 32; n++) { const g = R * 2 + 1, b = new Bild(g, g), a = n / 32 * 6.2832; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y) / (R + .3); if (d > 1) continue; const z = Math.sqrt(1 - d * d), u = Math.atan2(x / R, z) + a, m = noise(Math.cos(u) * 1.7 + 5, Math.sin(u) * 1.7 + 5 + y / R * 1.6), band = Math.sin((y / R * 2.6 + m * 2.2) * 3.1), licht = .3 + z * .28 - x / R * .17 - y / R * .25 + band * .15; const gl = Math.hypot(x / R + .36, y / R + .42); b.set(x + R, y + R, farbe(KUGEL, gl < .13 ? 1 : gl < .24 ? .84 : licht + (d > .9 ? .16 : 0), x + R, y + R)); } L.push(b.fertig()); } return L;
  }
  function schein() { const g = R * 5 | 0, b = new Bild(g * 2, g * 2); for (let y = -g; y < g; y++) for (let x = -g; x < g; x++) { const d = Math.hypot(x, y) / g; if (d >= 1) continue; const v = (1 - d) ** 2 * 5, i = Math.floor(v + (B[(y & 3) * 4 + (x & 3)] + .5) / 16); if (i > 0) b.set(x + g, y + g, [120, 255, 214], Math.min(5, i) * 17); } return b.fertig(); }

  function ufer(p) {
    const w = W + RAND * 2, b = new Bild(w, H), wiese = hex(p.wiese), stamm = hex(p.stamm), laub = hex(p.laub), G = x => yB + Math.sin(x * .021 + 1) * 4 + noise(x * .07, 3) * 5 + Math.max(0, 1 - Math.min(x, w - x) / (w * .3)) * -H * .055 | 0;
    for (let x = 0; x < w; x++) { const o = G(x); for (let y = o; y < H; y++) { const d = y - o, n = noise(x * .16, y * .3), v = .86 - d / (H - yB) * .75 + (n - .5) * .5; b.set(x, y, d < 1 ? wiese[wiese.length - 1] : farbe(wiese, v - .1, x, y)); } }
    for (let i = 0; i < w * 1.6; i++) { const x = hash(i, 50) * w | 0, y = G(x) + 3 + hash(i, 51) * (H - yB) | 0, h = 2 + hash(i, 52) * 3; for (let k = 0; k < h; k++) b.set(x + (k > 1 ? (hash(i, 53) > .5 ? 1 : -1) : 0), y - k, wiese[Math.min(5, 2 + k)]); }
    const stein = (X, g, s) => { const Y = G(X) + 5; for (let y = -g; y <= g * .5; y++) for (let x = -g * 1.4 | 0; x <= g * 1.4; x++) if (Math.hypot(x / (g * 1.4), y / g) < .82 + noise(x * .4 + s, y * .4) * .25) b.set(X + x, Y + y, farbe(hex(p.fern), .5 - y / g * .4 - x / g * .15 + (noise(x * .5 + s, y * .5) - .5) * .5, X + x, Y + y)); };
    stein(w * .3 | 0, 6, 1); stein(w * .335 | 0, 3, 5); stein(w * .72 | 0, 5, 9);
    // Grosser Baum links, kleiner rechts
    const baum = (X, t, g, s) => { const Y = G(X) + 5, dick = g * .15; for (let y = 0; y < t; y++) { const u = y / t, q = dick * (1 - u * .5) + (u < .12 ? (1 - u / .12) ** 2 * dick : 0), m = Math.sin(u * 2.4 + s) * t * .035; for (let x = -Math.ceil(q); x <= q; x++) if (Math.abs(x) <= q) b.set(X + m + x, Y - y, farbe(stamm, .55 - x / q * .4 + (noise(x * .9 + s, y * .16) - .5) * .7, X + x, y)); }
      for (const [k, y0, l] of [[-1, .62, .36], [1, .7, .34]]) for (let i = 0; i < t * l; i++) for (let j = 0; j < 3; j++) b.set(X + Math.sin(y0 * 2.4 + s) * t * .035 + k * i * .9, Y - t * y0 - i * .7 + j, stamm[j ? 1 : 2]);
      const K = []; for (let i = 0; i < 24; i++) { const a = hash(i, s) * 6.28, d = Math.sqrt(hash(i, s + 1)); K.push([X + Math.cos(a) * d * g, Y - t - g * .16 + Math.sin(a) * d * g * .6, g * (.24 + hash(i, s + 2) * .16)]); } K.sort((a, b) => b[1] - a[1]); for (const [x, y, q] of K) busch(b, x | 0, y | 0, q * 1.2 | 0, q * .85 | 0, laub, s); };
    const m = Math.min(W, H); if (W > 240) { baum(w * .115 | 0, H * .43 | 0, m * .34, 3); baum(w * .925 | 0, H * .3 | 0, m * .24, 8); } else { baum(RAND * .8 | 0, H * .3 | 0, m * .36, 3); baum(w - RAND * .8 | 0, H * .2 | 0, m * .26, 8); }
    const halm = []; for (let i = 0; i < w / 2.3; i++) { const x = hash(i, 9) * w, q = hash(i, 13); halm.push({ x, y: G(x | 0) + 1 + q * (H - yB) * .75, h: 4 + q * 7 + hash(i, 10) * 4, f: wiese[Math.max(1, 5 - q * 3 | 0)], p: x * .05, b: q > .25 && hash(i, 11) < .2 ? ['#ff8a70', '#ffd860', '#f4f0ff', '#b48aff'][hash(i, 12) * 4 | 0] : '' }); }
    halm.sort((a, b) => a.y - b.y); const rohr = []; for (let i = 0; i < 26; i++) { const x = w * (i < 14 ? .39 : .6) + (hash(i, 31) - .5) * w * .05; rohr.push({ x, y: G(x | 0) + 2, h: 13 + hash(i, 32) * 14, f: wiese[3 + (hash(i, 33) * 2 | 0)], p: x * .05, k: hash(i, 34) < .6 }); }
    return { bild: b.fertig(), halm, rohr, kolben: 'rgb(' + stamm[2] + ')' };
  }

  function bau() {
    S = Math.max(2, Math.round(Math.sqrt(innerWidth * innerHeight / 76000))); W = Math.ceil(innerWidth / S); H = Math.ceil(innerHeight / S); cv.width = W; cv.height = H; yL = H * .6 | 0; yB = H * .81 | 0; R = Math.max(12, Math.min(W * .14, H * .105)) | 0; oy = H * .4 | 0; welt();
    if (knopf) knopf.style.left = '50%'; if (knopf) knopf.style.top = oy * S + 'px'; if (knopf) knopf.style.width = knopf.style.height = R * 2.6 * S + 'px';
  }
  function welt() {
    const p = Z = ZEIT[zeit], w = W + RAND * 2, himmel = hex(p.himmel), b = new Bild(W, yL + 2); for (let y = 0; y < yL + 2; y++) for (let x = 0; x < W; x++) b.set(x, y, farbe(himmel, (y / yL) ** .95, x, y));
    const wr = hex(p.wolke), F = hex(p.fern), N = hex(p.nah), sn = hex(p.schnee);
    E = { himmel: b.fertig(), fern: berge(w, H * .42 | 0, 3.3, H * .4, .0125 * 384 / Math.max(260, W), F, sn), nah: berge(w, H * .24 | 0, 71, H * .2, .021, N), wald: [wald(w, H * .13 | 0, 5, H * .04, H * .075, 3, hex(p.wald[0])), wald(w, H * .17 | 0, 9, H * .055, H * .12, 5, hex(p.wald[1]))], wolken: Array.from({ length: W > 240 ? 7 : 4 }, (_, i) => ({ b: wolke(i + 3, wr), x: hash(i, 60) * (W + 120), y: H * (.05 + hash(i, 61) * .26), v: .8 + hash(i, 62) * 1.6 })), kugel: E ? E.kugel : null, schein: null, ufer: ufer(p) };
    if (!E.kugel || E.kugel[0].width !== R * 2 + 1) E.kugel = kugel(); E.schein = schein(); E.sterne = Array.from({ length: p.stern * W * yL / 260 | 0 }, (_, i) => [hash(i, 70) * W | 0, hash(i, 71) ** 1.4 * yL * .8 | 0, hash(i, 72)]);
    E.funken = Array.from({ length: 34 }, (_, i) => ({ x: hash(i, 80) * W, y: yL + hash(i, 81) * (H - yL) * .9 - H * .08, p: hash(i, 82) * 9, v: .5 + hash(i, 83) })); E.voegel = Array.from({ length: zeit === 'nacht' ? 0 : 6 }, (_, i) => ({ x: i * 9 + hash(i, 90) * 5, y: H * .2 + Math.abs(i - 2) * 4 + hash(i, 91) * 3, p: i }));
    document.documentElement.dataset.zeit = zeit; dispatchEvent(new CustomEvent('zeit', { detail: zeit }));
    if (knopf) document.querySelector('meta[name=theme-color]').content = '#' + p.himmel.slice(0, 6);
  }

  let mx = 0, zx = 0;
  function mal(t) {
    c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.drawImage(E.himmel, 0, 0); for (const [x, y, h] of E.sterne) { c.globalAlpha = (.45 + Math.sin(t * (1 + h * 2) + h * 50) * .4) * (1 - y / yL); c.fillStyle = h > .85 ? '#ffe8c0' : '#dfe8ff'; c.fillRect(x, y, 1, 1); if (h > .94) { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); } } c.globalAlpha = 1;
    const v = k => -RAND + zx * k | 0; for (const w of E.wolken) c.drawImage(w.b, ((w.x + t * w.v) % (W + 120)) - 110 + zx * 2 | 0, w.y | 0);
    c.drawImage(E.fern, v(4), yL - E.fern.height + 1); c.drawImage(E.nah, v(7), yL - E.nah.height + 1); c.drawImage(E.wald[0], v(10), yL - E.wald[0].height + 1); c.drawImage(E.wald[1], v(14), yL - E.wald[1].height + 2);
    c.fillStyle = '#1a1020'; for (const f of E.voegel) { const x = ((f.x + t * 7) % (W + 160)) - 60 | 0, y = f.y + Math.sin(t * .7 + f.p) * 2 | 0, k = Math.sin(t * 7 + f.p) > 0 ? -1 : 1; c.fillRect(x, y, 1, 1); c.fillRect(x - 1, y + (k < 0 ? -1 : 0), 1, 1); c.fillRect(x + 1, y + (k < 0 ? -1 : 0), 1, 1); c.fillRect(x - 2, y + (k < 0 ? -1 : 1), 1, 1); c.fillRect(x + 2, y + (k < 0 ? -1 : 1), 1, 1); }
    // Kugel mit Schein und kleinen Begleitern
    const ox = W / 2 | 0, y0 = oy + Math.sin(t * .8) * 3 | 0, g = E.schein.width / 2; c.globalCompositeOperation = 'lighter'; c.globalAlpha = .8 + Math.sin(t * 1.3) * .2; c.drawImage(E.schein, ox - g, y0 - g); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const mond = vorn => { for (let i = 0; i < 9; i++) { const a = t * (.5 + i * .03) + i * .7, s = Math.sin(a); if (s > 0 !== vorn) continue; const x = ox + Math.cos(a) * R * (1.45 + i % 3 * .16) | 0, y = y0 + s * R * .34 + Math.cos(a) * R * .22 * (i % 2 ? 1 : -1) | 0; c.fillStyle = i % 3 ? '#98f0c8' : '#fffbe0'; c.fillRect(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2); } };
    mond(false); c.drawImage(E.kugel[(t * 3.2 | 0) % 32], ox - R, y0 - R); mond(true);
    // Der See spiegelt, was darueber ist
    const h = yB + 12 - yL; for (let r = 0; r < h; r++) { const q = yL - 1 - r * 1.75; if (q < 0) break; c.drawImage(cv, 0, q | 0, W, 1, Math.sin(t * 1.7 + r * .75) * (.4 + r * .045) | 0, yL + r, W, 1); if (r % 9 === 0) { } }
    c.fillStyle = `rgba(${Z.see},.36)`; c.fillRect(0, yL, W, h); c.fillStyle = '#' + Z.licht; for (let i = 0; i < W * .24; i++) { const f = hash(i, 40), y = yL + 2 + hash(i, 41) ** .8 * (h - 4) | 0, k = Math.sin(t * (1 + f) + f * 60); if (k < .35) continue; const m = Math.abs(hash(i, 42) - .5) * 2; c.globalAlpha = (k - .35) * (m < .2 ? .85 : .32); c.fillRect((m < .2 ? W / 2 + (hash(i, 43) - .5) * R * 2.2 : hash(i, 43) * W) | 0, y, 2 + f * 5, 1); } c.globalAlpha = .5; c.fillRect(0, yL, W, 1); c.globalAlpha = 1;
    // Ufer, Schilf und Halme im Wind
    const u = v(22), wind = (p, l) => (Math.sin(t * 1.5 - p * 1.4) + Math.sin(t * 2.7 - p * 3) * .4) * l; for (const q of E.ufer.rohr) { const w = wind(q.p, q.h * .09); c.fillStyle = `rgb(${q.f})`; for (let k = 0; k < q.h; k++) c.fillRect(q.x + u + w * (k / q.h) ** 2 | 0, q.y - k | 0, 1, 1); if (q.k) { c.fillStyle = E.ufer.kolben; c.fillRect(q.x + u + w * .8 | 0, q.y - q.h - 2 | 0, 2, 5); } }
    c.drawImage(E.ufer.bild, u, 0); for (const q of E.ufer.halm) { const w = wind(q.p, q.h * .2); c.fillStyle = `rgb(${q.f})`; for (let k = 0; k < q.h; k++) c.fillRect(q.x + u + w * (k / q.h) ** 2 | 0, q.y - k | 0, 1, 1); if (q.b) { const x = q.x + u + w | 0, y = q.y - q.h | 0; c.fillStyle = q.b; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); c.fillStyle = '#fff4c0'; c.fillRect(x, y, 1, 1); } }
    for (const f of E.funken) { const k = Math.sin(t * f.v * 1.6 + f.p); if (k < 0) continue; const x = (f.x + Math.sin(t * .4 * f.v + f.p) * 16 + zx * 18 + W) % W | 0, y = f.y + Math.sin(t * .6 * f.v + f.p * 2) * 9 | 0; c.fillStyle = '#' + Z.funke; if (zeit !== 'tag') { c.globalAlpha = k * .25; c.fillRect(x - 1, y - 1, 3, 3); } c.globalAlpha = k * (zeit === 'tag' ? .6 : 1); c.fillRect(x, y, 1, 1); } c.globalAlpha = 1; self.WELT?.nach(c, W, H, S, t);
  }

  const uhr = new Date().getHours(), folge = ['tag', 'abend', 'nacht'], will = location.hash.slice(1); zeit = folge.includes(will) ? will : uhr >= 9 && uhr < 17 ? 'tag' : uhr >= 22 || uhr < 6 ? 'nacht' : 'abend';
  bau(); let vor = 0, gr = 0; const bild = t => { requestAnimationFrame(bild); if (document.hidden || t - vor < 40 && !self.WELT?.schnell) return; vor = t; zx += (mx - zx) * .08; mal(t / 1000); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mx = 1 - e.clientX / innerWidth * 2; }, { passive: true }); addEventListener('resize', () => { clearTimeout(gr); gr = setTimeout(() => { bau(); if (ruhig.matches) mal(3); }, 120); });
  if (knopf) knopf.onclick = () => { zeit = folge[(folge.indexOf(zeit) + 1) % 3]; welt(); if (ruhig.matches) mal(3); }; if (ruhig.matches) mal(3); else requestAnimationFrame(bild);
}
