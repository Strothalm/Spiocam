'use strict';
/* Freie Doerfer zwischen den Koenigreichen. Frueher schufteten sie fuer einen Koenig, heute fuer sich.
   Gegen Material arbeiten sie fuer dich, und mit deinem Wissen kommen sie voran. Lage und Art ergeben sich aus Seed und Gebiet;
   G.df[id] = { v Vertrauen 0..100, a arbeitet fuer dich, t Stand des Wissens 0..5, r Ware, b gehoert zum Bund, n Lieferungen } steht erst drin, wenn man etwas mit ihnen vereinbart. */
const Dorf = (() => {
  const ART = {
    holz: { n: 'Holzfällerdorf', ab: 1, f: 'Holzsammlerlager', b: ['holz', 'haus', 'holz', 'haus', 'haus'], w: ['holz', 'bretter', 'papier'], von: 'Früher haben wir Bäume für {K} gefällt. Der ganze Wald ging in ein einziges Schloss.', d: 'Hier riecht es nach Harz. Die Äxte sind alt, aber scharf.' },
    stein: { n: 'Steinbrecherdorf', ab: 1, f: 'Steinsammlerlager', b: ['bruch', 'haus', 'bruch', 'haus', 'haus'], w: ['stein', 'kalk', 'beton'], von: 'Jeder Stein in der Mauer von {K} kam von uns. Bezahlt wurde mit einem Nicken.', d: 'Staubige Leute mit starken Armen und sehr geraden Mauern.' },
    lehm: { n: 'Töpferdorf', ab: 1, f: 'Lager am Lehmufer', b: ['werk', 'haus', 'bruch', 'haus', 'haus'], w: ['lehm', 'ziegel', 'glas'], von: '{K} wollte jeden Monat hundert Krüge. Und hat jeden Monat hundert zerschmissen.', d: 'Überall stehen Krüge. Manche haben Gesichter.' },
    bauern: { n: 'Bauerndorf', ab: 1, f: 'Beerensammlerlager', b: ['feld', 'haus', 'feld', 'haus', 'feld', 'haus'], w: ['nahrung', 'fasern'], von: 'Von zehn Säcken Korn gingen neun an {K}. Den zehnten mussten wir bewachen.', d: 'Felder bis zum Waldrand, und irgendwo gackert immer etwas.' },
    weber: { n: 'Weberdorf', ab: 1, f: 'Flechterlager', b: ['werk', 'haus', 'feld', 'haus', 'haus'], w: ['fasern', 'stoff'], von: 'Wir haben die Banner von {K} gewebt. Jetzt weben wir Decken. Die wärmen wenigstens.', d: 'Bunte Tücher hängen zwischen den Häusern.' },
    jaeger: { n: 'Jägerdorf', ab: 1, f: 'Jägerlager', b: ['jagd', 'haus', 'haus', 'jagd', 'haus'], w: ['fell', 'nahrung', 'leder'], von: '{K} jagte zum Vergnügen, und wir mussten die Hirsche festhalten. Beide Seiten fanden das unwürdig.', d: 'Leise Leute. Du siehst sie erst, wenn sie es wollen.' },
    erz: { n: 'Bergmannsdorf', ab: 1, f: 'Höhlenlager', b: ['mine', 'haus', 'mine', 'haus', 'haus'], w: ['kupfer', 'zinn', 'kohle', 'eisen', 'silber', 'gold'], von: 'Unter Tage haben wir gesungen, damit {K} oben besser schläft. Falsch, und mit Absicht.', d: 'Die Bewohner blinzeln in der Sonne und kennen jeden Stollen.' },
    sand: { n: 'Glasmacherdorf', ab: 3, f: 'Lager an der Sandgrube', b: ['bruch', 'haus', 'werk', 'haus', 'haus'], w: ['sand', 'glas'], von: '{K} wollte einen Spiegel, in dem man nur gut aussieht. Seitdem machen wir lieber Fenster.', d: 'Abends leuchtet das ganze Dorf vom Ofen.' },
    salz: { n: 'Salzsiederdorf', ab: 2, f: 'Lager am Salzsee', b: ['mine', 'haus', 'haus', 'feld', 'haus'], w: ['salz', 'kalk', 'schwefel'], von: '{K} ließ das Salz zählen. Korn für Korn. Drei von uns sind darüber eingeschlafen.', d: 'Alles schmeckt hier ein bisschen nach Meer, auch der Wind.' },
  };
  const ENDE = ['dorf', 'hagen', 'roda', 'wies', 'bach', 'kamp', 'loh', 'weiler', 'brunn', 'kate', 'ohl', 'büttel'], ALT = ['Oma Trude', 'Der alte Henk', 'Muhme Ilse', 'Gevatter Jost', 'Die lange Berta', 'Onkel Veit', 'Tante Resi', 'Der stille Bruno', 'Mutter Grete', 'Vater Lenz', 'Die flinke Lotte', 'Der krumme Otto'];
  const infos = new Map(); let laute = {};
  const weltVon = i => i.split('+')[0] || 'erde', lage = i => i.split('+')[1].split('_').map(Number), era = () => Math.max(0, G.age);
  function wuerfle(w, rx, ry) {
    const r = rng((G.seed + strHash('dorf' + w + rx + '_' + ry)) >>> 0), eins = L => L[r() * L.length | 0], W = w === 'erde' ? null : weltOf(w), k = eins(W ? ['holz', 'stein', 'erz', 'erz', 'jaeger', 'bauern'] : Object.keys(ART)), n = eins(REICHE.a) + eins(ENDE);
    const o = { k, n: n.replace(/(.)\1\1/, '$1$1'), alt: eins(ALT), l: Figures.randomLook(r, true), i: r() * 97 | 0 }; if (W) { if (W.race && r() < .6) o.race = W.race; if (k === 'erz') o.w = [...new Set([...W.res, 'sonnenerz'])]; Sprache.dorf(o, w, rx, ry); } return o;
  }
  const info = i => { const k = i + G.seed; if (!infos.has(k)) infos.set(k, wuerfle(weltVon(i), ...lage(i))); return infos.get(k); };
  const plane = (x, y, I, boden, nr) => Koenig.plane(x, y, 9, boden, () => true, nr, ART[I.k].b, 9);
  const leer = { v: 0, a: 0, t: 0 }, st = i => (G.df || {})[i] || leer, nimm = i => G.df[i] || (G.df[i] = { v: 0, a: 0, t: 0 });
  const alle = () => !OM || !OM.weit ? [] : OM.weit.an().filter(R => R.df).map(R => R.df), hier = i => alle().find(d => d.id === i), mitarbeiter = () => Object.keys(G.df || {}).filter(i => G.df[i].a);
  const kennung = () => Math.min(6, era()) + alle().map(d => d.id + st(d.id).t).join();
  const platz = d => ({ x: d.x * 16 + 8, y: (d.y + 2) * 16 + 10 });

  function haeuser(m, liste, stufe) {
    for (const d of alle()) {
      const I = info(d.id), s = st(d.id), e = Math.min(era(), 1 + s.t), p = platz(d); d.b.forEach(([t, x, y, v], n) => { if (abZeit(t) <= e) liste.push({ id: 7e6 + strHash(d.id) % 1000 * 100 + n, kg: d.id, t, x, y, v, l: t === 'zentrum' ? e + 1 : stufe(t, e) }); });
      m.f.push({ t: 'dorf', df: d.id, id: 'dorf' + d.id, x: p.x, y: p.y, r: 34 }); m.deco.push({ df: d.id, k: 'schild_' + I.k, a: 0, x: p.x + 40, y: p.y - 4 });
      for (let i = 0, z = 0; i < 6 && z < 60; z++) { const a = Art.hash(z, 3, d.x) * 6.283, q = 20 + Art.hash(z, 3, d.y) * 80, x = p.x + Math.cos(a) * q, y = p.y + Math.sin(a) * q * .8, tx = x >> 4, ty = y >> 4; if (SOLID.has(gB(m, ty * m.w + tx)) || oB(m, ty * m.w + tx) || liste.some(b => tx >= b.x && tx < b.x + BUILD[b.t].s && ty >= b.y && ty < b.y + BUILD[b.t].s)) continue; m.folk.push({ df: d.id, ...(I.race ? { race: I.race } : { mensch: 1 }), x, y, hx: x, hy: y, w: Art.hash(z, 5, 1) * 4, vx: 0, vy: 0, go: 0, fr: 0, d: 0 }); i++; }
    }
  }

  /* ---------- Vereinbarungen ---------- */
  const waren = i => { const s = st(i), I = info(i), L = I.w || ART[I.k].w; return L.filter((r, n) => (n <= s.t || n === 0) && (n === 0 || RES[r].e <= Math.max(1, era()))); };
  const ware = i => { const s = st(i), L = waren(i); return L.includes(s.r) ? s.r : L[0]; };
  // Jedes weitere Dorf bringt etwas weniger, damit eigene Betriebe wichtig bleiben
  const proMin = i => { const s = st(i), r = ware(i), n = mitarbeiter().indexOf(i), e = Math.min(era(), 1 + s.t * 2 + (RES[r].e > 4 ? 3 : 0)); return prodPerMin('holz', 1 + Math.max(0, Math.round((e - .6) * LV)), r) * (.6 + .2 * s.t) * (.6 + s.v * .004) / (1 + Math.max(0, n) * .1) * mult.p * (s.b ? 1.25 : 1) * (1 + Politik.eff('dorf')); };
  const wunsch = i => { const a = era(), I = info(i), L = Object.keys({ ...MATS[a], ...MATS[Math.max(0, a - 1)] }).filter(r => G.seen[r] && r !== 'wissen' && r !== 'feuerstein' && !waren(i).includes(r)), h = strHash(i + 'w'); return ['nahrung', L[h % Math.max(1, L.length)]].filter((r, n, A_) => r && A_.indexOf(r) === n && !(I.k === 'bauern' && r === 'nahrung')); };
  const preis = i => { const o = {}; for (const r of wunsch(i)) o[r] = amount(r, 2.4 * Math.sqrt(timeFactor(era())), era()); return o; };
  const lehre = i => ({ wissen: amount('wissen', 2.2 * (1 + st(i).t * .5) * Math.sqrt(timeFactor(era())), era()) }), lehrMax = () => Math.min(5, era());
  const nah = i => { const d = hier(i); return !!d && !!M && M === OM && Math.hypot(platz(d).x - P.x, platz(d).y - P.y) < 420; }, warum = i => nah(i) ? '' : 'Dafür musst du im Dorf sein.';
  function plus(i, n) { const s = nimm(i); s.v = Math.max(0, Math.min(100, s.v + n)); }
  function heuern(i) { if (warum(i) || st(i).a) return; if (!pay(preis(i))) return UI.toast('Dafür fehlt noch Material.'); const s = nimm(i); s.a = 1; plus(i, 25); s.r = ware(i); snd('good'); burst(P.x, P.y - 10, '#ffd45c', 22); UI.toast(tr('{S} arbeitet jetzt mit dir zusammen!').replace('{S}', info(i).n), 'people'); G.st.df = (G.st.df || 0) + 1; save(); }
  function teile(i) { if (warum(i) || st(i).t >= lehrMax()) return; if (!pay(lehre(i))) return UI.toast('Dafür fehlt noch Wissen.'); const s = nimm(i); s.t++; plus(i, 15); snd('level'); burst(P.x, P.y - 10, '#8fe0d0', 22); rebuild(); UI.toast(tr('{S} hat von dir gelernt.').replace('{S}', info(i).n), 'wissen'); save(); }
  function schenke(i) { if (warum(i) || st(i).v >= 100) return; const r = wunsch(i)[0], c = { [r]: amount(r, 1.2, era()) }; if (!pay(c)) return UI.toast('Dafür fehlt noch Material.'); plus(i, 6); snd('good'); }
  const gabe = i => { const r = wunsch(i)[0]; return { [r]: amount(r, 1.2, era()) }; };

  function wirtschaft(m) { for (const i of mitarbeiter()) if (!Militaer.dorfZu(i)) gain(ware(i), proMin(i) * m); }
  const art = (k, I) => I && I.A ? I.A.n : era() < ART[k].ab ? ART[k].f : ART[k].n;
  const gesehen = i => !!G.opened['df' + i];
  function tick() { if (!M.home) return; for (const d of alle()) if (!gesehen(d.id) && Math.hypot(platz(d).x - P.x, platz(d).y - P.y) < 300) { G.opened['df' + d.id] = 1; const I = info(d.id); UI.toast(tr('{S}, ein {A}').replace('{S}', I.n).replace('{A}', tr(art(I.k, I))), 'home'); snd('talk'); } }
  const init = () => { G.df = G.df || {}; };
  // Naechstes Dorf in der Naehe eines Punktes (Kacheln)
  const naechstes = (x, y, r = 1e9) => alle().map(d => [d, Math.hypot(d.x - x, d.y - y)]).filter(q => q[1] < r).sort((a, b) => a[1] - b[1]).map(q => q[0])[0];
  return { ART, art, wuerfle, info, plane, st, nimm, alle, hier, mitarbeiter, kennung, haeuser, platz, waren, ware, proMin, preis, lehre, lehrMax, warum, heuern, teile, schenke, gabe, plus, wirtschaft, gesehen, tick, init, naechstes, weltVon, lage };
})();
window.Dorf = Dorf;

/* ---------- Dorfschild je nach Handwerk ---------- */
{
  const { RAMP: Q, Buf } = Art, Z = { holz: b => b.line(16, 12, 26, 26, Q.wood[4], 3).tex(12, 8, 11, 8, Q.metal, (x, y) => .9 - y * .07), stein: b => b.ball(20, 18, 9, 7, Q.stone, { rough: .2 }), lehm: b => b.ball(20, 19, 7, 8, Q.tile).rect(16, 9, 8, 3, Q.tile[4]), bauern: b => { for (let i = -2; i < 3; i++) b.line(20, 28, 20 + i * 4, 11, Q.straw[4], 2).ball(20 + i * 4, 11, 2, 4, Q.straw); }, weber: b => b.tex(12, 10, 16, 16, Q.red, (x, y) => (x + y) % 6 < 3 ? .8 : .45), jaeger: b => { for (let i = -9; i <= 9; i++) b.rect(25 - (i * i * .1 | 0), 18 + i, 2, 1, Q.wood[4]); b.line(12, 18, 28, 18, Q.white[4]).rect(27, 17, 3, 3, Q.metal[5]); }, erz: b => b.line(13, 27, 26, 12, Q.wood[4], 3).line(13, 12, 28, 16, Q.metal[5], 3), sand: b => b.ball(20, 19, 6, 8, Q.teal, { hi: 1 }).rect(18, 8, 4, 5, Q.teal[4]), salz: b => b.ball(20, 21, 9, 6, Q.white).ball(17, 16, 5, 4, Q.white) };
  for (const k in Z) WArt.DECO['schild_' + k] = () => { const b = new Buf(42, 58); b.shadow(20, 53, 12, 3).rect(18, 30, 4, 22, Q.wood[2]).rect(18, 30, 1, 22, Q.wood[4]).tex(4, 4, 33, 28, Q.wood, (x, y) => y < 2 || x < 2 ? .85 : x > 30 || y > 25 ? .25 : .55 - (y % 9 === 0 ? .15 : 0)); Z[k](b); return b.outline(.4); };
}

/* ---------- Fenster ---------- */
(() => {
  const { esc, ic, btn, cost, VIEWS, A } = UI.kit, bar = f => `<span class="bar"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></span>`;
  VIEWS.dorf = i => {
    if (!i) return null; const I = Dorf.info(i), A_ = I.A || Dorf.ART[I.k], s = Dorf.st(i), w = Dorf.warum(i), K = Koenig.herrVon(Dorf.weltVon(i), ...Dorf.lage(i)), L = Dorf.waren(i), r = Dorf.ware(i), alt = I.race ? `${I.alt} (${tr(RACES[I.race].n)})` : I.alt;
    return [I.n, `<div class="card"><div class="row">${I.race ? `<img class="port" src="${WArt.portUrl(I.race)}" alt="">` : `<img class="port" src="${Portrait.url(Math.min(Math.max(0, G.age), 1 + s.t), I.l, { mood: 0 })}" alt="">`}<div class="grow"><h3>${Dorf.art(I.k, I)}</h3><span class="dim">${esc(tr(alt))}</span></div></div><p>„${G.age < 3 ? tr('Wir gehören niemandem. Nur einander, und manchmal dem Wetter.') : tr(A_.von).replace('{K}', tr(K.w))}“</p><p class="dim">${G.age < A_.ab ? 'Ein Feuer, ein paar Leute und viele neugierige Augen.' : A_.d}</p><p>Vertrauen: ${Math.floor(s.v)} von 100</p>${bar(s.v / 100)}</div>${I.ort ? Sprache.ortsschild(I.race, I.ort) : ''}${w ? `<p class="no">${w}</p>` : ''}
      ${s.a ? `<div class="sec"><h3>Arbeitet mit dir</h3><p class="ok">${ic(r)} ${tr('Liefert dir {N} {R} pro Minute').replace('{N}', UI.kit.fmtRate(Dorf.proMin(i))).replace('{R}', tr(RES[r].n))}</p>${L.length > 1 ? `<div class="pick">${L.map(q => btn('dfware', i + ':' + q, ic(q) + RES[q].n, { c: q === r ? 'on' : '', on: q === r })).join('')}</div>` : ''}<p class="dim">Mehr Vertrauen und mehr Wissen bringen mehr Ertrag.</p>${s.v < 100 ? cost(Dorf.gabe(i)) + btn('dfgabe', i, 'Etwas schenken', { dis: !!w || !can(Dorf.gabe(i)) }) + '<span class="dim">+6 Vertrauen</span>' : ''}</div>`
        : `<div class="sec"><h3>Zusammenarbeiten</h3><p>${G.age < 3 ? 'Die Leute hier bleiben gern für sich. Aber sie arbeiten mit dir, wenn du ihnen gibst, was ihnen fehlt.' : 'Die Leute hier haben keinen König mehr und wollen auch keinen. Aber sie arbeiten gern mit dir, wenn du ihnen gibst, was ihnen fehlt.'}</p><p>${ic(L[0])} ${tr('Dafür liefern sie laufend: ')}${tr(RES[L[0]].n)}</p>${cost(Dorf.preis(i))}${btn('dfheuer', i, 'Material geben und zusammenarbeiten', { c: 'go', dis: !!w || !can(Dorf.preis(i)) })}</div>`}
      <div class="sec"><h3>Wissen teilen</h3><p>${tr('Stand des Dorfes: {A} von 5').replace('{A}', s.t)}</p>${s.t >= 5 ? '<p class="ok">Sie können alles, was du ihnen beibringen kannst.</p>' : s.t >= Dorf.lehrMax() ? (G.age < 5 ? UI.kit.spaeter() : '<p class="dim">Mehr könnt ihr ihnen nicht beibringen.</p>') : `<p>Zeig ihnen, wie ihr baut und arbeitet. Ihre Häuser werden besser, sie liefern mehr und lernen neue Waren.</p>${cost(Dorf.lehre(i))}${btn('dfwissen', i, 'Wissen teilen', { c: 'go', dis: !!w || !can(Dorf.lehre(i)) })}<span class="dim">+15 Vertrauen</span>`}</div>${UI.kit.dorfMehr ? UI.kit.dorfMehr(i) : ''}`];
  };
  const teil = (v, f) => { const n = v.indexOf(':'); f(v.slice(0, n), v.slice(n + 1)); };
  Object.assign(A, { dfheuer: v => Dorf.heuern(v), dfwissen: v => Dorf.teile(v), dfgabe: v => Dorf.schenke(v), dfware: v => teil(v, (i, r) => { Dorf.nimm(i).r = r; }) });
})();
