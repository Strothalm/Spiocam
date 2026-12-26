'use strict';
/* Malsteine: Man stellt sie auf wie ein Gebaeude, verschiebt sie und bemalt jeden einzeln.
   b.mal = Bild (48 x 24 Zeichen). Der erste Stein kommt aus der Geschichte: G.mb wird zu einem Gebaeude, sobald Platz ist. */
const Malstein = (() => {
  const { Buf, RAMP: Q, hash, noise } = Art, BW = 48, BH = 24, LEER = '.'.repeat(BW * BH), gut = s => typeof s === 'string' && s.length === BW * BH;
  BUILD.malstein = { line: 'sied', u: 0, s: 2, w: .1, zus: 1, kunst: 1, max: () => 12, maxL: () => 1, names: ['Malstein'], d: 'Bemal ihn, wie du willst, und stell ihn auf, wo du willst. Du kannst zwölf davon haben.' };

  /* ---------- Bilder: vier Formen, die Malflaeche liegt immer gleich ---------- */
  const memo = new Map();
  function haus(v, sn) {
    const M_ = Houses.M, TOP = Houses.TOP, b = new Buf(64 + 2 * M_, 64 + TOP + 6), m = M_ + 32, y0 = TOP + 60, R = [Q.stone, Q.rock, Q.slate, Q.log][v];
    if (v === 0) b.tex(m - 32, y0 - 48, 64, 48, R, (x, y) => { const r = Math.hypot((x - 31.5) / 32.5, (y - 27) / 27.5), n = (hash(x >> 1, y >> 1, 5) - .5) * .1; return y < 27 && r + n > 1 || y >= 27 && (x < 1 + (y & 3) || x > 62 - (y & 3)) ? null : .92 - x * .004 - y * .006 + n; });
    else if (v === 1) { b.tex(m - 31, y0 - 44, 62, 44, R, (x, y) => (x < 3 || x > 58) && hash(y >> 2, x >> 2, 3) > .5 ? null : .95 - y * .008 - x * .002 + (noise(x * .15, y * .15) - .5) * .25); for (let i = 0; i < 3; i++) b.tex(m - 34 + i, y0 - 50 + i * 2, 68 - i * 2, 7, R, (x, y) => 1 - y * .05 + (hash(x >> 2, y, 6) - .5) * .12); for (const s of [-1, 1]) b.ball(m + s * 27, y0 - 2, 8, 6, Q.stone, { rough: .2, seed: s + 3 }); }
    else if (v === 2) { b.tex(m - 30, y0 - 46, 60, 42, R, (x, y) => x < 3 || x > 56 || y < 3 || y > 38 ? .95 - (x + y) * .003 : .5 + (noise(x * .1, y * .2) - .5) * .2); for (const x of [m - 27, m + 21]) b.tex(x, y0 - 6, 7, 8, Q.stone, a => .85 - a * .08); }
    else { for (const x of [m - 31, m + 26]) b.tex(x, y0 - 52, 6, 54, Q.log, a => .95 - a * .12); b.tex(m - 34, y0 - 49, 68, 5, Q.log, (x, y) => .9 - y * .1).tex(m - 34, y0 - 13, 68, 5, Q.log, (x, y) => .85 - y * .1).tex(m - 25, y0 - 44, 50, 31, Q.hide, (x, y) => .95 - (x < 1 || y < 1 || x > 48 || y > 29 ? .35 : 0) + (noise(x * .2, y * .2) - .5) * .14); for (let i = 0; i < 6; i++) b.line(m - 24 + i * 9, y0 - 44, m - 21 + i * 9, y0 - 48, Q.straw[4]); }
    if (sn === 3) for (let x = -30; x < 30; x++) { let y = 0; while (y < 60 && !(b.get(m + x, y0 - 58 + y) >>> 24)) y++; if (y < 58) b.rect(m + x, y0 - 59 + y, 1, 3 + (hash(x >> 1, 3) * 2 | 0), Q.white[4 + (x & 1)]); }
    else if (v < 2) for (let i = 0; i < 9; i++) b.line(m - 30 + i * 7, y0 + 2, m - 31 + i * 7 + hash(i, 5) * 4, y0 - 3 - hash(i, 7) * 5, Q.grassS[3 + (i & 1)], 2);
    return { out: b.outline(.4).shadow(m, y0 + 2, 32, 5).canvas(), fires: [] };
  }
  const mk = Houses.make; Houses.make = (t, st, size, sn, v) => t === 'malstein' ? haus(v & 3, sn) : mk(t, st, size, sn, v);
  function flaeche(s) { let c = memo.get(s); if (!c) { if (memo.size > 60) memo.clear(); c = document.createElement('canvas'); c.width = BW; c.height = BH; const x = c.getContext('2d'); for (let i = 0; i < s.length; i++) if (s[i] !== '.') { x.fillStyle = Anfang.FARBE[s[i]] || '#000'; x.globalAlpha = .84 + hash(i % BW, i / BW | 0, 2) * .16; x.fillRect(i % BW, i / BW | 0, 1, 1); } memo.set(s, c); } return c; }
  let cx = null; const zeig = b => cx.drawImage(flaeche(b.mal), b.x * 32 + 8, b.y * 32 + 60 - 41);
  function listen(add, see, c) { cx = c; if (M !== OM) return; for (const b of G.b) if (b.t === 'malstein' && gut(b.mal) && onMap(b) && !(build && build.move === b) && see(b.x * 32 - 10, b.y * 32 - 20, 90, 90)) add(b.y * 16 + 29.5, zeig, b); }

  /* ---------- Malen ---------- */
  function male(b) { stop(); UI.close(); Spiel.los({ titel: 'Der Malstein', zu: 'Weg hier', phasen: [{ k: 'malen', bild: gut(b.mal) ? b.mal : LEER, nach: s => { const q = G.b.find(q => q.id === b.id); if (q) q.mal = s; } }], fertig: () => { snd('good'); save(); } }); return true; }
  const nah = () => { if (M !== OM || P.in || build) return null; const b = nearBuilding(); return b && b.t === 'malstein' ? b : null; }, los = () => { const b = nah(); return b ? male(b) : false; };
  // Der Stein vom Feuer wird zu einem Gebaeude, das man verschieben kann
  function uebernimm() {
    if (M !== EARTH || OM !== EARTH || build || !Netz.leiter() || !gut(G.mb) || !Anfang.st('malen') || Spiel.an()) return; const z = G.b.find(b => b.t === 'zentrum' && (b.c || 0) === 0); if (!z) return;
    if (G.mb === LEER) { G.mb = ''; return; } const x0 = z.x - 2, y0 = z.y + 2, T = G.towns[0]; for (let r = 0; r < 16; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { if (Math.max(Math.abs(u), Math.abs(v)) !== r || !canPlace('malstein', x0 + u, y0 + v, null, T)) continue; const X = P.x >> 4, Y = P.y >> 4; if (X >= x0 + u - 1 && X <= x0 + u + 2 && Y >= y0 + v - 1 && Y <= y0 + v + 2) continue; G.b.push({ id: G.nid++, t: 'malstein', x: x0 + u, y: y0 + v, l: 1, v: 0, mal: G.mb }); G.mb = ''; rebuild(); save(); return; }
  }
  UI.kit.malstein = b => `<div class="sec"><p>${tr(gut(b.mal) && b.mal !== LEER ? 'Dein Bild gefällt dir nicht mehr? Mal einfach weiter.' : 'Der Stein ist noch leer.')}</p>${UI.kit.btn('malen', b.id, 'Bemalen', { c: 'go' })}</div>`;
  UI.kit.A.malen = id => { const b = G.b.find(b => b.id === +id); if (b) male(b); return true; };
  return { LEER, gut, flaeche, male, nah, los, listen, uebernimm, label: () => nah() ? 'Malen' : '' };
})();
window.Malstein = Malstein;
