'use strict';
/* Logistikkarte: wer liefert was wohin. Vier Ebenen, die erst mit dem Reich dazukommen: das eigene Dorf, das Land, die Planeten, die Welten.
   Zwei Leinwaende: Der Hintergrund mit Land und Strecken wird nur bei Aenderungen gemalt, darueber wandern die Waren. Hier wird nichts entschieden, nur gezeigt. */
const Logistik = (() => {
  const { $, root, esc, ic, btn, VIEWS, A, fmtRate } = UI.kit, Q = Art.RAMP, F_ = Object.fromEntries(Object.entries(Q).map(([k, L]) => [k, L.map(c => `rgb(${c & 255},${c >> 8 & 255},${c >> 16 & 255})`)])), V = Versorg, K = 6, no = s => `<b translate="no">${esc(s)}</b>`, setz = (s, o) => { s = tr(s); for (const k in o) s = s.replace('{' + k + '}', o[k]); return s; };
  const zeit = s => s < 90 ? Math.max(0, Math.ceil(s)) + ' ' + tr('Sek.') : Math.ceil(s / 60) + ' ' + tr('Min.'), era = () => Math.max(0, G.age), dpr = () => Karte.dpr(), T0 = () => G.towns[0], tid = T => (T.m || 'erde');
  const lauft = b => isProd(b.t) && b.p && !b.off && !b.idle && imDienst(b) && workersOf(b).length > 0, spaet = () => G.age >= 5, titel = () => spaet() ? 'Logistik' : 'Warenwege';
  /* Zustand einer Strecke: Farbe, Strichmuster und Zeichen, damit niemand Farben unterscheiden muss */
  const ST = {
    frei: { n: 'Frei', f: F_.gold[3], h: F_.gold[5], d: [] }, begl: { n: 'Begleitet', f: F_.teal[3], h: F_.teal[5], d: [], z: 'schild' }, ueb: { n: 'Überfallen', f: F_.red[3], h: F_.red[5], d: [9, 7], z: 'not' },
    bel: { n: 'Belagert', f: F_.red[2], h: F_.red[4], d: [1, 9], z: 'feind' }, bes: { n: 'Besetzt', f: F_.metal[3], h: F_.metal[4], d: [1, 9], z: 'feind' }, fest: { n: 'Liefert laufend', f: F_.log[4], h: F_.log[5], d: [5, 5] },
  };

  /* ---------- Welche Ebenen gibt es schon? ---------- */
  const heim = () => townsOn(OM.id), doerfer = () => Dorf.mitarbeiter();
  const EB = {
    stadt: { n: () => G.age < 3 ? 'Dorf' : 'Stadt', an: () => heim().length > 0 }, land: { n: () => 'Land', an: () => G.towns.some(T => T.id && tid(T) === 'erde') || doerfer().length > 0 },
    planeten: { n: () => 'Planeten', an: () => G.age >= 7 || Object.keys(G.dest).some(d => DEST[d] && DEST[d].via === 'rampe' && G.dest[d].visited) }, welten: { n: () => 'Welten', an: () => G.gt.ring >= 2 && (Object.values(G.gt.w).some(w => w.seen) || G.towns.some(T => tid(T) !== 'erde') || !!(G.dest.exo && G.dest.exo.visited)) },
  };
  const ebenen = () => Object.keys(EB).filter(k => EB[k].an());

  /* ---------- Strecken im Land ---------- */
  // Verlauf in Bildpunkten der Welt: erst der Handelsweg, sonst dieselbe Kurve, die der Wagen faehrt
  const laenge = P_ => { const L = [0]; for (let i = 1; i < P_.length; i++) L.push(L[i - 1] + Math.hypot(P_[i][0] - P_[i - 1][0], P_[i][1] - P_[i - 1][1])); return L; }, lang = S => S.l || (S.l = laenge(S.p));
  function strasse(T) { const W = EARTH.w, p = k => [(k % W) * 16 + 8, (k / W | 0) * 16 + 10]; for (const l of Verbund.L()) if (l.w && l.w.length > 1) { const a = Verbund.haus(l.a), b = Verbund.haus(l.b); if (!a || !b) continue; if ((a.c || 0) === T.id && !(b.c || 0)) return l.w.map(p); if ((b.c || 0) === T.id && !(a.c || 0)) return l.w.map(p).reverse(); } return null; }
  function kurve(x, y, X, Y, s) { const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) || 1, o = []; for (let i = 0; i <= 24; i++) { const f = i / 24, q = Math.sin(f * Math.PI) * Math.min(14, d * .08) * s; o.push([(x + dx * f - dy / d * q) * 16 + 8, (y + 3 + dy * f + dx / d * q) * 16 + 8]); } return o; }
  const auf = (S, f) => { const L = lang(S), z = L[L.length - 1] * Math.max(0, Math.min(1, f)); let i = 1; while (i < L.length - 1 && L[i] < z) i++; const a = S.p[i - 1], b = S.p[i], r = (z - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]; };
  const wagen = T => V.wagen().filter(w => w.c === T.id), zustand = T => { const W = wagen(T); return T.bes ? 'bes' : T.bl ? 'bel' : W.some(w => w.ue) ? 'ueb' : W.length && W.every(w => w.gl) ? 'begl' : 'frei'; };
  // Was eine Stadt in der Minute schickt. Wissen geht nicht mit auf den Wagen
  function waren(T) { const o = {}; for (const b of G.b) if ((b.c || 0) === T.id && lauft(b) && b.p !== 'wissen') o[b.p] = (o[b.p] || 0) + perMin(b); return Object.entries(o).filter(q => q[1] > 0).sort((a, b) => b[1] / RES[b[0]].r - a[1] / RES[a[0]].r); }
  const wert = L => L.reduce((n, [r, m]) => n + m / RES[r].r, 0), dorfOrt = i => { const m = /\+(\d+)_(\d+)$/.exec(i); try { const R = m && EARTH.weit.gebiet(+m[1], +m[2]); return R && R.df; } catch (e) { return null; } };
  const stadtS = (T, p) => ({ id: 's' + T.id, T, p, st: zustand(T), w: waren(T), von: T.n, eig: 1, nach: T0().n }), fracht = (w, s) => ({ id: 'w' + w.id, w, s, st: w.ue ? 'ueb' : w.gl ? 'begl' : 'frei', r: Object.keys(w.l).filter(r => RES[r]).sort((a, b) => w.l[b] / RES[b].r - w.l[a] / RES[a].r)[0] });
  function land() {
    const S = [], N = [{ id: 't0', x: T0().x * 16 + 8, y: (T0().y + 2) * 16 + 8, n: T0().n, T: T0(), eig: 1 }], F = []; for (const T of G.towns) if (T.id && tid(T) === 'erde') { const s = stadtS(T, strasse(T) || kurve(T.x, T.y, T0().x, T0().y, T.id % 2 ? 1 : -1)); S.push(s); N.push({ id: 't' + T.id, x: T.x * 16 + 8, y: (T.y + 2) * 16 + 8, n: T.n, T, eig: 1, st: s.st }); for (const w of wagen(T)) F.push(fracht(w, s)); }
    for (const i of doerfer()) { const d = dorfOrt(i); if (!d) continue; const I = Dorf.info(i), z = Militaer.dorfZu(i), s = { id: 'd' + i, dorf: i, p: kurve(d.x, d.y, T0().x, T0().y, strHash(i) % 2 ? 1 : -1), st: z ? 'bel' : 'fest', w: [[Dorf.ware(i), Dorf.proMin(i)]], von: I.n, eig: 1, nach: T0().n }; S.push(s); N.push({ id: 'd' + i, x: d.x * 16 + 8, y: (d.y + 2) * 16 + 10, n: I.n, dorf: i, eig: 1, st: s.st }); }
    return { S, N, F };
  }

  /* ---------- Wege im eigenen Dorf ---------- */
  let suche = { pt: null };
  // Von jeder Wegkachel der naechste Schritt zum Dorfplatz, einmal je Umbau gerechnet
  function heimweg(T) {
    if (suche.pt === OM.pt && suche.T === T.id && suche.n === G.b.length) return suche; const W = OM.w, start = [], von = new Map(); for (let y = 1; y < 6; y++) for (let x = -3; x < 4; x++) { const k = (T.y + y) * W + T.x + x; if (OM.pt && OM.pt.has(k)) start.push([Math.hypot(x, y - 3), k]); } start.sort((a, b) => a[0] - b[0]); const ziel = start.length ? start[0][1] : (T.y + 3) * W + T.x, L = [ziel]; von.set(ziel, -1);
    for (let i = 0; i < L.length && i < 9000; i++) for (const d of [1, -1, W, -W]) { const k = L[i] + d; if (!von.has(k) && OM.pt && OM.pt.has(k)) { von.set(k, L[i]); L.push(k); } } return suche = { pt: OM.pt, T: T.id, n: G.b.length, von, ziel, weg: new Map() };
  }
  function hausweg(b, T) {
    const H = heimweg(T), k0 = b.id + ':' + b.x + ',' + b.y; if (H.weg.has(k0)) return H.weg.get(k0); const W = OM.w, s = BUILD[b.t].s, R = [vorTuer(b)]; for (let i = -1; i <= s; i++) R.push((b.y + s) * W + b.x + i, (b.y + i) * W + b.x - 1, (b.y + i) * W + b.x + s, (b.y - 1) * W + b.x + i, (b.y + s + 1) * W + b.x + i); const o = [], a = R.find(k => H.von.has(k)), mitte = [(b.x + s / 2) * 16, (b.y + s * .7) * 16], p = k => [(k % W) * 16 + 8, (k / W | 0) * 16 + 8];
    if (a !== undefined) for (let k = a; k !== -1; k = H.von.get(k)) o.push(k); const w = { k: o, p: [mitte, ...(o.length ? o.map(p) : [p(H.ziel)])] }; H.weg.set(k0, w); return w;
  }
  let stadtId = -1; const hier = () => heim().find(T => T.id === stadtId) || heim().find(T => T === town()) || heim()[0] || T0();
  function dorf() {
    const T = hier(), S = []; for (const b of G.b) if ((b.c || 0) === T.id && lauft(b)) { const g = hausweg(b, T); S.push({ id: 'h' + b.id, b, p: g.p, k: g.k, st: 'frei', w: [[b.p, perMin(b)]], von: tr(buildName(b.t, b.l, b.ae)), nach: T.n }); } S.sort((a, b) => a.b.y - b.b.y);
    return { S, N: [{ id: 't' + T.id, x: T.x * 16 + 8, y: (T.y + 2) * 16 + 8, n: T.n, T, eig: 1 }], F: [], T };
  }

  /* ---------- Himmel ---------- */
  // Lage als Anteil der Leinwand. Namen und Bahnen erscheinen erst, wenn ein Ziel offen ist
  const HI = { mond: [.47, .24, 13, 'moon'], mars: [.63, .62, 15, 'mars'], astro: [.79, .36, 0, 'astro'] }, ERD = [.36, .5];
  const bogen = (a, b, h) => { const o = []; for (let i = 0; i <= 20; i++) { const f = i / 20, q = Math.sin(f * Math.PI) * h; o.push([a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) * q, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) * q]); } return o; };
  function planeten() {
    const N = [{ id: 'erde', x: ERD[0], y: ERD[1], n: 'Erde', g: 19 }], S = []; for (const d in HI) { const o = G.dest[d]; if (!destOpen(d) && !(o && o.visited)) continue; const D = DEST[d], p = o && o.post || 0, W = p ? D.res.map((r, i) => [r, postProd(d, p, i) * mult.p]) : []; N.push({ id: 'z' + d, d, x: HI[d][0], y: HI[d][1], g: HI[d][2], n: D.n, post: p, w: W }); if (p) S.push({ id: 'z' + d, d, p: bogen(HI[d], ERD, d === 'mars' ? .12 : -.12), st: 'fest', w: W, von: D.n, nach: 'Erde' }); }
    return { S, N, F: [] };
  }
  const WR = { wueste: 'sand', wiese: 'grassU', wald: 'leafS', rost: 'mars', fels: 'rock', eis: 'snow', inseln: 'teal', moor: 'leafD', lava: 'red', asche: 'astro', wolken: 'white', blueten: 'blossom', pilz: 'purple', kristall: 'exo', heide: 'purple', schwarz: 'slate', ruinen: 'marble', sterne: 'blue', mond: 'moon', herbst: 'fallO', riff: 'waterW', salz: 'white' };
  function welten() {
    const M_ = new Map(), rein = id => { if (!M_.has(id)) M_.set(id, { id: 'o' + id, o: id, T: [], q: [] }); return M_.get(id); }; for (const T of G.towns) if (tid(T) !== 'erde') rein(tid(T)).T.push(T); for (const s of G.gt.sq) if (s.o === 'sammeln' && s.w && s.w !== 'erde' && RES[s.r] && Gate.men(s).length) rein(s.w).q.push(s); if (G.dest.exo && G.dest.exo.visited) rein('exo');
    for (const id in G.gt.w) if (G.gt.w[id].seen && M_.size < 16) rein(id); const N = [{ id: 'tor', x: .5, y: .5, n: 'Sternentor', g: 24 }], S = [], F = [], L = [...M_.values()], n1 = L.length > 9 ? Math.ceil(L.length * .4) : 0;
    L.forEach((q, i) => {
      const innen = i < n1, m = innen ? n1 : L.length - n1, w = ((innen ? i : i - n1) + (innen ? .5 : 0)) / m * 6.283 - 2.4, x = .5 + Math.cos(w) * (innen ? .22 : .38), y = .5 + Math.sin(w) * (innen ? .22 : .35), exo = q.o === 'exo', D = exo ? DEST.exo : weltOf(q.o), v = [x, y], z = [.5, .5]; Object.assign(q, { x, y, n: D.n, g: q.T.length ? 16 : 11, rp: exo ? 'exo' : WR[D.b] || 'rock', liefert: 0 }); N.push(q);
      q.T.forEach((T, j) => { const s = stadtS(T, bogen(v, z, .1 + j * .12)); S.push(s); q.liefert = 1; for (const w of wagen(T)) F.push(fracht(w, s)); });
      if (q.q.length || exo && G.dest.exo.post) { const o = {}; for (const s of q.q) o[s.r] = (o[s.r] || 0) + Gate.gather(s); if (exo) DEST.exo.res.forEach((r, i) => { o[r] = (o[r] || 0) + postProd('exo', G.dest.exo.post, i) * mult.p; }); S.push({ id: 'o' + q.o, o: q.o, leute: q.q.reduce((n, s) => n + Gate.men(s).length, 0), p: bogen(v, z, -.1), st: 'fest', w: Object.entries(o).filter(x => x[1] > 0), von: D.n, nach: 'Sternentor' }); q.liefert = 1; }
    });
    return { S, N, F };
  }
  const DATEN = { stadt: dorf, land, planeten, welten }; let eb = '', D_ = { S: [], N: [], F: [] };
  function lade() { const L = ebenen(); if (!L.includes(eb)) eb = L.includes('land') ? 'land' : L[0] || 'stadt'; D_ = DATEN[eb](); let hoch = 0; for (const s of D_.S) { s.v = wert(s.w); hoch = Math.max(hoch, s.v); } for (const s of D_.S) s.br = hoch ? Math.sqrt(s.v / hoch) : 0; return L; }

  /* ---------- Malen ---------- */
  const grund = document.createElement('canvas'), cv = document.createElement('canvas'), SI = {}; grund.id = 'logb'; cv.id = 'logc'; grund._fest = cv._fest = 1; cv.tabIndex = 0; cv.setAttribute('role', 'img'); let sel = null, raf = 0, sig = '', unfertig = 0, treffer = [], druck = null, kneif = 0; const finger = new Map();
  const himmel = () => eb === 'planeten' || eb === 'welten', karteM = () => eb === 'land' ? EARTH : OM, blick = () => eb + (eb === 'stadt' ? hier().id + OM.id : '') + G.seed, sicht = () => SI[blick()], X = x => himmel() ? x * cv.width : (x / 16 * K - sicht().x) * sicht().z + cv.width / 2, Y = y => himmel() ? y * cv.height : (y / 16 * K - sicht().y) * sicht().z + cv.height / 2;
  // Ware auf einer Muenze. Die Form zeigt, wie es ihr geht: rund frei, Schild begleitet, Raute ueberfallen
  const muenzen = new Map(); function marke(r, st, gr) {
    const k = r + st + gr; if (muenzen.has(k)) return muenzen.get(k); const s = gr ? 30 : 20, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), m = s / 2, form = d => { x.beginPath(); if (st === 'ueb') { x.moveTo(m, d); x.lineTo(s - d, m); x.lineTo(m, s - d); x.lineTo(d, m); } else if (st === 'begl') { x.moveTo(d + 1, d + 1); x.lineTo(s - d - 1, d + 1); x.lineTo(s - d - 1, m + 3); x.lineTo(m, s - d); x.lineTo(d + 1, m + 3); } else x.arc(m, m, m - d, 0, 7); x.closePath(); x.fill(); };
    x.fillStyle = '#2a130a'; form(0); x.fillStyle = ST[st].f; form(gr ? 2 : 1.6); x.fillStyle = st === 'ueb' ? '#ffe0b8' : '#f8e6bc'; form(gr ? 5 : 3.4); const q = gr ? st === 'ueb' ? 15 : 18 : 14; x.imageSmoothingQuality = 'high'; x.drawImage(Sprites.icon(r), m - q / 2, m - q / 2 - (st === 'begl' ? 1 : 0), q, q); muenzen.set(k, c); return c;
  }
  const kugeln = new Map(); function kugel(rp, g, ring) { const k = rp + g + ring; if (kugeln.has(k)) return kugeln.get(k); const w = g * (ring ? 4 : 2) + 8, b = new Art.Buf(w, g * 2 + 8), m = w / 2, h = g + 4; if (ring) b.tex(3, h - 1, w - 6, 3, Q.sand, x => .4 + Math.abs(x - w / 2) / w); b.ball(m, h, g, g, Q[rp]); if (rp === 'water') for (const [x, y, r, q] of [[-.4, -.35, .36, .28], [.3, .1, .3, .38], [-.2, .5, .3, .18]]) b.ball(m + x * g, h + y * g, r * g, q * g, Q.leafS); if (ring) b.tex(3, h + 1, w - 6, 2, Q.sand, x => .95 - Math.abs(x - w / 2) / w); const c = b.outline(.35).canvas(); kugeln.set(k, c); return c; }
  const bild = (c, i, x, y, s) => c.drawImage(i, Math.round(x - i.width * s / 2), Math.round(y - i.height * s / 2), Math.round(i.width * s), Math.round(i.height * s));
  function zug(c, P_, fx, fy) { c.beginPath(); let a = 1e9, b = 1e9; for (let i = 0; i < P_.length; i++) { const x = fx(P_[i][0]), y = fy(P_[i][1]); if (!i) c.moveTo(x, y); else if (i === P_.length - 1 || Math.abs(x - a) + Math.abs(y - b) > 2) c.lineTo(x, y); else continue; a = x; b = y; } }
  // Eine Strecke: dunkler Rand, Farbe, Muster. an = ausgewaehlt
  function strich(c, S, fx, fy, u, br, an) {
    const Z = ST[S.st]; c.lineJoin = c.lineCap = 'round'; c.setLineDash([]); zug(c, S.p, fx, fy); if (an) { c.strokeStyle = '#fff3c8'; c.lineWidth = (br + 8) * u; c.stroke(); } c.strokeStyle = '#2a130a'; c.lineWidth = (br + 3) * u; if (Z.d.length) { c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1; } else c.stroke();
    c.setLineDash(Z.d.map((d, i) => (d + (i ? br : 0)) * u)); c.strokeStyle = Z.f; c.lineWidth = br * u; c.stroke(); if (S.st === 'begl') { c.setLineDash([2 * u, 8 * u]); c.strokeStyle = Z.h; c.lineWidth = Math.max(1.5, br * .5) * u; c.stroke(); } c.setLineDash([]);
  }
  function pfeil(c, S, f, fx, fy, u, br) { const a = auf(S, f - .02), b = auf(S, f + .02), w = Math.atan2(fy(b[1]) - fy(a[1]), fx(b[0]) - fx(a[0])), r = (5 + br * .6) * u; c.save(); c.translate(fx((a[0] + b[0]) / 2), fy((a[1] + b[1]) / 2)); c.rotate(w); c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * .7, -r); c.lineTo(-r * .2, 0); c.lineTo(-r * .7, r); c.closePath(); c.fillStyle = '#fff3c8'; c.strokeStyle = '#2a130a'; c.lineWidth = 2 * u; c.stroke(); c.fill(); c.restore(); }
  const zeichenBild = z => z === 'schild' ? Sprites.icon('schild') : Karte.icons[z];
  function ring(c, x, y, r, u) { c.strokeStyle = '#2a130a'; c.lineWidth = 5 * u; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = '#fff3c8'; c.lineWidth = 3 * u; c.stroke(); }
  function hell(c, s, x, y, u) { c.font = 17 * u + 'px Jersey20,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width / 2 + 8 * u; x = Math.max(w + 8 * u, Math.min(c.canvas.width - w - 8 * u, x)); y = Math.min(c.canvas.height - 20 * u, y); c.lineJoin = 'round'; c.lineWidth = 5 * u; c.strokeStyle = F_.blue[0]; c.strokeText(s, x, y); c.fillStyle = F_.gold[5]; c.fillText(s, x, y); }
  function nacht(c, w, h, u) {
    c.fillStyle = F_.blue[0]; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(0, h / 2, 0, 0, h / 2, w * .9); g.addColorStop(0, eb === 'planeten' ? 'rgba(168,96,32,.5)' : 'rgba(87,44,90,.45)'); g.addColorStop(1, 'rgba(20,22,46,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const a = Art.hash(i, 3, 7), b = Art.hash(i, 9, 2), s = Art.hash(i, 5, 5); c.fillStyle = s > .8 ? F_.gold[5] : s > .5 ? F_.blue[5] : F_.blue[3]; const q = (s > .93 ? 2 : 1) * u; c.fillRect(Math.round(a * w), Math.round(b * h), q, q); }
  }
  const bahn = (c, w, h, u, x, y, R, q, hell) => { c.strokeStyle = hell ? F_.gold[3] : F_.blue[3]; c.globalAlpha = hell ? .75 : .5; c.lineWidth = 1.5 * u; c.setLineDash([2 * u, 5 * u]); c.beginPath(); c.ellipse(x * w, y * h, R * w, R * q * h, 0, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
  // Gewaehlt ist eine Strecke auch, wenn ihre Stadt, ihre Fracht oder ihre Ware gewaehlt ist
  const an = S => !!sel && (sel === S.id || !!(S.T && S.T.id && sel === 't' + S.T.id) || sel[0] === 'w' && D_.F.some(f => f.id === sel && f.s === S) || sel.startsWith('r:') && !!S.w[0] && sel === 'r:' + S.w[0][0] || !!S.T && sel === 'o' + tid(S.T));
  function malHimmel(c, w, h, u) {
    nacht(c, w, h, u); c.imageSmoothingEnabled = false; const k = Math.max(1, Math.round(Math.min(w / u / 620, h / u / 380) * 1.4)) * u, fx = x => x * w, fy = y => y * h;
    if (eb === 'planeten') {
      const bei = [-.04, .5], r = p => Math.hypot(p[0] - bei[0], (p[1] - bei[1]) / 1.25); for (const p of [[.13, .66], [.23, .3], ERD, HI.mars, HI.astro, [.89, .76]]) bahn(c, w, h, u, ...bei, r(p), 1.25, D_.N.some(n => n.x === p[0])); bild(c, kugel('gold', 40, 0), bei[0] * w + 14 * u, bei[1] * h, k);
      bild(c, kugel('rock', 6, 0), .13 * w, .66 * h, k); bild(c, kugel('sand', 11, 0), .23 * w, .3 * h, k); bild(c, kugel('hide', 17, 1), .89 * w, .76 * h, k);
      if (D_.N.some(n => n.d === 'astro')) { const R = r(HI.astro); for (let i = 0; i < 70; i++) { const a = -1.1 + i / 70 * 2.2 + Art.hash(i, 1, 1) * .02, q = R + (Art.hash(i, 2, 1) - .5) * .05; bild(c, kugel('astro', 1 + Math.floor(Art.hash(i, 4, 4) * 3), 0), (bei[0] + Math.cos(a) * q) * w, (bei[1] + Math.sin(a) * q * 1.25) * h, u); } }
    } else for (const R of [.22, .38]) bahn(c, w, h, u, .5, .5, R, R < .3 ? 1 : .92, 1);
    for (const S of D_.S) strich(c, S, fx, fy, u, 2 + S.br * 5, an(S)); for (const S of D_.S) { const Z = ST[S.st]; pfeil(c, S, .72, fx, fy, u, 2 + S.br * 3); if (Z.z) { const p = auf(S, .5); bild(c, zeichenBild(Z.z), p[0] * w, p[1] * h, u); } }
    for (const n of D_.N) { const x = n.x * w, y = n.y * h; if (sel === n.id) ring(c, x, y, (n.g || 14) * k + 8 * u, u); if (n.id === 'tor') bild(c, Karte.icons.tor, x, y, k * 1.6); else if (n.d === 'astro') for (const [a, b, g] of [[-9, 3, 6], [5, -5, 8], [12, 7, 4]]) bild(c, kugel('astro', g, 0), x + a * k, y + b * k, k); else bild(c, kugel(n.id === 'erde' ? 'water' : n.rp || HI[n.d][3], n.g, 0), x, y, k); if (n.id === 'erde') for (let i = 0, z = Math.min(12, G.sats); i < z; i++) { const a = i / z * 6.283; c.fillStyle = F_.metal[5]; c.fillRect(Math.round(x + Math.cos(a) * 27 * k), Math.round(y + Math.sin(a) * 25 * k), 3 * u, 2 * u); } }
    for (const n of D_.N) if (eb !== 'welten' || n.liefert || n.id === 'tor' || sel === n.id || D_.N.length < 8 && w > 420 * u) hell(c, tr(n.n), n.x * w, n.y * h + ((n.g || 14) * k + 13 * u) * (n.d === 'mond' ? -1 : 1), u);
  }
  function malLand(c, w, h, u) {
    const v = sicht(), offen = Karte.boden(c, karteM(), v.x, v.y, v.z); c.fillStyle = eb === 'land' ? 'rgba(233,207,152,.42)' : 'rgba(233,207,152,.3)'; c.fillRect(0, 0, w, h); c.imageSmoothingEnabled = false;
    if (eb === 'stadt') {   // Wegstuecke, die sich mehrere Haeuser teilen, werden dicker
      const T_ = new Map(); let hoch = 0; for (const S of D_.S) for (let i = 0; i + 1 < S.k.length; i++) { const k = S.k[i] + ',' + S.k[i + 1], n = (T_.get(k) || 0) + S.v; T_.set(k, n); hoch = Math.max(hoch, n); } const W = OM.w, P_ = k => [X((k % W) * 16 + 8), Y((k / W | 0) * 16 + 8)], E = [...T_].map(([k, n]) => { const [a, b] = k.split(',').map(Number); return [P_(a), P_(b), 1.5 + Math.sqrt(n / hoch) * 7]; }); c.lineCap = 'round';
      for (const S of D_.S) E.push([[X(S.p[0][0]), Y(S.p[0][1])], [X(S.p[1][0]), Y(S.p[1][1])], 2]); for (const [f, d] of [['#2a130a', 3], [F_.gold[3], 0]]) { c.strokeStyle = f; for (const [a, b, n] of E) { c.lineWidth = (n + d) * u; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }
      for (const S of D_.S) if (an(S)) { zug(c, S.p, X, Y); c.strokeStyle = '#2a130a'; c.lineWidth = 9 * u; c.stroke(); c.strokeStyle = '#fff3c8'; c.lineWidth = 5 * u; c.stroke(); ring(c, X(S.p[0][0]), Y(S.p[0][1]), 15 * u, u); }
    } else {
      for (const S of D_.S) strich(c, S, X, Y, u, 2.5 + S.br * 6, an(S)); for (const S of D_.S) { const Z = ST[S.st], L = lang(S); if (L[L.length - 1] / 16 * K * v.z > 90 * u) pfeil(c, S, .62, X, Y, u, 2 + S.br * 4); if (Z.z) { const p = auf(S, .5); bild(c, zeichenBild(Z.z), X(p[0]), Y(p[1]) - 4 * u, 1.3 * u); } }
      for (const n of D_.N) { const x = X(n.x), y = Y(n.y) - 4 * u; if (sel === n.id) ring(c, x, y, 24 * u, u); bild(c, Karte.icons[n.dorf ? 'dorf' : 'burg'], x, y, 1.4 * u); if (n.st === 'bel' || n.st === 'bes') { c.strokeStyle = F_.red[3]; c.lineWidth = 3 * u; c.setLineDash([4 * u, 4 * u]); c.beginPath(); c.arc(x, y, 29 * u, 0, 7); c.stroke(); c.setLineDash([]); } }
    }
    for (const n of D_.N) { const x = X(n.x), y = Y(n.y); if (x > 0 && y > 0 && x < w && y < h) Karte.label(c, n.n, x, y + 30 * u, !n.dorf); } return offen;
  }
  function malGrund() { const c = grund.getContext('2d'), w = grund.width, h = grund.height, u = dpr(); c.setTransform(1, 0, 0, 1, 0, 0); unfertig = himmel() ? (malHimmel(c, w, h, u), 0) : malLand(c, w, h, u); if (!himmel()) return Karte.kante(c); c.strokeStyle = F_.gold[2]; c.lineWidth = 2 * u; c.strokeRect(7 * u, 7 * u, w - 14 * u, h - 14 * u); }
  const stetig = (S, t) => { const L = lang(S), w = Math.max(7, eb === 'stadt' ? L[L.length - 1] / 34 : 9); return ((t / 1000 + strHash(S.id) % 97) / w) % 1; };
  function malPunkte(t) {
    const c = cv.getContext('2d'), u = dpr(); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false; treffer = []; for (const n of D_.N) treffer.push({ id: n.id, x: X(n.x), y: Y(n.y), r: 24 * u }); let i = 0;
    for (const S of D_.S) { if (S.T || !S.w.length || S.st === 'bel') continue; for (let j = 0, m = Math.min(eb === 'stadt' ? 1 : 3, S.w.length + 1); j < m; j++) { const p = auf(S, (stetig(S, t) + j / m) % 1), x = X(p[0]), y = Y(p[1]); if (x < -20 || y < -20 || x > cv.width + 20 || y > cv.height + 20 || i++ > 70) continue; bild(c, marke(S.w[j % S.w.length][0], 'frei', 0), x, y, u); } if (S.b) treffer.push({ id: S.id, x: X(S.p[0][0]), y: Y(S.p[0][1]), r: 20 * u }); }
    for (const F of D_.F) { const p = auf(F.s, V.teil(F.w)), x = X(p[0]), y = Y(p[1]) - (F.st === 'ueb' ? Math.abs(Math.sin(t / 240)) * 5 * u : 0); if (sel === F.id) ring(c, x, y, 21 * u, u); if (RES[F.r]) bild(c, marke(F.r, F.st, 1), x, y, u * 1.15); treffer.push({ id: F.id, x, y, r: 26 * u, v: 1 }); }
  }

  /* ---------- Ausschnitt ---------- */
  // Zuerst die eigenen Staedte. Doerfer liegen oft weit draussen, sie kommen mit dem Haus-Knopf dazu
  function passend(ganz) { const v = {}, nah = !ganz && D_.S.some(s => s.T), L = D_.S.filter(s => !nah || s.T).flatMap(s => s.p).concat(D_.N.filter(n => !nah || n.T).map(n => [n.x, n.y])), a = i => L.reduce((m, p) => Math.min(m, p[i]), 1e9), b = i => L.reduce((m, p) => Math.max(m, p[i]), -1e9), x0 = a(0), x1 = b(0), y0 = a(1), y1 = b(1), u = dpr(), knapp = cv.width < 480 * u ? 50 * u : 0, w = cv.width - 90 * u - knapp, h = cv.height - 90 * u; v.x = (x0 + x1) / 32 * K; v.y = (y0 + y1) / 32 * K; v.z = Karte.Z.map(z => z * u).filter(z => (x1 - x0) / 16 * K * z <= w && (y1 - y0) / 16 * K * z <= h).pop() || Karte.Z[0] * u; if (eb === 'stadt') v.z = Math.max(u, Math.min((knapp ? 2 : 3) * u, v.z)); v.x -= knapp / 2 / v.z; return v; }
  function schluessel() { const v = himmel() ? 0 : sicht(); return eb + stadtId + cv.width + 'x' + cv.height + dpr() + '|' + (v ? [v.x | 0, v.y | 0, v.z, kartenStand(), G.b.length, OM.pt && OM.pt.size] : '') + '|' + sel + '|' + D_.S.map(s => s.id + s.st + Math.round(s.br * 9) + s.p.length).join() + '|' + D_.N.map(n => n.id + (n.post || '') + (n.st || '') + (n.liefert || '')).join() + G.sats + Opt.get('lang'); }
  const grenze = () => { const v = sicht(), [a, b, c, d] = Karte.rahmen(karteM()); v.x = Math.max(a, Math.min(c, v.x)); v.y = Math.max(b, Math.min(d, v.y)); };
  const zeig = e => { const r = cv.getBoundingClientRect(), s = cv.width / r.width; return [(e.clientX - r.left) * s, (e.clientY - r.top) * s, s]; };
  function zoom(d, e) { if (himmel()) return; const v = sicht(), L = Karte.Z.map(q => q * dpr()), n = L[Math.max(0, Math.min(L.length - 1, L.indexOf(v.z) + d))]; if (n === v.z) return; let mx = v.x, my = v.y; if (e) { const [x, y] = zeig(e); mx = (x - cv.width / 2) / v.z + v.x; my = (y - cv.height / 2) / v.z + v.y; } v.x = mx - (mx - v.x) * v.z / n; v.y = my - (my - v.y) * v.z / n; v.z = n; grenze(); }
  const wenig = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function after() {
    const b = $('#logw'); if (!b) return; Karte.bereit(); if (cv.parentNode !== b) b.prepend(grund, cv); const u = dpr(), w = Math.max(64, Math.round(b.clientWidth * u)), h = Math.max(64, Math.round(b.clientHeight * u)); for (const c of [grund, cv]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; sig = ''; }
    cv.setAttribute('aria-label', tr('Karte der Lieferungen. Alles steht auch in der Liste daneben.')); if (!himmel() && !sicht()) { SI[blick()] = passend(); grenze(); } cancelAnimationFrame(raf); let n = -1e9;
    for (const c of root.querySelectorAll('[data-lo]')) if (c._st !== c.dataset.lo) { c._st = c.dataset.lo; const x = c.getContext('2d'); x.fillStyle = '#e9cf98'; x.fillRect(0, 0, c.width, c.height); strich(x, { st: c._st, p: [[4, 11], [52, 11]] }, a => a, a => a, 1, 5); const z = ST[c._st].z, i = z && zeichenBild(z); if (i) { x.imageSmoothingEnabled = false; const s = 20 / Math.max(i.width, i.height); x.drawImage(i, 28 - i.width * s / 2, 11 - i.height * s / 2, i.width * s, i.height * s); } }
    const loop = t => { if (!cv.isConnected || UI.view() !== 'logistik') return; raf = requestAnimationFrame(loop); if (t - n < (wenig.matches ? 600 : 32) && !(druck && druck.weit > 6)) return; n = t; const s = schluessel(); if (s !== sig || unfertig) { sig = s; malGrund(); } malPunkte(t); }; loop(performance.now());
  }

  /* ---------- Bedienen ---------- */
  cv.addEventListener('pointerdown', e => { finger.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } if (finger.size === 2) { const [a, b] = [...finger.values()]; kneif = Math.hypot(a[0] - b[0], a[1] - b[1]); if (druck) druck.weit = 99; } else druck = { x: e.clientX, y: e.clientY, a: himmel() ? 0 : sicht().x, b: himmel() ? 0 : sicht().y, weit: 0 }; });
  cv.addEventListener('pointermove', e => {
    if (!finger.has(e.pointerId)) return; finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size === 2) { const [a, b] = [...finger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = { clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }; if (d > kneif * 1.4) { zoom(1, m); kneif = d; } else if (d < kneif / 1.4) { zoom(-1, m); kneif = d; } return; }
    if (!druck) return; const dx = e.clientX - druck.x, dy = e.clientY - druck.y; druck.weit = Math.max(druck.weit, Math.hypot(dx, dy)); if (druck.weit > 6 && !himmel()) { const v = sicht(), s = cv.width / cv.getBoundingClientRect().width / v.z; v.x = druck.a - dx * s; v.y = druck.b - dy * s; grenze(); }
  });
  const hoch = e => { if (!finger.delete(e.pointerId)) return; const d = druck; if (!finger.size) druck = null; if (d && d.weit <= 6 && e.type === 'pointerup') tippe(e); }; cv.addEventListener('pointerup', hoch); cv.addEventListener('pointercancel', hoch); cv.addEventListener('wheel', e => { if (himmel()) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1, e); }, { passive: false });
  cv.addEventListener('keydown', e => { const p = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (himmel() || !p && e.key !== '+' && e.key !== '-') return; if (p) { const v = sicht(); v.x += p[0] * 60 * dpr() / v.z; v.y += p[1] * 60 * dpr() / v.z; grenze(); } else zoom(e.key === '+' ? 1 : -1); e.preventDefault(); e.stopPropagation(); });
  function tippe(e) {
    const [x, y, s] = zeig(e); let id = null, bd = 1e9; for (const o of treffer) { const e = Math.hypot(o.x - x, o.y - y), d = o.v ? e * .6 : e; if (e < Math.max(o.r, 22 * s) && d < bd) { bd = d; id = o.id; } }
    if (!id) for (const S of D_.S) for (let i = 1; i < S.p.length; i++) { const a = X(S.p[i - 1][0]), b = Y(S.p[i - 1][1]), dx = X(S.p[i][0]) - a, dy = Y(S.p[i][1]) - b, f = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(a + dx * f - x, b + dy * f - y); if (d < 16 * s && d < bd) { bd = d; id = S.id; } }
    sel = id === sel ? null : id; snd('click'); UI.redraw(); heran();
  }

  /* ---------- Fenster ---------- */
  const wareB = (r, n) => `<span data-a="where" data-v="${r}">${ic(r)}${n}</span>`, mengen = L => L.length ? `<div class="cost">${L.slice(0, 8).map(([r, n]) => wareB(r, `${fmtRate(n)} ${tr(RES[r].n)}`)).join('')}</div>` : '', ladung = l => `<div class="cost">${Object.entries(l || {}).filter(([r, n]) => RES[r] && n >= 1).map(([r, n]) => wareB(r, `${fmt(n)} ${tr(RES[r].n)}`)).join('')}</div>`;
  const zeilen = L => `<dl class="lgd">${L.filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, stand = st => `<span class="lgs ${st}">${tr(ST[st].n)}</span>`, kasten = (t, st, z, b) => `<div class="card lgk"><div class="row"><h3 class="grow">${t}</h3>${st ? stand(st) : ''}${btn('lgsel', '', '×<span class="sr">Auswahl aufheben</span>', { c: 'kl' })}</div>${z}${b ? `<div class="row wrap">${b}</div>` : ''}</div>`;
  const ort = s => s.eig ? no(s.von) : esc(tr(s.von)), ziel = s => s.eig ? no(s.nach) : esc(tr(s.nach)), kannGeleit = () => UI.kit.militaerAn() && Militaer.hat('miliz'), mit = n => n ? setz(n === 1 ? '1 Soldat geht mit.' : '{N} Soldaten gehen mit.', { N: n }) : tr('Ohne Begleitung');
  function frachtK(F) {
    const w = F.w, T = F.s.T, n = Militaer.begleiter(w).length, frei = Krieg.bereit().length; return kasten(tr(V.FAHRT[Math.min(11, era())][0]), F.st, zeilen([['Woher', no(T.n)], ['Wohin', no(T0().n)], ['Ladung', ladung(w.l)], ['Restzeit', w.ue ? `<span class="no">${tr('Räuber halten die Fracht auf.')}</span>` : zeit(w.t - G.time)], kannGeleit() || n ? ['Begleitung', mit(n)] : 0]),
      btn('mlhin', 'w' + w.id, 'Hingehen', { c: 'go' }) + (w.ue ? btn('mlesk', w.id, 'Soldaten schicken', { dis: !frei }) : kannGeleit() && !n ? btn('lgbeg', w.id, 'Begleiten lassen', { dis: !frei }) : ''));
  }
  function stadtK(T, s) {
    if (!T.id || eb === 'stadt') return kasten(no(T.n), '', `<p>${T.id ? 'Hier wird alles gesammelt und dann in die Hauptstadt gebracht.' : 'Hier liegt der Vorrat. Alles, was geliefert wird, kommt hier an.'}</p>${zeilen([eb === 'stadt' ? ['Betriebe, die liefern', D_.S.length] : ['Frachten unterwegs', V.wagen().length], ['Bürger hier', Gate.folkOf(T).length]])}`, btn('mlhin', 't' + T.id, 'Hingehen', { c: 'go' }));
    s = s || stadtS(T, []); const W = wagen(T), n = W.reduce((n, w) => n + Militaer.begleiter(w).length, 0); return kasten(`${no(T.n)} → ${no(T0().n)}`, s.st, zeilen([['Menge pro Minute', mengen(s.w) || tr('Hier arbeitet noch niemand.')], ['Fahrzeit', zeit(V.dauer(T))], ['Unterwegs', W.length ? W.length === 1 ? tr('1 Fracht') : setz('{N} Frachten', { N: W.length }) : tr('Gerade keine Fracht')], V.voll(T.lg) >= 1 ? ['Wartet auf Abfahrt', ladung(T.lg)] : 0, kannGeleit() && W.length ? ['Begleitung', mit(n)] : 0, T.bl ? ['Nahrung dort', `<span class="no">${setz('reicht noch {N}', { N: zeit(V.reicht(T) * 60) })}</span>`] : 0]) + (T.bes || T.bl ? `<p class="no">${T.bes ? 'Feinde halten die Stadt besetzt. Von dort kommt nichts an.' : 'Feinde haben die Stadt umstellt. Von dort kommt nichts an.'}</p>` : ''),
      btn('mlhin', 't' + T.id, 'Hingehen', { c: 'go' }) + (kannGeleit() ? btn('open2', 'militaer:frachten', 'Begleitung einstellen') : ''));
  }
  const braucht = r => { const o = new Set(); for (const b of G.b) if (isProd(b.t) && b.p && RECIPES[b.p] && RECIPES[b.p][r] && workersOf(b).length) o.add(tr(buildName(b.t, b.l, b.ae))); return [...o].slice(0, 5).join(', '); };
  function hausK(s) { const b = s.b, r = b.p, v = braucht(r); return kasten(esc(s.von), '', zeilen([['Wohin', tr('In den Vorrat im Zentrum')], ['Menge pro Minute', mengen(s.w)], ['Weg', setz('{N} Schritte', { N: Math.round(lang(s).slice(-1)[0] / 16) })], ['Leute', setz('{A} von {B}', { A: workersOf(b).length, B: slots(b.l) })], v ? ['Wird gebraucht von', esc(v)] : 0]), btn('showb', b.id, 'Hingehen', { c: 'go' }) + btn('lgsel', 'r:' + r, setz('Alle mit {W}', { W: tr(RES[r].n) }))); }
  function wareK(r) { const L = D_.S.filter(s => s.w[0][0] === r), m = L.reduce((n, s) => n + s.w[0][1], 0), v = braucht(r); return L.length ? kasten(esc(tr(RES[r].n)), '', zeilen([['Woher', `<span class="pick">${L.slice(0, 10).map(s => btn('lgsel', s.id, `${esc(s.von)}: ${fmtRate(s.w[0][1])}`)).join('')}</span>`], ['Wohin', tr('In den Vorrat im Zentrum')], ['Menge pro Minute', fmtRate(m)], v ? ['Wird gebraucht von', esc(v)] : 0]), '') : ''; }
  const rampe = () => { const b = G.b.find(b => b.t === 'rampe'); return b ? btn('showb', b.id, 'Zur Startrampe', { c: 'go' }) : ''; };
  function auswahl() {
    if (!sel) return ''; const F = D_.F.find(f => f.id === sel), s = D_.S.find(s => s.id === sel), n = D_.N.find(n => n.id === sel); if (F) return frachtK(F); if (sel.startsWith('r:')) return wareK(sel.slice(2)); if (s && s.b) return hausK(s); if (n && n.T && !n.o || s && s.T) { const T = s ? s.T : n.T; return stadtK(T, D_.S.find(x => x.T === T)); }
    if (s && s.dorf || n && n.dorf) { const x = s || D_.S.find(q => q.dorf === n.dorf); return kasten(`${no(x.von)} → ${no(x.nach)}`, x.st, zeilen([['Menge pro Minute', mengen(x.w)], ['Unterwegs', 'Leute aus dem Dorf bringen es laufend vorbei.']]) + (x.st === 'bel' ? '<p class="no">Feinde haben das Dorf umstellt. Von dort kommt nichts an.</p>' : ''), M === EARTH ? btn('lgdorf', x.dorf, 'Hingehen', { c: 'go' }) : ''); }
    if (sel === 'erde') return kasten('Erde', '', '<p>Hier kommt an, was die Außenposten schicken.</p>' + zeilen([['Satelliten', G.sats], ['Außenposten', D_.S.length]]), rampe()); if (sel === 'tor') return kasten('Sternentor', '', '<p>Hier kommt an, was deine Städte und Trupps auf fremden Welten schicken.</p>', btn('open2', 'reich:tor', 'Zum Sternentor', { c: 'go' }));
    if (n && n.d) { const o = G.dest[n.d] || {}; return kasten(esc(tr(n.n)), '', `<p>${DEST[n.d].d}</p>${zeilen([['Außenposten', n.post ? setz('Stufe {N}', { N: n.post }) : o.visited ? tr('Noch keiner') : tr('Noch nicht besucht')], n.post ? ['Menge pro Minute', mengen(n.w)] : 0])}`, rampe()); }
    if (n && n.o) { const x = D_.S.find(q => q.o === n.o); return kasten(esc(tr(n.n)), '', `<p>${n.o === 'exo' ? DEST.exo.d : weltOf(n.o).d || ''}</p>` + zeilen([n.T.length ? ['Städte', `<span class="pick">${n.T.map(T => btn('lgsel', 's' + T.id, no(T.n))).join('')}</span>`] : 0, x && x.leute ? ['Trupps', setz(x.leute === 1 ? '1 Person sammelt hier.' : '{N} Leute sammeln hier.', { N: x.leute })] : 0, x ? ['Menge pro Minute', mengen(x.w)] : 0]) + (n.liefert ? '' : '<p class="dim">Von hier kommt noch nichts. Schick einen Trupp hin oder gründe eine Stadt.</p>'), btn('open2', 'reich:trupp', n.liefert ? 'Zu den Trupps' : 'Trupp schicken', { c: n.liefert ? '' : 'go' })); }
    return '';
  }
  // Auf dem Handy die Karte darunter heranrollen, aber so, dass vom Bild noch etwas zu sehen ist
  const heran = () => { if (!sel || !root.classList.contains('w2')) return; requestAnimationFrame(() => { const k = $('.lgk'), b = $('.panel .body'), l = $('#logw'); if (!k || !b || !l) return; const r = b.getBoundingClientRect(), a = k.getBoundingClientRect(), m = l.getBoundingClientRect(), d = Math.min(a.bottom - r.bottom + 12, m.bottom - r.top - 210); if (d > 0 || a.bottom < r.top + 90) b.scrollTop += d; }); };
  let mehr = 0; const reihe = (id, i, t, u, st) => `<button class="lgz" data-a="lgsel" data-v="${esc(id)}" aria-pressed="${sel === id}">${ic(i)}<span class="grow"><b>${t}</b><small>${u}</small></span>${st && st !== 'fest' && st !== 'frei' ? stand(st) : ''}</button>`;
  function liste() {
    let L = []; if (eb === 'stadt') { const o = new Map(); for (const s of D_.S) { const [r, n] = s.w[0], q = o.get(r) || { n: 0, m: 0 }; q.n++; q.m += n; o.set(r, q); } L = [...o].sort((a, b) => b[1].m / RES[b[0]].r - a[1].m / RES[a[0]].r).map(([r, q]) => reihe('r:' + r, r, tr(RES[r].n), `${fmtRate(q.m)}/min, ${q.n === 1 ? tr('1 Haus') : setz('{N} Häuser', { N: q.n })}`)); }
    else {
      const R = { ueb: 0, bel: 1, bes: 2 }; for (const s of [...D_.S].sort((a, b) => (R[a.st] ?? 3) - (R[b.st] ?? 3) || b.v - a.v)) { const m = s.w.slice(0, 2).map(([r, n]) => `${fmtRate(n)} ${tr(RES[r].n)}/min`).join(', ') + (s.w.length > 2 ? ' ' + setz('und {N} weitere', { N: s.w.length - 2 }) : ''); L.push(reihe(s.id, s.w[0] ? s.w[0][0] : 'home', `${ort(s)} → ${ziel(s)}`, m || tr('Hier arbeitet noch niemand.'), s.st)); for (const F of D_.F.filter(f => f.s === s)) if (RES[F.r]) L.push(reihe(F.id, F.r, setz('Fracht mit {W}', { W: tr(RES[F.r].n) }), F.w.ue ? tr('Räuber halten die Fracht auf.') : setz('noch {N}', { N: zeit(F.w.t - G.time) }), F.st)); }
      if (himmel()) for (const n of D_.N) if (n.d ? !n.post : n.o && !n.liefert) L.push(reihe(n.id, 'zstern', esc(tr(n.n)), tr(n.d ? 'Noch kein Außenposten' : 'Besucht, liefert noch nichts')));
    }
    const n = 8; return L.length ? `<div class="lgl">${L.slice(0, mehr ? 99 : n).join('')}</div>${L.length > n ? btn('lgmehr', '', mehr ? 'Weniger zeigen' : setz('Alle {N} zeigen', { N: L.length })) : ''}` : '';
  }
  const LEER = {
    stadt: () => `<div class="card"><p>Noch liefert hier niemand etwas. Sobald Bürger in einem Betrieb arbeiten, siehst du ihre Waren auf den Wegen.</p><div class="row wrap">${G.b.some(b => isProd(b.t) && !rohbau(b)) ? btn('open2', 'leute:arbeit', 'Arbeit verteilen', { c: 'go' }) : btn('open', 'bauen', 'Betrieb bauen', { c: 'go' })}</div></div>`, land: () => '',
    planeten: () => `<div class="card"><p>Noch gibt es keinen Außenposten. Flieg mit einer Rakete los und gründe dort einen. Dann siehst du hier, was er liefert.</p><div class="row wrap">${rampe() || btn('open', 'bauen', 'Bauen')}</div></div>`, welten: () => `<div class="card"><p>Von den fremden Welten kommt noch nichts an. Schick einen Trupp zum Sammeln oder gründe dort eine Stadt.</p><div class="row wrap">${btn('open2', 'reich:trupp', 'Zu den Trupps', { c: 'go' })}</div></div>`,
  };
  // Die Reihe ganz oben, gemeinsam mit der Landkarte: 0 Entdecken, 1 Verbinden, 2 Logistik
  const wahl = n => `<div class="pick kmod">${btn('lgkarte', 0, 'Entdecken', { c: n === 0 ? 'on' : '', on: n === 0 })}${Verbund.offen() ? btn('lgkarte', 1, 'Verbinden', { c: n === 1 ? 'on' : '', on: n === 1 }) : ''}${btn('lgkarte', 2, titel(), { c: n === 2 ? 'on' : '', on: n === 2 })}</div>`;
  let zuletzt = null; VIEWS.logistik = a => {
    if (a && a !== zuletzt && EB[a] && EB[a].an()) { eb = a; sel = null; mehr = 0; } zuletzt = a; const L = lade(), T = heim(), arten = eb === 'stadt' ? [] : [...new Set(D_.S.map(s => s.st))]; if (eb === 'land') for (const k of kannGeleit() ? ['frei', 'begl', 'ueb'] : unruhig() ? ['frei', 'ueb'] : ['frei']) if (!arten.includes(k)) arten.push(k);
    return ['Karte', `<div class="lgo">${wahl(2)}${L.length > 1 ? `<div class="pick lge" role="group" aria-label="Ebene">${L.map(k => btn('lgeb', k, EB[k].n(), { c: k === eb ? 'on' : '', on: k === eb })).join('')}</div>` : ''}${eb === 'stadt' && T.length > 1 ? `<select data-lg="ort" aria-label="Stadt">${T.map(t => `<option translate="no" value="${t.id}" ${t === D_.T ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}</select>` : ''}</div>
      <div class="lgf"><div id="logw">${himmel() ? '' : `<div class="mz">${btn('lgzoom', 1, '+')}${btn('lgzoom', -1, '−')}${btn('lgzoom', 0, ic('home') + '<span class="sr">Alles zeigen</span>')}</div>`}</div>
      <div class="lgr">${auswahl() || (D_.S.length ? '<p class="dim">Tippe auf eine Strecke, einen Ort oder eine Ware.</p>' : LEER[eb]())}${liste()}</div></div>
      ${arten.length ? `<div class="ml">${arten.map(k => `<span class="lg"><canvas data-lo="${k}" width="56" height="22"></canvas>${tr(ST[k].n)}</span>`).join('')}<span class="lg">Dicker Strich: viel Ware</span></div>` : ''}`];
  };
  Object.assign(A, {
    lgkarte: v => { if (+v === 2) UI.open('logistik'); else if (+v) Karte.verbinden(); else { A['k-modus'](0); UI.open('karte'); } return true; }, lgeb: v => { eb = v; sel = null; mehr = 0; }, lgmehr: () => { mehr = !mehr; }, lgzoom: v => { if (+v) zoom(+v); else { SI[blick()] = passend(1); grenze(); } return true; },
    lgsel: v => { sel = !v || sel === v ? null : v; heran(); },
    lgbeg: v => { const w = V.wagen().find(w => w.id === +v), W = Krieg.bereit().slice(0, Militaer.GZ); if (!w || w.ue || !kannGeleit() || !W.length || Militaer.begleiter(w).length) return; for (const c of W) c.zg = 'w' + w.id; w.gl = W.length; snd('horn'); UI.toast(mit(W.length), 'schild'); save(); },
    lgdorf: v => { const d = dorfOrt(v); UI.close(); if (d) { const p = Dorf.platz(d); Karte.geh({ x: p.x, y: p.y + 30 }); } return true; }, 'k-linien': () => { Opt.set('strecken', zeigen() ? 0 : 1); },
  });
  root.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.lg === 'ort') { stadtId = +e.target.value; sel = null; e.target.blur(); UI.redraw(); } });

  /* ---------- Duenne Linien auf der Landkarte ---------- */
  const zeigen = () => Opt.get('strecken') !== 0; let merk = { t: -1e9 };
  const strecken = () => { const t = performance.now(); if (merk.g !== G || t - merk.t > 700) merk = { t, g: G, S: EB.land.an() ? land().S : [] }; return merk.S; };
  function linien(c, m, fx, fy, u) { if (m !== EARTH || !zeigen()) return; for (const S of strecken()) strich(c, S, fx, fy, u, 2); }
  const schalter = () => EB.land.an() && Karte.wo() === EARTH ? btn('k-linien', '', zeigen() ? 'Warenwege: an' : 'Warenwege: aus', { on: zeigen() }) : '';

  /* ---------- Eingaenge aus Reich und Militaer ---------- */
  const knopf = UI.kit.logistik = () => `<div class="card row bgr"><p class="grow">Sieh auf der Karte, wer was wohin bringt.</p>${btn('open', 'logistik', titel(), { c: 'go' })}</div>`;
  { const v = UI.kit.versorg, l = UI.kit.uebersicht; UI.kit.versorg = () => knopf() + v(); UI.kit.uebersicht = () => l() + knopf(); }
  return { after, linien, schalter, wahl, ebenen, test: { lade: () => (lade(), D_), wo: () => treffer, wahl: () => sel } };
})();
window.Logistik = Logistik;
