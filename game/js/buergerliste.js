'use strict';
/* Fenster Buerger mit vier Reitern: Uebersicht, Arbeit, Familien, Einwohner. Ersetzt die alte lange Seite.
   Gleiche Betriebe stehen in einer Zeile, Einwohner kommen seitenweise. So bleibt es auch mit Hunderten Leuten kurz und schnell. */
const Buerger = (() => {
  const { root, $, esc, ic, btn, cost, head, VIEWS, A, fmtRate } = UI.kit, F = Familie, no = s => `<b translate="no">${esc(s)}</b>`, setz = (s, o) => { s = tr(s); for (const k in o) s = s.replace('{' + k + '}', o[k]); return s; };
  const min = s => s < 90 ? Math.max(1, Math.ceil(s)) + ' ' + tr('Sek.') : Math.ceil(s / 60) + ' ' + tr('Min.'), bar = f => `<span class="bar"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></span>`, schmal = () => root.classList.contains('w2');
  let tab = 'lage', auf = null, frei_ = 0, ort = '', q = '', fl = 'alle', beruf = '', sort = 'name', seite = 0, wahl = 0, pseite = 0, paar = 0;

  /* ---------- Stand der Dinge, einmal je Zeichnen gerechnet ---------- */
  let S = null;
  function stand() {
    const an = new Map(); let frei = 0, kind = 0; for (const c of G.cit) { if (!c.j) frei++; else if (c.j > 0) { const L = an.get(c.j); L ? L.push(c) : an.set(c.j, [c]); } if (c.kid) kind++; }
    const jobs = G.b.filter(b => isProd(b.t)), offen = new Map(); let stellen = 0; for (const b of jobs) { const n = Krieg.lauf(b) && pickList(b).length ? Math.max(0, slots(b.l) - (an.get(b.id) || []).length) : 0; offen.set(b, n); stellen += n; }
    return S = { an, frei, kind, jobs, offen, stellen, platz: capCit() };
  }
  const leute = b => S.an.get(b.id) || [], laeuft = b => b.p && leute(b).length && !b.off && !b.idle && !b.kap;

  /* ---------- Uebersicht ---------- */
  const zahl = (i, n, t, c = '') => `<div class="zahl">${ic(i)}<b class="${c}">${n}</b><span>${t}</span></div>`;
  // Was fehlt gerade am meisten? Das Wichtigste zuerst, hoechstens drei
  function hinweise(essen) {
    const o = [], rat = (c, t, a, v, n, dis) => o.push(`<div class="card row bgr"><p class="grow ${c}">${t}</p>${btn(a, v, n, { c: 'go', dis })}</div>`), koch = S.jobs.some(b => b.p === 'nahrung' || pickList(b).includes('nahrung')), reicht = have('nahrung') / Math.max(.001, eatPerMin());
    if (G.hungry) koch ? rat('no', 'Alle haben Hunger und arbeiten nur halb so schnell. Schick mehr Leute zur Nahrung.', 'bgtab', 'arbeit', 'Zur Arbeit') : rat('no', 'Alle haben Hunger. Baue etwas, das Nahrung bringt.', 'open', 'bauen', 'Bauen'); else if (essen < 0 && reicht < 8) rat('no', setz('Die Nahrung reicht nur noch {N}.', { N: min(reicht * 60) }), 'bgtab', 'arbeit', 'Zur Arbeit');
    if (!S.jobs.length) rat('', 'Noch kann hier niemand arbeiten. Baue zuerst einen Betrieb, zum Beispiel einen Holzsammler.', 'open', 'bauen', 'Betrieb bauen');
    else if (S.frei && S.stellen) rat('', (S.frei === 1 ? tr('1 Bürger hat keine Arbeit.') : setz('{A} Bürger haben keine Arbeit.', { A: S.frei })) + ' ' + (S.stellen === 1 ? tr('1 Stelle ist frei.') : setz('{N} Stellen sind frei.', { N: S.stellen })), 'autoassign', 'rat', 'Verteilen'); else if (S.frei) rat('', setz(S.frei === 1 ? '1 Bürger hat keine Arbeit, aber alle Stellen sind besetzt. Baue einen Betrieb dazu oder aus.' : '{A} Bürger haben keine Arbeit, aber alle Stellen sind besetzt. Baue einen Betrieb dazu oder aus.', { A: S.frei }), 'open', 'bauen', 'Bauen');
    const L = Wander.wait(); if (L.length && Wander.cap() >= 0) rat('', 'Draußen warten Menschen, die gern bei euch wohnen würden.', 'gast', L[0].id, 'Hinlaufen'); if (G.cit.length >= S.platz) rat('', 'Alle Wohnplätze sind belegt. Für neue Leute brauchst du mehr Wohnraum.', 'open', 'bauen', 'Bauen');
    if (F.offen() && F.dran()) rat('', F.offen() === 1 ? 'Ein Paar möchte heiraten.' : setz('{N} Paare möchten heiraten.', { N: F.offen() }), 'bgtab', 'familien', 'Ansehen'); if (!S.frei && S.stellen && G.cit.length < S.platz) rat('', setz(S.stellen === 1 ? '1 Stelle ist noch frei. Es fehlen Leute.' : '{N} Stellen sind noch frei. Es fehlen Leute.', { N: S.stellen }), 'bgtab', 'arbeit', 'Zur Arbeit');
    return o.slice(0, 3);
  }
  function lage() {
    const w = G.wd, z = Math.floor(w.z), L = Wander.wait(), T = G.towns[0], fc = Wander.festCost(), fw = Wander.festWait(), eß = eatPerMin(), rein = S.jobs.reduce((n, b) => n + (b.p === 'nahrung' && laeuft(b) ? perMin(b) : 0), 0) + Dorf.mitarbeiter().reduce((n, i) => n + (Dorf.ware(i) === 'nahrung' ? Dorf.proMin(i) : 0), 0), d = rein - eß, R = hinweise(d);
    return `<div class="zahlen bgz">${zahl('people', `${G.cit.length} / ${S.platz}`, 'Bürger und Wohnplätze')}${zahl('auto', S.frei, 'ohne Arbeit')}${zahl('build', S.stellen, 'freie Stellen')}${zahl('nahrung', (d < 0 ? '−' : '+') + fmtRate(Math.abs(d)), 'Nahrung pro Minute', d < 0 ? 'no' : 'ok')}${G.cit.length > 1 ? zahl('star', z, 'Zusammenhalt von 100') : ''}${S.kind ? zahl('home', S.kind, S.kind === 1 ? 'Kind' : 'Kinder') : ''}</div>
      <div class="bgl1">${R.length ? `<h3>Das fehlt gerade</h3>${R.join('')}` : '<p class="ok">✓ Alles läuft. Gerade fehlt nichts.</p>'}</div>
      <div class="row wrap">${S.frei && S.stellen ? '' : btn('autoassign', '', 'Alle verteilen', { dis: true })}${btn('autojob', '', G.autoJob ? 'Neue Bürger: automatisch' : 'Neue Bürger: selbst zuteilen', { on: G.autoJob })}${G.cit.length > 1 ? btn('still', '', w.still ? 'Zuzug: nur wer eingeladen wird' : 'Zuzug: Leute kommen auch von selbst', { on: !w.still }) : ''}</div>
      ${L.length ? `<div class="sec"><h3>Menschen draußen</h3><div class="bgg">${L.map(g => `<div class="bgz1">${head(lookOf(g.p[0]))}<span class="grow">${tr(Wander.ART[g.k].n)}<br><small>${g.p.length === 1 ? tr('1 Person') : setz('{N} Personen', { N: g.p.length })}, ${setz('{N} Schritte entfernt', { N: Math.round(Math.hypot(g.x / 16 - T.x, g.y / 16 - T.y)) })}</small>${g.st === 2 ? `<br><small class="${Wander.cap() < 0 ? 'no' : 'ok'}">${Wander.cap() < 0 ? 'Sie warten auf Wohnraum.' : 'Jetzt ist Platz. Hol sie ab!'}</small>` : ''}</span>${btn('gast', g.id, 'Hinlaufen')}</div>`).join('')}</div></div>` : ''}
      ${G.cit.length > 1 ? `<div class="sec"><h3>Zusammenleben</h3><div class="card"><div class="row"><span class="grow">Zusammenhalt</span><span>${z} von 100</span></div>${bar(z / 100)}<p class="dim">${setz('Er bringt gerade +{N} % Produktion. Feste, Freundschaften und erfüllte Bitten stärken ihn, Hunger schadet.', { N: (Wander.boost() * 100).toFixed(1).replace('.', DEC()) })}</p>${G.cit.length > 2 ? fw ? `<p class="dim">${setz('Nächstes Fest in {N} möglich', { N: Math.ceil(fw / 60) + ' ' + tr('Min.') })}</p>` : `<div class="row wrap"><span class="grow">${cost(fc)}</span>${btn('fest', '', 'Fest feiern', { c: 'go', dis: !can(fc) })}</div>` : ''}</div>${w.log.length ? `<div>${w.log.slice(0, 3).map(t => `<p class="dim">${esc(t)}</p>`).join('')}</div>` : ''}</div>` : ''}`;
  }

  /* ---------- Arbeit: gleiche Betriebe in einer Zeile ---------- */
  const REIHE = Object.keys(BUILD), kennung = b => b.t + ':' + (b.p || '');
  function gruppen() {
    const M_ = new Map(); for (const b of S.jobs) { if (ort !== '' && (b.c || 0) !== +ort) continue; const k = kennung(b); let g = M_.get(k); if (!g) M_.set(k, g = { k, t: b.t, p: b.p, b: [], n: 0, s: 0, m: 0, o: 0 }); g.b.push(b); g.o += S.offen.get(b); g.n += leute(b).length; g.s += slots(b.l); if (laeuft(b)) g.m += perMin(b); }
    return [...M_.values()].sort((a, b) => (b.p === 'nahrung') - (a.p === 'nahrung') || REIHE.indexOf(a.t) - REIHE.indexOf(b.t) || (a.k < b.k ? -1 : 1));
  }
  const kurz = b => b.kap ? ['no', 'beschädigt'] : b.off ? ['dim', 'pausiert'] : !b.p ? ['dim', 'noch nichts zu tun'] : !leute(b).length ? ['dim', 'steht still'] : b.idle ? ['no', 'Rohstoffe fehlen'] : null;
  const rate_ = (r, n) => `${fmtRate(n)} ${tr(RES[r].n)}/min`, name = g => tr(buildName(g.t, Math.max(...g.b.map(b => b.l))));
  function haus(b) { const n = leute(b).length, s = slots(b.l), k = kurz(b), T = G.towns.length > 1 && townOf(b); return `<div class="bgh hs"><span class="grow">${setz('Stufe {N}', { N: b.l })}${T ? `, <span translate="no">${esc(T.n)}</span>` : ''}<br><small class="${k ? k[0] : 'dim'}">${k ? k[1] : rate_(b.p, perMin(b))}</small></span>${btn('w-', b.id, '−', { dis: !n, c: 'kl' })}<span class="bgn2">${n} / ${s}</span>${btn('w+', b.id, '+', { dis: !S.offen.get(b) || !S.frei, c: 'kl' })}${btn('showb', b.id, 'Hingehen')}</div>`; }
  function zeile(g) {
    const offen = auf === g.k, st = g.b.map(kurz), schlecht = st.filter(x => x && x[0] === 'no'), still = st.filter(Boolean).length, n = name(g), was = g.m ? rate_(g.p, g.m) : tr(st.find(Boolean) ? st.find(Boolean)[1] : 'steht still'), w = g.m && still ? setz(still === 1 ? '1 steht still' : '{N} stehen still', { N: still }) : '';
    return `<div class="bga${offen ? ' auf' : ''}"><button class="bgn" data-a="bgauf" data-v="${g.k}" aria-expanded="${offen}">${ic(g.p || 'build')}<span class="grow"><b>${n}${g.b.length > 1 ? ' ×' + g.b.length : ''}</b><small>${setz('{A} von {B} Leuten', { A: g.n, B: g.s })}, <span class="${schlecht.length && !g.m ? 'no' : ''}">${was}</span>${w ? `, <span class="${schlecht.length ? 'no' : ''}">${w}</span>` : ''}</small></span><i class="pf"></i></button><button class="kl" data-a="bg-" data-v="${g.k}" aria-label="${esc(n + ': ' + tr('einen abziehen'))}" ${g.n ? '' : 'disabled'}>−</button><button class="kl" data-a="bg+" data-v="${g.k}" aria-label="${esc(n + ': ' + tr('einen zuteilen'))}" ${S.frei && g.o ? '' : 'disabled'}>+</button>${offen ? `<div class="bgi">${g.b.map(haus).join('')}</div>` : ''}</div>`;
  }
  function arbeit() {
    if (!S.jobs.length) return `<div class="card"><p>Noch kann hier niemand arbeiten. Baue zuerst einen Betrieb, zum Beispiel einen Holzsammler oder einen Steinsammler. Danach teilst du hier Leute zu.</p>${btn('open', 'bauen', 'Betrieb bauen', { c: 'go' })}</div>`;
    let L = gruppen(); const n = L.reduce((n, g) => n + g.n, 0), s = L.reduce((n, g) => n + g.s, 0), viele = L.length; if (frei_) L = L.filter(g => g.o);
    return `<div class="row wrap bgk"><p class="grow">${setz('{A} von {B} Stellen besetzt, {C} Bürger ohne Arbeit', { A: n, B: s, C: S.frei })}</p>${btn('autoassign', '', 'Alle verteilen', { c: 'go', dis: !S.frei || !S.stellen })}</div>${viele > 6 || G.towns.length > 1 ? `<div class="bgf">${G.towns.length > 1 ? `<select data-bg="ort" aria-label="Stadt"><option value="">${tr('Alle Städte')}</option>${G.towns.map(T => `<option translate="no" value="${T.id}" ${ort !== '' && +ort === T.id ? 'selected' : ''}>${esc(T.n)}</option>`).join('')}</select>` : ''}${viele > 6 ? btn('bgfrei', '', 'Nur mit freien Stellen', { c: frei_ ? 'on' : '', on: !!frei_ }) : ''}</div>` : ''}
      <div class="bgg">${L.map(zeile).join('') || '<p class="ok">Alle Stellen sind besetzt.</p>'}</div><p class="dim">Tippe auf eine Zeile, um die einzelnen Häuser zu sehen.</p>`;
  }
  const gruppe = k => { stand(); return S.jobs.filter(b => kennung(b) === k && (ort === '' || (b.c || 0) === +ort)); };
  function mehr(k) { const b = gruppe(k).filter(b => S.offen.get(b)).sort((a, b) => leute(a).length / slots(a.l) - leute(b).length / slots(b.l) || !!a.off - !!b.off)[0]; if (b) assign(b, 1); }
  function weniger(k) { const b = gruppe(k).filter(b => leute(b).length).sort((a, b) => !!b.off - !!a.off || leute(b).length / slots(b.l) - leute(a).length / slots(a.l))[0]; if (b) assign(b, -1); }

  /* ---------- Familien ---------- */
  const blaettern = (a, i, n) => n < 2 ? '' : `<div class="bgs">${btn(a, i - 1, '‹ ' + tr('Zurück'), { dis: i < 1 })}<span>${setz('Seite {A} von {B}', { A: i + 1, B: n })}</span>${btn(a, i + 1, tr('Weiter') + ' ›', { dis: i >= n - 1 })}</div>`;
  const kindZeile = c => `<div class="bgh ki">${head(lookOf(c))}<span class="grow">${no(c.n)}<br><small class="dim">${tr(F.STUFE[F.stufe(c)])}, ${tr('erwachsen in ')}${min(c.kid - G.time)}</small>${bar(F.reif(c))}</span>${c.nn ? '' : btn('fmname', c.id, 'Namen aussuchen')}</div>`;
  function familien() {
    if (G.cit.length < 2) return '<p class="dim">Familien gibt es, sobald hier mehr Leute wohnen.</p>'; const P_ = F.paare().sort((p, q) => F.verheiratet(p) - F.verheiratet(q) || (q[0].ps || 0) - (p[0].ps || 0)), R = F.reihe(), h = F.fest(), c = F.preis(), w = F.essWart(), voll = Wander.cap() < 1, einz = G.cit.filter(c => c.kid && !P_.some(p => c.el && c.el.includes(p[0].id))), offen = P_.filter(p => !F.verheiratet(p)).length, je = schmal() ? 8 : 16, n = Math.ceil(P_.length / je); pseite = Math.max(0, Math.min(n - 1, pseite));
    return `${h ? `<div class="card row bgr"><p class="ok grow">Auf dem Dorfplatz wird gerade Hochzeit gefeiert!</p>${btn('fmhin', '', 'Hingehen', { c: 'go' })}</div>` : ''}<p>${P_.length === 1 ? tr('1 Paar') : setz('{N} Paare', { N: P_.length })}, ${S.kind === 1 ? tr('1 Kind') : setz('{N} Kinder', { N: S.kind })}. ${tr('Aus Freunden werden Paare, und ihre Kinder arbeiten später mit.')}</p>${voll && P_.length ? '<p class="no">Für Kinder ist gerade kein Platz. Baue mehr Wohnraum.</p>' : G.hungry ? '<p class="no">Solange alle Hunger haben, kommen keine Kinder.</p>' : ''}
      ${offen ? `<div class="row wrap"><span>Eine Hochzeit kostet:</span>${cost(c)}</div>` : ''}
      ${P_.length ? `<div class="bgg">${P_.slice(pseite * je, pseite * je + je).map(p => { const v = F.verheiratet(p), K = F.kinder(p), o = paar === p[0].id; return `<div class="bga${o ? ' auf' : ''}"><button class="bgn" data-a="bgpaar" data-v="${p[0].id}" aria-expanded="${o}">${head(lookOf(p[0]))}${head(lookOf(p[1]))}<span class="grow"><b translate="no">${esc(p[0].n)}, ${esc(p[1].n)}</b><small class="${v ? 'ok' : ''}">${v ? 'Verheiratet' : 'Möchten heiraten'}${K.length ? ', ' + (K.length === 1 ? tr('1 Kind') : setz('{N} Kinder', { N: K.length })) : ''}</small></span><i class="pf"></i></button>${v ? '' : btn('fmhoch', p[0].id, 'Heiraten', { c: 'go', dis: !F.dran() || !can(c) })}${o ? `<div class="bgi">${K.map(kindZeile).join('')}<div class="row wrap">${btn('fmwunsch', p[0].id, p[0].kw ? 'Kinder: gerade nicht' : 'Kinder: gern', { on: !p[0].kw })}${p.map(c => btn('bgwer', c.id, `<span translate="no">${esc(c.n)}</span>`)).join('')}</div></div>` : ''}</div>`; }).join('')}</div>${blaettern('bgpsei', pseite, n)}` : '<p class="dim">Noch gibt es kein Paar. Feste und gemeinsame Arbeit bringen Leute zusammen.</p>'}
      ${R.length ? `<div class="sec"><h3>Kennenlernen</h3><p>Diese Leute mögen sich. Lade sie zum Essen ein, vielleicht wird mehr daraus.</p>${w ? `<p class="dim">${setz('Nächstes Essen in {N}', { N: min(w) })}</p>` : cost(F.essPreis())}<div class="bgg">${R.map(([a, b, n]) => `<div class="bgz1">${head(lookOf(a))}${head(lookOf(b))}<span class="grow">${no(a.n)} ${tr('und')} ${no(b.n)}${bar(n / 5)}</span>${btn('fmessen', a.id + ':' + b.id, 'Einladen', { c: 'go', dis: !!w || !can(F.essPreis()) })}</div>`).join('')}</div></div>` : ''}
      ${einz.length ? `<div class="sec"><h3>Weitere Kinder</h3><div class="bgg">${einz.slice(0, 12).map(kindZeile).join('')}</div></div>` : ''}`;
  }

  /* ---------- Einwohner ---------- */
  const not = c => Not.an().find(a => a.c === c.id), wund = c => c.vw > G.time, krank = c => wund(c) || !!not(c), haeuser = () => { const m = new Map(); for (const b of G.b) m.set(b.id, b); return m; };
  const FL = { alle: ['Alle', () => true], frei: ['Ohne Arbeit', c => !c.j], kind: ['Kinder', c => !!c.kid], heer: ['Soldaten', c => c.j === Krieg.J], krank: ['Krank oder verletzt', krank] }, SO = { name: 'Name', koennen: 'Können', beruf: 'Beruf', neu: 'Zuletzt gekommen' };
  function liste() {
    const H = haeuser(), t = c => c.j > 0 && H.has(c.j) ? H.get(c.j).t : '', bn = new Map(), beruf_ = c => { const k = c.j + '|' + (c.kid ? c.id : 0) + (c.tr || ''); let s = bn.get(k); if (s === undefined) bn.set(k, s = tr(UI.kit.jobName(c))); return s; }, s = q.trim().toLowerCase(), f = FL[fl] ? FL[fl][1] : FL.alle[1];
    const L = G.cit.filter(c => f(c) && (!beruf || t(c) === beruf) && (!s || c.n.toLowerCase().includes(s) || beruf_(c).toLowerCase().includes(s))), nn = (a, b) => a.n.localeCompare(b.n, undefined, { numeric: true });
    L.sort(sort === 'koennen' ? (a, b) => b.xp - a.xp || nn(a, b) : sort === 'neu' ? (a, b) => b.id - a.id : sort === 'beruf' ? (a, b) => beruf_(a).localeCompare(beruf_(b)) || b.xp - a.xp : nn); return { L, beruf_, H };
  }
  const JE = () => schmal() ? 18 : 36;
  function person(c, H) {
    const pa = c.pa && F.byId(c.pa), K = G.cit.filter(k => k.el && k.el.includes(c.id)), E = (c.el || []).map(F.byId).filter(Boolean), Fr = G.wd.fr.filter(f => f[2] > 1 && f.includes(c.id)).map(f => F.byId(f[0] === c.id ? f[1] : f[0])).filter(x => x && x !== pa).slice(0, 8), b = c.j > 0 && H.get(c.j), sk = skill(c), a = not(c), reihe = (t, L) => L.length ? `<div class="bgw"><span>${t}</span>${L.map(x => btn('bgwer', x.id, `<span translate="no">${esc(x.n)}</span>`)).join('')}</div>` : '';
    let tun = ''; if (!c.kid && (!c.j || c.j > 0)) { const o = [`<option value="0" ${c.j ? '' : 'selected'}>${tr('Ohne Arbeit')}</option>`]; if (b) o.push(`<option value="${b.id}" selected>${esc(tr(buildName(b.t, b.l)))}</option>`); const da = new Set(b ? [kennung(b)] : []); for (const x of S.jobs.filter(x => S.offen.get(x)).sort((x, y) => leute(x).length / slots(x.l) - leute(y).length / slots(y.l))) { if (da.has(kennung(x))) continue; da.add(kennung(x)); o.push(`<option value="${x.id}">${esc(tr(buildName(x.t, x.l)) + (x.p ? ': ' + tr(RES[x.p].n) : ''))}</option>`); } tun = `<label class="bgj">Arbeit<select data-bg="job" data-id="${c.id}">${o.join('')}</select></label>`; }
    const st = c.j === Krieg.J ? c.ab > G.time ? setz('In Ausbildung, noch {N}', { N: min(c.ab - G.time) }) : wund(c) ? '' : c.zg ? tr('Gerade unterwegs') : tr('Einsatzbereit') : '';
    return `<div class="bgi bgv">${a ? `<p class="no">${tr('In Not! Lauf schnell hin.')}</p>` : ''}${wund(c) ? `<p class="no">${setz('Verwundet, noch {N}', { N: min(c.vw - G.time) })}</p>` : ''}${st ? `<p class="dim">${st}</p>` : ''}${c.kid ? `<p>${tr(F.STUFE[F.stufe(c)])}, ${tr('erwachsen in ')}${min(c.kid - G.time)}</p>${bar(F.reif(c))}` : `<p>${setz('Können {N} von 10', { N: sk })}</p>${bar(sk > 9 ? 1 : (c.xp - 6 * sk * sk) / (6 * (2 * sk + 1)))}<p class="dim">${sk > 9 ? 'Besser geht es nicht.' : 'Wer lange im selben Beruf bleibt, wird besser und schafft mehr.'}</p>`}${reihe(tr(c.vh ? 'Verheiratet mit' : 'Lebt mit'), pa ? [pa] : [])}${reihe(tr('Eltern'), E)}${reihe(tr('Kinder'), K)}${reihe(tr('Freunde'), Fr)}${tun}<div class="row wrap">${b ? btn('showb', b.id, 'Zum Arbeitsplatz') : ''}${c.j === Krieg.J ? btn('open2', 'militaer:heer', 'Zum Heer') : c.j < -9 ? btn('open2', 'reich:trupp', 'Zu den Trupps') : c.j === -1 ? btn('open2', 'reich:tor', 'Zum Torteam') : ''}${c.kid && !c.nn ? btn('fmname', c.id, 'Namen aussuchen') : ''}${pa && !c.vh ? btn('bgtab', 'familien', 'Zu den Familien') : ''}</div></div>`;
  }
  function treffer() {
    const { L, beruf_, H } = liste(), je = JE(), n = Math.ceil(L.length / je); seite = Math.max(0, Math.min(n - 1, seite)); if (!G.cit.length) return '<p class="dim">Noch niemand da. Baue ein Zelt.</p>';
    return `<p class="dim" role="status">${L.length === G.cit.length ? setz('{N} Einwohner', { N: L.length }) : setz('{A} von {B} Einwohnern', { A: L.length, B: G.cit.length })}</p>${L.length ? `<div class="bgg eng">${L.slice(seite * je, seite * je + je).map(c => { const o = wahl === c.id, k = krank(c); return `<div class="bga${o ? ' auf' : ''}"><button class="bgn" data-a="bgwahl" data-v="${c.id}" aria-expanded="${o}">${head(lookOf(c))}<span class="grow"><b translate="no">${esc(c.n)}</b><small>${k ? `<span class="no">${not(c) ? tr('In Not') : tr('Verletzt')}</span>, ` : ''}<span translate="no">${esc(beruf_(c))}</span></small></span>${c.kid ? '' : `<span class="kn" title="Können">${ic('star')}<span class="sr">Können</span>${skill(c)}</span>`}</button>${o ? person(c, H) : ''}</div>`; }).join('')}</div>${blaettern('bgsei', seite, n)}` : `<p>Niemand passt dazu.</p>${btn('bgleer', '', 'Alle zeigen')}`}`;
  }
  function einwohner() {
    const H = haeuser(), B = new Map(); for (const c of G.cit) if (c.j > 0 && H.has(c.j)) { const b = H.get(c.j), x = B.get(b.t); if (x) { x.n++; x.l = Math.max(x.l, b.l); } else B.set(b.t, { n: 1, l: b.l }); } if (beruf && !B.has(beruf)) beruf = '';
    const zahl_ = k => G.cit.reduce((n, c) => n + (FL[k][1](c) ? 1 : 0), 0), K = Object.keys(FL).map(k => [k, zahl_(k)]).filter(([k, n]) => k === 'alle' || n || k === fl);
    return `<div class="bgf"><input id="bgq" type="search" autocomplete="off" spellcheck="false" maxlength="30" value="${esc(q)}" placeholder="Name oder Beruf" aria-label="Einwohner suchen"><select data-bg="beruf" aria-label="Beruf"><option value="">${tr('Alle Berufe')}</option>${[...B].map(([t, x]) => [tr(buildName(t, x.l)), t, x.n]).sort((a, b) => a[0].localeCompare(b[0])).map(([s, t, n]) => `<option value="${t}" ${beruf === t ? 'selected' : ''}>${esc(s)} (${n})</option>`).join('')}</select><select data-bg="sort" aria-label="Sortieren">${Object.keys(SO).map(k => `<option value="${k}" ${sort === k ? 'selected' : ''}>${tr('Sortiert:')} ${tr(SO[k])}</option>`).join('')}</select></div>
      ${K.length > 1 ? `<div class="pick bgp">${K.map(([k, n]) => btn('bgfl', k, `${tr(FL[k][0])} ${n}`, { c: k === fl ? 'on' : '', on: k === fl })).join('')}</div>` : ''}<div id="bgl">${treffer()}</div>`;
  }

  /* ---------- Fenster ---------- */
  const SEITE = { lage, arbeit, familien, einwohner }, NAME = [['lage', 'Übersicht'], ['arbeit', 'Arbeit'], ['familien', 'Familien'], ['einwohner', 'Einwohner']];
  VIEWS.leute = a => { tab = SEITE[a] ? a : 'lage'; stand(); const z = { arbeit: S.stellen ? S.frei : 0, familien: F.offen() }; return ['Bürger', `<div class="tabs bgt" role="tablist">${NAME.map(([k, n]) => `<button role="tab" data-a="bgtab" data-v="${k}" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}" class="${k === tab ? 'on' : ''}">${tr(n)}${z[k] ? ` <em>${z[k]}</em>` : ''}</button>`).join('')}</div>${SEITE[tab]()}`]; };
  VIEWS.familien = () => VIEWS.leute('familien');
  const oben = () => { const b = $('.panel .body'); if (b) b.scrollTop = 0; }, los = () => { const e = document.activeElement; if (e && e.id === 'bgq') e.blur(); };
  function geh(k) { los(); if (tab !== k) { tab = k; oben(); } UI.open('leute', k); }
  // Eine bestimmte Person zeigen, auch wenn der Filter sie gerade ausblendet
  function zeig(id) { const c = F.byId(+id); if (!c) return; wahl = c.id; let i = liste().L.indexOf(c); if (i < 0) { q = ''; fl = 'alle'; beruf = ''; i = liste().L.indexOf(c); } seite = Math.floor(i / JE()); geh('einwohner'); const e = root.querySelector(`[data-a=bgwahl][data-v="${c.id}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } }
  const blatt = v => { seite = +v; wahl = 0; const e = $('#bgl'); if (e) Flicken(e, (stand(), treffer())); if (e) e.scrollIntoView({ block: 'start' }); };
  Object.assign(A, {
    bgtab: v => { geh(v); return true; }, bgauf: v => { auf = auf === v ? null : v; }, 'bg+': v => mehr(v), 'bg-': v => weniger(v), bgfrei: () => { frei_ = frei_ ? 0 : 1; }, bgpaar: v => { paar = paar === +v ? 0 : +v; }, bgpsei: v => { pseite = +v; paar = 0; oben(); },
    bgfl: v => { los(); fl = v; seite = 0; }, bgsei: v => { los(); blatt(v); }, bgwahl: v => { los(); wahl = wahl === +v ? 0 : +v; }, bgwer: v => { zeig(v); return true; }, bgleer: () => { q = ''; fl = 'alle'; beruf = ''; UI.redraw(); return true; },
  });
  root.addEventListener('input', e => { if (e.target.id !== 'bgq') return; q = e.target.value; seite = 0; wahl = 0; stand(); Flicken($('#bgl'), treffer()); });
  root.addEventListener('change', e => {
    const t = e.target, k = t.dataset && t.dataset.bg; if (!k) return; if (k === 'ort') { ort = t.value; auf = null; } if (k === 'beruf') { beruf = t.value; seite = 0; } if (k === 'sort') { sort = t.value; seite = 0; }
    if (k === 'job') { const c = F.byId(+t.dataset.id), b = G.b.find(b => b.id === +t.value); if (c && !c.kid && (!c.j || c.j > 0)) { if (!b) c.j = null; else if (c.j !== b.id) { if (workersOf(b).length < slots(b.l)) c.j = b.id; else UI.toast('Alle Arbeitsplätze sind besetzt.'); } } } t.blur(); UI.kit.draw();
  });
  root.addEventListener('keydown', e => {
    if (e.target.id === 'bgq') { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { if (q) { q = ''; e.target.value = ''; seite = 0; stand(); Flicken($('#bgl'), treffer()); } else UI.close(); } return; }
    // Reiter mit den Pfeiltasten wechseln, wie man es von Reitern kennt
    if (e.target.getAttribute && e.target.getAttribute('role') === 'tab' && /^Arrow(Left|Right)$/.test(e.key)) { const L = [...e.target.parentNode.querySelectorAll('[role=tab]')], n = L[(L.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length], w = [n.dataset.a, n.dataset.v]; n.click(); const z = root.querySelector(`[role=tab][data-a="${w[0]}"][data-v="${w[1]}"]`); if (z) z.focus(); e.preventDefault(); }
  });
  { const z = Selbst.von.kette.z; z[0] = ['leute', 'arbeit']; z[2] = ['#sheet [data-a="bg+"]:not([disabled])', '#sheet [data-a=open][data-v=bauen]']; Selbst.von.verteilen.z[0] = ['leute', 'lage']; }
  return { zeig, geh };
})();
window.Buerger = Buerger;
