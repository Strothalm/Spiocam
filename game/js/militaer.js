'use strict';
/* Militaer: Wachen, Leibwache, Soeldner, Spione, Gefangene, Belagerungen und die Regie der Angriffe.
   G.ml = { s hoechstes Zeitalter der Technik, t: { Technik: 1 }, log: [{ id, t, k Art, p Werte, o Ort }], nt naechstes Ereignis, nb fruehester Grossangriff, lw Leibwachen, so: [{ id, n, bis }] Soeldner, sn Spione,
            sm: [{ id, z Koenig, a Auftrag, t0, t }], sg: { Koenig: gefangene eigene Spione }, gf: [{ id, n, h, kg, t }] Gefangene, dz: { Dorf: { id, n, t0, t, zu } }, sw: { Koenig: geschwaecht bis }, gr Grossangriff, ls Luftschlag ab, wn Warnung bis }
   T.sw Stadtwache, T.bl = { id, n, t0, t, da } Belagerung. Entschieden wird nur beim Leiter, gekaempft bei dem, der vor Ort ist. Dabei sein muss niemand. */
const Militaer = (() => {
  const era = () => Math.max(0, G.age), ml = () => G.ml, rnd = n => Math.random() * n | 0, eins = L => L[rnd(L.length)], stadt = id => G.towns.find(t => t.id === +id);
  /* Militaertechnik, geordnet nach Zeitalter und Aufgabe. f: 0 Heer, 1 Schutz, 2 Spione. alt = Stufe der frueheren Leiter, aus der sie in alten Spielstaenden wird. */
  const BER = ['Heer', 'Schutz', 'Spione'], ZT = [
    { id: 'miliz', e: 2, f: 0, alt: 1, n: 'Miliz', d: 'Soldaten können Städte, Dörfer und sogar einen fremden König bewachen, mit dem du verhandelst.' },
    { id: 'wache', e: 2, f: 1, alt: 0, n: 'Wachfeuer', d: 'Du kannst in jeder Stadt eine Stadtwache aufstellen. Sie dreht ihre Runden und kämpft von selbst.' },
    { id: 'spaeher', e: 2, f: 2, n: 'Späher', d: 'Fremde Spione in deinen Städten fallen auf: Über ihnen erscheint ein Auge, und ein Pfeil zeigt dir den Weg.' },
    { id: 'reihe', e: 3, f: 0, n: 'Schlachtreihe', d: 'Schild an Schild: Dein Heer kämpft 5 % stärker.', kr: .05 },
    { id: 'belag', e: 3, f: 0, alt: 3, n: 'Belagerungskunst', d: 'Dein Heer kann feindliche Städte einschließen, bis sie aufgeben.' },
    { id: 'leib', e: 3, f: 1, alt: 2, n: 'Leibwache', d: 'Eigene Leute begleiten dich überallhin und stellen sich zwischen dich und Attentäter.' },
    { id: 'spion', e: 3, f: 2, alt: 4, n: 'Eigene Spione', d: 'Deine Spione kundschaften fremde Städte aus und stiften dort Unruhe. Wer gerade frei ist, sucht zu Hause nach fremden Spionen.' },
    { id: 'sold', e: 4, f: 0, alt: 3, n: 'Söldner', d: 'Zwei Söldner ziehen für zwölf Minuten mit dir los.' },
    { id: 'geleit', e: 4, f: 0, alt: 5, n: 'Geleitzüge', d: 'Frachten werden halb so oft überfallen, und Begleitsoldaten kämpfen doppelt so stark.' },
    { id: 'burg', e: 4, f: 1, n: 'Burgen und Zinnen', d: 'Alle Städte halten 10 % mehr aus.' },
    { id: 'verhoer', e: 4, f: 2, alt: 4, n: 'Gefangene nehmen', d: 'Gefasste Angreifer und Spione kommen in den Kerker. Dort kannst du sie befragen oder austauschen.' },
    { id: 'kanone', e: 5, f: 0, n: 'Kanonen', d: 'Dein Heer kämpft 5 % stärker.', kr: .05 },
    { id: 'schiff', e: 5, f: 0, alt: 5, n: 'Luftschiffe', d: 'Du kannst Flieger ausbilden. Die ersten Luftschiffe steigen auf.' },
    { id: 'polizei', e: 5, f: 1, n: 'Polizei', d: 'Jede Stadt bekommt Platz für zwei Stadtwachen mehr.' },
    { id: 'dienst', e: 5, f: 2, n: 'Geheimdienst', d: 'Ein Spion mehr, und deine Leute werden seltener erwischt.' },
    { id: 'jet', e: 6, f: 0, alt: 7, n: 'Kampfjets', d: 'Luftschläge: Alle paar Minuten triffst du Belagerer, Räuber oder ein Heer schon aus der Ferne.' },
    { id: 'abwehr', e: 6, f: 1, alt: 6, n: 'Flugabwehr', d: 'Luftangriffe treffen deine Städte viel seltener.' },
    { id: 'abhoer', e: 6, f: 2, n: 'Abhörtechnik', d: 'Du hörst früher von Angriffen, und fremde Spione brauchen länger für ihre Arbeit.' },
    { id: 'rakete', e: 7, f: 0, n: 'Lenkraketen', d: 'Luftschläge sind doppelt so schnell wieder bereit.' },
    { id: 'drohne', e: 7, f: 1, alt: 8, n: 'Drohnenwächter', d: 'Stadtwachen und Leibwachen kämpfen um die Hälfte stärker.' },
    { id: 'sat', e: 7, f: 2, n: 'Spähsatelliten', d: 'Deine Spione sind doppelt so schnell zurück.' },
    { id: 'kuppel', e: 8, f: 1, alt: 9, n: 'Schutzkuppel', d: 'Alle Städte halten ein Viertel mehr aus, und es sterben weniger Bürger.' },
    { id: 'wachki', e: 8, f: 2, n: 'Wachsame KI', d: 'Fremde Spione werden fast immer von selbst gefasst.' },
    { id: 'exo', e: 9, f: 0, n: 'Kraftanzüge', d: 'Dein Heer kämpft 10 % stärker.', kr: .1 },
    { id: 'plasma', e: 10, f: 0, alt: 10, n: 'Plasmageschütze', d: 'Dein ganzes Heer kämpft noch einmal 10 % stärker.', kr: .1 },
    { id: 'tarn', e: 10, f: 2, n: 'Tarnfelder', d: 'Deine Spione werden nie mehr erwischt.' },
    { id: 'garde', e: 11, f: 1, alt: 11, n: 'Sternengarde', d: 'Zwei Leibwachen mehr und 10 % mehr Stärke. Kein König legt sich gern mit dir an.', kr: .1 },
  ];
  const ztV = id => ZT.find(t => t.id === id), hat = id => !!(G && G.ml && G.ml.t && G.ml.t[id]), zahl = () => G.ml && G.ml.t ? Object.keys(G.ml.t).length : 0;
  // G.ml.s = hoechstes Zeitalter, aus dem es schon Militaertechnik gibt
  const bonus = () => G && G.ml ? (best('waffen') ? .02 + best('waffen') * .001 : 0) + .02 * (G.ml.s + 1) + .02 * zahl() + ZT.reduce((n, t) => n + (t.kr && hat(t.id) ? t.kr : 0), 0) : 0, ztPreis = id => { const t = ztV(id); return { wissen: amount('wissen', 2.4 * timeFactor(t.e), t.e), ...matCost(t.e, .6, 'ml' + id, 3) }; }, ztOffen = (e = era()) => ZT.filter(t => t.e <= e && !hat(t.id)), ztGeht = () => unruhig() && ztOffen().some(t => can(disc(ztPreis(t.id))));
  function forsche(id) { const t = ztV(id); if (!t || hat(id) || !unruhig() || t.e > era()) return; if (!pay(disc(ztPreis(id)))) return UI.toast('Dafür fehlt noch Material.'); ml().t[id] = 1; ml().s = Math.max(ml().s, t.e); snd('level'); burst(P.x, P.y - 10, '#ffd45c', 30); UI.toast(tr('Militär: {N}').replace('{N}', tr(t.n)), 'star'); recalc(); save(); }
  // Alte Spielstaende: aus der Leiter werden alle Techniken, die bis dahin moeglich waren
  function wandle() { const m = G.ml; if (m.t) return; m.t = {}; if (m.s >= 0) for (const t of ZT) if (t.alt != null ? t.alt <= m.s : t.e <= m.s) m.t[t.id] = 1; }
  function init() {
    const neu = !G.ml; G.ml = Object.assign({ s: -1, log: [], nt: 0, nb: 0, lw: 0, so: [], sn: 0, sm: [], sg: {}, gf: [], dz: {}, sw: {}, gr: null, ls: 0, wn: 0, fs: [], fn: 0 }, G.ml); wandle(); if (neu && (G.time > 5 || G.age > 0)) G.hart = 1; if (G.ml.gr && !G.hr.an) G.ml.gr = null;
    gesehen = new Set(G.ml.log.map(e => e.id)); L_ = []; uhr = 0; anfang = performance.now(); if (melder) melder.innerHTML = ''; rot(false);
  }

  /* ---------- Meldungen: jeder Angriff wird allen gesagt ---------- */
  // [Ueberschrift, Text, Schwere: 0 gut, 1 schlecht, 2 Angriff, 3 Grossangriff]
  const TX = {
    marsch: ['Angriff!', '{K} marschiert auf {S} zu. Etwa {N} Bewaffnete.', 2], luft: ['Luftangriff!', '{K} schickt {N} Flieger gegen {S}.', 2], belag: ['Belagerung!', '{K} schließt {S} ein. Nichts kommt mehr hinein, nichts heraus.', 2], sturm: ['Sturmangriff!', 'Die Belagerer von {S} greifen jetzt an.', 2],
    frei: ['Belagerung gebrochen', '{S} ist wieder frei, und die Wagen rollen.', 0], hunger: ['Hunger!', 'In {S} ist nichts mehr zu essen. Bring Nahrung hin oder brich den Ring.', 1],
    wagen: ['Transport überfallen!', 'Räuber halten den Transport aus {S} auf.', 2], wagab: ['Überfall abgewehrt', 'Räuber wollten den Transport aus {S} aufhalten. {N} Soldaten waren schneller.', 0], waggut: ['Transport gerettet', 'Die Ladung aus {S} ist wieder unterwegs.', 0], wagweg: ['Ladung verloren', 'Der Transport aus {S} wurde ausgeraubt.', 1],
    dorf: ['Dorf in Not!', '{K} greift das Dorf {S} an, das mit dir arbeitet.', 2], dorfgut: ['Dorf gerettet', '{S} ist sicher und vertraut dir mehr denn je.', 0], dorfweg: ['Dorf geplündert', '{S} liefert erst einmal nichts mehr.', 1],
    mord: ['Attentat!', 'Bewaffnete sind hinter {P} her!', 2], mordgut: ['Attentat vereitelt', 'Die Angreifer sind besiegt.', 0],
    spion: ['Spion gefasst', 'Er kam von: {K}. Der Kerker hat einen neuen Gast.', 0], spionlauf: ['Spion verjagt', 'Er kam von: {K}. Ohne Kerker mussten wir ihn laufen lassen.', 0], spionweg: ['Geheimnisse gestohlen', 'Ein Spion hat {N} Wissen mitgenommen. Auftraggeber: {K}.', 1], fremd: ['Ein Fremder stellt Fragen', 'In {S} fragt jemand nach Mauern und Vorräten und schreibt alles auf. Sieh dich um!', 1], fremd2: ['Deine Späher melden einen Spion', 'Er schleicht gerade durch {S}. Folge dem Pfeil und stell ihn zur Rede.', 1], spfalsch: ['Falsche Fährte', 'Der Spion bringt falsche Pläne nach Hause. Abnehmer: {K}.', 0], spnett: ['Aus einem Spion wird ein Gast', 'Er geht satt nach Hause und erzählt dort Gutes. Heimat: {K}.', 0],
    sabo: ['Sabotage!', 'Jemand hat in {S} ein Gebäude beschädigt: {B}.', 1],
    bunker: ['Angriff auf den Bunker!', 'Jemand öffnet das Sternentor von außen.', 2], bunkgut: ['Bunker gehalten', 'Niemand ist durch das Tor gekommen.', 0], bunkweg: ['Bunker überrannt', 'Die Angreifer sind mit Vorräten entkommen.', 1],
    raub: ['Räuber!', 'Ein Überfall auf {S} beginnt.', 2], raubab: ['Überfall abgewehrt', '{S} hat die Räuber allein vertrieben.', 0], raubweg: ['Überfall', 'Räuber haben {S} geplündert.', 1],
    sieg: ['Abgewehrt!', '{S} hat standgehalten. {K} zieht ab.', 0], verl: ['Geplündert', '{K} hat {S} verwüstet.', 1], bes: ['Stadt verloren', '{K} hat {S} besetzt. Du kannst die Stadt jederzeit befreien.', 1],
    gross: ['GROSSANGRIFF!', 'Ein Bündnis zieht gegen {S}: {L}. Sie kommen in drei Wellen.', 3], welle: ['Nächste Welle!', 'Welle {N} von 3 zieht auf {S} zu.', 3], grsieg: ['Das Bündnis ist zerschlagen', '{S} hat alle drei Wellen überstanden.', 0], grweg: ['Das Bündnis hat gesiegt', '{S} ist gefallen. Aber noch ist nichts vorbei.', 1],
    kund: ['Nachricht vom Spion', '{S}: {N} Wachen. Der schwache Punkt der Mauer ist bekannt.', 0], sabgut: ['Sabotage geglückt', 'In {S} fehlt es plötzlich an Waffen.', 0], geru: ['Gerüchte wirken', 'In {S} tuscheln die Leute über den Thron.', 0], spfang: ['Spion verloren', 'Dein Spion sitzt in {S} in Haft. Vielleicht hilft ein Austausch.', 1], spleer: ['Spion zurück', 'In {S} war nichts zu holen, aber dein Spion ist heil zurück.', 0],
    drittgut: ['Deine Wachen halten stand', 'Fremde Krieger wollten {S} überfallen. Das vergisst man dort nicht.', 0], drittweg: ['Dein Vertragspartner wurde überfallen', 'In {S} fragt man sich, wo deine Hilfe war.', 1], belsieg: ['Belagerung geglückt', '{S} öffnet die Tore.', 0], belweg: ['Belagerung gescheitert', 'Dein Heer musste vor {S} abziehen.', 1],
  };
  let gesehen = new Set(), melder = null, anfang = 0; const titel = document.title;
  function melde(k, p = {}, o = null) { if (!ml() || !TX[k]) return; ml().log.unshift({ id: G.nid++, t: Math.round(G.time), k, p, ...(o ? { o } : {}) }); if (ml().log.length > 24) ml().log.length = 24; }
  const wort = (e, i) => { let s = tr(TX[e.k][i]); for (const q in e.p) s = s.replace('{' + q + '}', q === 'K' || q === 'B' ? tr(e.p[q]) : q === 'L' ? String(e.p[q]).split('|').map(tr).join(', ') : e.p[q]); return s; };
  function zeige(e) {
    const [, , s] = TX[e.k], { btn, esc, root } = UI.kit; if (!melder) { melder = document.createElement('div'); melder.id = 'melder'; melder.setAttribute('role', 'status'); root.append(melder); }
    const d = document.createElement('div'), o = e.o; d.className = 'mld m' + s; d.innerHTML = `<b>${esc(wort(e, 0))}</b><span>${esc(wort(e, 1))}</span><div class="row">${o && (s > 1 || e.k === 'fremd' || e.k === 'fremd2') && hinGeht(o) ? btn('mlhin', o, 'Hin!', { c: 'go' }) : ''}${s > 1 && o && /^[wdb]/.test(o) ? btn('mlschick', o, 'Heer schicken', { dis: !Krieg.bereit().length }) : ''}${s > 1 && o && geschaetzt(o) ? btn('mlschlag', o, 'Luftschlag') : ''}${btn('mlzu', '', 'Schließen')}</div>`; for (const x of melder.children) x.classList.add('klein'); melder.prepend(d); while (melder.children.length > 3) melder.lastChild.remove(); setTimeout(() => d.remove(), s > 1 ? 24e3 : 12e3);
    if (s > 2) laut(1); else if (s > 1) snd(era() > 4 ? 'alarm' : 'horn'); else snd(s ? 'dumpf' : 'good'); if (s > 2) ruf(tr('GROSSANGRIFF')); if (document.hidden) document.title = '⚠ ' + wort(e, 0) + ' · Demiurge';
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = titel; });

  /* ---------- Alarm: grosse Schrift, Sirene, rotes Licht ---------- */
  let rufE = null, rufT = 0, rotAn = false, sirT = 0, sirN = 0;
  function ruf(t) { if (!rufE) { rufE = document.createElement('div'); rufE.id = 'grossruf'; UI.kit.root.append(rufE); } rufE.innerHTML = `<b></b>`; rufE.firstChild.textContent = t; rufE.firstChild.style.fontSize = Math.min(200, innerWidth * 1.75 / t.length / (+getComputedStyle(UI.kit.root).zoom || 1)) + 'px'; rufE.hidden = false; clearTimeout(rufT); rufT = setTimeout(() => { rufE.hidden = true; }, 5200); }
  const laut = n => { sirN = n; sirT = 0; };
  function rot(an) { if (an === rotAn) return; rotAn = an; document.documentElement.classList.toggle('rotlicht', an); }
  function alarm(t = 'ALARM') { ruf(tr(t)); laut(3); }
  const nahT = (T, r = 46, q = P, m = M.id) => !!T && m === T.m && M.home && Math.hypot(q.x / 16 - T.x, q.y / 16 - T.y) < r;

  /* ---------- Wachen, Leibwache, Soeldner ---------- */
  const swMax = T => hat('wache') ? 2 + (ml().s >> 1) + (hat('polizei') ? 2 : 0) + (T.z === 'militaer' ? 4 : 0) + (Politik.eff('wache') || 0) : 0, lwMax = () => hat('leib') ? 1 + Math.floor((ml().s - 2) / 3) + (hat('garde') ? 2 : 0) : 0, soMax = () => hat('sold') ? 2 : 0;
  const swPreis = () => { const c = matCost(era(), .1, 'sw' + era(), 2); c.nahrung = (c.nahrung || 0) + amount('nahrung', .4, era()); return disc(c); }, lwPreis = () => { const c = matCost(era(), .35, 'lw' + era(), 3); c.nahrung = (c.nahrung || 0) + amount('nahrung', 1, era()); return disc(c); }, soPreis = () => { const c = matCost(era(), .55, 'so' + era(), 3); c.nahrung = (c.nahrung || 0) + amount('nahrung', 2, era()); return disc(c); };
  const swKr = () => 1.1 * (hat('drohne') ? 1.5 : 1) * (1 + bonus()), wacheWert = T => (T.sw || 0) * swKr() + (T.z === 'militaer' ? 2 : 0) + Math.min(10, postenLeute('t' + T.id) * 1.2);
  function wache(T, d) { if (d > 0) { if ((T.sw || 0) >= swMax(T)) return; if (!pay(swPreis())) return UI.toast('Dafür fehlt noch Material.'); T.sw = (T.sw || 0) + 1; snd('craft'); } else if (T.sw) T.sw--; uhrA = 0; save(); }
  function leib(d) { if (d > 0) { if (ml().lw >= lwMax()) return; if (!pay(lwPreis())) return UI.toast('Dafür fehlt noch Material.'); ml().lw++; snd('craft'); } else if (ml().lw) ml().lw--; uhrA = 0; save(); }
  const soeldner = () => (ml() ? ml().so : []).filter(s => s.bis > G.time && s.n > 0).map(s => '$' + s.id), sold = i => (ml() ? ml().so : []).find(s => '$' + s.id === i && s.bis > G.time), soldLeute = i => (sold(i) || { n: 0 }).n, soldKraft = i => soldLeute(i) * 1.5 * Math.pow(1.5, era()) * (1 + bonus() * .5);
  function heuer() { if (soeldner().length >= soMax()) return; if (!pay(soPreis())) return UI.toast('Dafür fehlt noch Material.'); ml().so.push({ id: G.nid++, n: 4 + (era() >> 1), bis: Math.round(G.time + 720) }); snd('horn'); UI.toast('Die Söldner sind da. Sie bleiben zwölf Minuten.', 'star'); save(); }
  function soldWeg(i, n = 1) { const s = sold(i); if (s) s.n = Math.max(0, s.n - n); }

  /* ---------- Posten: Soldaten, die etwas bewachen ---------- */
  const posten = id => G.hr.zug.filter(q => q.z.k === 'wache' && q.z.id === id && q.st === 'da'), zugLeute = q => G.cit.filter(c => c.zg === q.id), postenLeute = id => posten(id).reduce((n, q) => n + zugLeute(q).length, 0), postenKraft = id => posten(id).reduce((n, q) => n + Krieg.kraft(zugLeute(q)), 0);
  const kName = id => id && Koenig.info(id) ? Koenig.info(id).w : 'Räuber', schwach = id => ml() && ml().sw[id] > G.time ? .75 : 1, lvVon = id => id && Koenig.info(id) ? Koenig.kraft(id) : Math.min(era(), G.gear.weapon), trKraft = (n, id) => n * Math.pow(1.5, lvVon(id)) * (id ? 1 : .8) * schwach(id);
  // Wo liegt ein Dorf? Die Lage steckt in der Kennung
  function dorfOrt(i) { const w = i.split('+')[0] || 'erde', [rx, ry] = (i.split('+')[1] || '').split('_').map(Number), K = w === 'erde' ? EARTH : M && M.id === w ? M : null; if (!K || !K.weit) return null; const R = K.weit.gebiet(rx, ry), d = R && R.df; return d ? { m: w, x: d.x, y: d.y } : null; }
  function ort(o) { const id = o.slice(1); if (o[0] === 't' || o[0] === 'b') { const T = stadt(id); return T && { m: T.m, x: T.x, y: T.y + 3, n: T.n }; } if (o[0] === 'w') { const w = Versorg.wagen().find(w => w.id === +id), p = w && Versorg.wo(w); return p && { m: p.m, x: p.x / 16, y: p.y / 16, n: tr('Transport') }; } if (o[0] === 'd') { const p = dorfOrt(id); return { m: id.split('+')[0] || 'erde', x: p ? p.x : null, y: p ? p.y : null, n: Dorf.info(id).n }; } if (o[0] === 'k') { const k = Koenig.hol(id); return k && { m: Koenig.weltVon(id), x: k.x, y: k.y, n: Koenig.info(id).n }; } return null; }
  const zielOrt = z => z.k === 'wache' ? ort(z.id) : z.k === 'bel' ? ort('b' + z.id) : z.k === 'wg' ? ort('w' + z.id) : z.k === 'dorf' ? ort('d' + z.id) : null;
  const zielMacht = z => { if (z.k === 'bel') { const T = stadt(z.id); return T && T.bl ? trKraft(T.bl.n + 2, T.bl.id) : 1; } if (z.k === 'wg') { const w = Versorg.wagen().find(w => w.id === +z.id); return w && w.ue ? trKraft(w.ue.n, w.ue.id) : 1; } if (z.k === 'dorf') { const q = ml().dz[z.id]; return q ? trKraft(q.n, q.id) : 1; } return 1; };
  const hinGeht = o => { const p = ort(o); return !!p && p.x != null; };
  function hin(o) { const p = ort(o); UI.close(); if (!p || p.x == null) return UI.toast('Dort ist schon alles vorbei.'); const L = G.towns.filter(t => t.m === p.m), d = (a, b) => Math.hypot(a - p.x, b - p.y), T = L.sort((a, b) => d(a.x, a.y) - d(b.x, b.y))[0], da = M.home && M.id === p.m ? d(P.x / 16, P.y / 16) : 1e9; if (T && d(T.x, T.y) + 30 < da) Gate.travel(T.id); if (/^[tb]/.test(o) || !(M.home && M.id === p.m)) return; Karte.geh({ x: p.x * 16, y: p.y * 16 + 10 }); }
  const schickZ = o => ({ k: o[0] === 'b' ? 'bel' : o[0] === 'w' ? 'wg' : 'dorf', id: o.slice(1) });

  /* ---------- Was so passiert ---------- */
  const gegner = (w = null) => Object.keys(G.kg).filter(i => { const k = Koenig.hol(i); return k && k.st === 0 && Koenig.gesehen(i) && (!w || Koenig.weltVon(i) === w) && !G.hr.zug.some(q => q.st === 'bel' && q.z.id === i); }), boese = () => gegner().filter(i => Politik.streitlust(i) > Math.random() * 1.7);
  const ziele = (id, f = () => true) => { const w = Koenig.weltVon(id), k = Koenig.hol(id); return G.towns.filter(t => t.m === w && !t.bes && f(t)).sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y)); }, wachs = () => 1 + era() * .03;
  function marsch(id, T, o = {}) {
    const n = o.n || Math.max(4, Math.round(Krieg.leute(id) * (.45 + Math.random() * .3) * wachs() * schwach(id))), frueh = ml().wn > G.time ? 45 : 0; G.hr.an = { id, T: T.id, t: Math.round(G.time + (o.t || 75) + frueh), n: o.lu ? Math.max(3, Math.round(n * .55)) : n, ...(o.lu ? { lu: 1 } : {}), ...(o.gr ? { gr: 1 } : {}) }; if (!o.gr) Politik.erklaert(id);
    if (!o.still) melde(o.lu ? 'luft' : 'marsch', { K: kName(id), S: T.n, N: G.hr.an.n }, 't' + T.id); save();
  }
  function belagere(id, T) { T.bl = { id, n: Math.max(5, Math.round(Krieg.leute(id) * (.6 + Math.random() * .3) * wachs() * schwach(id))), t0: Math.round(G.time), t: Math.round(G.time + 480 + Math.random() * 240) }; Politik.erklaert(id); Versorg.vorrat(T); melde('belag', { K: kName(id), S: T.n }, 'b' + T.id); recalc(); save(); }
  function entsatz(T) { if (!T || !T.bl) return; const id = T.bl.id; delete T.bl; if (Koenig.info(id)) Politik.besiegt(id); gain('wissen', amount('wissen', 4, era()), true); melde('frei', { S: T.n }); fang(id); recalc(); save(); }
  function ueberfallWagen(w, id = 0) { const T = stadt(w.c); if (!T) return; w.ue = { t0: Math.round(G.time), t: Math.round(G.time + 110), n: 3 + Math.round(era() * .45 + Math.random() * 2), id, f: Versorg.teil(w) }; melde('wagen', { S: T.n }, 'w' + w.id); save(); }
  /* Begleitschutz: G.ml.gz Soldaten je Fracht. Wer mitfaehrt, hat c.zg = 'w' + Nummer des Wagens; w.gl = wie viele losgezogen sind */
  const GZ = 5, begleiter = w => G.cit.filter(c => c.zg === 'w' + w.id), begKraft = w => Krieg.kraft(begleiter(w)) * (hat('geleit') ? 2 : 1);
  function geleit(w) { const n = hat('miliz') ? Math.min(GZ, ml().gz || 0) : 0; if (!n) return; const W = Krieg.bereit().sort((a, b) => (a.tr === 'gross') - (b.tr === 'gross') || a.id - b.id).slice(0, n); for (const c of W) c.zg = 'w' + w.id; if (W.length) w.gl = W.length; }
  const setzGz = d => { ml().gz = Math.max(0, Math.min(GZ, (ml().gz || 0) + d)); snd('click'); save(); };
  const heimkehr = () => { let W = null; for (const c of G.cit) if (typeof c.zg === 'string' && c.zg[0] === 'w') { W = W || new Set(Versorg.wagen().map(w => 'w' + w.id)); if (!W.has(c.zg)) delete c.zg; } };
  function gefecht(w, id) {   // true: die Begleiter haben den Ueberfall gleich abgewehrt
    const L = begleiter(w), T = stadt(w.c); if (!L.length || !T) return false; const n = 3 + Math.round(era() * .45); const k = begKraft(w); if (Math.random() > Math.min(.95, k / (k + trKraft(n, id) * .55))) return false;
    for (const c of L) { c.xp += 25; if (Math.random() < .12) c.vw = Math.round(G.time + 160); } G.st.gelt = (G.st.gelt || 0) + 1; melde('wagab', { S: T.n, N: L.length }); if (Math.random() < .4) fang(id); save(); return true;
  }
  function wagenFrei(w) { if (!w || !w.ue) return; const T = stadt(w.c) || G.towns[0], d = Versorg.dauer(T), f = w.ue.f; delete w.ue; w.t0 = Math.round(G.time - d * f); w.t = Math.round(w.t0 + d); melde('waggut', { S: T.n }); save(); }
  function wagenWeg(w) { const T = stadt(w.c) || G.towns[0]; for (const c of begleiter(w)) { delete c.zg; if (Math.random() < .6) c.vw = Math.round(G.time + 240); } G.vs.w = G.vs.w.filter(x => x !== w); melde('wagweg', { S: T.n }); if (Math.random() < .35) Not.opfer(T, 'wagen'); save(); }
  function dorfNot(i, id = 0) { ml().dz[i] = { id, n: 4 + Math.round(era() * .5 + Math.random() * 2), t0: Math.round(G.time), t: Math.round(G.time + 130) }; melde('dorf', { K: kName(id), S: Dorf.info(i).n }, 'd' + i); save(); }
  function dorfGut(i) { if (!ml().dz[i] || ml().dz[i].zu) return; delete ml().dz[i]; Dorf.plus(i, 8); melde('dorfgut', { S: Dorf.info(i).n }); save(); }
  function dorfWeg(i) { const q = ml().dz[i]; q.zu = Math.round(G.time + 420); Dorf.plus(i, -14); melde('dorfweg', { S: Dorf.info(i).n }); save(); }
  const dorfZu = i => !!(ml() && ml().dz[i] && (ml().dz[i].t > G.time || ml().dz[i].zu > G.time));
  // Jemand hat es auf dich abgesehen
  function attentat() { if (!M || !M.home || scene || UI.talking() || Krieg.schlacht()) return false; const n = 2 + Math.floor(era() / 4), id = '!mo' + Netz.id() + '_' + Math.round(G.time); let k = 0; for (let z = 0; z < 160 && k < n; z++) { const a = Math.random() * 6.283, d = 120 + Math.random() * 50, x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (solid(x >> 4, y >> 4)) continue; mob(Arten.raub(k + 1), x, y, Math.min(era(), G.gear.weapon), id, 1); k++; } if (k) { melde('mord', { P: G.name }); if (!UI.modal()) alarm('ATTENTAT'); } return !!k; }
  function mord() { if (Netz.an) { const L = [...Netz.leute.values()].filter(q => q.id !== Netz.id() && q.x != null); if (L.length && Math.random() < L.length / (L.length + 1)) return Netz.ev({ a: 'mlmord' }, { an: eins(L).id }); } if (!attentat()) ml().nt = Math.round(G.time + 60); }
  function dritter(id) { const S = Koenig.info(id).n, p = postenKraft('k' + id); if (p > 0 && p > trKraft(5 + era() * .5, null) * (.4 + Math.random() * .6)) { const v = G.pol.v[id] || (G.pol.v[id] = { rp: 0 }); v.rp = Math.min(100, (v.rp || 0) + 20); delete G.pol.w[id]; const k = Koenig.nimm(id); if (k) k.r = Math.min(100, (k.r || 0) + 10); melde('drittgut', { S }); } else { const v = G.pol.v[id]; if (v) v.rp = Math.max(0, (v.rp || 0) - 12); melde('drittweg', { S }); } Politik.neuRechnen(); }

  /* ---------- Grossangriff: mehrere Reiche, drei Wellen ---------- */
  function gross() {
    const K = gegner('erde').sort(() => Math.random() - .5); if (!K.length) return false; const id = K[0], T = Math.random() < .55 ? G.towns[0] : eins(ziele(id)) || G.towns[0]; if (T.m !== 'erde' || T.bes || T.bl) return false; const L = K.slice(0, 3); for (let i = 0; L.length < 3 && i < 9; i++) { const f = '~' + (118 + rnd(20)) + '_' + (118 + rnd(20)); if (Koenig.info(f) && !L.includes(f) && !G.kg[f]) L.push(f); }   // ferne Reiche schliessen sich an
    ml().nb = Math.round(G.time + 2600 + Math.random() * 1800); ml().gr = { T: T.id, L, w: 1, sg: 0 }; for (const i of K.slice(0, 3)) Politik.erklaert(i); melde('gross', { S: T.n, L: L.map(i => Koenig.info(i).n).join('|') }, 't' + T.id); welle(110); return true;
  }
  function welle(t) { const g = ml().gr, T = stadt(g.T); if (!T) { ml().gr = null; return; } marsch(g.L.find(i => G.kg[i] && Koenig.hol(i).st === 0) || g.L[0], T, { gr: 1, still: 1, t, n: Math.round((8 + era() * .8) * (1 + g.w * .22)), lu: g.w === 2 && era() > 4 }); }
  // Nach jedem Angriff auf eine Stadt, egal ob jemand dabei war
  function nachAngriff(a, sieg, T) {
    if (!a || !ml()) return; const g = ml().gr; if (a.gr && g) { if (sieg) { g.sg++; if (g.w < 3) { g.w++; melde('welle', { N: g.w, S: T.n }, 't' + T.id); return welle(55); } } ml().gr = null; const d = { s: T.n, l: g.L.length }; if (sieg) { gain('wissen', amount('wissen', 22, era()), true); for (const r of Object.keys(MATS[era()]).filter(r => G.seen[r]).slice(0, 3)) gain(r, amount(r, 8, era()), true); G.st.gross = (G.st.gross || 0) + 1; for (const i of g.L) if (G.kg[i]) { Politik.besiegt(i); ml().sw[i] = Math.round(G.time + 900); } Politik.stimmung(12); melde('grsieg', { S: T.n }); fang(a.id); fang(a.id); } else melde('grweg', { S: T.n }, 't' + T.id); film(sieg ? 'grsieg' : 'grfall', d); if (Netz.an) Netz.ev({ a: 'mlfilm', f: sieg ? 'grsieg' : 'grfall', d }); return; }
    if (sieg) { melde('sieg', { S: T.n, K: kName(a.id) }); fang(a.id); } else melde(T.bes ? 'bes' : 'verl', { S: T.n, K: kName(a.id) }, 't' + T.id);
  }
  const film = (f, d) => { if (f === 'grsieg' || f === 'grfall') setTimeout(() => Films.play(f, d), 900); };
  // Die Angreifer stehen mitten in der Stadt: es trifft Haeuser und Menschen
  function wueten(T) { const a = G.hr.an || {}; if (Math.random() < .55 && (a.op || 0) < 3 + (era() >> 2)) { a.op = (a.op || 0) + 1; Not.opfer(T, a.lu ? 'luft' : 'raub'); } else { const L = G.b.filter(b => (b.c || 0) === T.id && imDienst(b) && !['zentrum', 'bunker', 'tor', 'galaxis', 'dyson'].includes(b.t)); if (L.length > 2) { const b = eins(L), x = (b.x + BUILD[b.t].s / 2) * 16, y = (b.y + BUILD[b.t].s) * 16; b.kap = 1; burst(x, y - 10, '#ff9a3c', 40); snd('dumpf'); recalc(); rebuild(); } } }

  /* ---------- Regie: vollkommen zufaellig, nur beim Leiter ---------- */
  function regie() {
    const m = ml(), h = G.hr, t = G.time; if (!m.nt) { m.nt = Math.round(t + 260 + Math.random() * 240); m.nb = Math.round(t + 1500); return; } if (t < m.nt) return; m.nt = Math.round(t + Math.max(90, Math.min(1700, -Math.log(1 - Math.random()) * (600 - era() * 18)))); if (!Opt.get('raids') || !unruhig() || D.god || G.cit.length < 8 || scene || h.an || m.gr) return;
    const K = boese(), L = [], add = (w, f) => { if (w > 0) L.push([w, f]); }, k = K.length ? eins(K) : 0, Z = k ? ziele(k, x => !x.bl) : [], e = era(), W = Versorg.wagen().filter(w => !w.ue && w.t - t > 15), D_ = Dorf.mitarbeiter().filter(i => !m.dz[i]), freund = gegner().filter(i => posten('k' + i).length || (G.pol.v[i] || {}).frieden);
    if (k && e > 1 && Z.length) { add(3, () => marsch(k, Z[rnd(Math.min(3, Z.length))])); const B = Z.filter(x => x.id || e > 3); if (B.length && G.towns.filter(x => x.bl).length < 2) add(1.7, () => belagere(k, eins(B))); if (e > 4) add(hat('abwehr') ? .7 : 2, () => marsch(k, eins(Z), { lu: 1 })); if (e > 2 && t > m.nb && G.cit.length >= 18) add(.8, gross); }
    if (W.length) add(2.6 * (hat('geleit') ? .5 : 1) * (1 - Math.min(.6, Politik.eff('ueber'))), () => { const w = eins(W.filter(w => !begleiter(w).length).concat(W)); if (!gefecht(w, k)) ueberfallWagen(w, k); }); if (D_.length) add(1.7, () => dorfNot(eins(D_), Math.random() < .5 ? k : 0)); if (k && e > 0) add(1, mord); if (k) add(2, () => Agenten.schick(k)); { const D2 = Agenten.doerfer(); if (D2.length) add(k ? .8 : 1.6, () => Agenten.schick(0, eins(D2))); } if (freund.length && e > 1) add(1, () => dritter(eins(freund))); if (Gate.bunkerZiel()) add(1.3, Gate.bunkerAngriff);
    let s = Math.random() * L.reduce((n, q) => n + q[0], 0); for (const [w, f] of L) if ((s -= w) <= 0) { f(); break; }
  }

  /* ---------- Jede Sekunde beim Leiter ---------- */
  let uhr = 0, L_ = [], uhrA = 0; const daIst = q => q.da && G.time - q.da < 6;
  function leite(s) {
    const t = G.time, m = ml(); regie(); Agenten.leite(); m.so.some(q => q.bis < t || q.n <= 0) && (m.so = m.so.filter(q => q.bis > t && q.n > 0));
    for (const T of G.towns) if (T.bl) { const b = T.bl; if (!Koenig.info(b.id) || (Koenig.hol(b.id) || {}).st > 0) { entsatz(T); continue; } if (daIst(b)) continue; if (postenKraft('t' + T.id) + (T.sw || 0) * Math.pow(1.5, era()) > trKraft(b.n, b.id) * .5 * Math.random() * 60 / s) { if (--b.n <= 0) { entsatz(T); continue; } } if (t >= b.t && !G.hr.an && !m.gr) { const n = Math.max(4, b.n); delete T.bl; melde('sturm', { S: T.n }, 't' + T.id); marsch(b.id, T, { n, still: 1, t: 30 }); recalc(); } }
    heimkehr(); for (const w of [...Versorg.wagen()]) if (w.ue && !daIst(w.ue) && begKraft(w) > trKraft(w.ue.n, w.ue.id) * .5 * Math.random() * 60 / s && --w.ue.n <= 0) wagenFrei(w);
    for (const w of [...Versorg.wagen()]) if (w.ue && t >= w.ue.t && !daIst(w.ue) && !unterwegs('wg', w.id)) wagenWeg(w);
    for (const i in m.dz) { const q = m.dz[i]; if (q.zu) { if (q.zu < t) delete m.dz[i]; continue; } if (t < q.t || daIst(q) || unterwegs('dorf', i)) continue; const w = postenKraft('d' + i) + Krieg.dorfLeute(i) * Math.pow(1.5, Math.min(era(), Dorf.st(i).t * 2)) * .7; if (w * (.7 + Math.random() * .6) > trKraft(q.n, q.id)) dorfGut(i); else dorfWeg(i); }
    for (const q of [...G.hr.zug]) if (q.st === 'bel') belTakt(q, s); else if (q.st === 'da' && (!zielOrt(q.z) || q.z.id[0] === 'k' && (Koenig.hol(q.z.id.slice(1)) || {}).st > 0)) Krieg.zurueck(q, ''); for (const q of [...m.sm]) if (t >= q.t) spionZurueck(q); for (const i in m.sw) if (m.sw[i] < t) delete m.sw[i];
  }
  const unterwegs = (k, id) => G.hr.zug.some(q => q.st === 'hin' && q.z.k === k && String(q.z.id) === String(id));
  // Dein Heer liegt vor einer fremden Stadt
  function belTakt(q, s) {
    const id = q.z.id, k = Koenig.hol(id), L = zugLeute(q), I = Koenig.info(id); if (!k || k.st) return Krieg.zurueck(q, ''); if (!L.length) return Krieg.heim(q); const v = Krieg.kraft(L, q.d) / Math.max(1, Krieg.macht(id)); if (v < .5) q.no = (q.no || 0) + s; else q.f = Math.min(1, (q.f || 0) + s * Math.min(2.6, Math.pow(v, 1.3)) / 400);
    if (Math.random() < s / 70 * Math.min(1, .5 / v)) { const c = eins(L); if (Krieg.rettung(L.filter(c => c.tr === 'heiler').length)) c.vw = Math.round(G.time + 200); else Krieg.stirb(c); } if ((q.no || 0) > 80) { melde('belweg', { S: I.n }); return Krieg.zurueck(q, ''); }
    if (q.f >= 1) { for (const c of L) c.xp += 60; Krieg.bericht(true, I.n, L.length, [], 0); G.hr.sg++; Krieg.zurueck(q, ''); melde('belsieg', { S: I.n }); Koenig.sieg(id, 0); }
  }
  function gewonnen(z) { if (z.k === 'bel') entsatz(stadt(z.id)); else if (z.k === 'wg') wagenFrei(Versorg.wagen().find(w => w.id === +z.id)); else if (z.k === 'dorf') dorfGut(z.id); }

  /* ---------- Luftschlag ---------- */
  const schlagPreis = () => disc(matCost(era(), .45, 'ls' + era(), 2)), geschaetzt = o => hat('jet') && ml().ls <= G.time && /^[wdbt]/.test(o) && !!opferZiel(o), opferZiel = o => { const i = o.slice(1); if (o[0] === 'w') return (Versorg.wagen().find(w => w.id === +i) || {}).ue; if (o[0] === 'd') return ml().dz[i] && !ml().dz[i].zu ? ml().dz[i] : null; const T = stadt(i); return T && T.bl || (G.hr.an && G.hr.an.T === +i && !G.hr.an.da ? G.hr.an : null); };
  function schlag(o) { const q = opferZiel(o); if (!hat('jet') || !q) return UI.toast('Dort ist schon alles vorbei.'); if (ml().ls > G.time) return UI.toast(tr('Die Flieger tanken noch: {N} Sek.').replace('{N}', Math.ceil(ml().ls - G.time))); if (!pay(schlagPreis())) return UI.toast('Dafür fehlt noch Material.'); ml().ls = Math.round(G.time + (hat('rakete') ? 120 : 240)); q.n -= Math.max(3, Math.round(q.n * .4)); snd('boom'); const m = '!' + { w: 'wg', d: 'df', b: 'bl', t: 'bl' }[o[0]] + o.slice(1); for (const x of M.mobs.filter(x => x.camp === m && !x.ow).slice(0, 5)) { burst(x.x, x.y, '#ff9a3c', 26); Gate.damage(x, x.max); } if (q.n <= 0) { if (o[0] === 'w') wagenFrei(Versorg.wagen().find(w => w.id === +o.slice(1))); else if (o[0] === 'd') dorfGut(o.slice(1)); else { const T = stadt(o.slice(1)); if (T && T.bl) entsatz(T); else if (G.hr.an) { const a = G.hr.an; G.hr.an = null; nachAngriff(a, true, T); } } } UI.toast('Der Luftschlag hat getroffen!', 'rocket'); save(); }

  /* ---------- Spione und Kerker ---------- */
  const AUF = { kund: { n: 'Auskundschaften', d: 'Findet den schwachen Punkt der Mauer. 15 Minuten lang ist die Stadt ein Viertel schwächer.', t: 80, p: .82 }, sab: { n: 'Waffen verschwinden lassen', d: 'Wie Auskundschaften, und ein geplanter Angriff von dort fällt aus.', t: 110, p: .66 }, geru: { n: 'Gerüchte streuen', d: 'Das Volk wird unruhig: +12 Rückhalt für dich.', t: 100, p: .74 } };
  const snMax = () => hat('spion') ? 1 + Math.max(0, (ml().s - 3) >> 1) + (hat('dienst') ? 1 : 0) : 0, spPreis = () => ({ ...disc(matCost(era(), .3, 'sp' + era(), 2)), wissen: amount('wissen', 2.5, era()) }), spFrei = () => Math.max(0, ml().sn - ml().sm.length);
  function spionNeu() { if (ml().sn >= snMax() || !pay(spPreis())) return; ml().sn++; snd('schwung'); save(); }
  function spionLos(id, a) { if (!spFrei() || !AUF[a] || !Koenig.nimm(id)) return; const t = AUF[a].t * (1.2 - era() * .04) * (hat('sat') ? .5 : 1); ml().sm.push({ id: G.nid++, z: id, a, t0: Math.round(G.time), t: Math.round(G.time + t) }); snd('schwung'); UI.toast('Dein Spion ist unterwegs.', 'people'); save(); }
  function spionZurueck(q) {
    const m = ml(), k = Koenig.nimm(q.z), S = (Koenig.info(q.z) || {}).n; m.sm = m.sm.filter(x => x !== q); if (!k || k.st) return; const p = AUF[q.a].p - Math.max(0, Koenig.kraft(q.z) - era()) * .06 + m.s * .012 + (hat('dienst') ? .08 : 0);
    if (Math.random() < p) { if (q.a === 'kund') { m.sw[q.z] = Math.round(G.time + 900); melde('kund', { S, N: Koenig.wachen(q.z) }); } else if (q.a === 'sab') { m.sw[q.z] = Math.round(G.time + 900); const a = G.hr.an; if (a && a.id === q.z && !a.da && !a.gr) { G.hr.an = null; } melde('sabgut', { S }); } else { k.r = Math.min(100, (k.r || 0) + 12); melde('geru', { S }); } G.st.spion = (G.st.spion || 0) + 1; }
    else if (!hat('tarn') && Math.random() < (hat('dienst') ? .3 : .5)) { m.sn = Math.max(0, m.sn - 1); m.sg[q.z] = (m.sg[q.z] || 0) + 1; G.pol.ruf = Math.max(0, G.pol.ruf - 2); melde('spfang', { S }); } else melde('spleer', { S }); save();
  }
  const kerker = () => G.b.filter(b => b.t === 'kerker' && imDienst(b)).reduce((n, b) => Math.max(n, b.l), 0), gfPlatz = () => kerker() ? 2 + Math.ceil(kerker() / 2) : 0;
  function fang(id, sicher) { if (!hat('verhoer') || gfPlatz() <= ml().gf.length || !sicher && Math.random() > .45) return false; ml().gf.push({ id: G.nid++, n: eins(NAMES), h: rnd(4), kg: id || 0, t: Math.round(G.time) }); return true; }
  const gf = id => ml().gf.find(g => g.id === +id), gfWeg = g => { ml().gf = ml().gf.filter(x => x !== g); };
  const KER = {
    frag: g => { if (g.v) return; g.v = 1; const n = amount('wissen', 2.5, era()); gain('wissen', n, true); ml().wn = Math.round(G.time + 1200); UI.toast(tr('{N} erzählt bei einer Tasse Tee von allen Plänen. 20 Minuten lang hörst du früher von Angriffen.').replace('{N}', g.n), 'scroll'); },
    tausch: g => { gfWeg(g); if (ml().sg[g.kg]) { ml().sg[g.kg]--; if (!ml().sg[g.kg]) delete ml().sg[g.kg]; ml().sn++; UI.toast('Dein Spion ist wieder zu Hause!', 'people'); } else { if (G.kg[g.kg] && Koenig.hol(g.kg).st === 0) { const v = G.pol.v[g.kg] || (G.pol.v[g.kg] = { rp: 0 }); v.rp = Math.min(100, (v.rp || 0) + 10); delete G.pol.w[g.kg]; } UI.toast('Der Thron ist überrascht und hört dir wieder zu.', 'scroll'); } G.pol.ruf = Math.min(100, G.pol.ruf + 2); },
    frei: g => { gfWeg(g); G.pol.ruf = Math.min(100, G.pol.ruf + 3 + (Politik.eff('gefang') ? 2 : 0)); if (G.kg[g.kg]) G.kg[g.kg].r = Math.min(100, (G.kg[g.kg].r || 0) + 6); UI.toast(tr('{N} geht nach Hause und erzählt dort, wie es hier wirklich ist.').replace('{N}', g.n), 'people'); },
    bleib: g => { if (!bleibt(g)) return; gfWeg(g); G.cit.push({ id: G.nid++, n: g.n, h: g.h, j: null, xp: 60 * era() }); if (G.autoJob) autoAssign(); UI.toast(tr('{N} bleibt und gehört jetzt dazu.').replace('{N}', g.n), 'people'); },
  }, bleibt = g => G.time - g.t > (Politik.eff('gefang') ? 60 : 300) && G.cit.length < capCit() + 2;

  /* ---------- Vor Ort: Gegner aufstellen, wenn jemand hinkommt ---------- */
  function mob(k, x, y, lv, camp, an) { const m = Object.assign(mkMob(k, x, y, Math.max(0, lv)), { feind: 1, camp, ...(an ? { angry: 1 } : {}) }); M.mobs.push(m); return m; }
  const naeher = (x, y, d) => !Netz.an || !Netz.hier().some(q => q.id < Netz.id() && Math.hypot(q.x - x, q.y - y) < d);
  function ring(key, x, y, r, n, id) { let k = 0; const A = id && Koenig.info(id) ? i => ['soldat', 'soldat', 'schuetz'][i % 3] : i => Arten.raub(i); for (let z = 0; z < 260 && k < n; z++) { const a = z * 2.4, d = r + (z % 7) * 9 + z * .15, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (solid(X >> 4, Y >> 4) || Math.hypot(X - P.x, Y - P.y) < 70) continue; mob(A(k), X, Y, lvVon(id), key); k++; } if (k && Krieg.bereit().length && !Krieg.schlacht() && G.age > 0) Krieg.stelleAuf({ m: M, camp: key, ort: ortName(key) }); return k; }
  const ortName = key => { const i = key.slice(3); return key[1] === 'b' ? (stadt(i) || {}).n : key[1] === 'd' ? Dorf.info(i).n : tr('Transport'); };
  function vorOrt() {
    if (!M || !M.home || scene) return; const auf = (key, q, x, y, r, n, weit) => { const d = Math.hypot(P.x - x, P.y - y); if (d > weit) return; const da = M.mobs.some(m => m.camp === key); if (da) { q.da = Math.round(G.time); return; } if (d < weit * .8 && naeher(x, y, weit) && ring(key, x, y, r, Math.min(16, n), q.id)) { q.da = Math.round(G.time); snd('horn'); } };
    for (const T of G.towns) if (T.bl && T.m === M.id) auf('!bl' + T.id, T.bl, T.x * 16 + 8, T.y * 16 + 8, (Schutz.radius(T) + 6) * 16, T.bl.n, (Schutz.radius(T) + 26) * 16);
    for (const w of Versorg.wagen()) if (w.ue) { const p = Versorg.wo(w); if (p && p.m === M.id) auf('!wg' + w.id, w.ue, p.x, p.y, 34, w.ue.n, 420); }
    for (const i in ml().dz) { const q = ml().dz[i]; if (q.zu) continue; const d = Dorf.hier(i); if (d) { const p = Dorf.platz(d); auf('!df' + i, q, p.x, p.y, 70, q.n, 460); } }
  }
  const eigen = c => typeof c === 'string' && c[0] === '!', offen = key => { const i = key.slice(3); return key[1] === 'b' ? !!(stadt(i) || {}).bl : key[1] === 'w' ? !!(Versorg.wagen().find(w => w.id === +i) || {}).ue : key[1] === 'd' ? !!(ml().dz[i] && !ml().dz[i].zu) : false; };
  function tot(m) {   // ein Gegner aus so einer Gruppe ist besiegt
    const key = m.camp, i = key.slice(3), rest = M.mobs.some(x => x !== m && x.camp === key && x.hp > 0), n = amount('wissen', .4, Math.max(0, Math.min(era(), m.lv))); gain('wissen', n, true); float(m.x, m.y - 8, '+' + fmt(n), 'wissen');
    if (key[1] === 'b') { const T = stadt(i); if (T && T.bl) { T.bl.n--; if (T.bl.n <= 0 || !rest && T.bl.n < 3) entsatz(T); } } else if (rest) { const q = key[1] === 'w' ? (Versorg.wagen().find(w => w.id === +i) || {}).ue : ml().dz[i]; if (q) q.n = Math.max(1, q.n - 1); } else if (key[1] === 'w') wagenFrei(Versorg.wagen().find(w => w.id === +i)); else if (key[1] === 'd') dorfGut(i); else if (key[1] === 'm') { melde('mordgut'); G.st.mord = (G.st.mord || 0) + 1; }
  }

  /* ---------- Leute, die man sieht: Stadtwache, Leibwache, Posten ---------- */
  const F = { sw: 0, lw: 0, po: 0 };
  function stelle() {
    const alt = new Map(L_.map(u => [u.key, u])), N = [], neu = (key, art, tr, c, hx, hy, o) => { let u = alt.get(key); if (!u) { const hp = Krieg.TR[tr].hp * 15 * Math.pow(1.5, era()) * (1 + bonus()); u = { key, art, tr, c, x: hx, y: hy, d: 0, fr: 0, mv: 0, cd: Math.random(), hp, max: hp, w: Math.random() * 4 }; if (solid(u.x >> 4, u.y >> 4)) { u.x = P.x; u.y = P.y; if (art !== 'lw') return; } } Object.assign(u, { hx, hy, c }, o); N.push(u); };
    if (M && (M.home || M.welt) && !scene) {
      if (M.home) { for (const T of G.towns) if (T.m === M.id && !T.bes && T.sw && Math.hypot(P.x / 16 - T.x, P.y / 16 - T.y) < 75) { const n = Math.min(10, T.sw), R = townR(T) * .62; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.floor((G.time + i * 7) / 26) * .7, x = (T.x + Math.cos(a) * R) * 16 + 8, y = (T.y + Math.sin(a) * R) * 16 + 8; let X = x, Y = y; for (let z = 1; z < 10 && solid(X >> 4, Y >> 4); z++) { X = x + Math.cos(z * 2.4) * z * 9; Y = y + Math.sin(z * 2.4) * z * 9; } if (!solid(X >> 4, Y >> 4)) neu('sw' + T.id + '_' + i, 'sw', i % 2 ? 'fern' : 'nah', { id: T.id * 31 + i * 7 + 5000, n: '', h: i % 4 }, X, Y, { T }); } }
        for (const q of G.hr.zug) if (q.st === 'da' || q.st === 'bel') { const p = Krieg.zielOrt(q.z); if (!p || p.x == null || p.m !== M.id || Math.hypot(P.x / 16 - p.x, P.y / 16 - p.y) > 75) continue; const W = zugLeute(q).slice(0, 12), r = q.st === 'bel' ? 15 : 7; W.forEach((c, i) => { const a = i / W.length * 6.283 + .4, x = (p.x + Math.cos(a) * r) * 16 + 8, y = (p.y + 2 + Math.sin(a) * r * .8) * 16 + 8; if (!solid(x >> 4, y >> 4)) neu('po' + c.id, 'po', c.tr, c, x, y, { q }); }); } }
      const lw = Math.min(6, ml().lw), folge = (k, p) => { for (let i = 0; i < lw; i++) neu('lw' + k + '_' + i, 'lw', i % 3 === 1 ? 'fern' : 'nah', { id: 9000 + i * 13, n: '', h: i }, p.x + [-20, 20, -32, 32, -12, 12][i], p.y + [10, 10, 2, 2, 22, 22][i], { p, i }); }; folge('ich', P); if (Netz.an) for (const q of Netz.hier()) folge(q.id, q);
    }
    L_ = N;
  }
  function update(dt) {
    if ((uhrA -= dt) <= 0) { uhrA = 1.4; stelle(); } if (!L_.length) return; const E = M.mobs.filter(m => m.feind && m.hp > 0 && !m.kg), st = Math.min(11, era());
    for (const u of [...L_]) {
      const T = Krieg.TR[u.tr]; u.cd -= dt; u.fl = (u.fl || 0) - dt; if (u.art === 'lw') { u.hx = u.p.x + [-20, 20, -32, 32, -12, 12][u.i]; u.hy = u.p.y + [10, 10, 2, 2, 22, 22][u.i]; } let b = null, bd = Math.max(T.r, 95); for (const m of E) { const d = Math.hypot(m.x - u.x, m.y - u.y); if (d < bd && Math.hypot(m.x - u.hx, m.y - u.hy) < 190) { bd = d; b = m; } }
      let zx = u.hx, zy = u.hy, will = 6; if (b) { if (bd > T.r * .9) { zx = b.x; zy = b.y; will = T.r * .8; } else { zx = u.x; zy = u.y; if (u.cd <= 0) { u.cd = T.cd * 1.1; u.hb = .2; const d = (T.a || 1.4) * .75 * Math.pow(1.5, st) * (1 + bonus()) * (hat('drohne') && u.art !== 'po' ? 1.5 : 1); if (T.r < 40) { if (!b.ow) Gate.damage(b, d); } else if (!b.ow) Gate.shot(u.x, u.y - 8 - (u.tr === 'luft' ? 18 : 0), Math.atan2(b.y - 6 - u.y + 8, b.x - u.x), 260, { own: 1, d, c: st > 8 ? '#9fe8ff' : st > 4 ? '#ffd06a' : '#e8d0a0' }); } } u.s = Math.atan2(b.y - u.y, b.x - u.x); } else if (u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * .05 * dt);
      let vx = zx - u.x, vy = zy - u.y; const d = Math.hypot(vx, vy); if (d > 420) { if (!solid(u.hx >> 4, u.hy >> 4)) { u.x = u.hx; u.y = u.hy; } else if (u.p) { u.x = u.p.x; u.y = u.p.y; } continue; } u.mv = d > will ? 1 : 0;
      if (u.mv) { const s = Math.min(d / dt, T.sp * (u.art === 'lw' ? 1.2 + Math.min(1.6, d / 60) : b ? 1.2 : .62)); vx = vx / d * s; vy = vy / d * s; if (u.sd > 0) { u.sd -= dt; [vx, vy] = [-vy * u.sg, vx * u.sg]; } const nx = u.x + vx * dt, ny = u.y + vy * dt; let hit = 0; if (u.tr === 'luft' || !solid(nx >> 4, u.y >> 4)) u.x = nx; else hit = 1; if (u.tr === 'luft' || !solid(u.x >> 4, ny >> 4)) u.y = ny; else hit = 1; if (hit && !(u.sd > 0)) { u.sd = .5; u.sg = Math.random() < .5 ? 1 : -1; } u.fr += dt * 8; }
      const q = u.mv ? Math.atan2(vy, vx) : b ? u.s : 1.57; u.d = Math.abs(Math.cos(q)) > Math.abs(Math.sin(q)) ? Math.cos(q) > 0 ? 2 : 3 : Math.sin(q) > 0 ? 0 : 1;
      if (b && !b.ow && bd < 17 && !MOBINFO[b.k].rng && (u.wt = (u.wt || .6) - dt) <= 0) { u.wt = .9; treffe(u, 2.6 * Math.pow(1.5, b.lv) * (MOBINFO[b.k].dmg || 1)); }
    }
  }
  function treffe(u, d) { u.hp -= d; u.fl = .14; if (u.hp > 0 || !L_.includes(u)) return; L_.splice(L_.indexOf(u), 1); burst(u.x, u.y - 8, '#b01c12', 12); snd('ouch'); if (u.art === 'sw' && u.T.sw) { u.T.sw--; UI.toast('Eine Stadtwache ist gefallen.', 'people'); } else if (u.art === 'lw' && u.key.startsWith('lwich') && ml().lw) { ml().lw--; UI.toast('Eine Leibwache hat ihr Leben für dich gegeben.', 'people'); } else if (u.art === 'po') u.c.vw = Math.round(G.time + 240); }
  // Gegner zielen auch auf Wachen; Geschosse treffen sie
  const ziel = (m, z, d) => { for (const u of L_) { if (u.tr === 'luft') continue; const q = Math.hypot(u.x - m.x, u.y - m.y); if (q < d) { d = q; z = u; } } return z; }, geschoss = s => { if (!s.m) return false; for (const u of L_) if (Math.abs(u.x - s.x) < 8 && Math.abs(u.y - 7 - s.y) < 11) { treffe(u, 2.2 * Math.pow(1.5, s.m.lv) * (MOBINFO[s.m.k].dmg || 1)); return true; } return false; };

  /* ---------- Bilder: Flieger ---------- */
  const { Buf, RAMP: Q, C } = Art, FB = new Map(), art = e => e < 6 ? 0 : e < 7 ? 1 : e < 8 ? 2 : 3;
  // a: 0 Luftschiff, 1 Hubschrauber, 2 Kampfjet, 3 Gleiter; bo: in den Farben der Gegner. Alle schauen nach rechts.
  function fliegerBuf(a, bo, f) {
    const K = bo ? Q.red : a === 3 ? Q.teal : a === 0 ? Q.white : Q.leafU, GLAS = [C('4a7a90'), C('78b8cc'), C('b8e8f4')]; let b;
    if (a === 0) { b = new Buf(84, 52); b.ball(42, 18, 38, 15, K); for (let i = -2; i < 3; i++) b.line(42 + i * 13, 5 + Math.abs(i) * 2, 42 + i * 13, 31 - Math.abs(i) * 2, K[1]); b.tex(2, 6, 9, 24, bo ? Q.dark : Q.red, (x, y) => Math.abs(y - 12) > 4 + (9 - x) ? null : .8 - x * .03).tex(30, 36, 26, 9, Q.wood, (x, y) => .85 - y * .05).line(34, 32, 33, 37, Q.dark[1]).line(52, 32, 53, 37, Q.dark[1]); for (let i = 0; i < 4; i++) b.rect(33 + i * 6, 38, 3, 3, C('ffe9a0')); if (f) b.rect(26, 34, 2, 13, Q.metal[4]); else b.rect(26, 38, 2, 5, Q.metal[4]); }
    else if (a === 1) { b = new Buf(82, 44); b.ball(46, 23, 17, 10, K).ball(56, 22, 8, 7, GLAS).tex(6, 19, 32, 5, K, (x, y) => .8 - y * .06).rect(4, 10, 4, 14, Q.metal[3]).rect(44, 6, 4, 8, Q.metal[3]).rect(32, 36, 34, 2, Q.metal[4]).line(40, 32, 38, 36, Q.metal[3], 2).line(54, 32, 56, 36, Q.metal[3], 2).rect(38, 27, 16, 4, Q.dark[2]).rect(52, 28, 8, 2, Q.dark[3]); if (f) b.rect(10, 4, 72, 2, Q.metal[5]); else b.rect(30, 4, 32, 2, Q.metal[5]); }
    else if (a === 2) { b = new Buf(78, 38); b.tex(8, 15, 62, 9, bo ? Q.dark : Q.metal, (x, y) => Math.abs(y - 4) > (62 - x) * .2 ? null : .92 - y * .07).tex(22, 20, 26, 14, K, (x, y) => x < y * .9 ? null : .8 - y * .03).tex(8, 2, 14, 15, K, (x, y) => x > 3 + y * .7 ? null : .85 - x * .03).ball(50, 15, 8, 4, GLAS); b.ball(f ? 4 : 6, 19, f ? 6 : 4, 3, [C('f07a30'), C('ffd45c'), C('fff3c0')]); }
    else { b = new Buf(74, 36); b.tex(6, 13, 62, 11, bo ? Q.dark : Q.metal, (x, y) => { const q = Math.abs(y - 5) / 5; return x > 60 - q * 20 || x < q * 10 ? null : .95 - y * .05; }).ball(38, 13, 11, 6, bo ? Q.red : Q.teal).tex(14, 4, 20, 6, K, (x, y) => x < 6 - y ? null : .8 - y * .05).rect(14, 25, 40, 2, bo ? C('ff7a50') : C('8affd8')); b.ball(5, 18, f ? 5 : 3, 3, bo ? [C('ff7a50'), C('ffd0a0')] : [C('6fe0d0'), C('dffff4')]); }
    return b.outline(.4);
  }
  const luftBild = (e, f) => { const k = art(e) + '_' + f; if (!FB.has(k)) FB.set(k, fliegerBuf(art(e), 0, f).canvas()); return FB.get(k); }, FL = ['fballon', 'fheli', 'fjet', 'fgleiter'];
  FL.forEach((k, a) => { WArt.MOB[k] = f => fliegerBuf(a, 1, f); MOBINFO[k] = { hp: [1.6, 1.3, 1, 1.4][a], sp: [26, 44, 82, 60][a], dmg: [1.1, 1, 1.25, 1.3][a], rng: 150, fly: 1, n: ['Kriegsluftschiff', 'Kampfhubschrauber', 'Jagdflugzeug', 'Kampfgleiter'][a] }; });
  const angreifer = (a, id) => { const f = FL[art(era())]; return a.lu ? [f, f, f] : a.gr ? ['soldat', 'schuetz', era() > 4 ? f : Arten.raub(1)] : ['soldat', 'soldat', 'schuetz']; };
  let cx = null; function mal(u) { const x = Math.round(u.x * 2), y = Math.round(u.y * 2); if (u.fl > 0) cx.globalAlpha = .6; Krieg.mal(cx, u, x, y, era()); cx.globalAlpha = 1; if (u.art === 'lw') { cx.fillStyle = '#ffcf6a'; cx.fillRect(x - 3, y - 42, 6, 3); } if (u.hp < u.max) { cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 13, y - 48, 26, 5); cx.fillStyle = '#8fc43a'; cx.fillRect(x - 12, y - 47, 24 * Math.max(0, u.hp / u.max), 3); } }
  function listen(add, see, c) { cx = c; for (const u of L_) if (see(u.x * 2 - 40, u.y * 2 - 80, 80, 90)) add(u.y, mal, u); }

  /* ---------- Laufend, bei jedem ---------- */
  function tick(dt) {
    if (!ml()) return; if (sirN > 0 && (sirT -= dt) <= 0) { sirN--; sirT = 3.4; snd(era() > 4 || M.id === 'bunker' ? 'sirene' : 'glocke'); if (era() <= 4) snd('horn'); } if ((uhr += dt) < 1) return; const s = uhr; uhr = 0; if (Netz.leiter()) leite(s); vorOrt();
    if (!scene) for (const e of [...ml().log].reverse()) if (!gesehen.has(e.id)) { gesehen.add(e.id); if (performance.now() - anfang > 1500 || G.time - e.t < 20) zeige(e); } const r = Gate.raidJetzt(); rot(!scene && (Gate.alarm() || !!(r && r.o && nahT(r.T)) || M.home && G.towns.some(T => T.bl && nahT(T, 40))));
  }
  setInterval(() => document.documentElement.classList.toggle('imfilm', !!scene), 250);   // im Film stoert keine Meldung
  const zuTun = () => ml() ? G.towns.filter(T => T.bes || T.bl).length + (G.hr.an ? 1 : 0) + Versorg.wagen().filter(w => w.ue).length + Object.values(ml().dz).filter(q => !q.zu).length : 0;
  const vorbei = z => !offen({ bel: '!bl', wg: '!wg', dorf: '!df' }[z.k] + z.id);
  return { vorbei, GZ, geleit, begleiter, begKraft, setzGz, gefecht, heimkehr, ZT, BER, TX, AUF, KER, init, tick, update, listen, hat, bonus, ztV, ztPreis, ztOffen, ztGeht, forsche, melde, wort, alarm, swMax, lwMax, soMax, swPreis, lwPreis, soPreis, wache, leib, heuer, soeldner, sold, soldLeute, soldKraft, soldWeg, wacheWert, posten, postenLeute, postenKraft, zielOrt, zielMacht, gewonnen, hin, schickZ, kName, schwach, dorfZu, entsatz, attentat, nachAngriff, film, wueten, schlag, geschaetzt, schlagPreis, snMax, spPreis, spFrei, spionNeu, spionLos, fang, gfPlatz, gf, bleibt, eigen, offen, tot, ziel, geschoss, angreifer, luftBild, zuTun, trKraft, gegner, zugLeute,
    test: { regie: () => { ml().nt = 1; regie(); }, marsch, belagere, ueberfallWagen, dorfNot, gross, dritter, mord, fang, leute: () => L_ } };
})();
window.Militaer = Militaer;
