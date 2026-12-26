'use strict';
/* Versorgung: jede Stadt kann eine Aufgabe haben, und ihre Waren reisen wirklich zur Hauptstadt.
   T.z Aufgabe ('alles' oder leer = ohne Vorliebe), T.um = { z, t } Umbau laeuft bis t, T.lg = { Ware: Menge } wartet auf den naechsten Transport, T.la letzte Abfahrt,
   T.bl = { id, n, t0, t } Belagerung, T.vr = Nahrung in der abgeschnittenen Stadt, G.vs = { w: [{ id, c Stadt, t0, t, l Ladung, ue Hinterhalt }] }, G.trag = { Ware: Menge } traegt jeder Spieler selbst. */
const Versorg = (() => {
  const era = () => Math.max(0, G.age), T0 = () => G.towns[0], stadt = id => G.towns.find(t => t.id === id);
  // t = Gebaeude, die davon profitieren; auf = Aufschlag, ab = was alles andere noch schafft
  const ZW = {
    alles: { n: 'Von allem etwas', i: 'home', e: 0, d: 'Keine Vorliebe. Alles läuft wie gewohnt, ganz ohne Nachteil.', t: null, auf: 0, ab: 1 },
    essen: { n: 'Kornkammer', i: 'nahrung', e: 0, d: 'Felder und Jäger ernähren das ganze Reich. Wird die Stadt belagert, hungern dort die wenigsten.', t: ['feld', 'jagd'], auf: .6, ab: .6 },
    holz: { n: 'Holz und Stein', i: 'holz', e: 0, d: 'Holzfäller und Steinbrüche liefern den Baustoff für alle.', t: ['holz', 'bruch'], auf: .5, ab: .65 },
    minen: { n: 'Bergbaustadt', i: 'pick', e: 1, d: 'Gruben und Pumpen holen heraus, was tief im Boden liegt.', t: ['mine', 'pumpe'], auf: .5, ab: .65 },
    werk: { n: 'Handwerksstadt', i: 'build', e: 2, d: 'Schmelzen, Werke und Fabriken machen aus Rohstoffen Fertiges.', t: ['werk', 'schmelze', 'chemie', 'chipfab', 'beschl'], auf: .45, ab: .65 },
    wissen: { n: 'Gelehrtenstadt', i: 'wissen', e: 2, d: 'Hier wird gelesen, gestritten und geforscht. Hilft dem Wissen im ganzen Reich.', t: ['wissen'], auf: .3, ab: .8, w: .06 },
    handel: { n: 'Handelsstadt', i: 'gold', e: 3, d: 'Transporte von hier sind doppelt so schnell, und der Markt gibt im ganzen Reich bessere Kurse.', t: null, auf: 0, ab: .85, h: .04 },
    militaer: { n: 'Garnison', i: 'star', e: 2, d: 'Mehr Platz für die Stadtwache, stärkere Abwehr und mehr Betten in den Kasernen.', t: null, auf: 0, ab: .75, m: 1 },
  };
  // Womit wird gefahren? [Name, Felder je Sekunde, Mindestzeit, Bild]
  const FAHRT = [['Träger', 3, 45, 0], ['Träger mit Körben', 3.5, 45, 0], ['Ochsenkarren', 4, 42, 1], ['Pferdewagen', 5.5, 40, 1], ['Planwagen', 6, 36, 1], ['Dampfwagen', 9, 32, 2], ['Lastwagen', 13, 28, 3], ['Transporthubschrauber', 20, 25, 4], ['Schwebetransporter', 26, 22, 5], ['Raumgleiter', 34, 20, 5], ['Plasmagleiter', 44, 18, 5], ['Sternenfähre', 60, 15, 5]];
  const init = () => { G.vs = Object.assign({ w: [] }, G.vs); G.trag = G.trag || {}; for (const w of G.vs.w.slice()) if (!w || !w.l) G.vs.w.splice(G.vs.w.indexOf(w), 1); };

  /* ---------- Aufgabe einer Stadt ---------- */
  const zweck = T => ZW[T && T.z] ? T.z : 'alles', zu = T => !!(T && (T.bl || T.bes)), umbau = T => T.um && T.um.t > G.time;
  function faktor(b) { const T = townOf(b), Z = ZW[zweck(T)]; let f = Z.t ? Z.t.includes(b.t) ? 1 + Z.auf : Z.ab : Z.ab; if (umbau(T)) f *= .5; return f; }
  const passt = (T, t) => { const Z = ZW[zweck(T)]; return !!(Z.t && Z.t.includes(t) || Z.m && (t === 'kaserne' || BUILD[t] && BUILD[t].schutz)); };
  const summe = k => G && G.towns ? G.towns.reduce((s, T) => s + (T.bes || umbau(T) ? 0 : ZW[zweck(T)][k] || 0), 0) : 0;
  const preis = T => T.z === undefined && !T.kg || G.b.filter(b => (b.c || 0) === T.id).length < 3 ? {} : disc(matCost(era(), .3 + .02 * G.b.filter(b => (b.c || 0) === T.id).length, 'zw' + T.id + era(), 3));
  function setze(T, z) {
    if (!ZW[z] || ZW[z].e > era() || z === zweck(T) && T.z !== undefined) return; if (umbau(T)) return UI.toast('Hier wird gerade noch umgebaut.'); if (zu(T)) return UI.toast('Die Stadt ist abgeschnitten. Befreie sie zuerst.', 'home'); const c = preis(T), frei = !Object.keys(c).length; if (!pay(c)) return UI.toast('Dafür fehlt noch Material.');
    T.z = z; if (!frei) T.um = { z, t: Math.round(G.time + 90) }; else delete T.um; snd('build'); UI.toast(tr(frei ? '{S} ist jetzt: {Z}' : '{S} wird umgebaut zu: {Z}').replace('{S}', T.n).replace('{Z}', tr(ZW[z].n)), ZW[z].i); recalc(); save();
  }

  /* ---------- Ware unterwegs ---------- */
  const strecke = T => T.m === 'erde' ? Math.hypot(T.x - T0().x, T.y - T0().y) : 90, dauer = T => { const F = FAHRT[Math.min(11, era())]; return Math.round(Math.min(240, Math.max(F[2], F[2] * .6 + strecke(T) / F[1])) * (ZW[zweck(T)].h ? .5 : 1) * (Verbund.handel(T) ? .6 : 1) * (1 - Math.min(.4, Politik.eff('weg'))) + (T.m === 'erde' ? 0 : 20)); };
  // Hier landet alles, was ein Betrieb schafft. In der Hauptstadt sofort, sonst erst im Lager der Stadt.
  function liefere(b, n) {
    if (!(n > 0)) return; const c = b.c || 0; if (!c || G.quiet) return gain(b.p, n); const T = townOf(b); if (!T.id) return gain(b.p, n); if (zu(T) && b.p === 'nahrung') { T.vr = (T.vr || 0) + n; return; } if (b.p === 'wissen') return zu(T) ? 0 : gain(b.p, n);
    const L = T.lg || (T.lg = {}); L[b.p] = (L[b.p] || 0) + n;
  }
  const voll = l => Object.values(l || {}).reduce((s, n) => s + n, 0);
  function losfahren(T) {
    const l = {}; for (const r in T.lg) { const n = Math.floor(T.lg[r]); if (n > 0 && RES[r]) { l[r] = n; T.lg[r] -= n; } } T.la = Math.round(G.time); if (!voll(l)) return; const w = { id: G.nid++, c: T.id, t0: Math.round(G.time), t: Math.round(G.time + dauer(T)), l }; G.vs.w.push(w); Militaer.geleit(w);
  }
  function ankommen(w) { for (const r in w.l) if (RES[r]) gain(r, w.l[r], true); G.vs.w = G.vs.w.filter(x => x !== w); Militaer.heimkehr(); }
  let uhr = 0;
  function tick(dt) {
    if (!G.vs || !Netz.leiter() || (uhr += dt) < 1) return; const s = uhr; uhr = 0; const t = G.time;
    for (const T of G.towns) {
      if (T.um && T.um.t <= t) { delete T.um; UI.toast(tr('{S} ist fertig umgebaut.').replace('{S}', T.n), 'build'); recalc(); }
      if (!T.id) continue; if (zu(T)) { hunger(T, s); continue; } if (T.vr) { gain('nahrung', T.vr * .8, true); T.vr = 0; } T.hu = 0;
      if (T.lg && t - (T.la || 0) >= Math.max(35, 70 - era() * 3) && G.vs.w.filter(w => w.c === T.id).length < 3) losfahren(T);
    }
    for (const w of [...G.vs.w]) { if (w.ue) continue; if (!stadt(w.c)) { ankommen(w); continue; } if (t >= w.t) { if (zu(T0())) { if (!w.wa) { w.wa = 1; } } else ankommen(w); } }
  }

  /* ---------- Abgeschnitten: eigener Vorrat, dann Hunger ---------- */
  const kopf = () => .006 * rate(era()) * (1 - Math.min(.6, Politik.eff('essen') + Angeln.spart())), bedarf = T => Math.max(1, Gate.folkOf(T).length) * kopf(), reicht = T => (T.vr || 0) / bedarf(T);   // in Minuten
  let ab = 0, abT = -9; const abgeschnitten = () => { if (Math.abs(G.time - abT) > 1.5) { abT = G.time; ab = G.towns.some(T => T.id && zu(T)) ? G.towns.reduce((n, T) => n + (T.id && zu(T) ? Gate.folkOf(T).length : 0), 0) : 0; } return ab; };
  const vorrat = T => { T.vr = Math.max(T.vr || 0, bedarf(T) * (4 + Politik.eff('vorrat') + (T.z === 'essen' ? 6 : 0))); T.hu = 0; };
  function hunger(T, s) {
    if (T.bes) return; T.vr = Math.max(0, (T.vr || 0) - bedarf(T) * s / 60); if (T.vr > 0) { T.hu = 0; return; } const alt = T.hu || 0; T.hu = alt + s; if (!alt) Militaer.melde('hunger', { S: T.n }, 't' + T.id); if (Math.floor(T.hu / 120) > Math.floor(alt / 120) && Gate.folkOf(T).length > 1) Not.opfer(T, 'hunger');
  }

  /* ---------- Selbst tragen ---------- */
  const trag = () => G.trag || (G.trag = {}), traegt = () => voll(trag()) >= 1, nahStadt = () => { const T = M.home ? town() : null; return T && T.m === (M.id || 'erde') && Math.hypot(P.x / 16 - T.x, P.y / 16 - T.y) < townR(T) + 12 ? T : null; };
  function packe(T, was) {
    if (was === 'proviant') { if (zu(T) && T.id) return; const n = Math.ceil(Math.max(amount('nahrung', 1.2, era()), 12 * kopf() * 5)), m = Math.min(n, Math.floor(have('nahrung') * .5)); if (m < 1) return UI.toast('Dafür fehlt noch Material.', 'nahrung'); G.res.nahrung -= m; trag().nahrung = (trag().nahrung || 0) + m; UI.toast(tr('{N} Nahrung eingepackt. Bring sie in die Stadt, die sie braucht.').replace('{N}', fmt(m)), 'nahrung'); }
    else { const l = T.lg || {}; let s = 0; for (const r in l) { const n = Math.floor(l[r]); if (n > 0 && RES[r]) { l[r] -= n; trag()[r] = (trag()[r] || 0) + n; s += n; } } if (!s) return; UI.toast('Alles aufgeladen. Bring es in deine Hauptstadt.', 'home'); }
    snd('good'); save();
  }
  function lade(T) {
    if (!traegt()) return; const l = trag(); if (zu(T) && T.id) { const n = l.nahrung || 0; if (!n) return UI.toast('Hier wird nur Nahrung gebraucht.', 'nahrung'); T.vr = (T.vr || 0) + n; T.hu = 0; delete l.nahrung; if (window.Wander) Wander.bond(5); UI.toast(tr('{S} hat wieder zu essen! Reicht für etwa {N} Min.').replace('{S}', T.n).replace('{N}', Math.max(1, Math.round(reicht(T)))), 'nahrung'); }
    else { for (const r in l) if (RES[r]) gain(r, l[r], true); G.trag = {}; UI.toast('Alles abgeladen und im Vorrat.', 'home'); } snd('good'); burst(P.x, P.y - 10, '#ffd45c', 16); save();
  }

  /* ---------- Woher kommt es? ---------- */
  function herkunft(r) {
    const o = [], L = new Map(); for (const b of G.b) if (isProd(b.t) && b.p === r && !b.off && !b.idle && workersOf(b).length) { const n = perMin(b); if (n > 0) L.set(b.c || 0, (L.get(b.c || 0) || 0) + n); }
    for (const [c, n] of L) { const T = stadt(c); if (T) o.push({ n: T.n, m: n, c, zu: zu(T) && !!c, r: c ? G.vs.w.filter(w => w.c === c && w.l[r]).map(w => [w.l[r], w.t, !!w.ue]) : [] }); } for (const i of Dorf.mitarbeiter()) if (Dorf.ware(i) === r) o.push({ n: Dorf.info(i).n, m: Dorf.proMin(i), d: i, r: [] });
    for (const s of G.gt.sq) if (s.o === 'sammeln' && s.r === r && Gate.men(s).length) o.push({ n: tr('Trupp') + ' ' + (G.gt.sq.indexOf(s) + 1), m: Gate.gather(s), r: [] }); return o.sort((a, b) => b.m - a.m);
  }

  /* ---------- Bilder: was faehrt da? ---------- */
  const { Buf, RAMP: Q, C } = Art, cache = new Map(), GL = [255, 190, 110];
  const bild = (k, f) => { const s = k + '_' + f; if (cache.has(s)) return cache.get(s); let b;
    const rad = (x, y, r = 7) => { b.ball(x, y, r, r, Q.wood).ball(x, y, 2, 2, Q.metal); if (f) b.line(x - r + 2, y, x + r - 2, y, Q.wood[1]); else b.line(x, y - r + 2, x, y + r - 2, Q.wood[1]); };
    if (k === 1) { b = new Buf(96, 52); b.tex(4, 26, 42, 11, Q.wood, (x, y) => .85 - y * .05 - (x % 9 === 0 ? .2 : 0)); if (era() > 3) for (let i = 0; i < 40; i++) { const h = Math.sqrt(1 - ((i - 20) / 20) ** 2) * 18; b.tex(5 + i, 26 - h, 1, h, Q.white, () => .85 - i * .006 - (i % 10 < 1 ? .25 : 0)); } else { b.ball(14, 22, 8, 7, Q.straw).ball(26, 20, 9, 8, Q.log).ball(37, 23, 7, 6, Q.straw); } rad(14, 41); rad(37, 41); b.line(46, 32, 62, 31, Q.wood[3], 2); const T = era() < 3 ? Q.dwood : Q.log; b.ball(70, 28, 13, 8, T).ball(85, 20, 6, 6, T).line(78, 24, 84, 18, T[3], 6).rect(87, 20, 5, 4, T[2]).rect(85, 17, 2, 2, Q.dark[0]); if (era() < 3) b.line(84, 14, 89, 9, Q.white[4], 2); for (const [x, o] of [[61, 0], [66, 1], [75, 1], [80, 0]]) b.rect(x + (f ^ o ? 2 : -1), 34, 3, 13, T[1]); }
    else if (k === 2) { b = new Buf(80, 56); b.tex(4, 22, 34, 20, Q.wood, (x, y) => .85 - y * .02 - (x % 8 === 0 ? .2 : 0)).ball(14, 20, 8, 6, Q.dark).ball(27, 19, 8, 6, Q.dark).tex(38, 14, 12, 28, Q.red, (x, y) => .85 - x * .03).tex(36, 10, 17, 4, Q.dark, () => .6).tex(50, 24, 24, 16, Q.metal, (x, y) => .9 - Math.abs(y - 5) * .06).rect(64, 10, 6, 15, Q.dark[2]).rect(62, 8, 10, 3, Q.dark[3]).ball(74, 32, 3, 6, Q.gold); for (const x of [14, 30, 46, 64]) rad(x, 44, x > 40 ? 7 : 6); if (f) b.ball(68, 4, 5, 3, Q.white); else b.ball(66, 3, 3, 2, Q.white); }
    else if (k === 3) { b = new Buf(80, 46); b.tex(3, 8, 48, 26, Q.leafU, (x, y) => .85 - y * .015 - (x % 12 === 0 ? .18 : 0)).tex(52, 14, 22, 20, Q.red, (x, y) => x > 14 && y < 3 ? null : .88 - y * .02).rect(62, 17, 10, 8, C('9fd8e8')).rect(3, 34, 71, 3, Q.dark[2]).rect(73, 27, 3, 4, C('ffe9a0')); for (const x of [14, 28, 62]) b.ball(x, 38, 6, 6, Q.dark).ball(x, 38, 2, 2, Q.metal); }
    else if (k === 4) { b = new Buf(90, 50); b.ball(52, 26, 20, 12, Q.leafU).ball(62, 25, 9, 8, [C('4a7a90'), C('78b8cc'), C('b8e8f4')]).tex(8, 22, 34, 6, Q.leafU, (x, y) => .8 - y * .06).rect(4, 12, 5, 15, Q.metal[3]).rect(50, 8, 4, 8, Q.metal[3]).rect(34, 38, 38, 2, Q.metal[4]).line(42, 36, 40, 39, Q.metal[3], 2).line(60, 36, 62, 39, Q.metal[3], 2).tex(40, 40, 22, 9, Q.wood, (x, y) => .85 - y * .05); if (f) b.rect(14, 6, 76, 2, Q.metal[5]); else b.rect(34, 6, 36, 2, Q.metal[5]); }
    else if (k === 5) { b = new Buf(84, 40); b.tex(4, 10, 70, 16, Q.metal, (x, y) => { const q = Math.abs(y - 8) / 8; return x > 70 - q * 16 || x < q * 5 ? null : .95 - y * .04 - (x % 16 === 0 ? .15 : 0); }).ball(56, 12, 10, 6, Q.teal).rect(8, 26, 54, 2, era() > 9 ? C('ffe28a') : C('8affd8')).ball(4, 18, 4, 5, [C('f0a040'), C('ffe9a0')]); if (f) b.ball(1, 18, 3, 3, [C('ffe9a0')]); }
    else { b = new Buf(70, 34); b.tex(6, 18, 56, 10, Q.wood, (x, y) => x < y * .9 || x > 56 - y * .9 ? null : .85 - y * .05).ball(24, 14, 7, 6, Q.straw).ball(38, 14, 8, 7, Q.log).rect(30, 0, 2, 18, Q.wood[4]).tex(32, 1, 16, 12, Q.white, (x, y) => x > 16 - Math.abs(y - 6) ? null : .9 - x * .02); }
    b = b.outline(.4).canvas(); cache.set(s, b); return b; };
  const ziel = T => T.m === 'erde' ? T0() : M && M.gx ? { x: M.gx, y: M.gy } : null, teil = w => Math.max(0, Math.min(1, (w.ue ? w.ue.f : (G.time - w.t0) / Math.max(1, w.t - w.t0))));
  // Eine sanfte Kurve statt einer Linie, damit zwei Wagen nicht uebereinander fahren
  function wo(w) { const T = stadt(w.c), Z = T && ziel(T); if (!Z) return null; const f = teil(w), str = Verbund.wagen(T, f); if (str) return { x: str.x, y: str.y, l: str.dx < 0, m: T.m }; const dx = Z.x - T.x, dy = Z.y - T.y, d = Math.hypot(dx, dy) || 1, q = Math.sin(f * Math.PI) * Math.min(14, d * .08) * (w.c % 2 ? 1 : -1); return { x: (T.x + dx * f - dy / d * q) * 16 + 8, y: (T.y + 3 + dy * f + dx / d * q) * 16 + 8, l: dx < 0, m: T.m }; }
  let cx = null, tm = 0;
  // Begleitsoldaten laufen vor und hinter dem Wagen
  function malGeleit(o) { const { w, x, y, l } = o, s = l ? -1 : 1, ab = [26, -28, 38, -40, 50][o.i] * s; Krieg.mal(cx, { x: x + ab, y, d: l ? 3 : 2, mv: w.ue ? 0 : 1, fr: tm * 7 + o.i * 1.3, tr: o.i % 3 === 1 ? 'fern' : 'nah', c: { id: w.id * 11 + o.i, n: '' }, s: l ? Math.PI : 0, hb: 0 }, Math.round((x + ab) * 2), Math.round(y * 2), era()); }
  function mal(o) {
    const { w, x, y, l } = o, F = FAHRT[Math.min(11, era())], f = tm * 6 % 2 | 0, X = Math.round(x * 2), Y = Math.round(y * 2), nass = F[3] < 4 && gB(M, (y >> 4) * M.w + (x >> 4)) < 2, k = nass ? 9 : F[3]; if (!k) { for (let i = 0; i < 3; i++) { const im = Sprites.person(era(), l ? 3 : 2, w.ue ? 0 : (tm * 7 + i | 0) % 4, lookOf({ id: w.id * 7 + i, n: '' })), a = X + (i - 1) * 26; cx.drawImage(im, a - (im.width >> 1), Y - im.height + 4 + (i & 1) * 5); cx.fillStyle = '#1c0d0a'; cx.fillRect(a - 9, Y - 27 + (i & 1) * 5, 18, 11); cx.fillStyle = ['#b8803c', '#8a9a4a', '#c8a468'][i]; cx.fillRect(a - 7, Y - 25 + (i & 1) * 5, 14, 7); } return; }
    const im = bild(k, w.ue ? 0 : f), h = k === 4 ? 46 + Math.sin(tm * 2 + w.id) * 3 | 0 : k === 5 ? 18 + Math.sin(tm * 3 + w.id) * 2 | 0 : nass ? Math.sin(tm * 2) * 2 | 0 : 0; if (!nass) cx.drawImage(Sprites.shadow(im.width * .4 | 0, 4), X - (im.width * .4 | 0), Y - 2); cx.save(); cx.translate(X, Y - h); if (l) cx.scale(-1, 1); cx.drawImage(im, -(im.width >> 1), -im.height + 4); cx.restore();
  }
  function listen(add, see, c, t) { cx = c; tm = t; if (!G.vs || !M.home) return; for (const w of G.vs.w) { const p = wo(w); if (p && p.m === (M.id || 'erde') && see(p.x * 2 - 130, p.y * 2 - 110, 260, 130)) { add(p.y, mal, { w, ...p }); for (let i = 0; i < Math.min(5, w.gl || 0); i++) add(p.y + 1 + i % 2 * 4, malGeleit, { w, i, x: p.x, y: p.y + 1 + i % 2 * 4, l: p.l }); } } }

  return { ZW, FAHRT, init, tick, zweck, zu, umbau, faktor, passt, summe, preis, setze, liefere, dauer, voll, abgeschnitten, vorrat, bedarf, reicht, packe, lade, trag, traegt, nahStadt, herkunft, listen, wo, teil, stadt, ankommen, wagen: () => G.vs ? G.vs.w : [], bild };
})();
window.Versorg = Versorg;

/* ---------- Fenster: Aufgabe der Stadt, Versorgung ---------- */
(() => {
  const { esc, ic, btn, cost, VIEWS, A } = UI.kit, V = Versorg, no = s => `<b translate="no">${esc(s)}</b>`, bar = f => `<span class="bar"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></span>`, zeit = s => s < 90 ? Math.max(0, Math.ceil(s)) + ' Sek.' : Math.ceil(s / 60) + ' Min.', pc = x => (x > 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + ' %';
  const wirkung = Z => [Z.t ? `<p class="ok">${pc(Z.auf)}: ${Z.t.filter(t => abZeit(t) <= Math.max(0, G.age)).map(t => tr(buildName(t, Math.max(best(t), maxLevel(t, lineOf(t)), 1)))).join(', ')}</p>` : '', Z.w ? `<p class="ok">${pc(Z.w)} ${tr('Wissen im ganzen Reich')}</p>` : '', Z.h ? `<p class="ok">${tr('Halbe Fahrzeit, besserer Kurs am Markt')}</p>` : '', Z.m ? `<p class="ok">${tr('4 Stadtwachen mehr, 5 Plätze mehr im Heer, stärkere Abwehr')}</p>` : '', Z.ab < 1 ? `<p class="no">${pc(Z.ab - 1)}: ${tr('alle anderen Betriebe hier')}</p>` : ''].join('');
  VIEWS.zweck = id => { const T = V.stadt(+id); if (!T) return null; const c = V.preis(T), frei = !Object.keys(c).length, z = V.zweck(T);
    return [tr('Aufgabe von ') + T.n, `<p>Was soll diese Stadt vor allem tun? Du kannst das später ändern. Nichts wird abgerissen.</p>${V.umbau(T) ? `<p class="no">${tr('Umbau läuft, noch {N}').replace('{N}', zeit(T.um.t - G.time))}</p>` : frei ? '<p class="ok">Die erste Wahl kostet nichts.</p>' : `<div class="card"><p>Umrüsten kostet einmal Material und dauert 90 Sekunden. So lange schaffen die Betriebe nur die Hälfte.</p>${cost(c)}</div>`}
      <div class="grid">${Object.entries(V.ZW).map(([k, Z]) => Z.e > Math.max(0, G.age) ? `<div class="card lock"><h3>${Z.n}</h3>${UI.kit.spaeter(Z.e)}</div>` : `<div class="card ${k === z && T.z !== undefined ? 'gilt' : ''}"><div class="row">${ic(Z.i)}<h3 class="grow">${Z.n}</h3></div><p>${Z.d}</p>${wirkung(Z)}${k === z && T.z !== undefined ? '<b class="ok">Gerade gewählt</b>' : btn('zwset', T.id + ':' + k, frei ? 'Auswählen' : 'Umrüsten', { c: 'go', dis: V.umbau(T) || V.zu(T) || !can(c) })}</div>`).join('')}</div>`]; };
  const status = T => T.bes ? `<p class="no">Besetzt</p>` : T.bl ? `<p class="no">${tr('Belagert! Nahrung reicht noch {N}').replace('{N}', zeit(V.reicht(T) * 60))}</p>` : T.id && !G.b.some(b => b.c === T.id && isProd(b.t)) ? '<p class="dim">Hier arbeitet noch niemand.</p>' : '';
  const ware = l => Object.entries(l || {}).filter(([r, n]) => RES[r] && n >= 1).map(([r, n]) => `<span data-a="where" data-v="${r}">${ic(r)}${fmt(n)}</span>`).join('');
  UI.kit.stadtBox = T => { const Z = V.ZW[V.zweck(T)]; return `<div class="row">${ic(Z.i)}<span class="grow">${tr('Aufgabe: ')}${tr(Z.n)}</span>${btn('open2', 'zweck:' + T.id, T.z === undefined ? 'Aufgabe wählen' : 'Umrüsten', { c: T.z === undefined && T.id ? 'go' : '' })}</div>${status(T)}`; };
  UI.kit.versorg = () => {
    const F = V.FAHRT[Math.min(11, Math.max(0, G.age))], L = G.towns.filter(t => t.id), D_ = Dorf.mitarbeiter(), eß = have('nahrung') / Math.max(.001, eatPerMin());
    return `<div class="card"><p>Der Vorrat liegt in deiner Hauptstadt und gilt für alle. Was andere Städte herstellen, muss erst dorthin gebracht werden. Wird ein Weg überfallen oder eine Stadt belagert, kommt von dort nichts mehr an.</p><p>${tr('Transport in diesem Zeitalter: ')}<b>${tr(F[0])}</b></p><p class="${eß > 5 ? 'ok' : 'no'}">${tr('Nahrung im Vorrat reicht für {N}').replace('{N}', eß > 600 ? tr('viele Stunden') : zeit(eß * 60))}</p></div>
      ${V.traegt() ? `<div class="card"><h3>Du trägst gerade</h3><div class="cost">${ware(V.trag())}</div><p class="dim">Lade es in einer deiner Städte im Zentrum ab.</p></div>` : ''}
      <div class="sec"><h3>Städte</h3>${L.length ? `<div class="grid">${L.map(T => { const W = V.wagen().filter(w => w.c === T.id); return `<div class="card">${no(T.n)}${UI.kit.stadtBox(T)}<p>${tr('Fahrzeit zur Hauptstadt: ')}${zeit(V.dauer(T))}</p>${V.voll(T.lg) >= 1 ? `<p class="dim">Wartet auf den nächsten Transport:</p><div class="cost">${ware(T.lg)}</div>` : ''}${W.map(w => `<div class="lz"><span>${w.ue ? `<b class="no">${tr('Überfallen!')}</b> ` : tr('Unterwegs, noch ') + zeit(w.t - G.time)}</span><div class="cost">${ware(w.l)}</div>${bar(V.teil(w))}${w.ue ? btn('mlhin', 'w' + w.id, 'Hinlaufen', { c: 'go' }) + btn('mlesk', w.id, 'Soldaten schicken', { dis: !Krieg.bereit().length }) : ''}</div>`).join('')}<div class="row wrap">${btn('gotown', T.id, 'Hinreisen')}</div></div>`; }).join('')}</div>` : '<p>Noch hast du nur eine Stadt. Sobald du eine zweite gründest oder eroberst, kannst du die Arbeit verteilen: eine Stadt für Nahrung, eine für Erz, eine für Soldaten.</p>'}</div>
      ${Verbund.offen() ? `<div class="card"><div class="row wrap"><h3 class="grow">Straßen und Lieferketten</h3>${btn('vbopen', '', 'Karte öffnen', { c: 'go' })}</div><p>Verbinde Gebäude, die gut zusammenpassen, oder ganze Städte. Die Straße entsteht von selbst.</p></div>` : ''}
      ${D_.length ? `<div class="sec"><h3>Dörfer, die liefern</h3>${D_.map(i => `<div class="card row">${ic(Dorf.ware(i))}<div class="grow">${no(Dorf.info(i).n)}<br><span class="dim">${UI.kit.fmtRate(Dorf.proMin(i))} ${tr(RES[Dorf.ware(i)].n)} ${tr('pro Minute')}</span>${Militaer.dorfZu(i) ? '<br><span class="no">Von Feinden umstellt</span>' : ''}</div></div>`).join('')}</div>` : ''}`;
  };
  // Zusatz im Fenster des Zentrums
  UI.kit.zentrum = T => { const z = V.zu(T) && T.id; return `<div class="card">${UI.kit.stadtBox(T)}${V.traegt() ? `<p>Du trägst:</p><div class="cost">${ware(V.trag())}</div>${btn('vslade', T.id, z ? 'Nahrung verteilen' : 'Hier abladen', { c: 'go' })}` : ''}${G.towns.length > 1 ? `<div class="row wrap">${z ? '' : btn('vspack', T.id + ':proviant', 'Nahrung einpacken')}${T.id && V.voll(T.lg) >= 1 ? btn('vspack', T.id + ':ware', 'Waren selbst mitnehmen') : ''}${btn('open2', 'reich:versorg', 'Versorgung ansehen')}</div>` : ''}</div>`; };
  UI.kit.herkunft = r => { const L = V.herkunft(r); return L.length ? `<h4>Hier kommt es gerade her</h4>${L.map(q => `<div class="lz"><span>${no(q.n)}: ${UI.kit.fmtRate(q.m)} ${tr('pro Minute')}${q.zu ? ` <span class="no">${tr('abgeschnitten')}</span>` : ''}${q.r.map(([n, t, u]) => `<br><span class="${u ? 'no' : 'dim'}">${u ? tr('{N} überfallen').replace('{N}', fmt(n)) : tr('{N} unterwegs, noch {T}').replace('{N}', fmt(n)).replace('{T}', zeit(t - G.time))}</span>`).join('')}</span></div>`).join('')}` : ''; };
  const teil = v => { const i = v.indexOf(':'); return [V.stadt(+v.slice(0, i)), v.slice(i + 1)]; };
  Object.assign(A, { zwset: v => { const [T, z] = teil(v); if (T) V.setze(T, z); }, vspack: v => { const [T, z] = teil(v); if (T) V.packe(T, z); }, vslade: v => { const T = V.stadt(+v); if (T) V.lade(T); } });
})();
