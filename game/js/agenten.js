'use strict';
/* Fremde Spione in den eigenen Staedten. Koenige und misstrauische Doerfer schicken verkleidete Leute: Sie gehen von Haus zu Haus, bleiben stehen und schreiben mit.
   G.ml.fs = [{ id, kg Koenig oder 0, d Dorf oder 0, T Stadt, t0, t Ende, h Haare }]. Geschickt und beendet wird nur beim Leiter; fassen darf sie jeder.
   Wo jemand gerade steht, folgt allein aus der Uhr des Spiels, darum sehen ihn alle an derselben Stelle. */
const Agenten = (() => {
  const era = () => Math.max(0, G.age), ml = () => G.ml, L = () => ml() && ml().fs || [], eins = a => a[Math.random() * a.length | 0], stadt = id => G.towns.find(t => t.id === +id), HALT = 16;
  const wer = q => q.d ? Dorf.info(q.d).n : Militaer.kName(q.kg), sicht = () => Militaer.hat('spaeher'), setz = (s, o) => { for (const k in o) s = s.replace('{' + k + '}', o[k]); return s; };

  /* ---------- Weg: jede Haltestelle ist ein Haus, dazwischen laeuft er ausserhalb der Mauern ---------- */
  const wege = new Map();
  const haeuser = T => G.b.filter(b => (b.c || 0) === T.id && imDienst(b) && BUILD[b.t]).sort((a, b) => a.id - b.id);
  function vor(b) { const s = BUILD[b.t].s, x = b.x + (s >> 1), y = b.y + s; for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [2, 0], [-2, 0], [0, 2], [2, 1], [-2, 1]]) if (!solid(x + a, y + c)) return [x + a, y + c]; return null; }
  function suche(a, z) {
    const W = M.w, s = a[1] * W + a[0], e = z[1] * W + z[0], von = new Map([[s, -1]]), Q = [s]; for (let i = 0; i < Q.length && i < 5000; i++) { const c = Q[i]; if (c === e) { const P_ = []; for (let k = c; k !== -1; k = von.get(k)) P_.push([(k % W) * 16 + 8, (k / W | 0) * 16 + 9]); return P_.reverse(); } const x = c % W, y = c / W | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = c + v * W + u; if (!von.has(k) && !solid(x + u, y + v)) { von.set(k, c); Q.push(k); } } } return null;
  }
  function wo(q) {   // { x, y, d, mv, fr, st } auf der Karte der Stadt, oder null
    const T = stadt(q.T); if (!T || !M || T.m !== M.id) return null; const u = Math.max(0, G.time - q.t0), k = Math.floor(u / HALT), rest = u - k * HALT, key = q.id + ':' + k; let w = wege.get(key);
    if (!w) { const H = haeuser(T); if (!H.length) return null; const n = i => H[(q.id * 7 + Math.max(0, i) * 5 + (Math.max(0, i) * Math.max(0, i) % 3)) % H.length], a = vor(n(k - 1)), z = vor(n(k)); if (!a && !z) return null; const p = a && z && suche(a, z) || [[(z || a)[0] * 16 + 8, (z || a)[1] * 16 + 9]]; let len = 0; for (let i = 1; i < p.length; i++) len += 16; w = { p, len, v: Math.max(30, len / 10), b: n(k).id }; if (wege.size > 40) wege.clear(); wege.set(key, w); }
    const s = Math.min(w.len, rest * w.v), i = Math.min(w.p.length - 1, s / 16 | 0), f = (s - i * 16) / 16, A = w.p[i], B = w.p[Math.min(w.p.length - 1, i + 1)], mv = s < w.len ? 1 : 0; return { x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f, d: mv ? B[0] > A[0] ? 2 : B[0] < A[0] ? 3 : B[1] > A[1] ? 0 : 1 : 1, mv, fr: rest * 8, st: rest, b: w.b };
  }

  /* ---------- Schicken und Ausgang: nur beim Leiter ---------- */
  const doerfer = () => Object.keys(G.opened).filter(k => k.startsWith('df')).map(k => k.slice(2)).filter(i => { const s = Dorf.st(i); return s && !s.a && s.v < 30 && Dorf.info(i); });
  function schick(kg, d) {
    if (L().length > 1 + (era() > 5 ? 1 : 0)) return false; const T = eins(G.towns.filter(t => !t.bes && haeuser(t).length > 3)); if (!T) return false; if (!ml().fs) ml().fs = [];
    ml().fs.push({ id: G.nid++, kg: kg || 0, d: d || 0, T: T.id, t0: Math.round(G.time), t: Math.round(G.time + 170 + (Militaer.hat('abhoer') ? 80 : 0)), h: Math.random() * 4 | 0 }); Militaer.melde(sicht() ? 'fremd2' : 'fremd', { S: T.n }, 't' + T.id); save(); return true;
  }
  const weg = q => { ml().fs = L().filter(x => x.id !== q.id); };
  // Wie gut passen die eigenen Leute auf, wenn niemand selbst nachsieht?
  const wachsam = () => Math.min(.94, .12 + (sicht() ? .06 : 0) + .13 * Militaer.spFrei() + (best('spaeh') ? .14 + best('spaeh') * .004 : 0) + Politik.eff('spion') + (Militaer.hat('verhoer') ? .05 : 0) + (Militaer.hat('wachki') ? .5 : 0));
  function ende(q) {
    const T = stadt(q.T), K = wer(q); weg(q); if (!T) return; if (Math.random() < wachsam()) { if (Militaer.fang(q.kg, 1)) return Militaer.melde('spion', { K }); return Militaer.melde('spionlauf', { K }); }
    const b = G.b.filter(b => (b.c || 0) === T.id && imDienst(b) && !['zentrum', 'bunker', 'tor', 'galaxis', 'dyson'].includes(b.t)); if (q.kg && Math.random() < .45 && b.length > 3) { const z = eins(b); z.kap = 1; recalc(); rebuild(); return Militaer.melde('sabo', { S: T.n, B: buildName(z.t, z.l, z.ae) }, 't' + T.id); }
    const n = Math.round(have('wissen') * (q.kg ? .06 : .03)); G.res.wissen = have('wissen') - n; Militaer.melde('spionweg', { K, N: fmt(n) });
  }
  function leite() { for (const q of [...L()]) if (!stadt(q.T)) weg(q); else if (G.time >= q.t) ende(q); }

  /* ---------- Selbst fassen ---------- */
  const nah = r => { let b = null, bd = r; if (!M || !M.home || P.in || build) return null; for (const q of L()) { const p = wo(q), d = p ? Math.hypot(p.x - P.x, p.y - P.y) : 1e9; if (d < bd) { bd = d; b = q; } } return b; }, label = () => nah(27) ? 'Zur Rede stellen' : '';
  const AUSREDE = ['Ich? Ich zähle nur eure Fenster. Aus Freude an Fenstern.', 'Das ist kein Plan eurer Mauer. Das ist ein sehr eckiges Gedicht.', 'Ich habe mich verlaufen. Schon seit drei Tagen. Immer um dieselben Häuser.', 'Mein Mantel ist so schwarz, weil ich im Dunkeln wasche.'];
  function los() {
    const q = nah(27); if (!q) return false; stop(); const da = () => L().some(x => x.id === q.id), T = stadt(q.T), K = wer(q), lohn = k => { const n = amount('wissen', k, era()); gain('wissen', n, true); float(P.x, P.y - 14, '+' + fmt(n), 'wissen'); G.st.spfang = (G.st.spfang || 0) + 1; snd('good'); }, los_ = f => () => { if (!da()) return UI.toast('Er ist schon über alle Berge.'); weg(q); f(); save(); };
    const Z = Militaer.gfPlatz() > ml().gf.length && Militaer.hat('verhoer');
    UI.say({ w: tr('Verdächtiger Fremder'), x: era(), look: lookOf(mensch(q)), t: [AUSREDE[q.id % AUSREDE.length], setz(tr('Na gut. {K} schickt mich. Was machst du jetzt mit mir?'), { K: tr(K) })], pick: [
      [Z ? 'Du kommst mit in den Kerker.' : 'Verschwinde, und zwar schnell!', los_(() => { lohn(1.6); if (Z) Militaer.fang(q.kg, 1); Militaer.melde(Z ? 'spion' : 'spionlauf', { K }); })],
      ['Nimm diese Pläne mit. Sie sind falsch.', los_(() => { lohn(1); if (q.kg) ml().sw[q.kg] = Math.round(G.time + 900); else if (q.d) Dorf.plus(q.d, 3); Militaer.melde('spfalsch', { K }); })],
      ['Setz dich, iss etwas, und dann geh heim.', los_(() => { lohn(1); G.pol.ruf = Math.min(100, G.pol.ruf + 3); if (q.d) Dorf.plus(q.d, 10); else if (G.kg[q.kg]) { const v = G.pol.v[q.kg] || (G.pol.v[q.kg] = { rp: 0 }); v.rp = Math.min(100, (v.rp || 0) + 8); } Militaer.melde('spnett', { K }); })],
    ] }); return true;
  }
  function tipp(x, y) { if (!M || !M.home) return false; for (const q of L()) { const p = wo(q); if (!p || Math.hypot(p.x - x, p.y - 8 - y) > 16) continue; if (nah(27) === q) return los(); const w = findPath((u, v) => Math.hypot(u * 16 + 8 - p.x, v * 16 + 8 - p.y) < 20); if (w) { P.path = w; P.dann = () => los(); } return true; } return false; }
  const zeiger = () => { if (!sicht() || !M || !M.home) return null; let b = null, bd = 900; for (const q of L()) { const p = wo(q), d = p ? Math.hypot(p.x - P.x, p.y - P.y) : 1e9; if (d < bd) { bd = d; b = p; } } return b && bd > 40 ? { x: b.x, y: b.y } : null; };

  /* ---------- Bild: dunkler Umhang, Kapuze, und beim Stehen ein Block in der Hand ---------- */
  let cx = null, tm = 0; const mensch = q => ({ id: q.id * 13 + 7, n: '', h: q.h || 0 }), BI = new Map();
  function figur(q, d, f) {
    const k = era() + '.' + (q.id % 9) + '.' + d + f; if (BI.has(k)) return BI.get(k); if (BI.size > 90) BI.clear(); const im = Sprites.person(era(), d, f, lookOf(mensch(q))), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(38,28,44,.74)'; const H = im.height; x.fillRect(0, H * .44 | 0, im.width, H * .42 | 0); x.fillRect(0, 0, im.width, H * .16 | 0); BI.set(k, c); return c;
  }
  function mal(o) {
    const { q, p } = o, x = Math.round(p.x * 2), y = Math.round(p.y * 2), d = p.mv ? p.d : (p.st * .7 | 0) % 4 === 3 ? 2 : (p.st * .7 | 0) % 4 === 1 ? 3 : 1, im = figur(q, d, p.mv ? p.fr % 4 | 0 : 0); cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); cx.drawImage(im, x - (im.width >> 1), y - im.height + 2);
    if (!p.mv) { cx.fillStyle = '#1c0d0a'; cx.fillRect(x + 7, y - 21, 10, 12); cx.fillStyle = '#f4e8c8'; cx.fillRect(x + 8, y - 20, 8, 10); cx.fillStyle = '#6a4a3a'; for (let i = 0; i < 1 + (p.st * 2 | 0) % 4; i++) cx.fillRect(x + 9, y - 18 + i * 2, 5, 1); }
    if (sicht()) { const Y = y - 58 + Math.sin(tm * 3) * 3 | 0; cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 13, Y - 6, 26, 14); cx.fillRect(x - 9, Y - 9, 18, 20); cx.fillStyle = '#fff3dc'; cx.fillRect(x - 11, Y - 4, 22, 10); cx.fillRect(x - 7, Y - 7, 14, 16); cx.fillStyle = '#c93a1c'; cx.fillRect(x - 4, Y - 4, 8, 10); cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 2, Y - 2, 4, 6); }
  }
  function listen(add, see, c, t) { cx = c; tm = t; if (!M || !M.home) return; for (const q of L()) { const p = wo(q); if (p && see(p.x * 2 - 40, p.y * 2 - 90, 80, 100)) add(p.y, mal, { q, p }); } }
  return { L, wo, wer, schick, doerfer, leite, ende, wachsam, los, tipp, label, zeiger, listen, sicht };
})();
