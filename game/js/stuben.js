'use strict';
/* Stuben: Plaetze in den Haeusern, an denen man etwas tun kann. Stell dich davor, die grosse Taste sagt, was geht.
   Stuben.R[t] = [{ id, x, y (Standort, Bildpunkte im Raum), mx, my (Zeichen darueber), taste, icon, n Name, d Beschreibung, los(b), wann(b) }]
   G.vt = { t: naechste Belohnung je Platz, b: gelesene Buecher, br: Briefe, hi: Himmelsfunde, ro: Aussehen des Roboters } */
const Stuben = (() => {
  const R = {}, LEBEN = {}, GAST = {}, WARTE = 150, era = () => Math.max(0, G.age);
  const vt = () => { const z = G.vt = G.vt || {}; for (const k of ['t', 'b', 'br', 'hi', 'ge']) z[k] = z[k] || {}; return z; };
  const stelle = (t, ...L) => { (R[t] = R[t] || []).push(...L); };
  const liste = b => !b || b.kg || !imDienst(b) ? [] : (R[b.t] || []).filter(s => !s.wann || s.wann(b, buildStyle(b.t, b.l, b.ae)));
  const ort = (b, s) => { const st = buildStyle(b.t, b.l, b.ae), p = s.wo ? s.wo(st) : [s.x, s.y]; return { x: b.x * 16 + (8 + p[0]) / 2, y: b.y * 16 + (13 + p[1]) / 2 }; };
  // der Platz, vor dem man gerade steht
  let merk = null, merkT = -1;
  function nah() { if (merkT === G.time && merk && merk.x === P.x && merk.y === P.y) return merk.s; let o = null, bd = 13; const b = !build && M === OM && P.in; if (b) for (const s of liste(b)) { const q = ort(b, s), d = Math.hypot(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; o = s; } } merk = { x: P.x, y: P.y, s: o }; merkT = G.time; return o; }
  const tu = (s, b) => { stop(); UI.close(); s.los(b); return true; }, los = () => { const s = nah(); return s ? tu(s, P.in) : false; };
  function geh(b, s) { if (P.in === b && nah() === s) return tu(s, b); const q = ort(b, s), p = findPath((x, y) => x === q.x >> 4 && y === q.y >> 4, 3e5, b); if (!p) return false; stop(); UI.close(); P.path = p; P.dann = () => { P.x = q.x; P.y = q.y; if (hits(P.x, P.y)) unstick(); tu(s, b); }; if (!p.length) { const d = P.dann; P.path = P.dann = null; d(); } return true; }
  function tipp(x, y) { const b = M === OM && P.in; if (!b) return false; let o = null, bd = 14; for (const s of liste(b)) { const q = ort(b, s), z = zeichen(b, s), d = Math.min(Math.hypot(q.x - x, q.y - y), Math.hypot(z.x - x, z.y + 8 - y)); if (d < bd) { bd = d; o = s; } } return o ? geh(b, o) : false; }
  const zeichen = (b, s) => { const q = ort(b, s); return { x: q.x + (s.mx || 0) / 2, y: q.y - (s.my == null ? 30 : s.my) / 2 }; };

  /* ---------- Belohnung: jede Beschaeftigung hat eine eigene, mit kurzer Pause dazwischen ---------- */
  function lohn(k, q = 1, o = {}) {
    const z = vt(), w = (z.t[k] || 0) - G.time, e = era(); if (w > 0) { UI.toast(tr('Schön gemacht! Die nächste Belohnung gibt es hier in {N} Min.').replace('{N}', Math.ceil(w / 60)), 'star'); return false; }
    z.t[k] = G.time + WARTE; const f = Math.sqrt(timeFactor(e)) * (.35 + q * .75), L = Object.keys(MATS[e]).filter(r => r !== 'wissen' && G.seen[r]), r = o.r && G.seen[o.r] ? o.r : L[Math.random() * L.length | 0] || 'holz', g = { [r]: amount(r, 1.3 * f, e) }; if (r !== 'wissen') g.wissen = amount('wissen', .7 * f, e);
    for (const i in g) gain(i, g[i], true); if (o.froh !== 0) { const F = Freizeit.st(); F.gl = Math.max(F.gl, G.time + 180); } G.st.stube = (G.st.stube || 0) + 1; recalc(); snd('good'); UI.toast((o.t ? tr(o.t) + ' ' : '') + Object.entries(g).map(([i, n]) => `+${fmt(n)} ${tr(RES[i].n)}`).join(', '), r); save(); return true;
  }
  // ein kleines Spiel mit Belohnung
  const spiel = (k, titel, phasen, o = {}) => Spiel.los({ titel, zu: o.zu || 'Aufhören', phasen: phasen.map(p => typeof p === 'string' ? { k: p } : p), fertig: g => { if (o.nach) o.nach(g); if (o.lohn !== 0) lohn(k, g, o); } });

  /* ---------- Was sich drinnen bewegt: Gaeste, Zeichen ueber den Plaetzen, eigene Bilder je Gebaeude ---------- */
  let cx = null, sicht = 0, letzt = null;
  const gast = g => { cx.globalAlpha = g.a; const im = Sprites.person(era(), g.d, 0, lookOf(g.c)), x = g.x * 2 | 0, y = g.y * 2 | 0; cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); cx.drawImage(im, x - 13, y - 34 - g.h); cx.globalAlpha = 1; };
  const raute = z => { const x = Math.round(z.x * 2), y = Math.round(z.y * 2 + Math.sin(z.t * 3.4 + z.x) * 2.4), n = z.an ? 6 : 4; cx.globalAlpha = z.a * (z.an ? 1 : .8); for (let i = -n - 2; i <= n + 2; i++) { const w = n + 2 - Math.abs(i); cx.fillStyle = '#1c0d0a'; cx.fillRect(x - w, y + i, w * 2 + 1, 1); } for (let i = -n; i <= n; i++) { const w = n - Math.abs(i); cx.fillStyle = z.an ? i < 0 ? '#fff3b0' : '#f3b93a' : i < 0 ? '#ffe9b8' : '#d08a34'; cx.fillRect(x - w, y + i, w * 2 + 1, 1); } cx.globalAlpha = 1; };
  function listen(add, see, c, t, dt) {
    Tiere.listen(add, see, c); cx = c; if (M !== OM) return; const b = P.in; if (b && b === letzt) sicht = Math.min(1, sicht + dt * 4); else { sicht = 0; letzt = b; } if (!b) return; const X = b.x * 16, Y = b.y * 16;
    if (LEBEN[b.t]) LEBEN[b.t]({ add: (y, f) => add(Y + (13 + y) / 2, f), c, X: X * 2 + 8, Y: Y * 2 + 13, b, a: sicht, t: G.time, tm: t, st: buildStyle(b.t, b.l, b.ae) });
    // Gast Nummer i wechselt nur zwischen seinen eigenen Plaetzen, so sitzen nie zwei aufeinander
    const L = GAST[b.t], n = L && !b.kap ? Math.min(L.length, 1 + (G.cit.length >> 2)) : 0; for (let i = 0; i < n; i++) { const k = Math.floor((G.time + i * 23 + b.id * 7) / 70), Z = L.filter((_, j) => j % n === i), [x, y, d] = Z[k % Z.length], C_ = G.cit[(k * 31 + i * 13 + b.id) % G.cit.length]; if (!C_) continue; const h = Math.sin(G.time * 5 + i * 2.4) > .82 && (G.time / 4 + i | 0) % 3 === 0 ? 2 : 0; add(Y + (13 + y) / 2, gast, { x: X + (8 + x) / 2, y: Y + (13 + y) / 2, d, c: C_, h, a: sicht }); }
    const an = nah(); for (const s of liste(b)) { const z = zeichen(b, s); add(Y + BUILD[b.t].s * 16 + 30, raute, { x: z.x, y: z.y, t, a: sicht, an: s === an }); }
  }

  /* ---------- Fenster ---------- */
  UI.kit.stuben = b => { const L = liste(b); if (!L.length) return ''; const z = vt(); return `<div class="sec"><h3>Hier drinnen</h3><p class="dim">Lauf zu einer Raute oder tippe sie an. Von hier aus geht es auch.</p><div class="grid">${L.map(s => { const w = (z.t[s.id] || 0) - G.time; return `<div class="card"><h3>${s.n}</h3><p>${s.d}</p>${w > 0 ? `<p class="dim">${tr('Belohnung wieder in {N} Min.').replace('{N}', Math.ceil(w / 60))}</p>` : ''}${UI.kit.btn('stube', b.id + ':' + s.id, s.taste, { c: 'go' })}</div>`; }).join('')}</div></div>`; };
  UI.kit.A.stube = v => { const [i, k] = v.split(':'), b = G.b.find(b => b.id === +i), s = b && liste(b).find(s => s.id === k); if (s) { if (bei(b)) geh(b, s); else tu(s, b); } return true; };
  return { R, LEBEN, GAST, stelle, liste, nah, los, tipp, geh, ort, listen, lohn, spiel, vt, label: () => { const s = nah(); return s ? s.taste : ''; }, icon: () => { const s = nah(); return s ? s.icon || 'star' : 'star'; } };
})();
window.Stuben = Stuben;
