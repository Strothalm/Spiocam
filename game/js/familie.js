'use strict';
/* Familien: Paare heiraten, bekommen Kinder, und die Kinder werden gross.
   Buerger: c.pa Partner, c.ps Paar seit, c.vh verheiratet seit, c.kw = 1 gerade kein Kinderwunsch, c.kn Zahl der Kinder, c.el = [Eltern], c.kid Spielzeit, ab der es erwachsen ist, c.da im Dorf seit, c.gr erwachsen seit, c.nn = 1 Name schon ausgesucht.
   G.wd.ho = { a, b, t0, t } laufende Hochzeit, G.wd.es naechstes gemeinsames Essen. Wo jemand beim Fest steht, folgt nur aus der Uhr des Spiels, darum sehen alle dasselbe. */
const Familie = (() => {
  const GROW = 900, era = () => Math.max(0, G.age), byId = id => G.cit.find(c => c.id === id), setz = (s, o) => { for (const k in o) s = s.replace('{' + k + '}', o[k]); return s; }, eins = a => a[Math.random() * a.length | 0];
  const paare = () => G.cit.filter(c => c.pa && c.id < c.pa).map(a => [a, byId(a.pa)]).filter(p => p[1]), kinder = p => G.cit.filter(c => c.kid && c.el && c.el.includes(p[0].id) && c.el.includes(p[1].id)), verheiratet = p => !!(p[0].vh && p[1].vh);
  // Wie weit ein Kind ist: 0 neugeboren, 1 erwachsen
  const reif = c => Math.max(0, Math.min(1, 1 - (c.kid - G.time) / GROW)), stufe = c => { const r = reif(c); return r < .25 ? 0 : r < .72 ? 1 : 2; }, STUFE = ['Baby', 'Kind', 'Jugendlich'], TUT = ['Schläft, trinkt und schreit', 'Spielt und lernt', 'Hilft schon überall mit'];
  const mass = c => c.kid ? [.6, .76, .89][stufe(c)] : 0, draussen = c => !c.kid || stufe(c) > 0, tut = c => TUT[stufe(c)];
  // Wer darf ein Paar werden? Keine Verwandten, und niemand mit jemandem, der ihn schon als Kind kannte
  const alt = (x, y) => !x.gr || (y.gr ? Math.abs(x.gr - y.gr) <= GROW : (y.da || 0) >= x.gr);
  const verwandt = (a, b) => !!(a.f && a.f === b.f) || !!(a.el && (a.el.includes(b.id) || b.el && b.el.some(i => a.el.includes(i)))) || !!(b.el && b.el.includes(a.id));
  const passt = (a, b) => a !== b && !a.kid && !b.kid && !a.pa && !b.pa && !verwandt(a, b) && alt(a, b) && alt(b, a);
  function paar(a, b) { a.pa = b.id; b.pa = a.id; a.ps = b.ps = Math.round(G.time); const q = Math.min(a.id, b.id); a.f = b.f = q; }

  /* ---------- Hochzeit ---------- */
  const preis = () => { const c = Wander.festCost(); for (const r in c) c[r] = Math.max(1, Math.round(c[r] * .6)); return c; }, fest = () => { const h = G && G.wd && G.wd.ho; return h && h.t > G.time ? h : null; }, dran = () => !fest() && !G.hungry;
  const WUNSCH = ['Haltet zusammen, auch wenn es regnet.', 'Lacht jeden Tag, am besten übereinander.', 'Euer Haus soll nie leise sein.'], FREUDE = ['Heute heiraten wir! Und du hast den besten Platz: ganz vorn.', 'Ich habe die ganze Nacht Blumen gesucht. Eine war giftig. Die habe ich weggelassen.', 'Ich bin so aufgeregt, dass ich zwei verschiedene Schuhe trage.'];
  function trau(a, b) { a.vh = b.vh = Math.max(1, Math.round(G.time)); }
  function hochzeit(id) {
    const a = byId(+id), b = a && byId(a.pa); if (!b || a.vh && b.vh) return; if (fest()) return UI.toast('Es wird gerade schon geheiratet. Eine Hochzeit nach der anderen!', 'people'); if (G.hungry) return UI.toast('Erst müssen alle satt sein. Mit leerem Bauch feiert niemand.', 'nahrung'); if (!pay(preis())) return UI.toast('Dafür fehlt noch Material.');
    trau(a, b); const w = G.wd, t = Math.round(G.time), ho = w.ho = { a: a.id, b: b.id, t0: t, t: t + 90 }; w.fire = Math.max(w.fire || 0, t + 60); G.st.hoch = (G.st.hoch || 0) + 1; Wander.bond(10); Wander.log(setz(tr('{A} und {B} haben geheiratet'), { A: a.n, B: b.n })); UI.close(); stop(); if (M !== EARTH || Math.hypot(P.x / 16 - G.towns[0].x, P.y / 16 - G.towns[0].y) > 40) goHome(); { const O = ort(); if (O) { P.x = O.x; P.y = O.y + 36; unstick(); cam.x = P.x; cam.y = P.y; View.fade(); } } snd('orch'); save();
    UI.say({ w: a.n, x: era(), look: lookOf(a), t: [FREUDE[a.id % FREUDE.length], setz(tr('{B} und ich gehören jetzt zusammen. Was gibst du uns mit auf den Weg?'), { B: b.n })], pick: WUNSCH.map(s => [s, () => Spiel.los({ titel: 'Der Hochzeitstanz', zu: 'Aufhören', phasen: [{ k: 'trommel' }], fertig: () => {
      ho.t = Math.round(G.time + 60); if (G.wd.ho && G.wd.ho.a === ho.a) G.wd.ho.t = ho.t; G.wd.fire = Math.round(G.time + 50); Wander.bond(5); const n = amount('wissen', 1.5, era()); gain('wissen', n, true); UI.toast(setz(tr('{A} und {B} sind verheiratet! Auf dem Dorfplatz wird weitergefeiert.'), { A: a.n, B: b.n }) + ` +${fmt(n)} ${tr('Wissen')}`, 'star'); save(); } })]) });
  }

  /* ---------- Kennenlernen ---------- */
  const reihe = () => G.wd.fr.filter(f => f[2] > 1 && f[2] < 5).map(f => [byId(f[0]), byId(f[1]), f[2]]).filter(q => q[0] && q[1] && passt(q[0], q[1])).sort((p, q) => q[2] - p[2]).slice(0, 3), essPreis = () => ({ nahrung: Math.max(1, Math.round(amount('nahrung', .5, era()))) }), essWart = () => Math.max(0, (G.wd.es || 0) - G.time);
  function essen(v) { const [i, k] = String(v).split(':').map(Number), a = byId(i), b = byId(k); if (!a || !b || !passt(a, b) || essWart() || !pay(essPreis())) return; G.wd.es = Math.round(G.time + 120); Wander.friend(a, b, 2); snd('good'); if (!a.pa) UI.toast(setz(tr('{A} und {B} haben sich den ganzen Abend etwas zu erzählen.'), { A: a.n, B: b.n }), 'people'); save(); }

  /* ---------- Leben: alle 38 Sekunden beim Leiter ---------- */
  function wachse(c) { const E = (c.el || []).map(byId).filter(Boolean), w = E.reduce((n, e) => n + e.xp, 0) * .1 + best('schule') * 8; c.xp = Math.round((c.xp || 0) + Math.min(400, w)); c.gr = Math.max(1, Math.round(G.time)); }
  function leben() {
    const P_ = paare(); for (const c of G.cit) { if (c.da == null) c.da = Math.round(G.time); if (c.pa && !byId(c.pa)) { delete c.pa; delete c.ps; delete c.vh; } }
    // Wer lange auf das Fest wartet, heiratet irgendwann im kleinen Kreis
    for (const p of P_) if (!verheiratet(p) && !fest()) { if (p[0].ps == null) p[0].ps = p[1].ps = Math.round(G.time); else if (G.time - p[0].ps > 1200 && Math.random() < .2) { trau(p[0], p[1]); const s = setz(tr('{A} und {B} haben im kleinen Kreis geheiratet'), { A: p[0].n, B: p[1].n }); Wander.log(s); Wander.bond(3); UI.toast(s + '.', 'people'); break; } }
    if (G.hungry || Wander.cap() < 1 || G.cit.filter(c => c.kid).length >= Math.max(1, G.cit.length * .2)) return; const F = P_.filter(p => !p[0].kw && kinder(p).length < 3 && (p[0].kn || 0) < 5), V = F.filter(verheiratet), L = V.length ? V : F; if (!L.length || Math.random() > (V.length ? .34 : .12)) return; geburt(eins(L));
  }
  const NEU = () => { const da = new Set(G.cit.map(c => c.n)); return NAMES.filter(n => !da.has(n)); };
  function geburt(p) {
    const [m, v] = p, L = NEU(), n = L.length ? eins(L) : eins(NAMES) + ' ' + (G.nid % 90 + 2), c = { id: G.nid++, n, h: Math.random() * 4 | 0, j: Wander.KIND, xp: 0, f: m.f || Math.min(m.id, v.id), el: [m.id, v.id], kid: Math.round(G.time + GROW), da: Math.round(G.time) }; if (!m.f) m.f = v.f = c.f; m.kn = v.kn = (m.kn || 0) + 1; G.cit.push(c); G.st.kind = (G.st.kind || 0) + 1;
    Wander.log(setz(tr('{A} und {B} haben ein Kind: {N}'), { A: m.n, B: v.n, N: n })); UI.toast(setz(tr('Nachwuchs in {S}: {N} ist da!'), { S: G.town, N: n }), 'star'); Wander.bond(3); return c;
  }
  function benenne(id) {
    const c = byId(+id); if (!c || !c.kid || c.nn) return; const e = (c.el || []).map(byId).filter(Boolean)[0]; if (!e) return; const L = NEU().sort(() => Math.random() - .5).slice(0, 2); UI.close();
    UI.say({ w: e.n, x: era(), look: lookOf(e), t: [setz(tr('Bisher sagen wir {N}. Aber wir hören gern auf dich. Welcher Name passt?'), { N: c.n })], pick: [c.n, ...L].map(n => [n, () => { const k = byId(+id); if (!k) return; const h = lookOf(k); k.n = n; k.h = h; k.nn = 1; snd('good'); UI.toast(setz(tr('Das Kind heißt jetzt {N}.'), { N: n }), 'star'); save(); }]) });
  }

  /* ---------- Das Fest auf dem Dorfplatz ---------- */
  let ort_ = null, ortK = '', cx = null, tm = 0, bogen = null;
  function ort() {   // ein freier Fleck nahe der Dorfmitte, fuer alle Spieler derselbe
    const T = G.towns[0], k = T.x + '.' + T.y + '.' + G.b.length; if (k === ortK) return ort_; ortK = k; ort_ = null; const frei = (x, y) => !solid(x, y);
    const L = []; for (let y = -3; y < 13; y++) for (let x = -12; x < 13; x++) L.push([x, y, Math.hypot(x, y - 4)]); L.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    for (const w of [3, 2, 1]) for (const [dx, dy] of L) { let ok = true; for (let y = 0; ok && y < 3; y++) for (let x = -w; ok && x <= w; x++) ok = frei(T.x + dx + x, T.y + dy + y); if (ok) return ort_ = { x: (T.x + dx) * 16 + 8, y: (T.y + dy + 1) * 16 + 8, w }; } return null;
  }
  function malBogen() {
    if (bogen) return bogen; const { Buf, RAMP: Q } = Art, b = new Buf(76, 78); b.tex(8, 22, 5, 54, Q.wood, (x, y) => .9 - x * .12).tex(63, 22, 5, 54, Q.wood, (x, y) => .8 - x * .12); const B = []; for (let i = 0; i <= 26; i++) { const a = Math.PI * (1 - i / 26); B.push([38 + Math.cos(a) * 28, 26 - Math.sin(a) * 19]); } for (let i = 0; i < 6; i++) { B.push([10, 30 + i * 7]); B.push([66, 30 + i * 7]); } for (const [x, y] of B) b.ball(x, y, 5, 4, Q.leaf || Q.leafU);
    const F = [Q.blossom, Q.white, Q.gold, Q.red]; B.forEach(([x, y], i) => { if (i % 2 === 0) b.ball(x + (i % 3) - 1, y - 1, 3, 3, F[(i >> 1) % 4]); }); return bogen = b.outline(.4).canvas();
  }
  function mensch(c, x, y, d, f, kranz) { const im = Sprites.person(era(), d, f, lookOf(c)), X = Math.round(x * 2), Y = Math.round(y * 2), s = mass(c) || 1, h = im.height * s | 0; cx.drawImage(Sprites.shadow(8, 3), X - 8, Y - 3); cx.drawImage(im, X - (im.width * s >> 1), Y - h + 2, im.width * s | 0, h); if (kranz) { const k = Y - 33; for (let i = 0; i < 5; i++) { cx.fillStyle = ['#ffd45c', '#fff6e0', '#f07a90', '#fff6e0', '#ffd45c'][i]; cx.fillRect(X - 7 + i * 3, k + (i === 0 || i === 4 ? 1 : 0), 3, 3); } } }
  function listen(add, see, c, t) {
    const h = fest(); if (!h || !M || M !== EARTH) return; const O = ort(); if (!O || !see(O.x * 2 - 160, O.y * 2 - 160, 320, 260)) return; cx = c; tm = t; const a = byId(h.a), b = byId(h.b); if (!a || !b) return; const z = G.time - h.t0, tanz = z > 12, takt = Math.sin(G.time * 7);
    add(O.y - 9, () => { const im = malBogen(); cx.drawImage(im, O.x * 2 - 38, O.y * 2 - im.height - 14); });
    const u = tanz ? Math.sin(G.time * 1.6) * 7 : 0, hop = tanz ? Math.abs(takt) * 1.5 : 0; add(O.y, () => { mensch(a, O.x - 7 + u, O.y - hop, 2, tanz ? (G.time * 6 | 0) % 4 : 0, 1); }); add(O.y + .1, () => { mensch(b, O.x + 7 + u, O.y - hop, 3, tanz ? (G.time * 6 + 2 | 0) % 4 : 0, 1); const Y = O.y * 2 - 62 - (tm * 9 % 14 | 0), X = (O.x + u) * 2 | 0; cx.fillStyle = '#e0503a'; cx.fillRect(X - 6, Y, 5, 5); cx.fillRect(X + 1, Y, 5, 5); cx.fillRect(X - 6, Y + 3, 12, 4); cx.fillRect(X - 4, Y + 7, 8, 2); cx.fillRect(X - 2, Y + 9, 4, 2); });
    const L = G.cit.filter(q => q !== a && q !== b && (!q.kid || draussen(q)) && !q.zg), eng = q => (q.f && q.f === a.f ? 0 : G.wd.fr.some(f => f[2] > 1 && (f[0] === q.id || f[1] === q.id) && (f.includes(a.id) || f.includes(b.id))) ? 1 : 2), N = L.length > 9 ? gaeste(h, L, eng) : L, n = Math.min(10, N.length);
    for (let i = 0; i < n; i++) { const s = i & 1 ? 1 : -1, r = i >> 1, x = O.x + s * (15 + r * 9 * Math.min(1, O.w / 3)), y = O.y + 9 + (r % 2) * 7 + (r > 3 ? 4 : 0), q = N[i], hp = Math.max(0, Math.sin(G.time * 7 + i * 1.7)) * (tanz ? 2.5 : .6); add(y, () => mensch(q, x, y - hp, s < 0 ? 2 : 3, tanz ? (G.time * 5 + i | 0) % 4 : 0, 0)); }
    add(O.y + 40, () => { for (let i = 0; i < 22; i++) { const v = (G.time * (.16 + i % 5 * .03) + i * .37) % 1, x = O.x * 2 - 90 + (i * 53 % 180) + Math.sin(G.time + i) * 8, y = O.y * 2 - 110 + v * 118; cx.globalAlpha = Math.min(1, (1 - v) * 3); cx.fillStyle = ['#ffb7c8', '#fff3dc', '#ffd45c', '#f07a90'][i % 4]; cx.fillRect(x | 0, y | 0, 3, 3); } cx.globalAlpha = 1; });
  }
  let gK = 0, gL = []; function gaeste(h, L, eng) { if (gK !== h.t0 + '.' + h.a) { gK = h.t0 + '.' + h.a; gL = L.map(q => [eng(q), q.id, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 10).map(q => q[2].id); } const m = gL.map(byId).filter(Boolean); return m.length ? m : L; }
  const hin = () => { const O = ort(), T = G.towns[0]; UI.close(); if (!O) return; if (M !== EARTH || Math.hypot(P.x / 16 - T.x, P.y / 16 - T.y) > 40) goHome(); laufe(O.x, O.y + 34); };
  // Was gerade gemacht werden kann, als kurze Zahl fuer den Knopf
  const offen = () => paare().filter(p => !verheiratet(p)).length;
  return { paare, kinder, verheiratet, reif, stufe, STUFE, mass, draussen, tut, passt, paar, preis, fest, dran, hochzeit, reihe, essPreis, essWart, essen, wachse, leben, geburt, benenne, listen, ort, hin, offen, byId };
})();
window.Familie = Familie;

/* ---------- Fenster: Familien ---------- */
(() => {
  const { esc, btn, cost, head, VIEWS, A } = UI.kit, F = Familie, no = s => `<b translate="no">${esc(s)}</b>`, bar = f => `<span class="bar"><i style="width:${Math.round(f * 100)}%"></i></span>`, min = s => Math.max(1, Math.round(s / 60)) + ' Min.';
  const satz = () => { const P_ = F.paare(), K = G.cit.filter(c => c.kid).length; return `${P_.length === 1 ? tr('1 Paar') : tr('{N} Paare').replace('{N}', P_.length)}, ${K === 1 ? tr('1 Kind') : tr('{N} Kinder').replace('{N}', K)}`; };
  UI.kit.familien = () => { if (G.cit.length < 2) return ''; const o = F.offen(); return `<div class="sec"><h3>Familien</h3><div class="card"><div class="row wrap"><span class="grow">${satz()}</span>${btn('open2', 'familien', 'Ansehen', { c: o ? 'go' : '' })}</div>${o ? `<p class="ok">${tr(o === 1 ? 'Ein Paar möchte heiraten.' : '{N} Paare möchten heiraten.').replace('{N}', o)}</p>` : ''}</div></div>`; };
  const kind = c => `<div class="row">${head(lookOf(c))}<div class="grow">${no(c.n)}<br><span class="dim">${tr(F.STUFE[F.stufe(c)])}, ${tr('erwachsen in ')}${min(c.kid - G.time)}</span>${bar(F.reif(c))}</div>${c.nn ? '' : btn('fmname', c.id, 'Namen aussuchen')}</div>`;
  VIEWS.familien = () => {
    const P_ = F.paare().sort((p, q) => F.verheiratet(p) - F.verheiratet(q) || (q[0].ps || 0) - (p[0].ps || 0)), R = F.reihe(), h = F.fest(), c = F.preis(), w = F.essWart(), voll = Wander.cap() < 1, einz = G.cit.filter(c => c.kid && !P_.some(p => c.el && c.el.includes(p[0].id)));
    return ['Familien', `${h ? `<div class="card"><p class="ok">Auf dem Dorfplatz wird gerade Hochzeit gefeiert!</p>${btn('fmhin', '', 'Hingehen', { c: 'go' })}</div>` : ''}<p>Freunde werden manchmal ein Paar. Paare können heiraten und Kinder bekommen. Die Kinder werden groß und arbeiten dann mit.</p>${voll && P_.length ? '<p class="no">Für Kinder ist gerade kein Platz. Baue mehr Wohnraum.</p>' : G.hungry ? '<p class="no">Solange alle Hunger haben, kommen keine Kinder.</p>' : ''}
      <div class="sec"><h3>Paare</h3>${P_.length ? `<div class="grid">${P_.slice(0, 24).map(p => { const v = F.verheiratet(p), K = F.kinder(p); return `<div class="card"><div class="row">${head(lookOf(p[0]))}${head(lookOf(p[1]))}<div class="grow">${no(p[0].n)} ${tr('und')} ${no(p[1].n)}<br><span class="${v ? 'ok' : 'dim'}">${v ? 'Verheiratet' : 'Möchten heiraten'}</span></div></div>${v ? '' : cost(c) + btn('fmhoch', p[0].id, 'Hochzeit feiern', { c: 'go', dis: !F.dran() || !can(c) })}${K.map(kind).join('')}${btn('fmwunsch', p[0].id, p[0].kw ? 'Kinder: gerade nicht' : 'Kinder: gern', { on: !p[0].kw })}</div>`; }).join('')}</div>${P_.length > 24 ? `<p class="dim">${tr('und {N} weitere').replace('{N}', P_.length - 24)}</p>` : ''}` : '<p class="dim">Noch gibt es kein Paar. Feste und gemeinsame Arbeit bringen Leute zusammen.</p>'}</div>
      ${R.length ? `<div class="sec"><h3>Kennenlernen</h3><p>Diese Leute mögen sich. Lade sie zum Essen ein, vielleicht wird mehr daraus.</p>${w ? `<p class="dim">${tr('Nächstes Essen in {N}').replace('{N}', min(w))}</p>` : cost(F.essPreis())}<div class="grid">${R.map(([a, b, n]) => `<div class="card"><div class="row">${head(lookOf(a))}${head(lookOf(b))}<div class="grow">${no(a.n)} ${tr('und')} ${no(b.n)}${bar(n / 5)}</div></div>${btn('fmessen', a.id + ':' + b.id, 'Zum Essen einladen', { c: 'go', dis: !!w || !can(F.essPreis()) })}</div>`).join('')}</div></div>` : ''}
      ${einz.length ? `<div class="sec"><h3>Weitere Kinder</h3><div class="card">${einz.slice(0, 12).map(kind).join('')}</div></div>` : ''}`];
  };
  Object.assign(A, { fmhoch: v => { F.hochzeit(v); return true; }, fmessen: v => F.essen(v), fmname: v => { F.benenne(v); return true; }, fmhin: () => { F.hin(); return true; }, fmwunsch: v => { const a = F.byId(+v), b = a && F.byId(a.pa); if (!b) return; if (a.kw) { delete a.kw; delete b.kw; } else a.kw = b.kw = 1; save(); } });
})();
