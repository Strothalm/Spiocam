'use strict';
/* Entdecken auf der Heimatwelt: alte Tempel mit begehbarem Inneren und kleine Fundorte.
   G.tp[i] = { s [3 Feuerschalen: 0/1], b 1 Hueter besiegt, o 1 Kleinod geholt }. Das Innere haengt nur von Karte und Nummer ab.
   TEMPEL: d Abstand zum Dorf, lv Schwere (wie die Waffenstufe), g Boden, auf dem er gern steht, k Kleinod mit dauerhafter Wirkung */
const TEMPEL = [
  { n: 'Tempel der Wurzeln', d: [46, 68], lv: 1, g: [4], bo: 26, k: { n: 'Wurzelherz', i: 'plant', d: '+40 Leben', eff: { h: 40 } }, t: ['Wir haben die Bäume nicht gepflanzt. Wir haben sie nur gebeten zu bleiben.', 'Wer hier Licht macht, ist kein Fremder mehr.'] },
  { n: 'Tempel der Sonne', d: [76, 106], lv: 2, g: [2], bo: 26, k: { n: 'Sonnenscheibe', i: 'gold', d: '+12 % Ertrag beim Abbau', eff: { g: .12 } }, t: ['Jeden Abend verbrennt sie. Jeden Morgen verzeiht sie uns.', 'Drei Feuer, damit sie den Weg zurück findet.'] },
  { n: 'Tempel der Winde', d: [106, 142], lv: 3, g: [5, 3], bo: 28, k: { n: 'Windfeder', i: 'star', d: '10 % schneller laufen', eff: { s: .1 } }, t: ['Der Wind kennt jeden Namen, den je jemand gerufen hat.', 'Hör hin. Einer davon ist deiner.'] },
  { n: 'Tempel des Wassers', d: [134, 172], lv: 4, g: [3, 2], bo: 28, k: { n: 'Quellkrug', i: 'eis', d: '+60 Leben', eff: { h: 60 } }, t: ['Ein Fluss fragt nicht, wem das Tal gehört.', 'Trink, bevor du weitergehst. Und lass etwas übrig.'] },
  { n: 'Tempel des Eises', d: [160, 202], lv: 5, g: [6], bo: 28, k: { n: 'Klangschale', i: 'wissen', d: '+20 % Wissen', eff: { w: .2 } }, t: ['Was wir nicht mehr sagen konnten, haben wir eingefroren.', 'Taut es auf, wenn ihr so weit seid.'] },
  { n: 'Tempel der Tiefe', d: [186, 226], lv: 6, g: [5, 4], bo: 20, k: { n: 'Grubenlicht', i: 'stein', d: 'Mehr Licht und +10 % Produktion', eff: { l: .35, p: .1 } }, t: ['Alle graben nach unten und wundern sich, dass es dunkel wird.', 'Wir haben unten eine Lampe stehen lassen. Für euch.'] },
  { n: 'Tempel der Glut', d: [208, 250], lv: 7, g: [2, 5], bo: 20, k: { n: 'Ewige Glut', i: 'kohle', d: '+15 % Schaden', eff: { a: .15 } }, t: ['Dieses Feuer hat noch niemand angezündet. Es war einfach da.', 'Es geht erst aus, wenn keiner mehr friert.'] },
  { n: 'Tempel der Sterne', d: [230, 270], lv: 8, g: [6, 5, 3], bo: 28, k: { n: 'Sternkarte', i: 'relikt', d: '+15 % Wissen und +10 % Ertrag beim Abbau', eff: { w: .15, g: .1 } }, t: ['Vierzig Punkte an der Decke. Neununddreißig davon kennt ihr schon.', 'Den vierzigsten haben wir für euch dazugemalt.'] },
  { n: 'Tempel der Stille', d: [248, 288], lv: 9, g: [2, 6, 3], bo: 28, k: { n: 'Sternensplitter', i: 'diamant', d: '+15 % Schaden und +15 % Produktion', eff: { a: .15, p: .15 } }, t: ['Hier hat einmal ein ganzes Volk aufgehört zu reden, um besser zuzuhören.', 'Von oben kam eine Antwort. Sie war sehr leise und sehr freundlich.'] },
];
/* Tempel weit draussen: Kennung "rx_ry_Schwere_Aussehen". Name, Inschriften und Kleinod ergeben sich daraus. */
const FERNT = { a: ['Morgenröte', 'Dämmerung', 'Wanderer', 'sieben Stufen', 'Flüsse', 'Erinnerung', 'Gezeiten', 'Mondkinder', 'Lieder', 'Geduld', 'letzten Ernte', 'ersten Worte', 'Hirten', 'Schatten', 'Spiegel', 'Asche', 'Zugvögel', 'Namenlosen', 'langen Nacht', 'offenen Hände'],
  t: ['Wir haben gezählt, wie viele Schritte es bis hierher sind. Es waren immer genug.', 'Geh leise. Der Stein schläft seit tausend Wintern und träumt von Moos.', 'Einer von uns hat hier das Lachen erfunden. Danach war nichts mehr wie vorher.', 'Was du trägst, wird leichter, wenn du es jemandem erzählst.', 'Die Erbauer hatten keinen Plan. Sie hatten Zeit.', 'Hinter jeder Tür war einmal jemand, der auf dich gewartet hat.', 'Wer den Rückweg kennt, hat keine Angst vor dem Hinweg.', 'Wir wollten für die Ewigkeit bauen. Tausend Jahre sind auch schön.', 'Der Regen hat an dieser Wand mitgeschrieben. Lies auch seine Zeilen.', 'Hier endet die Karte. Zeichne sie weiter.', 'Wir haben das Dach offen gelassen, damit die Sterne hereinkommen können.', 'Wenn alles still ist, hörst du uns arbeiten.'],
  k: [['Talisman', 'relikt', '+8 Leben', { h: 8 }], ['Sonnenperle', 'gold', '+1 % Ertrag beim Abbau', { g: .01 }], ['Bronzeglocke', 'wissen', '+1 % Wissen', { w: .01 }], ['Kampfring', 'star', '+1 % Schaden', { a: .01 }], ['Zahnrad der Ersten', 'pick', '+1 % Produktion', { p: .01 }]] };
const FERNMAX = { h: 240, g: .3, w: .3, a: .3, p: .3 }, fernTempel = new Map();
const tempelVon = i => { if (TEMPEL[i]) return TEMPEL[i]; let T = fernTempel.get(i); if (T) return T; const [rx, ry, lv, art] = String(i).split('_').map(Number), h = strHash('tempel' + i), k = FERNT.k[h % 5]; T = { n: 'Tempel der ' + FERNT.a[(h >>> 4) % FERNT.a.length], lv, art, bo: TEMPEL[art].bo, k: { n: k[0], i: k[1], d: k[2], eff: k[3] }, t: [FERNT.t[(h >>> 9) % 12], FERNT.t[((h >>> 9) + 1 + (h >>> 14) % 11) % 12]] }; fernTempel.set(i, T); return T; }, tempelArt = i => { const T = tempelVon(i); return T.art == null ? +i : T.art; };
Object.assign(MOBINFO, { steinmann: { hp: 1.9, sp: 23, dmg: 1.2, n: 'Steinwächter' }, hueter: { hp: 12, sp: 25, dmg: 1.4, boss: 1, n: 'Hüter' } });
const Tempel = (() => {
  const st = i => { G.tp = G.tp || {}; return G.tp[i] || (G.tp[i] = { s: [0, 0, 0], b: 0, o: 0 }); }, sah = i => (G.tp && G.tp[i]) || { s: [0, 0, 0], b: 0, o: 0 }, offen = i => sah(i).s.every(Boolean), geholt = () => TEMPEL.map((T, i) => i).filter(i => sah(i).o), fernGeholt = () => Object.keys(G.tp || {}).filter(i => !TEMPEL[i] && G.tp[i].o);
  const eff = k => geholt().reduce((s, i) => s + (TEMPEL[i].k.eff[k] || 0), 0) + (FERNMAX[k] ? Math.min(FERNMAX[k], fernGeholt().reduce((s, i) => s + (tempelVon(i).k.eff[k] || 0), 0)) : 0);
  const SPRUCH = ['Wer das liest, ist weiter gegangen als die meisten.', 'Sie trug das Licht, bis jemand anderes es tragen konnte.', 'Hier endete unser Weg. Eurer noch nicht.', 'Er hat nie gewonnen und nie aufgegeben.', 'Vergiss nicht, dich umzudrehen. Von hier ist die Aussicht am schönsten.', 'Unsere Kinder bauten besser als wir. So soll es sein.', 'Für alle, deren Namen niemand aufgeschrieben hat.', 'Sie konnte jeden Stern benennen und keinen einzigen erreichen.', 'Wenn der Stein bröckelt, erzählt es weiter.', 'Er lachte zuletzt. Und zuerst. Eigentlich immer.', 'Hier stand ein Baum. Er war uns wichtiger als diese Statue.', 'Der Nächste, der vorbeikommt, soll es gut haben.'];

  /* ---------- Das Innere ---------- */
  function gen(i) {
    const nr = i, T = tempelVon(nr); i = tempelArt(nr); const W = 41, H = 62, m = blank('tempel', W, H, T.bo), r = rng(TEMPEL[nr] ? G.seed * 17 + i * 7919 + 5 : (G.seed + strHash('innen' + nr)) >>> 0), frei = new Uint8Array(W * H), CX_ = 20; m.deco = []; m.lights = []; m.folk = []; m.fallen = [];
    const weg = (x, y, w, h) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) frei[b * W + a] = 1; }, X0 = c => 2 + c * 13, Y0 = z => 17 + z * 12;
    for (let z = 0; z < 3; z++) for (let c = 0; c < 3; c++) weg(X0(c), Y0(z), 11, 10); weg(13, 3, 15, 11); weg(18, 53, 5, 6); weg(19, 51, 3, 3);
    // Zufaelliger Weg durch die neun Kammern, dazu zwei Abkuerzungen
    const key = (c, z) => z * 3 + c, auf = new Map([[key(1, 2), 0]]), rand = [[1, 2]], tuer = (c, z, dc, dz) => dc ? weg(Math.min(X0(c), X0(c + dc)) + 11, Y0(z) + 3 + (r() * 3 | 0), 2, 3) : weg(X0(c) + 3 + (r() * 3 | 0), Math.min(Y0(z), Y0(z + dz)) + 10, 3, 2);
    while (rand.length) { const n = r() * rand.length | 0, [c, z] = rand[n], L = [[1, 0], [-1, 0], [0, -1], [0, 1]].filter(([a, b]) => c + a >= 0 && c + a < 3 && z + b >= 0 && z + b < 3 && !auf.has(key(c + a, z + b))); if (!L.length) { rand.splice(n, 1); continue; } const [a, b] = L[r() * L.length | 0]; tuer(c, z, a, b); auf.set(key(c + a, z + b), auf.get(key(c, z)) + 1); rand.push([c + a, z + b]); }
    for (let n = 0; n < 2; n++) { const c = r() * 2 | 0, z = r() * 3 | 0; tuer(c, z, 1, 0); }
    weg(19, 14, 3, 3); m.tor = [[19, 15], [20, 15], [21, 15]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!frei[y * W + x]) m.o[y * W + x] = { k: 'block', dead: 0, wall: true };
    const saeule = (x, y, a = r() * 2 | 0) => { const j = y * W + x; if (!frei[j] || m.o[j]) return; m.o[j] = { k: 'block', dead: 0 }; m.deco.push({ k: 'saeule', a: a + (i === 5 || i === 6 ? 6 : i > 1 ? 4 : 0), x: x * 16 + 8, y: y * 16 + 15 }); }, fackel = (x, y) => { m.deco.push({ k: 'feuerschale', a: i, x: x * 16 + 8, y: y * 16 + 14 }); m.o[y * W + x] = { k: 'block', dead: 0 }; };
    const rest = [...auf.entries()].filter(([k]) => k !== key(1, 2) && k !== key(1, 0)).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(q => q[0]), schalen = rest.slice(0, 3);
    for (let z = 0; z < 3; z++) for (let c = 0; c < 3; c++) {
      const x = X0(c), y = Y0(z), k = key(c, z), art = r() * 4 | 0, n = schalen.indexOf(k); fackel(x, y); if (r() < .6) fackel(x + 10, y);
      if (n >= 0) { m.f.push({ t: 'siegel', n, x: (x + 5) * 16 + 8, y: (y + 4) * 16 + 10, r: 24 }); m.o[(y + 3) * W + x + 5] = { k: 'block', dead: 0 }; for (const [a, b] of [[2, 2], [8, 2], [2, 7], [8, 7]]) saeule(x + a, y + b, 0); }
      else if (art === 0) for (const [a, b] of [[2, 2], [8, 2], [2, 7], [8, 7]]) saeule(x + a, y + b); else if (art === 1) for (let a = 2; a < 10; a += 3) { saeule(x + a, y + 2); saeule(x + a, y + 7); } else if (art === 2 && i > 0) for (let b = 2; b < 8; b++) for (let a = 2; a < 9; a++) if ((a + b) % 3 === 0) m.fallen.push([x + a, y + b, (a + b * 2) % 2 * 1.5]);
      if (n >= 0 && i > 0) for (const [a, b] of [[4, 6], [5, 6], [6, 6], [4, 5], [6, 5]]) m.fallen.push([x + a, y + b, ((a + b) & 1) * 1.5]);
      if (k !== key(1, 2)) { const z_ = 1 + (r() < .6) + (i > 2 && r() < .5); for (let q = 0; q < z_; q++) m.mobs.push(mkMob('steinmann', (x + 2 + r() * 7) * 16, (y + 3 + r() * 5) * 16, T.lv)); if (r() < .7) for (let q = 0; q < 2; q++) m.mobs.push(mkMob(r() < .5 ? 'maus' : 'spinne', (x + 2 + r() * 7) * 16, (y + 3 + r() * 5) * 16, T.lv)); }
    }
    for (const n of rest.slice(3, 5)) { const c = n % 3, z = n / 3 | 0; m.f.push({ t: 'chest', x: (X0(c) + 9) * 16 + 8, y: (Y0(z) + 1) * 16 + 14, id: `t${nr}.${n}` }); }
    for (const [a, b] of [[15, 6], [25, 6], [15, 11], [25, 11]]) saeule(a, b, 0); fackel(13, 3); fackel(27, 3); fackel(18, 53); fackel(22, 53);
    m.f.push({ t: 'hort', x: CX_ * 16 + 8, y: 6 * 16 + 8, r: 26 }, { t: 'tafel', x: 16 * 16 + 8, y: 4 * 16 + 6, r: 24 }, { t: 'raus', x: CX_ * 16 + 8, y: 58 * 16 + 8, r: 20 }); m.o[5 * W + CX_] = { k: 'block', dead: 0 }; m.o[3 * W + 16] = { k: 'block', dead: 0 };
    // Nichts darf auf Mauern oder Saeulen stehen
    for (const q of m.mobs) { let x = q.x >> 4, y = q.y >> 4, z = 0; while (m.o[y * W + x] && z++ < 40) { x = Math.max(3, Math.min(W - 4, x + (z % 3) - 1)); y = Math.max(18, Math.min(50, y + (z % 5) - 2)); } q.x = x * 16 + 8; q.y = y * 16 + 8; }
    m.fallen = m.fallen.filter(([x, y]) => frei[y * W + x] && !m.o[y * W + x]); return Object.assign(m, { id: 'tempel' + nr, tempel: nr, name: T.n, lv: T.lv, tier: 0, res: 'kalk', amb: i === 4 || i === 3 ? [104, 112, 132] : i === 5 || i === 6 ? [78, 60, 62] : [104, 82, 74], sx: CX_ * 16 + 8, sy: 57 * 16, wk: 'tempel' + nr, theme: 0 });
  }
  function hinein(f) { P.tempel = f; const m = gen(f.i); tor(m); enter(m, m.sx, m.sy); st(f.i); UI.toast(tempelVon(f.i).n, 'star'); }
  const tor = m => { const zu = !offen(m.tempel); for (const [x, y] of m.tor) m.o[y * m.w + x] = zu ? { k: 'block', dead: 0 } : null; m.zu = zu; };
  const spitz = q => { const t = (G.time + q[2]) % 3; return t < .35 ? t / .35 : t < 1.1 ? 1 : t < 1.35 ? (1.35 - t) / .25 : 0; };

  /* ---------- Was man dort tut ---------- */
  function use(f) {
    const i = M.tempel;
    if (f.t === 'tempel') { snd('door'); hinein(f); }
    else if (f.t === 'raus') { snd('door'); const q = P.tempel || EARTH.f.find(q => q.t === 'tempel' && q.i === i); enter(EARTH, q.x, q.y + 12); }
    else if (f.t === 'siegel') { const s = st(i); s.s[f.n] = 1; const n = s.s.filter(Boolean).length; snd('gate'); burst(f.x, f.y - 20, '#ffd06a', 30); View.fade && 0; UI.toast(n < 3 ? tr('{A} von 3 Feuern brennen').replace('{A}', n) : 'Alle drei Feuer brennen. Im Norden öffnet sich das Tor!', 'star'); }
    else if (f.t === 'hort') { const T = tempelVon(i), nr = tempelArt(i), s = st(i); if (s.o) return true; s.o = 1; const a = Math.max(0, G.age), L = { wissen: amount('wissen', 9 + nr * 2, a) }; for (const r of Object.keys(MATS[a]).filter(r => G.seen[r]).slice(0, 3)) L[r] = amount(r, 5 + nr, a); let n = 0; for (const r in L) { gain(r, L[r]); float(f.x, f.y - 24 - n++ * 9, '+' + fmt(L[r]), r); } recalc(); P.hp = maxHp(); G.st.tempel = (G.st.tempel || 0) + 1; snd('truheauf', 1); burst(f.x, f.y - 16, '#ffd45c', 60); Netz.ev({ a: 'tp', i }); fund(i); save(); }
    else if (f.t === 'tafel') { snd('click'); tempelVon(i).t.forEach(t => UI.toast('„' + tr(t) + '“', 'scroll')); }
    else if (f.t === 'fund') klein(f);
    else return false; return true;
  }
  const fund = i => { const k = tempelVon(i).k; UI.toast(`${tr(k.n)} ${tr('gefunden')}: ${tr(k.d)}. ${tr('Das wirkt ab jetzt immer.')}`, k.i); };
  function klein(f) {
    const neu = !G.opened[f.id], a = Math.max(0, G.age), gib = (r, k, i) => { const n = amount(r, k, a); gain(r, n); float(f.x, f.y - 14 - i * 9, '+' + fmt(n), r); }; if (neu) { G.opened[f.id] = 1; G.st.fund = (G.st.fund || 0) + 1; burst(f.x, f.y - 12, '#ffd45c', 20); }
    if (f.k === 'turm') { snd('door'); const w = aufdecken(f.x >> 7, f.y >> 7, 6); if (neu) gib('wissen', 2, 0); UI.toast(w ? 'Von hier oben siehst du weit ins Land. Auf der Karte ist jetzt viel mehr zu erkennen.' : 'Die Aussicht ist immer noch schön.', 'star'); const T = M.f.filter(q => q.t === 'tempel' && !Karte.da(q)).sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0]; if (T) UI.toast(tr('Ganz weit weg ragt etwas Altes auf: im {R}.').replace('{R}', tr(richtung(T.x - f.x, T.y - f.y))), 'scroll'); return; }
    if (f.k === 'weiser') { snd('click'); const I = Koenig.info(f.kg), T = G.towns.find(t => t.kg === f.kg); if (neu) gib('wissen', .5, 0); aufdecken(f.zx >> 3, f.zy >> 3, 2); return UI.toast(tr('Auf dem Schild steht: {S}, {N} Schritte nach {R}.').replace('{S}', T ? T.n : I.n).replace('{N}', Math.round(Math.hypot(f.zx - f.x / 16, f.zy - f.y / 16))).replace('{R}', tr(richtung(f.zx - f.x / 16, f.zy - f.y / 16))), 'home'); }
    if (f.k === 'brunnen') { snd('good'); P.hp = maxHp(); if (neu) gib('wissen', 1.5, 0); return UI.toast('Das Wasser ist kalt und klar. Du bist wieder bei Kräften.', 'star'); }
    snd('good'); const L = Object.keys(MATS[a]).filter(r => G.seen[r]), h = strHash(f.id + G.seed), zwei = k => { for (let i = 0; i < 2 && L.length; i++) gib(L[(h + i * 3) % L.length], k, i + 1); };
    if (f.k === 'kreis') { gib('wissen', 6, 0); UI.toast('Um Mittag wirft kein Stein einen Schatten auf den anderen. Jemand hat hier sehr genau gerechnet.', 'wissen'); }
    else if (f.k === 'statue') { gib('wissen', 3, 0); UI.toast(tr('Auf dem Sockel steht: ') + '„' + tr(SPRUCH[f.i % SPRUCH.length]) + '“', 'scroll'); }
    else if (f.k === 'grab') { gib('wissen', 2, 0); zwei(4); UI.toast('Ein altes Hügelgrab. Vor dem Eingang liegen Gaben, die niemand mehr braucht.', 'star'); }
    else if (f.k === 'karren') { zwei(3.5); UI.toast('Ein umgekippter Karren. Vom Besitzer fehlt jede Spur, von der Ladung nicht.', 'star'); }
  }
  const richtung = (x, y) => ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][(Math.round(Math.atan2(y, x) / .7854) + 8) % 8];
  const versteckt = f => f.t === 'siegel' ? !!sah(M.tempel).s[f.n] : f.t === 'hort' ? !!sah(M.tempel).o || !sah(M.tempel).b : f.t === 'fund' ? !!G.opened[f.id] && f.k !== 'turm' && f.k !== 'brunnen' && f.k !== 'weiser' : false;
  const NAME = { turm: 'Aussichtsturm', kreis: 'Steinkreis', brunnen: 'Alter Brunnen', statue: 'Alte Statue', grab: 'Hügelgrab', karren: 'Umgekippter Karren', weiser: 'Wegweiser' }, WAS = { tempel: 'Betreten', raus: 'Hinaus', siegel: 'Entzünden', hort: 'Nehmen', tafel: 'Lesen', fund: 'Ansehen' };
  function tot(m, drop) { const s = st(M.tempel); s.b = 1; drop('wissen', amount('wissen', 3, Math.max(0, G.age))); burst(m.x, m.y - 10, '#ffd45c', 50); snd('sieg'); UI.toast('Der Hüter senkt den Kopf und wird wieder zu Stein. Der Weg ist frei.', 'star'); }
  function tick(dt) {
    if (M.tempel == null) return; const i = M.tempel; if (M.zu && offen(i)) { tor(M); snd('gate'); burst(M.tor[1][0] * 16 + 8, M.tor[1][1] * 16, '#e8c47c', 40); }
    if (!M.zu && !sah(i).b && Netz.wirt() && !M.mobs.some(m => m.k === 'hueter')) { const m = Object.assign(mkMob('hueter', 20 * 16 + 8, 8 * 16, tempelVon(i).lv), { feind: 1, boss: 1, name: tr('Hüter') + ' · ' + tr(tempelVon(i).n) }); M.mobs.push(m); }
    for (const q of M.fallen) if (spitz(q) > .8 && Math.abs(q[0] * 16 + 8 - P.x) < 8 && Math.abs(q[1] * 16 + 9 - P.y) < 8) hurt({ k: 'steinmann', lv: tempelVon(i).lv });
  }

  /* ---------- Zeichnen ---------- */
  const mauern = new Map(); function mauer(i, v, open, top) { i = tempelArt(i); const k = i + '.' + v + open + top; if (!mauern.has(k)) mauern.set(k, WArt.mauer(i, v, open, top)); return mauern.get(k); }
  function boden(cx, see) { if (!M.fallen) return; for (const q of M.fallen) if (see(q[0] * 32, q[1] * 32, 32, 32)) { const h = spitz(q), im = WArt.deco('stacheln', Math.round(h * 4)); cx.drawImage(im, q[0] * 32, q[1] * 32 + 32 - im.height); } }
  function male(cx, f, tm, light, FEUER, COOL) {
    const bild = (k, a, dy = 0) => { const im = WArt.deco(k, a), x = f.x * 2 - (im.width >> 1) | 0, y = f.y * 2 - im.height + dy | 0; cx.drawImage(im, x, y); for (const l of im.lit || []) light(x + l[0], y + l[1], l[2], l[3], l[4], .1); }, flamme = (dy, s = 1) => { const fl = Sprites.flame((tm * 11 + f.x | 0) % 8, true), w = fl.width * s | 0, h = fl.height * s | 0; cx.drawImage(fl, f.x * 2 - (w >> 1) | 0, f.y * 2 + dy - h | 0, w, h); light(f.x * 2, f.y * 2 + dy - 20, 170 + Math.sin(tm * 9) * 8, FEUER, 1, .25); };
    if (f.t === 'tempel') bild('tempelbau', tempelArt(f.i), -8); else if (f.t === 'fund') bild('fund_' + f.k, G.opened[f.id] ? 1 : 0, -8); else if (f.t === 'raus') { bild('ausgang', 0, 10); light(f.x * 2, f.y * 2, 120, FEUER, .7); }
    else if (f.t === 'siegel') { bild('schale', tempelArt(M.tempel), -8); if (sah(M.tempel).s[f.n]) flamme(-44, .8); else light(f.x * 2, f.y * 2 - 40, 60, COOL, .6 + Math.sin(tm * 3) * .3, .1); } else if (f.t === 'tafel') { bild('schrifttafel', tempelArt(M.tempel), -8); light(f.x * 2, f.y * 2 - 30, 60, COOL, .5); }
    else if (f.t === 'hort') { bild('sockel', tempelArt(M.tempel), -8); if (!sah(M.tempel).o) { const im = WArt.deco('kleinod', tempelArt(M.tempel)); cx.drawImage(im, f.x * 2 - (im.width >> 1) | 0, f.y * 2 - 48 - im.height + Math.sin(tm * 2.4) * 3 | 0); light(f.x * 2, f.y * 2 - 60, 130, FEUER, 1, .3); } } else return false; return true;
  }
  const torbild = () => WArt.deco('tempeltor', tempelArt(M.tempel));
  return { gen, sah, offen, geholt, eff, use, versteckt, tot, tick, mauer, boden, male, torbild, fund, richtung, WAS, NAME, spitz };
})();
window.Tempel = Tempel;
