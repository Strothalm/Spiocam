'use strict';
/* Wegenetz einer Stadt. Jede Haustuer bekommt den guenstigsten Anschluss an das, was schon da ist:
   um Haeuser und Baeume herum, moeglichst gerade und ohne doppelte Spuren. Das Ergebnis haengt nur von Karte und Haeusern ab,
   im Mehrspieler sehen also alle dieselben Wege. */
const Wege = (() => {
  // m Karte, T Stadt, R Radius, L Haeuser der Stadt, frei(k) begehbar, baum(k) dort waechst etwas, wege Menge der Wegkacheln, tuer Kachel vor der Tuer -> Tuermitte in Bildpunkten
  function netz(m, T, R, L, frei, haus, baum, wege, tuer) {
    const W = m.w, dist = new Map(), D4 = [1, -1, W, -W], D8 = [1, -1, W, -W, W + 1, W - 1, -W - 1, -W + 1], z = (T.y + 2) * W + T.x;
    const nimm = (k, d) => { if (!dist.has(k)) { dist.set(k, d); wege.add(k); } };
    // Dorfplatz: vor dem Dorfzentrum, rund abgesetzt
    for (let y = T.y + 2; y <= T.y + 4; y++) for (let x = T.x - 3; x <= T.x + 3; x++) { const k = y * W + x; if (frei(k) && Math.abs(x - T.x) + (y - T.y - 2) * 1.5 < 4.6) nimm(k, 0); }
    const Z = L.find(b => b.t === 'zentrum'), glut = Z && feuer(Z); if (glut) for (let y = Z.y + 1; y < Z.y + 4; y++) for (let x = Z.x; x < Z.x + 4; x++) { const k = y * W + x; if (frei(k) || sperrt(Z, x, y)) nimm(k, 0); }   // Steinzeit: der Platz liegt rund ums Feuer
    if (!dist.size) return;
    const start = b => (b.y + BUILD[b.t].s) * W + b.x + (BUILD[b.t].s >> 1), weit = b => Math.hypot(b.x + 1 - T.x, b.y + 3 - T.y - 2);
    const S = L.filter(b => b.t !== 'zentrum').sort((a, b) => weit(a) - weit(b) || a.x - b.x || a.y - b.y); for (const b of L) if (b !== Z || !glut) tuer.set(start(b), (b.x + BUILD[b.t].s / 2) * 32);
    const vorn = new Set(S.map(start));
    for (const b of S) {
      const s = start(b); if (!frei(s)) { tuer.delete(s); continue; } if (dist.has(s)) continue;
      // Dijkstra mit Faechern. Zustand = Kachel und Richtung, damit Knicke etwas kosten
      const best = new Map(), von = new Map(), F = [[s * 4 + 2]]; best.set(s * 4 + 2, 0); let ziel = -1, zk = 1e9;
      for (let c = 0; c < F.length && c < zk; c++) for (let i = 0; F[c] && i < F[c].length; i++) {
        const q = F[c][i], k = Math.floor(q / 4), r = q % 4; if (best.get(q) !== c) continue;
        if (dist.has(k)) { const e = c + dist.get(k) * 4; if (e < zk) { zk = e; ziel = q; } continue; }
        for (let d = 0; d < 4; d++) {
          if ((d ^ 1) === r && k !== s) continue; const n = k + D4[d], x = n % W, y = n / W | 0; if (x < 1 || y < 1 || x > W - 2 || y > m.h - 2 || Math.hypot(x - T.x, y - T.y) > R + 5 || !frei(n)) continue;
          let e = c + 10 + (d !== r ? 7 : 0) + (baum(n) ? 8 : 0); if (!dist.has(n)) { let eng = 0; for (const o of D8) if (dist.has(n + o)) eng++; if (eng) e += Math.min(3, eng) * 3; for (const o of D4) if (haus(n + o)) { e += 3; break; } if (vorn.has(n)) e -= 4; }
          const w = n * 4 + d; if (e < (best.has(w) ? best.get(w) : 1e9)) { best.set(w, e); von.set(w, q); (F[e] = F[e] || []).push(w); }
        }
      }
      if (ziel < 0) { tuer.delete(s); continue; } let d = dist.get(Math.floor(ziel / 4)); for (let q = von.get(ziel); q !== undefined; q = von.get(q)) nimm(Math.floor(q / 4), ++d);
    }
    return z;
  }
  /* Kuerzester Weg fuer eine Strasse von a nach b. Vorhandene Wege sind billig, damit sich Strassen zusammentun. Liefert alle Kacheln oder null. */
  function strasse(m, a, b, frei, baum, wege, { max, r, x: TX = 0, y: TY = 0 }) {
    const W = m.w, D4 = [1, -1, W, -W], bx = b % W, by = b / W | 0, h = k => (Math.abs(k % W - bx) + Math.abs((k / W | 0) - by)) * 6, best = new Map([[a, 0]]), von = new Map(), ri = new Map(), zu = new Set(), F = [];
    if (!frei(a) || !frei(b)) return null; let f = h(a), n = 0; F[f] = [a];
    for (; f < F.length; f++) for (let i = 0; F[f] && i < F[f].length; i++) {
      const k = F[f][i]; if (zu.has(k)) continue; zu.add(k); if (k === b) { const o = [k]; for (let q = von.get(k); q !== undefined; q = von.get(q)) o.push(q); return o.reverse(); } if (++n > max) return null; const c = best.get(k);
      for (let d = 0; d < 4; d++) { const q = k + D4[d], x = q % W, y = q / W | 0; if (zu.has(q) || x < 1 || y < 1 || x > W - 2 || y > m.h - 2 || Math.hypot(x - TX, y - TY) > r && r < 1e8 || !frei(q)) continue; const e = c + (wege.has(q) ? 6 : 10) + (baum(q) && !wege.has(q) ? 4 : 0) + (ri.has(k) && ri.get(k) !== d ? 5 : 0); if (e < (best.has(q) ? best.get(q) : 1e9)) { best.set(q, e); von.set(q, k); ri.set(q, d); const z = Math.max(f, e + h(q)); (F[z] = F[z] || []).push(q); } }
    }
    return null;
  }
  /* Form auf dem Boden: runde Baender von Kachelmitte zu Kachelmitte. teile(x, y) sammelt, was in dieser Kachel zu sehen ist,
     tiefe(L, X, Y) sagt, wie weit ein Bildpunkt vom Wegrand nach innen liegt (0 = Rand, unter 0 = daneben). Eine Kachel hat 32 Bildpunkte. */
  function teile(wege, tuer, W, x, y) {
    const o = [], H = wege.haupt, w = (a, b) => wege.has(b * W + a), br = (a, b, c, d) => H && H.size && H.has(b * W + a) && H.has(d * W + c) ? 4 : 0;
    for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) {
      if (!w(a, b)) continue; const X = a * 32 + 16, Y = b * 32 + 16, r = w(a + 1, b), u = w(a, b + 1); if (r) o.push([X, Y, X + 32, Y, 0, br(a, b, a + 1, b)]); if (u) o.push([X, Y, X, Y + 32, 0, br(a, b, a, b + 1)]); if (r && u && w(a + 1, b + 1)) o.push([X, Y, X + 32, Y + 32, 1]);
      if (!r && !u && !w(a - 1, b) && !w(a, b - 1)) o.push([X, Y, X, Y]); const t = tuer && tuer.get(b * W + a); if (t !== undefined) { o.push([t, Y - 26, t, Y]); if (t !== X) o.push([t, Y, X, Y]); }
    }
    return o;
  }
  function tiefe(L, X, Y, hw) {
    let s = 0; for (const q of L) {
      let d; if (q[4]) { const dx = Math.max(q[0] - X, 0, X - q[2]), dy = Math.max(q[1] - Y, 0, Y - q[3]); d = Math.sqrt(dx * dx + dy * dy); }
      else { const dx = q[2] - q[0], dy = q[3] - q[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((X - q[0]) * dx + (Y - q[1]) * dy) / l)) : 0, a = X - q[0] - dx * t, b = Y - q[1] - dy * t; d = Math.sqrt(a * a + b * b); }
      if (q[5]) d -= q[5]; if (d < hw + 12) s += Math.exp((hw - d) * .3);      // weiches Verbinden rundet Ecken und Kreuzungen aus
    }
    return s ? Math.log(s) / .3 : -99;
  }
  return { netz, strasse, teile, tiefe };
})();
window.Wege = Wege;
