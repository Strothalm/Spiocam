'use strict';
/* Nachschlagewerk mit Suchfeld, Schritt-fuer-Schritt-Hilfe zu den Missionen und der Hinweis beim Drueberfahren ueber Kosten.
   Alles wird aus den Spieldaten berechnet, damit es nie etwas anderes behauptet als das Spiel. */
const Lexikon = (() => {
  const { $, root, esc, ic, spr, btn, cost, VIEWS, A } = UI.kit; let q = '', offen = null, zurueck = null;
  const falte = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const reicht = s => GEAR.tool.names[Math.max(1, s)], stufeOk = s => G.gear.tool >= s, alt = () => Math.max(0, G.age);

  /* ---------- Wo liegt es? ---------- */
  const merk = new Map();
  function naechst(k, test) {   // naechste Stelle auf der Karte, auf der du bist (oder daheim, wenn du unter der Erde bist): erst rundum schauen, dann bekannte Vorkommen
    const m = M.weit ? M : EARTH, t = performance.now(), c = merk.get(k); if (c && t - c.t < 2500 && c.g === G.seed && c.m === m) return c.o; const ich = M === m ? P : { x: m.sx, y: m.sy }; let o = null, bd = 1e12;
    if (test) { for (const f of m.f) if (test(f)) { const d = (f.x - ich.x) ** 2 + (f.y - ich.y) ** 2; if (d < bd) { bd = d; o = { x: f.x, y: f.y + 12, f }; } } }
    else {
      const px = ich.x >> 4, py = ich.y >> 4, W = m.w, schau = (x, y) => { if (x < 1 || y < 1 || x > W - 2 || y > m.h - 2) return; const i = y * W + x, n = oB(m, i); if (!n || n.res !== k || n.k === 'block' || n.dead > now() || OM === m && (occ.has(i) || pathTiles.has(i))) return; const X = x * 16 + 8, Y = y * 16 + 8, d = (X - ich.x) ** 2 + (Y - ich.y) ** 2; if (d < bd) { bd = d; o = { x: X, y: Y }; } };
      for (let r = 1; r < 64 && (!o || r * 16 < Math.sqrt(bd)); r++) for (let a = -r; a <= r; a++) { schau(px + a, py - r); schau(px + a, py + r); if (Math.abs(a) < r) { schau(px - r, py + a); schau(px + r, py + a); } }
      if (!o) for (const v of m.vork || []) if (v.r === k) { const d = (v.x - ich.x) ** 2 + (v.y - ich.y) ** 2; if (d < bd) { bd = d; o = { x: v.x, y: v.y }; } }
    }
    if (o) { o.d = Math.round(Math.sqrt(bd) / 16); const w = Math.atan2(o.y - ich.y, o.x - ich.x); o.r = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][(Math.round(w / .7854) + 8) % 8]; } merk.set(k, { t, o, g: G.seed, m }); return o;
  }
  const hoehle = () => naechst('#hoehle', f => f.t === 'cave'), ort = o => o ? `Von dir aus ${o.d} Schritte nach ${o.r}.` : '';
  const flaechig = r => Object.keys(NODES).filter(k => NODES[k].res === r && !NODES[k].wall && !['mstein', 'titan', 'iridium', 'eis', 'kristall', 'he3', 'deut', 'platin', 'exo'].includes(k)), ebene = r => DEPTH.findIndex(d => d && d.ores[r] > 1);
  const betriebe = r => Object.keys(BUILD).filter(t => (BUILD[t].pick || []).includes(r) && !RECIPES[r]);
  const proMin = r => G.b.reduce((s, b) => s + (isProd(b.t) && b.p === r && !b.off && !b.idle && workersOf(b).length ? perMin(b) : 0), 0);

  function woher(r) {   // Liste aus [Text, Knopf]
    const o = []; const z = (t, b = '') => o.push([t, b]);
    if (RECIPES[r]) { const t = REFINER[r]; z(`Herstellen in: ${buildName(t, 1)}`, cost(RECIPES[r])); z('Dort kannst du es selbst herstellen oder Bürger dafür arbeiten lassen.', best(t) ? btn('showb', G.b.filter(b => b.t === t).sort((a, b) => b.l - a.l)[0].id, 'Hingehen') : btn('lx', 'b:' + t, buildName(t, 1))); }
    if (r === 'nahrung') z('Beeren pflücken und Tiere jagen'); if (r === 'fell') z('Tiere jagen: Hasen, Hirsche, Wölfe und Eber'); if (r === 'feuerstein') z('Kommt beim Abbauen von Felsbrocken mit heraus', gehe('stein')); if (r === 'wissen') z('Bürger forschen lassen, Runensteine abbauen, Truhen öffnen und Bitten erfüllen'); if (r === 'relikt') z('Truhen und Funde auf fremden Welten');
    for (const k of flaechig(r)) { const n = NODES[k], p = naechst(r); z(`${n.n} abbauen. Dafür reicht: ${reicht(n.tier)}`); if (p) z(ort(p), gehe(r)); }
    const e = ebene(r); if (e > 0) { const p = hoehle(); z(`In Höhlen, Ebene ${e}. Dafür reicht: ${reicht(DEPTH[e].tier)}`, p ? btn('lxgeh', '#hoehle', 'Zur nächsten Höhle') : ''); }
    for (const t of betriebe(r)) z(t === 'mine' ? 'Laufend aus einer Grube, sobald du es einmal selbst gefunden hast' : `Laufend aus: ${buildName(t, Math.max(1, best(t)))}`, btn('lx', 'b:' + t, 'Mehr dazu'));
    for (const d in DEST) if (DEST[d].res.includes(r)) z(`Auf einem fremden Himmelskörper: ${DEST[d].n}`); for (const id of Gate.known()) if (Gate.W(id).seen && weltOf(id).res.includes(r)) z(`Auf einer Welt hinter dem Sternentor: ${weltOf(id).n}`);
    if (r !== 'wissen' && r !== 'relikt') z(best('markt') ? 'Auf dem Markt gegen anderes tauschen' : 'Später auf dem Markt gegen anderes tauschen (ab der Antike)', best('markt') ? btn('showb', G.b.find(b => b.t === 'markt').id, 'Zum Markt') : ''); return o;
  }
  const gehe = r => naechst(r) ? btn('lxgeh', r, 'Hinlaufen', { c: 'go' }) : '';

  /* ---------- Wofuer braucht man es? ---------- */
  let nutz = null; function wofuer(r) {
    if (!nutz) {
      nutz = {}; const u = r => nutz[r] || (nutz[r] = { rez: [], bau: {}, werk: [], zweig: [], jahr: [] });
      for (const k in RECIPES) for (const x in RECIPES[k]) u(x).rez.push(k); for (const t in BUILD) if (BUILD[t].w || BUILD[t].w === undefined) for (let l = 1; l <= maxLevel(t, 11); l++) for (const x in levelCost(t, l)) if (u(x).bau[t] == null) u(x).bau[t] = l;
      for (const g in GEAR) for (let i = 1; i <= 12; i++) for (const x in gearCost(g, i)) u(x).werk.push([g, i]); for (const l in LINES) for (let s = Math.max(0, LINES[l].start - 1); s < 11; s++) for (const x in lineCost(l, s)) if (x !== 'wissen') u(x).zweig.push([l, s + 1]);
      Season.INFO.forEach((I, i) => (I.need || []).forEach(n => n.r.forEach(x => u(x).jahr.push([i, n.n]))));
    }
    const u = nutz[r], o = [], bald = e => e <= alt() + 1.99; if (r === 'nahrung') o.push(['Alltag', ['Deine Bürger essen davon. Ohne Nahrung arbeiten sie nur halb so schnell.']]); if (r === 'wissen') o.push(['Forschung', ['Für jeden Schritt in der Technik und für jede Erfindung.']]); if (!u) return o;
    const pack = L => L.length > 9 ? L.slice(0, 9).concat(['und mehr']) : L; if (u.rez.length) o.push(['Zum Herstellen von', u.rez.map(k => RES[k].n)]);
    { const L = Object.entries(u.bau).filter(([t, l]) => bald(lvEra(BUILD[t].u, l)) && !verborgen('b', t)).map(([t, l]) => l > 1 ? `${buildName(t, l)} (ab Stufe ${l})` : buildName(t, 1)); if (L.length) o.push(['Zum Bauen und Ausbauen', pack(L)]); }
    { const L = u.werk.filter(([, i]) => bald(i - 1)).map(([g, i]) => GEAR[g].names[i]); if (L.length) o.push(['Für die Ausrüstung', pack(L)]); } { const L = u.zweig.filter(([, s]) => bald(s)).map(([l, s]) => `${LINES[l].n}: ${LINES[l].st[s]}`); if (L.length) o.push(['Für die Technik', pack(L)]); }
    if (u.jahr.length) o.push(['Für die Jahreszeiten', u.jahr.map(([i, n]) => `${Season.INFO[i].n}: ${n}`)]); return o;
  }

  // Ein Satz fuer die Fundszene
  const kurz = r => wofuer(r).slice(0, 2).map(([t, L]) => t === 'Alltag' || t === 'Forschung' ? tr(L[0]) : tr(t) + ': ' + L.slice(0, 3).map(x => tr(x)).join(', ')).join('. ');

  /* ---------- Eintraege ---------- */
  const verborgen = (a, id) => a === 'b' ? id === 'bunker' && !(G.gt.ring > 0) && !best('bunker') : a === 'm' ? !G.seen[id] && RES[id].e > alt() + 2 && !(RES[id].e <= 11 && RES[id].e >= 0) || /^(relikt|sonnenerz)$/.test(id) && !G.seen[id] : false;
  const TIERE = [
    ['hase', 'Hase', 'Läuft auf Wiesen und im Wald herum und flieht vor dir.', 'Gibt Nahrung und Fell.', 0], ['hirsch', 'Hirsch', 'Lebt im Wald und flieht vor dir.', 'Gibt viel Nahrung und viel Fell.', 0], ['wolf', 'Wolf', 'Lebt im Schnee im Norden und greift an.', 'Gibt Nahrung und Fell.', 0], ['eber', 'Eber', 'Streift durch Wiesen und Wälder, sobald du eine Waffe hast.', 'Gibt Nahrung und Fell.', 0],
    ['maus', 'Fledermaus', 'Lebt in den oberen Ebenen der Höhlen.', 'Gibt das Erz der Höhle und manchmal Wissen.', 0], ['schleim', 'Schleim', 'Lebt in Höhlen und ist langsam. Schlag zu und geh einen Schritt zurück.', 'Gibt das Erz der Höhle und manchmal Wissen.', 0], ['golem', 'Steingolem', 'Lebt tief unten in Höhlen. Er schlägt hart zu, ist aber sehr langsam.', 'Gibt das Erz der Höhle und manchmal Wissen.', 2],
    ['raeuber', 'Räuber', 'Sitzen in Lagern auf der Karte und überfallen manchmal deine Städte. Wachtürme helfen.', 'Gibt Fell. Ein leeres Lager gibt große Beute und Rückhalt in der nächsten fremden Stadt.', 2], ['soldat', 'Stadtwache', 'Beschützt die fremden Königreiche. Sie kämpft nur, wenn du den Thron herausforderst.', 'Je mehr Rückhalt du beim Volk hast, desto weniger Wachen stehen bereit.', 2],
  ];
  const HAUT = { r: 'Gibt Fell, Metall oder Wissen.', w: 'Gibt Nahrung und Fell.', t: 'Gibt Wissen.' };
  if (window.Arten) for (const k in Arten.I) TIERE.push([k, Arten.I[k][0].n, Arten.I[k][2], /^(baer|eisbaer|saebel|echse|skorpion|schlange)$/.test(k) ? HAUT.w : Arten.istRaub(k) ? HAUT.r : HAUT.t, Arten.I[k][1]]);
  const WORTE = { nahrung: 'essen beeren fleisch hunger futter brot', holz: 'baum baeume wald', stein: 'fels felsen brocken', fasern: 'schilf pflanzen gras', fell: 'tiere jagd leder haut', wissen: 'forschung forschen runen buch', kupfer: 'metall erz bronze', zinn: 'metall erz bronze', eisen: 'metall erz stahl', gold: 'geld metall muenzen', silber: 'geld metall', lehm: 'ton ziegel', sand: 'glas strand wueste', oel: 'benzin treibstoff erdoel', silizium: 'quarz chips', kohle: 'brennstoff', bronze: 'metall legierung', b_haus: 'wohnung wohnen platz buerger zelt', b_markt: 'handel tauschen geld verkaufen kaufen', b_wache: 'verteidigung turm schutz', b_mine: 'grube bergwerk erz', b_schmelze: 'ofen schmied', b_werkstatt: 'werkzeug spitzhacke waffe bauen', g_tool: 'spitzhacke hacke axt pickel werkzeug', g_weapon: 'schwert waffe kampf kaempfen', g_armor: 'schutz panzer ruestung' };
  // Fuehrt zur richtigen Stelle: Fenster auf, und der passende Knopf leuchtet
  const wo = (n, w) => Tutor.zeig(n, w);
  const zielVon = id => { const a = id[0], v = id.slice(2); if (a === 'x') { const b = Begriffe.L.find(b => b[0] === v); if (!b || !b[6]) return null; if (b[6][2] === 'heer' && !best('kaserne') && b[6][1] === 'militaer') return zielVon('b:kaserne'); const s = b[6][3], t = s && (s.match(/data-a=build\]\[data-v=(\w+)/) || [])[1]; if (t) return zielVon('b:' + t); const L = s && s !== '#sheet .panel' ? [s] : []; if (b[6][2]) L.push(`#sheet .tabs [data-v=${b[6][2]}]`); return { v: [b[6][1], b[6][2] || null], sel: L, t: b[4] }; }
    if (a === 'b' && v === 'zentrum') return null; if (a === 'b') { const f = frei(v); return f ? { v: ['fort'], sel: [`#sheet [data-k=l-${BUILD[v].line}]`], t: tr('Diesen Zweig musst du weiterentwickeln: ') + tr(LINES[BUILD[v].line].n) } : { v: ['bauen'], sel: [`#sheet [data-k=b-${v}]`], t: tr(BUILD[v].d) }; }
    if (a === 'l') return { v: ['fort'], sel: [`#sheet [data-k=l-${v}]`], t: tr(LINES[v].d) }; if (a === 't') return { v: ['fort', 'e' + TECHS.find(t => t.id === v).e], sel: [`#sheet [data-a=tech][data-v=${v}]`], t: tr(TECHS.find(t => t.id === v).d) };
    if (a === 'g') return best('werkstatt') ? { at: () => { const b = G.b.find(b => b.t === 'werkstatt'); return b ? { x: (b.x + 1.5) * 16, y: (b.y + 1) * 16 } : null; }, sel: [`#sheet [data-a=gear][data-v=${v}]`], t: tr('Geh in die Werkstatt. Dort stellst du es her.') } : { v: ['bauen'], sel: ['#sheet [data-a=build][data-v=werkstatt]'], t: tr('Zuerst brauchst du eine Werkstatt.') }; return null; };
  function eintraege() {
    const L = [], z = (id, art, n, i, key, ab, fn) => L.push({ id, art, n, i, k: falte([key, tr(n)].join(' ')), nf: [falte(n), falte(tr(n))], ab, fn });
    for (const r in RES) if (!verborgen('m', r)) z('m:' + r, RECIPES[r] ? 'Hergestelltes Material' : 'Rohstoff', RES[r].n, ic(r), WORTE[r] || '', G.seen[r] ? 0 : RES[r].e, () => stoff(r));
    for (const [id, n, ab, key, t, nicht, w] of Begriffe.L) if (ab <= alt() + 1) z('x:' + id, 'Begriff', n, ic('scroll'), key, ab, () => `<p>${t}</p>${nicht ? `<p class="anders"><b>Nicht verwechseln:</b> <span>${nicht}</span></p>` : ''}${w ? btn('lxwo', 'x:' + id, w[0], { c: 'go' }) : ''}`);
    for (const t in BUILD) if (!verborgen('b', t)) z('b:' + t, 'Gebäude', buildName(t, Math.max(1, best(t))), ic('build'), BUILD[t].names.concat(BUILD[t].names.map(tr)).join(' ') + ' ' + (WORTE['b_' + t] || ''), abZeit(t), () => haus(t));
    for (const g in GEAR) z('g:' + g, 'Ausrüstung', GEAR[g].n, ic('pick'), GEAR[g].names.slice(1).concat(GEAR[g].names.map(tr)).join(' ') + ' ' + WORTE['g_' + g], 0, () => geraet(g));
    for (const l in LINES) z('l:' + l, 'Technik', LINES[l].n, ic(LINES[l].i), LINES[l].st.filter(Boolean).join(' '), LINES[l].start, () => zweig(l));
    for (const t of TECHS) z('t:' + t.id, 'Erfindung', t.n, ic('wissen'), t.d, t.e, () => `<p>${t.d}</p>${G.tech[t.id] ? '<p class="ok">Schon erforscht</p>' : `${btn('lxwo', 't:' + t.id, 'Zeig mir, wo', { c: 'go' })}<p>Zeitalter: ${ERAS[t.e].n}</p>${cost(techCost(t))}${btn('open', 'fort', 'Technik öffnen')}`}`);
    for (const [k, n, wo, gibt, ab] of TIERE) z('w:' + k, 'Tiere und Gegner', n, ic('fell'), '', ab, () => `<p>${wo}</p><p>${gibt}</p>`);
    z('o:hoehle', 'Ort', 'Höhle', ic('door'), 'erz truhe leiter tief ebene', 0, () => `<p>Hier geht es unter die Erde. Je tiefer du kommst, desto wertvoller wird das Erz.</p>${DEPTH.map((d, i) => d ? `<p class="${stufeOk(d.tier) ? 'ok' : 'dim'}">Ebene ${i}, ${d.n}: ${Object.keys(d.ores).map(r => RES[r].n).join(', ')}. Dafür reicht: ${reicht(d.tier)}</p>` : '').join('')}<p>${ort(hoehle())}</p>${btn('lxgeh', '#hoehle', 'Zur nächsten Höhle', { c: 'go' })}`);
    z('o:truhe', 'Ort', 'Truhe', ic('star'), 'schatz kiste', 0, () => '<p>Truhen stehen auf der Karte, in Höhlen und auf fremden Welten. Darin sind Wissen und Material. Jede Truhe gibt es nur einmal.</p>');
    z('o:rune', 'Ort', 'Runenstein', ic('wissen'), 'blau leuchtet stein wissen', 0, () => `<p>Leuchtet blau. Bau ihn ab wie einen Stein, dann bekommst du Wissen.</p><p>${ort(naechst('wissen'))}</p>${gehe('wissen')}`);
    if (unruhig()) z('o:lager', 'Ort', 'Räuberlager', ic('fell'), 'raeuber feind', 1, () => `<p>Hier sitzen Räuber. Besiege alle, dann gehört ihre Beute dir und eine fremde Stadt in der Nähe schätzt dich mehr.</p><p>${ort(naechst('#lager', f => f.t === 'camp'))}</p>${btn('lxgeh', '#lager', 'Hinlaufen', { c: 'go' })}`);
    for (const i of Koenig.alle()) if (unruhig() && (Koenig.info(i).fern || Koenig.gesehen(i))) { const I = Koenig.info(i), k = Koenig.hol(i); z('k:' + i, 'Fremdes Königreich', I.n, ic('home'), 'koenig koenigin stadt thron krone stuerzen erobern buerger ' + I.w, 1, () => k.st > 1 ? '<p class="ok">Diese Stadt gehört jetzt zu dir.</p>' : `<p>Hier herrscht: ${I.w}</p><p>${I.d}</p><p>Rückhalt: ${Math.floor(k.r)} von 100</p><p>Gewinne das Volk mit Geschenken oder fordere den Thron heraus. Danach gehören dir die Stadt und ihre Bürger.</p>${btn('kgo', i, 'Hinlaufen', { c: 'go' })}`); }
    if (window.Tutor) for (const x of Tutor.L) if (x.a <= G.age && !x.still) z('h:' + x.id, 'So geht das', x.n, ic('scroll'), x.h.join(' '), 0, () => x.h.map(p => `<p>${p}</p>`).join('') + (x.s ? btn('zeig', x.id, 'Zeig es mir', { c: 'go' }) : ''));
    for (const r in RACES) if (G.gt.met[r]) z('v:' + r, 'Volk', RACES[r].n, ic('people'), 'volk ' + RACES[r].lead, 0, () => `<p>${RACES[r].d}</p><p>Mag als Geschenk: ${RACES[r].want.map(x => RES[x].n).join(', ')}</p><p>Freundschaft ab 50: ${tr(RACES[r].ta)}</p>${Sprache.lexikon(r)}`);
    if (best('bunker')) for (const r in ROOMS) z('r:' + r, 'Raum im Bunker', ROOMS[r].n, ic('door'), '', 0, () => `<p>${ROOMS[r].d}</p>`); if (Object.keys(G.gt.ships).length || Gate.room('werft')) for (const s in SHIPS) if (!SHIPS[s].ally || G.gt.ships[s]) z('s:' + s, 'Schiff', SHIPS[s].n, ic('rocket'), '', 0, () => `<p>${SHIPS[s].d}</p>`);
    for (const id of Gate.known()) if (Gate.W(id).seen) z('e:' + id, 'Fremde Welt', weltOf(id).n, ic('star'), 'welt tor', 0, () => `<p>${weltOf(id).d}</p><p>Dort gibt es: ${weltOf(id).res.map(r => RES[r].n).join(', ')}</p>`); return L;
  }
  const liste = L => L.map(([t, b]) => `<div class="lz"><span>${t}</span>${b || ''}</div>`).join('');
  function stoff(r) {
    const p = proMin(r); return `<p>Du hast ${fmt(have(r))}${p > 0 ? `. Deine Betriebe liefern ${UI.kit.fmtRate(p)} pro Minute` : ''}.</p><h4>Woher bekomme ich das?</h4>${liste(woher(r))}${UI.kit.herkunft(r)}<h4>Wofür brauche ich das?</h4>${wofuer(r).map(([t, l]) => `<div class="lz"><span><b>${t}</b><br>${l.map(x => `<span>${x}</span>`).join('<span>, </span>')}</span></div>`).join('') || '<p class="dim">Gerade für nichts. Später wird es wichtig.</p>'}`;
  }
  function frei(t) { const B = BUILD[t]; return zeitDa(t) ? '' : Math.max(0, G.age) < abZeit(t) ? `Zeitalter ${ERAS[abZeit(t)].n}` : `Zweig ${LINES[B.line].n}, Stufe ${LINES[B.line].st[B.u]}`; }
  function haus(t) {
    const B = BUILD[t], f = frei(t), n = G.b.filter(b => b.t === t).length, w = best(t) || 1; return `<div class="row">${spr(t, w, 0, n ? 0 : zeitMax())}<p class="grow">${B.d}</p></div>${Begriffe.ANDERS[t] ? `<p class="anders"><b>Nicht verwechseln:</b> <span>${Begriffe.ANDERS[t]}</span></p>` : ''}${f ? `<p class="no">Freischalten: ${f}</p>${btn('lxwo', 'b:' + t, 'Zeig mir, wo', { c: 'go' })}` : `<p>Davon hast du ${n}.</p>`}
      ${t !== 'zentrum' && !n ? `<h4>Das kostet es</h4>${cost(disc(levelCost(t, 1)))}` : ''}${!f && t !== 'zentrum' ? btn('lxwo', 'b:' + t, 'Im Bau-Menü zeigen', { c: 'go' }) : ''}${B.pick ? `<h4>Das kommt heraus</h4><div class="cost">${B.pick.filter(r => !verborgen('m', r)).map(r => `<span data-a="lx" data-v="m:${r}">${ic(r)}${RES[r].n}</span>`).join('')}</div>` : ''}${B.names.length > 1 ? `<h4>So wächst es</h4><p>${[...new Set(B.names)].slice(0, Math.max(3, buildStyle(t, w) - B.u + 3)).map(x => `<span>${x}</span>`).join('<span>, </span>')}</p>` : ''}`;
  }
  function geraet(g) {
    const s = G.gear[g], n = s + 1; return `<p>${GEAR[g].d}</p><p>Du hast: ${GEAR[g].names[s]}</p>${n <= 12 ? `<h4>Als Nächstes: ${GEAR[g].names[n]}</h4>${cost(disc(gearCost(g, n)))}${wegHtml({ gear: g, l: n })}${btn('lxwo', 'g:' + g, 'Zeig mir, wo', { c: 'go' })}` : '<p class="ok">Besser geht es nicht.</p>'}<h4>Alle Stufen</h4><p>${GEAR[g].names.slice(1, Math.min(13, s + 4)).map((x, i) => `<span class="${i < s ? 'ok' : ''}">${x}</span>`).join('<span>, </span>')}</p>`;
  }
  function zweig(l) { const s = G.line[l], I = LINES[l]; return `<p>${I.d}</p>${s >= 0 ? `<p>Du bist bei: ${I.st[s]}</p>` : ''}${s < 11 ? `<h4>Als Nächstes: ${I.st[s < 0 ? I.start : s + 1]}</h4>${wegHtml({ line: l, l: s < 0 ? I.start : s + 1 })}` : ''}${btn('lxwo', 'l:' + l, 'Zeig mir, wo', { c: 'go' })}`; }

  /* ---------- Suche ---------- */
  function fern(a, b, m) { if (Math.abs(a.length - b.length) > m) return 9; let v = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = n; } return v[b.length]; }
  function punkte(e, w) {
    let p = 0; for (const n of e.nf) { if (n === w) p = Math.max(p, 100); else if (n.startsWith(w)) p = Math.max(p, 82); else if (n.includes(' ' + w)) p = Math.max(p, 70); else if (w.length > 2 && n.includes(w)) p = Math.max(p, 60); else if (w.length > 5 && n.length > 3 && w.includes(n)) p = Math.max(p, 38); }
    const k = e.k.split(/[^a-z0-9]+/); if (p < 48 && k.some(x => x === w)) p = 48; else if (p < 36 && w.length > 2 && k.some(x => x.startsWith(w))) p = 36; else if (p < 22 && w.length > 3 && e.k.includes(w)) p = 22;
    if (p < 45 && w.length > 3) { const m = w.length > 5 ? 2 : 1; if (e.nf.some(n => n.split(/[ -]/).concat(n).some(x => x.length > 2 && fern(x, w, m) <= m || x.length > w.length && fern(x.slice(0, w.length), w, 1) <= 1))) p = Math.max(p, 45); else if (p < 30 && k.some(x => x.length > 3 && fern(x, w, m) <= m)) p = 30; } return p;
  }
  const FUELL = new Set('wie wo woher wofuer was ist ein eine einen der die das ich man bekomme bekommt bekommen finde findet krieg kriege kriegt mache macht mach fuer zu im in und how what where the is a to do i get find for'.split(' '));
  const VORN = { tor: 'x:ferntorb', sternentor: 'x:ferntorb', gate: 'x:ferntorb', bunker: 'x:bunkerb', haus: 'b:haus', wohnhaus: 'b:haus', spitzhacke: 'g:tool', hacke: 'g:tool', axt: 'g:tool', werkzeug: 'g:tool', waffe: 'g:weapon', schwert: 'g:weapon', ruestung: 'g:armor', schmied: 'b:schmelze', mine: 'b:mine', bergwerk: 'b:mine', lehmhuette: 'x:wohnhaus', lehmgrube: 'x:lehmgrube', lehmproduktion: 'x:lehmgrube', bronzespitzhacke: 'x:spitzhacke', bronzehacke: 'x:spitzhacke', bronzeaxt: 'x:spitzhacke', fisch: 'x:angel', angeln: 'x:angel', hunger: 'x:nahrung2', koenig: 'x:koenigreich', soldaten: 'x:soldat2', flipper: 'x:automat', house: 'b:haus', pickaxe: 'g:tool', weapon: 'g:weapon', king: 'x:koenigreich' };
  function suche(s) {
    let W = falte(s).split(/[^a-z0-9]+/).filter(Boolean); const w2 = W.filter(w => !FUELL.has(w)); if (w2.length) W = w2; if (!W.length) return []; const ganz = W.join(' ');
    return eintraege().map(e => { const a = W.map(w => punkte(e, w)); let p = Math.min(...a) ? a.reduce((x, y) => x + y, 0) / a.length : a.length > 1 ? Math.max(...a) * .4 : 0; if (e.nf.includes(ganz)) p += 30; return [p + (VORN[ganz] === e.id ? 60 : 0) + (/^m:/.test(e.id) ? 4 : /^h:/.test(e.id) ? -3 : 0) - Math.max(0, e.ab - alt() - 1) * .8, p, e]; }).filter(x => x[1] > 15).sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[2]);
  }
  const kopf = e => `<div class="row">${e.i}<div class="grow"><h3>${e.n}</h3><span class="dim">${e.art}</span></div>`, spaet = e => e.ab > alt() + 1 ? `<p class="dim">Kommt später: ${ERAS[Math.min(11, Math.floor(e.ab))].n}</p>` : '';
  const karte = (e, auf) => auf ? `<div class="card lxauf">${kopf(e)}</div>${spaet(e)}${e.fn()}</div>` : `<div class="card">${kopf(e)}${btn('lx', e.id, 'Lesen')}</div>${spaet(e)}</div>`;
  function treffer() {
    if (offen) { const e = eintraege().find(e => e.id === offen); if (e) return karte(e, 1); } if (!q.trim()) {
      const f = [['Rohstoffe', r => !RECIPES[r]], ['Hergestelltes Material', r => RECIPES[r]]], knopf = r => `<button class="lxk" data-a="lx" data-v="m:${r}">${ic(r)}<span>${RES[r].n}</span></button>`;
      return f.map(([n, t]) => `<h3>${n}</h3><div class="lxg">${Object.keys(RES).filter(r => t(r) && !verborgen('m', r) && (G.seen[r] || RES[r].e <= G.age + 1)).map(knopf).join('')}</div>`).join('') + `<h3>Gebäude</h3><div class="lxg">${Object.keys(BUILD).filter(t => (abZeit(t) <= Math.max(0, G.age) + 1 || best(t)) && !verborgen('b', t)).map(t => `<button class="lxk" data-a="lx" data-v="b:${t}">${ic('build')}<span>${buildName(t, Math.max(1, best(t)))}</span></button>`).join('')}</div>${`<h3>Begriffe</h3><div class="lxg">${Begriffe.L.filter(b => b[2] <= alt() + 1).map(b => `<button class="lxk" data-a="lx" data-v="x:${b[0]}">${ic('scroll')}<span>${b[1]}</span></button>`).join('')}</div>`}<h3>Außerdem</h3><div class="lxg">${['g:tool', 'g:weapon', 'g:armor', 'o:hoehle', 'o:rune'].concat(unruhig() ? ['o:lager'].concat(Koenig.alle().filter(i => Koenig.info(i).fern).map(i => 'k:' + i)) : []).map(id => { const e = eintraege().find(e => e.id === id); return e ? `<button class="lxk" data-a="lx" data-v="${id}">${e.i}<span>${e.n}</span></button>` : ''; }).join('')}</div>`;
    }
    const L = suche(q); return L.length ? L.map((e, i) => karte(e, !i)).join('') : '<p>Dazu habe ich nichts gefunden. Versuch ein anderes Wort, zum Beispiel „Kupfer“, „Haus“ oder „König“.</p>';
  }
  VIEWS.lex = a => {
    if (a) { offen = a; }
    return ['Nachschlagen', `<div class="lxs"><input id="lxq" type="search" autocomplete="off" spellcheck="false" maxlength="40" value="${esc(q)}" placeholder="Was suchst du? Zum Beispiel: Kupfer" aria-label="Suchen">${offen || q ? btn('lxalle', '', 'Alles zeigen') : ''}${zurueck ? btn('lxzur', '', 'Zurück') : ''}</div><div id="lxl">${treffer()}</div>`];
  };
  const neu = () => { const l = $('#lxl'); if (l) Flicken(l, treffer()); };
  root.addEventListener('input', e => { if (e.target.id !== 'lxq') return; q = e.target.value; offen = null; neu(); const b = $('.panel .body'); if (b) b.scrollTop = 0; });
  root.addEventListener('keydown', e => { if (e.target.id !== 'lxq') return; if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { if (q) { q = ''; e.target.value = ''; neu(); } else UI.close(); } });
  function zeige(id) { const v = UI.view(); if (v && v !== 'lex') zurueck = [v, UI.kit.arg()]; offen = id; if (v === 'lex') { const i = $('#lxq'); if (i) i.blur(); UI.redraw(); const b = $('.panel .body'); if (b) b.scrollTop = 0; return; } if (!v) zurueck = null; UI.open('lex'); }
  function oeffne() { offen = null; q = ''; const v = UI.view(); zurueck = v && v !== 'lex' ? [v, UI.kit.arg()] : null; UI.open('lex'); const i = $('#lxq'); if (i && !matchMedia('(pointer: coarse)').matches) i.focus(); }
  Object.assign(A, {
    lx: v => { zeige(v); return true; }, lexikon: () => { oeffne(); return true; }, where: v => { zeige('m:' + v); return true; }, lxalle: () => { offen = null; q = ''; UI.redraw(); return true; }, lxzur: () => { const z = zurueck; zurueck = null; if (z) UI.open(...z); else UI.close(); return true; },
    lxwo: v => { const e = eintraege().find(e => e.id === v), w = zielVon(v); if (w) wo(e ? e.n : '', w); return true; },
    lxgeh: v => { const o = v === '#hoehle' ? hoehle() : v === '#lager' ? naechst('#lager', f => f.t === 'camp') : naechst(v); if (o) Karte.geh(o); return true; },
  });

  /* ---------- Schritt fuer Schritt zum Ziel ---------- */
  // Woher kommt ein Rohstoff, von dem noch f fehlen? [Satz, Knopf]
  function quelle(r, f) {
    const w = p => `${tr('Es fehlen noch')} ${fmt(f)} ${tr(RES[r].n)}. ${tr(p)}`, e = ebene(r), k = flaechig(r)[0], G_ = G.b.find(b => b.p === r && workersOf(b).length), extra = G_ ? ' ' + tr('Deine Leute liefern es auch gerade.') : '';
    if (r === 'wissen') return [w(best('wissen') ? 'Lass Bürger forschen oder bau blaue Runensteine ab.' : 'Bau blaue Runensteine ab oder baue einen Schamanen, der forscht.'), gehe('wissen')];
    if (r === 'fell') return [w('Jage Tiere, zum Beispiel Hasen und Hirsche.') + extra, '']; if (r === 'feuerstein') return [w('Er kommt beim Abbauen von Felsbrocken mit heraus.') + extra, gehe('stein')]; if (r === 'nahrung') return [w('Pflück Beeren, jage Tiere oder geh angeln.') + extra, gehe('nahrung')];
    if (k) return [w('Hier baust du es ab: ') + tr(NODES[k].n) + '.' + extra, gehe(r)]; if (e > 0) return [w('Du findest es in Höhlen als Ader in der Wand, Ebene ') + e + '.' + extra, btn('lxgeh', '#hoehle', 'Zur nächsten Höhle', { c: 'go' })];
    const d = Object.keys(DEST).find(d => DEST[d].res.includes(r)); return [d ? w('Das gibt es hier: ') + tr(DEST[d].n) : w('Schau nach, woher es kommt.'), btn('lx', 'm:' + r, 'Mehr dazu')];
  }
  const tierVon = r => { const k = flaechig(r)[0], e = ebene(r); return RECIPES[r] ? 0 : k ? NODES[k].tier : e > 0 ? DEPTH[e].tier : 0; };
  /* Liefert Schritte in der Reihenfolge, in der man sie machen muss: { t Text, h Hinweis, c Kosten, b Knopf, q Quellen }.
     V ist der gedachte Vorrat: Was ein frueherer Schritt verbraucht, fehlt dem spaeteren. */
  function weg(need) {
    const S = [], V = new Map(), da = new Set(), vor = r => V.has(r) ? V.get(r) : D.free ? 1e12 : Math.floor(have(r)), auf = v => btn('open', v, { bauen: 'Bauen', fort: 'Technik öffnen', leute: 'Bürger öffnen' }[v], { c: 'go' });
    const z = (t, o = {}) => S.push({ t, ...o });
    function kosten(c, tief) {   // Fehlendes zuerst herstellen
      for (const r in c) {
        const n = Math.ceil(c[r]), v = vor(r); V.set(r, Math.max(0, v - n)); const f = n - v; if (f <= 0) continue;
        const T = tierVon(r); if (T > G.gear.tool && tief < 4) werkzeug('tool', T, tief + 1);
        if (!RECIPES[r] || tief > 4) continue; const t = REFINER[r]; bauen(t, tief + 1); const k = {}; for (const x in RECIPES[r]) k[x] = RECIPES[r][x] * f; kosten(k, tief + 1);
        const B = G.b.filter(b => b.t === t && !rohbau(b)).sort((a, b) => b.l - a.l)[0]; const L = S[S.length - 1]; if (L && L.r === r) { L.f += f; for (const x in k) L.c[x] += k[x]; L.t = `${tr('Stelle her:')} ${fmt(L.f)} ${tr(RES[r].n)}`; } else z(`${tr('Stelle her:')} ${fmt(f)} ${tr(RES[r].n)}`, { r, f,  h: `${tr('Das geht hier:')} ${tr(B ? buildName(t, B.l, B.ae) : neuName(t))}`, c: k, b: B ? btn('showb', B.id, 'Hingehen', { c: 'go' }) : '' });
      }
    }
    // Ist ein Zweig schon einen Schritt voraus, muessen erst die anderen nachkommen
    const zeitBis = e => { if (Math.max(0, G.age) >= e || da.has('zeit')) return; da.add('zeit'); const a = Math.max(0, G.age) + 1, L = [...nachzuegler(a).filter(k => !da.has('l' + k)).map(k => LINES[k].n), ...fehlErf(a - 1).map(t => t.n)]; if (!L.length) return; z(`${tr('Bring das nächste Zeitalter voran:')} ${tr(ERAS[a].n)}`, { h: `${tr('Das fehlt noch:')} ${L.map(tr).join(', ')}`, b: auf('fort') }); };
    const zweigBis = (l, s) => { if (G.line[l] >= s || da.has('l' + l)) return; da.add('l' + l); zeitBis(s - 1); const st = G.line[l], q = lineReq(l, 1).filter(r => !r[1]), c = disc(schrittPreis(l)); if (da.size < 5) kosten(c, 2); z(`${tr('Entwickle weiter:')} ${tr(LINES[l].n)}`, { h: `${tr('Ziel ist')} ${tr(LINES[l].st[s])}. ${q.length ? tr('Dafür fehlt noch:') + ' ' + tr(q[0][0]) : ''}`, c, b: auf('fort') }); };
    const bauen = (t, tief) => { if (best(t) || da.has('b' + t)) return; da.add('b' + t); const w = baustelle(t); if (w) return z(`${tr('Bau es fertig:')} ${tr(buildName(t, 1, w.ae))}`, { h: 'Stell dich daneben und halte die große Taste. Dann geht es schneller.', b: btn('bauhilf', w.id, 'Mithelfen', { c: 'go' }) }); if (lineOf(t) < BUILD[t].u) zweigBis(BUILD[t].line, BUILD[t].u); zeitBis(abZeit(t)); const c = disc(levelCost(t, 1)); if (tief < 4) kosten(c, tief + 1); z(`${tr('Baue:')} ${tr(neuName(t))}`, { c, b: auf('bauen') }); };
    function werkzeug(g, l, tief) {
      bauen('werkstatt', tief); for (let i = G.gear[g] + 1; i <= l; i++) { if (da.has(g + i)) continue; da.add(g + i); if (i > G.line.hand + 1) zweigBis('hand', i - 1); zeitBis(i - 1); const c = disc(gearCost(g, i)), W = G.b.find(b => b.t === 'werkstatt'); if (tief < 4) kosten(c, tief + 1); z(`${tr('Stell in der Werkstatt her:')} ${tr(GEAR[g].names[i])}`, { c, b: W ? btn('showb', W.id, 'Zur Werkstatt', { c: 'go' }) : '' }); }
    }
    const hoehleB = btn('lxgeh', '#hoehle', 'Zur nächsten Höhle', { c: 'go' });
    if (need.zw) S.push(...Anfang.weg(need.zw)); else if (need.gear) werkzeug(need.gear, need.l, 0);
    else if (need.b) {
      const t = need.b, l = best(t); if (!l) bauen(t, 0); if (l < need.l && need.l > 1) { let c = null; if (l) { if (maxLevel(t, bauStufe(t)) <= l) { const e = bauStufe(t) + 1; if (lineOf(t) < e) zweigBis(BUILD[t].line, e); zeitBis(e); } if (t !== 'zentrum') { c = disc(levelCost(t, l + 1)); kosten(c, 0); } }
        z(`${tr('Bau es aus:')} ${tr(buildName(t, Math.max(1, l)))}`, { h: `${tr('Jetzt Stufe')} ${l}, ${tr('Ziel Stufe')} ${need.l}`, c, b: l ? btn('showb', G.b.find(b => b.t === t && b.l === l && !rohbau(b)).id, 'Hingehen', { c: 'go' }) : '' }); }
    } else if (need.line) { if (G.line[need.line] < need.l) zweigBis(need.line, need.l); }
    else if (need.res) { const f = need.n - Math.floor(have(need.res)); if (f > 0) { if (RECIPES[need.res]) kosten({ [need.res]: need.n }, 0); else { if (tierVon(need.res) > G.gear.tool) werkzeug('tool', tierVon(need.res), 1); const [t, b] = quelle(need.res, f); z(t, { b }); } } }
    else if (need.cit) { if (capCit() < need.cit) { const c = disc(levelCost('haus', 1)); kosten(c, 1); z(`${tr('Baue mehr Wohnplätze:')} ${tr(neuName('haus'))}`, { h: `${capCit()} ${tr('von')} ${need.cit} ${tr('Plätzen sind da.')}`, c, b: auf('bauen') }); } z('Lade Menschen ein, die draußen rasten, oder warte, bis jemand einzieht. Es muss genug Nahrung da sein.', { b: auf('leute') }); }
    else if (need.work) { const J = G.b.filter(b => isProd(b.t) && !rohbau(b)), P_ = J.reduce((n, b) => n + slots(b.l), 0), w = G.cit.filter(c => c.j > 0).length; if (G.cit.length < need.work) z(`${tr('Du brauchst')} ${need.work} ${tr('Bürger.')}`, { h: capCit() < need.work ? 'Baue mehr Wohnplätze, dann ziehen Leute ein.' : 'Es ist genug Platz da. Lade Menschen ein, die draußen rasten, oder warte ein wenig.', b: capCit() < need.work ? auf('bauen') : auf('leute') });
      if (!J.length) bauen('holz', 0); else if (P_ < need.work) z('Baue weitere Betriebe oder bau die alten aus.', { h: `${P_} ${tr('Arbeitsplätze sind da.')}`, b: auf('bauen') }); if (w < need.work) z('Gib deinen Bürgern Arbeit.', { h: 'Tippe unter „Bürger“ auf „Alle verteilen“.', b: auf('leute') }); }
    else if (need.depth) { const d = Math.min(DEPTH.length - 1, need.depth); if (G.gear.tool < DEPTH[d].tier) werkzeug('tool', DEPTH[d].tier, 0); if (!G.gear.weapon) z('Nimm am besten eine Waffe mit. Du baust sie in der Werkstatt.', { frei: 1, b: best('werkstatt') ? btn('showb', G.b.find(b => b.t === 'werkstatt').id, 'Zur Werkstatt') : '' }); z(need.depth > 1 ? `${tr('Geh in eine Höhle und klettere bis Ebene')} ${need.depth}. ${tr('Leitern führen nach unten.')}` : 'Geh in eine Höhle. Der Eingang ist ein dunkles Loch im Fels.', { b: hoehleB }); }
    else if (need.rune) z('Such einen blau leuchtenden Runenstein und bau ihn ab.', { b: gehe('wissen') }); else if (need.chest) z('Truhen stehen auf der Karte, in Höhlen und in Tempeln.', { b: hoehleB });
    else if (need.kill && unruhig()) z('Gegner findest du in Höhlen und Räuberlagern. Nimm die beste Waffe mit.', { b: btn('lxgeh', '#lager', 'Zum nächsten Räuberlager', { c: 'go' }) }); else z(Tutor.how(need));
    if (S.length) { const c = S[0].c; S[0].q = c && !D.free ? Object.keys(c).filter(r => !RECIPES[r] && have(r) < Math.ceil(c[r])).map(r => [r, ...quelle(r, Math.ceil(c[r]) - Math.floor(have(r)))]) : []; } return S;
  }
  const wegCache = new Map(); function wegVon(need) { const k = JSON.stringify(need), t = performance.now(), c = wegCache.get(k); if (c && t - c.t < 1200) return c.s; if (wegCache.size > 20) wegCache.clear(); let s = []; try { s = weg(need); } catch (e) { console.error('Weg', k, e); } wegCache.set(k, { t, s }); return s; }
  function wegHtml(need) {
    const s = wegVon(need); if (!s.length) return ''; const n = s.length; return `<div class="weg"><h4>So geht es</h4><ol>${s.slice(0, 9).map((x, i) => `<li class="${i ? '' : 'jetzt'}"><span><b>${x.t}</b>${x.h ? `<br><span class="dim">${x.h}</span>` : ''}</span>${x.b && (!x.q || !x.q.length) ? x.b : ''}${x.c ? cost(x.c) : ''}${x.q && x.q.length ? `<div class="wq">${x.q.map(([r, t, b]) => `<div>${ic(r)}<span>${t}</span>${b}</div>`).join('')}</div>` : ''}</li>`).join('')}</ol>${n > 9 ? `<p class="dim">${tr('Danach noch Schritte:')} ${n - 9}</p>` : ''}</div>`;
  }
  const naechster = need => { const x = wegVon(need)[0]; return !x ? '' : x.q && x.q.length ? x.q[0][1] : x.t; };

  /* ---------- Maus ueber einer Menge: Wie viel fehlt noch? ---------- */
  const tip = document.createElement('div'); tip.id = 'tip'; tip.hidden = true; root.append(tip); let mx = 0, my = 0, maus = false, wer = '';
  function hinweis() {
    if (!maus) return void (tip.hidden = true); const el = document.elementFromPoint(mx, my), s = el && el.closest && el.closest('[data-n]'); if (!s || !root.contains(s) || !G) { tip.hidden = true; wer = ''; return; }
    const r = s.dataset.v, n = +s.dataset.n, h = Math.floor(have(r)), f = Math.ceil(n - have(r)), p = proMin(r), k = r + n + '|' + h + '|' + Math.round(p); tip.hidden = false;
    if (wer !== k) { wer = k; tip.innerHTML = `<b>${ic(r)}<span>${RES[r].n}</span></b><span>Du hast ${fmt(h)} von ${fmt(n)}</span>${f > 0 ? `<strong class="no">Es fehlen noch ${fmt(f)}</strong>${p > 0 ? `<span class="dim">Deine Betriebe schaffen das in etwa ${Math.max(1, Math.ceil(f / p))} Min.</span>` : ''}` : `<strong class="ok">Das reicht. Danach bleiben ${fmt(h - n)} übrig.</strong>`}<span class="dim">Anklicken: Woher bekomme ich das?</span>`; }
    const z = +getComputedStyle(root).zoom || 1, b = tip.getBoundingClientRect(), x = Math.min(innerWidth - b.width - 8, mx + 16), y = my + 20 + b.height > innerHeight ? my - b.height - 12 : my + 20; tip.style.left = Math.max(6, x) / z + 'px'; tip.style.top = Math.max(6, y) / z + 'px';
  }
  addEventListener('pointermove', e => { maus = e.pointerType === 'mouse'; mx = e.clientX; my = e.clientY; if (maus || !tip.hidden) hinweis(); }, { passive: true }); addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { maus = false; tip.hidden = true; } }); document.addEventListener('mouseleave', () => { maus = false; tip.hidden = true; });
  setInterval(() => { if (!tip.hidden) hinweis(); }, 200);
  return { kurz, suche, zeige, oeffne, weg, wegHtml, naechster, naechst, woher, wofuer, eintraege };
})();
window.Lexikon = Lexikon;
