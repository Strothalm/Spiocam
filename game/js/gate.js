'use strict';
/* Staedte, Trupps, Sternentor, Bunker, Voelker, Ueberfaelle und Flotte. Daten stehen in worlds.js.
   G.towns = [{id, m Karte, x, y, n}], G.gt = Zustand (siehe init). Buerger mit Aufgabe: j > 0 Gebaeude, j = -1 Torteam, j <= -10 Trupp. */
const Gate = (() => {
  const worlds = new Map(); let gunT = 0, tmA = 0, bunkerMap = null, mates = [], dialing = null, towT = 0, winT = 0;
  const T_ = () => G.gt, rnd = n => Math.random() * n | 0;
  function init() {
    if (!G.towns) G.towns = [{ id: 0, m: 'erde', x: CX, y: CY, n: G.town }];
    const d = { ring: 0, rooms: {}, rel: {}, met: {}, w: {}, rnd: [], rndN: 1, rndFree: 0, sq: [], sqN: 1, ships: {}, ship: null, relics: {}, sec: {}, camps: {}, q: 0, told: -1, raidT: 900, films: {} };
    G.gt = Object.assign(d, G.gt); for (const r in ROOMS) if (ROOMS[r].l0) G.gt.rooms[r] = Math.max(1, G.gt.rooms[r] || 0);
    G.gt.rnd = G.gt.rnd.filter(Boolean); worlds.clear(); bunkerMap = null; mates = []; dialing = null; raid = torFern = null; rufFern = 0;
  }
  const room = r => (G && G.gt && G.gt.rooms[r]) || 0, W = id => T_().w[id] || (T_().w[id] = { seen: 0, free: 0, kill: 0, teile: {} });
  const relOf = r => T_().rel[r] || 0, relLv = r => { const v = relOf(r); let i = 0; RELV.forEach((q, k) => { if (v >= q) i = k; }); return i; };
  function eff(k) { if (!G || !G.gt) return 0; let s = 0; for (const t of RTECH) if (T_().relics[t.id] && t.eff && t.eff[k]) s += t.eff[k]; for (const r in RACES) { const v = relOf(r); if (v >= 50) s += RACES[r].a[k] || 0; if (v >= 85) s += RACES[r].b[k] || 0; } if (k === 'h') s += room('kranken') * 30; return s; }

  /* ---------- Karten ---------- */
  function mapOf(id) {
    if (id === 'erde') return EARTH; if (DEST[id]) return FernVerlies.ziel(id); let m = worlds.get(id); if (!m) { { const A = WEIT / 2 - 64; m = weite(genWelt(G.seed, id, W(id), townsOn(id).map(t => ({ x: t.x - A, y: t.y - A })).filter(t => t.x > -20 && t.y > -20 && t.x < 148 && t.y < 148)), G.seed, id, weltBoden(G.seed, id)); } if (W(id).free) m.frei_ = 1; for (const k of [...worlds.keys()]) if (worlds.size > 3 && worlds.get(k) !== M && worlds.get(k) !== OM) worlds.delete(k); Sprache.welt(m); FernVerlies.welt(m); } worlds.delete(id); worlds.set(id, m); return m;
  }
  function bunker() { const s = JSON.stringify(T_().rooms); if (!bunkerMap || bunkerMap.sig !== s) { bunkerMap = genBunker(T_().rooms); bunkerMap.sig = s; } return bunkerMap; }
  function toBunker(gate) { if (!best('bunker')) return; for (const r in RACES) if (RACES[r].ship && relLv(r) === 3 && !T_().ships[RACES[r].ship]) T_().ships[RACES[r].ship] = 1; const m = bunker(); UI.close(); enter(m, gate ? m.gx * 16 + 8 : m.sx, gate ? (m.gy + 2) * 16 : m.sy); snd('door'); }
  function surface() { const b = G.b.find(b => b.t === 'bunker'); if (!b) return goHome(); enter(EARTH, (b.x + 1.5) * 16, (b.y + 3) * 16 + 8); }
  function arrive(m) {
    m.shots = []; mates = []; winT = 0; dialing = null; if (m.gate) m.gate = { o: 0, lit: 0, on: 0 };
    if (m.welt) { const w = W(m.id), first = !w.seen; w.seen = 1; m.gate = { o: 1, lit: 6, on: 1, shut: 2.5 }; if (first) UI.toast(m.name + ': ' + weltOf(m.id).d, 'star'); }
    if (m.welt) team().forEach((c, i) => mates.push({ c, x: P.x + (i % 2 ? 14 : -14), y: P.y + 10 + i * 4, cd: 1, fr: 0, d: 0 }));
    if (m.ship) Object.keys(SHIPS).flatMap(k => Array(Math.min(2, T_().ships[k] || 0) - (k === m.ship ? 1 : 0) > 0 ? Math.min(2, T_().ships[k]) - (k === m.ship ? 1 : 0) : 0).fill(k)).slice(0, 4).forEach((k, i) => mates.push({ k, x: P.x + (i % 2 ? 60 : -60), y: P.y + 40 + (i >> 1) * 40, cd: 1, a: -1.57 }));
  }

  /* ---------- Staedte ---------- */
  const folkOf = T => { const n = G.towns.length; if (n < 2) return G.cit.filter(c => c.j == null || c.j > 0 || c.j === Wander.KIND); const by = new Map(G.b.map(b => [b.id, b.c || 0])); return G.cit.filter(c => c.j > 0 ? by.get(c.j) === T.id : (!c.j || c.j === Wander.KIND) && G.towns[c.id % n] === T); };
  const freeWorld = id => id === 'erde' || W(id).free;
  function flat(m, x, y) { let c = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const X = x + a, Y = y + b; if (X < 2 || Y < 2 || X > m.w - 3 || Y > m.h - 3) return 0; if (!SOLID.has(gB(m, Y * m.w + X))) c++; else if (Math.abs(a) < 3 && Math.abs(b) < 4) return 0; const o = oB(m, Y * m.w + X); if (o && o.k === 'block' && Math.abs(a) < 4 && Math.abs(b) < 5) return 0; } return c / 121; }
  const eigene = () => G.towns.filter(t => !t.kg).length;   // eroberte Staedte zaehlen nicht mit
  function foundErr(m = M, x = P.x >> 4, y = P.y >> 4) {
    if (eigene() >= townMax(G.age)) return G.age < 11 ? 'Mehr Städte gehen erst in einem späteren Zeitalter.' : 'Mehr Städte kann dein Reich nicht verwalten.';
    if (!m.home) return 'Hier kann keine Stadt stehen.'; if (!freeWorld(m.id)) return 'Erst muss diese Welt frei sein.'; 
    if (townsOn(m.id).some(t => Math.hypot(t.x - x, t.y - y) < 44)) return 'Zu nah an einer anderen Stadt. Geh ein Stück weiter weg.'; if (m.stadt && Math.hypot(m.stadt[0] - x, m.stadt[1] - y) < 34 || m === OM && Koenig.nah(x, y, 34)) return 'Hier steht schon eine Stadt. Geh ein Stück weiter weg.'; if (m.gx && Math.hypot(m.gx - x, m.gy - y) < 17) return 'Zu nah am Tor. Geh ein Stück weiter weg.'; if (m.f.some(f => f.t !== 'chest' && Math.hypot(f.x / 16 - x, f.y / 16 - y) < 9)) return 'Hier ist etwas im Weg. Such dir einen anderen Platz.'; if (flat(m, x, y) < .72) return 'Zu wenig ebener Boden. Such dir eine freie Fläche.'; return '';
  }
  const TN = ['Neufunken', 'Glutheim', 'Sonnfurt', 'Eichgrund', 'Bronzebach', 'Lichtau', 'Sternfeld', 'Morgenrot'];
  function addTown(m, x, y, name) { const id = G.nid++, T = { id, m: m.id, x, y, n: (name || '').trim().slice(0, 18) || TN[id % TN.length] }; G.towns.push(T); const b = { id: G.nid++, t: 'zentrum', x: x - 2, y: y - 2, l: G.age + 1, c: id }; if (m.id !== 'erde') b.m = m.id; G.b.push(b); return T; }
  function found(name) { const e = foundErr(); if (e) return UI.toast(e); const c = disc(foundCost(eigene(), G.age)); if (!pay(c)) return UI.toast('Dafür fehlt noch Material.'); const T = addTown(M, P.x >> 4, P.y >> 4, name); rebuild(); unstick(); burst(P.x, P.y, '#ffd45c', 40); snd('hymne'); UI.close(); UI.toast(T.n + ' ist gegründet!', 'home'); save(); setTimeout(() => { if (!UI.modal()) UI.open('zweck', T.id); }, 900); }
  function travel(id) { const T = G.towns.find(t => t.id === id); if (!T) return; UI.close(); enter(mapOf(T.m), T.x * 16 + 8, (T.y + 3) * 16); }

  /* ---------- Trupps ---------- */
  const ORD = {
    sammeln: { n: 'Sammeln', i: 'pick', d: 'Bringt laufend einen Rohstoff nach Hause.' }, bauen: { n: 'Bauen', i: 'build', d: 'Baut die Stadt dort selbstständig aus. Gibt es noch keine, gründet der Trupp eine.' },
    kampf: { n: 'Kämpfen', i: 'star', d: 'Drängt die Gegner dieser Welt zurück.' }, wache: { n: 'Bewachen', i: 'home', d: 'Schützt den Ort vor Überfällen.' }, reden: { n: 'Verhandeln', i: 'scroll', d: 'Verbessert die Beziehung zum Volk dieser Welt.' },
  };
  const sqMax = () => G.age < 1 ? 0 : 1 + room('quart') + Math.floor(G.age / 3), sqSize = () => 3 + Math.floor(G.age / 4), men = s => G.cit.filter(c => c.j === -10 - s.id), team = () => G.cit.filter(c => c.j === -1), teamMax = () => Math.min(4, room('quart'));
  const force = s => men(s).reduce((a, c) => a + .7 + .06 * skill(c), 0);
  /* Zuerst Buerger ohne Arbeit, sonst jemand aus dem Betrieb mit den meisten Leuten (der letzte Arbeiter bleibt immer) */
  function pickMan() { const f = G.cit.filter(c => !c.j).sort((a, b) => b.xp - a.xp)[0]; if (f) return f; const n = {}; for (const c of G.cit) if (c.j > 0) n[c.j] = (n[c.j] || 0) + 1; const b = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (!b || n[b] < 2) return null; const c = G.cit.filter(c => c.j === +b).sort((a, b) => a.xp - b.xp)[0]; UI.toast(c.n + ' verlässt die Arbeit und kommt mit', 'people'); return c; }
  const spare = () => G.cit.some(c => !c.j) || G.cit.length > new Set(G.cit.filter(c => c.j > 0).map(c => c.j)).size + G.cit.filter(c => c.j < 0).length;
  function squadNew() { if (T_().sq.length >= sqMax()) return; const s = { id: T_().sqN++, w: 'erde', c: 0, o: 'sammeln', r: null, p: 0, trav: 0 }; T_().sq.push(s); s.r = sqRes(s)[0]; squadSize(s, 1); }
  function squadSize(s, d) { if (d > 0) { if (men(s).length >= sqSize()) return UI.toast('Dieser Trupp ist voll.'); const c = pickMan(); if (!c) return UI.toast('Kein freier Bürger da. Baue mehr Wohnraum.', 'people'); c.j = -10 - s.id; } else { const c = men(s).pop(); if (c) c.j = null; } }
  function squadEnd(s) { for (const c of men(s)) c.j = null; T_().sq.splice(T_().sq.indexOf(s), 1); }
  function teamSize(d) { if (d > 0) { if (team().length >= teamMax()) return UI.toast('Baue die Quartiere aus, dann ist Platz für mehr.'); const c = pickMan(); if (!c) return UI.toast('Kein freier Bürger da. Baue mehr Wohnraum.', 'people'); c.j = -1; } else { const c = team().pop(); if (c) c.j = null; } if (M.welt) { const w = { x: P.x, y: P.y }; mates = team().map((c, i) => ({ c, x: w.x + 10 * (i + 1), y: w.y, cd: 1, fr: 0, d: 0 })); } }
  const placeName = s => s.c != null ? (G.towns.find(t => t.id === s.c) || G.towns[0]).n : weltOf(s.w).n;
  const places = () => [...G.towns.map(t => ({ k: 't' + t.id, n: t.n })), ...Object.keys(T_().w).filter(w => W(w).seen && (WELT[w] || FREIA.test(w) || T_().rnd.includes(w)) && !townsOn(w).length).map(w => ({ k: 'w' + w, n: weltOf(w).n }))];
  function sqRes(s) { if (s.w !== 'erde') return [...weltOf(s.w).res, 'sonnenerz', 'relikt']; return Object.keys(RES).filter(r => !RECIPES[r] && r !== 'wissen' && r !== 'sonnenerz' && r !== 'relikt' && G.seen[r] && RES[r].e <= G.age && !Object.values(DEST).some(d => d.res.includes(r))); }
  const ordOk = (s, o) => o === 'sammeln' || o === 'wache' ? true : o === 'bauen' ? s.c != null || freeWorld(s.w) : s.w === 'erde' ? false : o === 'kampf' ? !W(s.w).free && !weltOf(s.w).task.boss : !!(weltOf(s.w).race && T_().met[weltOf(s.w).race]);
  function squadGo(s, k) { if (k[0] === 't') { s.c = +k.slice(1); s.w = townOf({ c: s.c }).m; } else { s.c = null; s.w = k.slice(1); } s.trav = s.w === 'erde' ? 15 : 30; s.p = 0; if (!ordOk(s, s.o)) s.o = 'sammeln'; if (!sqRes(s).includes(s.r)) s.r = sqRes(s)[0]; }
  function squadOrder(s, o) { if (!ordOk(s, o)) return; s.o = o; s.p = 0; s.wait = ''; if (!sqRes(s).includes(s.r)) s.r = sqRes(s)[0]; }
  const gather = s => s.r === 'relikt' ? .16 * force(s) : .2 * rate(Math.min(G.age, RES[s.r].e + 2)) * RES[s.r].r * force(s) * Math.sqrt(mult.g);
  const buildT = () => 40 * Math.sqrt(timeFactor(G.age));
  const fightT = w => 34 * Math.pow(1.3, weltOf(w).lv - G.gear.weapon - room('waffen') * .5);
  function onMapOf(T, fn) { const kM = M, kO = OM, m = mapOf(T.m); if (m === OM && (M === OM || !M.home)) { const q = M; M = m; try { return fn(); } finally { M = q; } } M = OM = m; rebuild(); try { return fn(); } finally { M = kM; OM = kO; rebuild(); } }
  // Ein Bauschritt: erst fehlende Gebaeude, dann das niedrigste ausbauen. Laesst immer die Haelfte der Vorraete liegen.
  function autoBuild(T) {
    const okPay = c => D.free || Object.keys(c).every(r => have(r) * .5 >= c[r]), miss = Object.keys(BUILD).filter(t => t !== 'zentrum' && t !== 'bunker' && !BUILD[t].frei && !BUILD[t].kunst && !BUILD[t].stube && t !== 'friedhof' && (T.id === 0 || !UNIQUE.has(t)) && countB(t, T.id) < capB(t, T.id));
    miss.sort((a, b) => (Versorg.passt(T, b) ? 1 : 0) - (Versorg.passt(T, a) ? 1 : 0) || countB(a, T.id) - countB(b, T.id) || levelSum(a) - levelSum(b)); const t = miss.find(t => okPay(disc(levelCost(t, 1))));
    if (t) { const n = onMapOf(T, () => { const at = findSpot(t, T); if (!at || !pay(disc(levelCost(t, 1)))) return null; const b = { id: G.nid++, t, x: at[0], y: at[1], l: 1 }; if (T.id) b.c = T.id; if (T.m !== 'erde') b.m = T.m; G.b.push(b); if (isProd(t)) b.p = pickList(b)[0]; Bauzeit.beginne(b, disc(levelCost(t, 1))); return b; }); if (n) { rebuild(); if (M === OM && T.m === M.id) { unstick(); burst((n.x + 1) * 16, (n.y + 2) * 16, '#d9c39a', 24); snd('build'); } return neuName(t); } }
    const up = G.b.filter(b => (b.c || 0) === T.id && b.t !== 'zentrum' && !rohbau(b) && b.l < maxOf(b)).sort((a, b) => lvEra(BUILD[a.t].u, a.l) - lvEra(BUILD[b.t].u, b.l)).find(b => okPay(disc(levelCost(b.t, b.l + 1))));
    if (up && pay(disc(levelCost(up.t, up.l + 1)))) { up.l++; refreshAge(); return buildName(up.t, up.l, up.ae) + ' Stufe ' + up.l; } return '';
  }
  const levelSum = t => Object.values(levelCost(t, 1)).reduce((a, b) => a + b, 0);
  function townSpot(m) { let b = null, bs = -1; for (let i = 0; i < 700; i++) { const x = m.w / 2 - 90 + rnd(180), y = m.h / 2 - 90 + rnd(180); if (foundErr(m, x, y)) continue; const v = flat(m, x, y) - Math.hypot(x - (m.gx || m.w / 2), y - (m.gy || m.h / 2)) / 300; if (v > bs) { bs = v; b = [x, y]; } } return b; }
  function squads(sec) {
    for (const s of T_().sq) {
      const f = force(s); if (!f) { s.wait = 'Der Trupp ist leer.'; continue; } if (s.trav > 0) { s.trav -= sec; continue; } s.wait = '';
      if (s.o === 'sammeln') { gain(s.r, gather(s) * sec / 60, true); continue; }
      if (s.o === 'reden') { const r = weltOf(s.w).race; if (relOf(r) < 75) addRel(r, .45 * f * sec / 60); else s.wait = 'Mehr geht nur noch, wenn du selbst mit ihnen sprichst.'; continue; }
      if (s.o === 'wache') continue; s.p += sec * f;
      if (s.o === 'kampf') { const D_ = fightT(s.w); if (W(s.w).free) { s.o = 'sammeln'; continue; } if (s.p > D_) { s.p = Math.min(s.p - D_, D_); progress(s.w); gain(weltOf(s.w).res[0], hitGain(weltOf(s.w).res[0]) * 4 / D.spd, true); } }
      if (s.o === 'bauen' && s.p > buildT()) {
        if (s.c == null) { const m = mapOf(s.w), c = disc(foundCost(eigene(), G.age)); if (townsOn(s.w).length) { s.c = townsOn(s.w)[0].id; continue; } if (eigene() >= townMax(G.age)) { s.wait = 'Mehr Städte gehen erst in einem späteren Zeitalter.'; continue; } if (!can(c)) { s.wait = 'Wartet auf Material für die neue Stadt.'; continue; } const at = townSpot(m); if (!at || !pay(c)) { s.wait = 'Findet keinen guten Platz.'; continue; } const T = addTown(m, at[0], at[1]); s.c = T.id; s.p = 0; if (M === m) rebuild(); UI.toast(`Dein Trupp hat ${T.n} auf ${m.name} gegründet!`, 'home'); continue; }
        const n = autoBuild(townOf({ c: s.c })); if (n) { s.p = 0; s.last = n; if (!G.quiet) UI.toast(`${placeName(s)}: ${n} fertig`, 'build'); } else { s.p = buildT(); s.wait = 'Wartet auf Material oder bessere Technik.'; }
      }
    }
  }
  function economy(m) { squads(m * 60); }

  /* ---------- Welten ---------- */
  const goal = id => { const t = weltOf(id).task; return t.kill || t.relikt || 1; }, done = id => { const w = W(id), t = weltOf(id).task; return w.free ? goal(id) : t.kill ? w.kill : t.relikt ? Object.keys(w.teile).length : 0; };
  function progress(id, i) { const w = W(id), t = weltOf(id).task; if (w.free) return; if (t.kill) w.kill++; else if (t.relikt) { if (i == null) for (i = 0; w.teile[i]; i++); w.teile[i] = 1; const m = worlds.get(id); if (m) m.f = m.f.filter(f => f.t !== 'teil' || f.i !== i); } if (done(id) >= goal(id)) liberate(id); }
  function liberate(id) {
    const w = W(id), d = weltOf(id); if (w.free) return; w.free = 1; const m = worlds.get(id); if (m) { m.frei_ = 1; m.mobs = m.mobs.filter(b => !b.feind || b.camp || b.kg); m.shots = []; m.deco = m.deco.filter(x => x.k !== 'lager'); }
    const e = Math.min(11, d.lv), k = Math.sqrt(timeFactor(G.age)); for (const r of d.res) gain(r, amount(r, 4 * k, e), true); gain('sonnenerz', amount('sonnenerz', 3 * k, e), true); gain('relikt', 6 + d.lv, true); if (d.race) addRel(d.race, 30);
    if (d.rnd) { T_().rndFree++; } recalc(); snd('sieg'); const last = id === 'aschenthron', msg = () => UI.toast(d.sieg, 'star'); if (M.id === id) Films.play(last ? 'sieg' : d.boss ? 'boss' : 'frei', { id }, msg); else msg();
  }
  const blocked_ = id => { const b = weltOf(id).blockade; return b && !SECTORS.some(s => s.block === b && T_().sec[s.id]); };
  const addrOk = id => weltOf(id).kern <= room('kern') && !blocked_(id);
  const known = () => [...Object.keys(WELT).filter(w => weltOf(w).kern <= room('kern') + 1).sort((a, b) => WELT[a].kern - WELT[b].kern), ...T_().rnd, ...Object.keys(T_().w).filter(w => FREIA.test(w) && W(w).seen)];
  // Freie Adresse aus fuenf Zeichen: stimmt sie, geht das Tor auf
  const adresse = z => 'a' + z.join('-'), adrErr = z => z.length < 5 ? 'Wähle fünf Zeichen.' : weltOf(adresse(z)).kern > room('kern') ? `So weit reicht die Energie noch nicht. Braucht Energiekern Stufe ${weltOf(adresse(z)).kern}` : '';
  function dial(id) { if (torFern || raid && raid.gate && raid.ruf == null) return UI.toast('Nicht jetzt! Das Tor wird gerade von außen gehalten.', 'star'); if (!M.gate || dialing || !addrOk(id)) return; UI.close(); stop(); dialing = { id, t: 0 }; M.gate.shut = 0; if (!T_().films.dial) { T_().films.dial = 1; dialing = null; Netz.ev({ a: 'torfilm' }); Films.play('erwachen', { id }, () => go(id)); } }
  function go(id) { if (id === 'bunker') return toBunker(true); const m = mapOf(id); enter(m, m.sx, m.sy); }
  function scan() { const n = room('archiv') * 2, l = T_().rnd; l.splice(0, l.length, ...l.filter(x => !W(x).free || townsOn(x).length || T_().sq.some(s => s.w === x))); if (l.filter(x => !W(x).free).length >= n) return UI.toast('Alle Sternkarten sind gerade in Gebrauch. Hilf erst einer dieser Welten.'); if (!pay({ wissen: amount('wissen', 3, G.age) })) return UI.toast('Dafür fehlt Wissen.', 'wissen'); l.push('x' + (G.seed % 997) + '_' + T_().rndN++); snd('good'); }

  /* ---------- Voelker ---------- */
  function addRel(r, n) { if (n < 0) { const v = relLv(r); T_().rel[r] = Math.max(0, relOf(r) + n); if (relLv(r) < v) { recalc(); UI.toast(`${RACES[r].n}: ${RELN[relLv(r)]}`, 'home'); } return; } const a = relLv(r), cap = room('halle') ? 100 : 84; T_().rel[r] = Math.max(0, Math.max(relOf(r), Math.min(cap, relOf(r) + n * Sprache.naehe(r) * (1 + .15 * room('halle'))))); const b = relLv(r); if (b > a) { recalc(); UI.toast(`${RACES[r].n}: ${RELN[b]}`, 'star'); snd('good'); if (b === 3) { if (RACES[r].ship) T_().ships[RACES[r].ship] = 1; Films.play('bund', { race: r }); } } }
  const giftCost = (r, x) => ({ [x]: amount(x, Sprache.kurs(r) * (1.5 + relOf(r) / 22) * Math.sqrt(timeFactor(G.age)), G.age) });
  function gift(r, x) { if (relOf(r) >= 84 && !room('halle')) return UI.toast('Für ein Bündnis braucht ihr die Halle der Völker im Torbunker.'); if (relOf(r) >= 100 || !pay(giftCost(r, x))) return; addRel(r, RACES[r].want.includes(x) ? 6 : 2.5); Sprache.geschenkt(r); snd('good'); }
  function meet(r) { const q = MEET[r], R = RACES[r], pick = n => () => { T_().met[r] = 1; Sprache.treffen(r); addRel(r, n); UI.say({ w: R.lead, x: r, t: [MEETT[r]] }); }; UI.say({ w: R.lead, x: r, t: [Sprache.ERST[r]], pick: [[q[0], pick(q[1])], [q[2], pick(q[3])]] }); }

  /* ---------- Bunker, Labor, Werft ---------- */
  const digCost = () => ({ ...matCost(Math.max(4.4, G.age - .5), 2, 'ruine', 4) });
  function dig() { if (T_().ring !== 1 || !pay(disc(digCost()))) return; T_().ring = 2; recalc(); UI.close(); Films.play('grabung', {}, () => UI.toast('Das Tor ist frei. Jetzt braucht es einen sicheren Ort.', 'star')); }
  function buildRoom(id) { const R = ROOMS[id], l = room(id) + 1; if (l > (R.max || 5) || l > Math.max(1, G.age - 4) || !pay(disc(roomCost(id, l)))) return; T_().rooms[id] = l; recalc(); snd('build'); if (M.id === 'bunker') { const x = P.x, y = P.y; enter(bunker(), x, y); } UI.toast(R.n + (l > 1 ? ' Stufe ' + l : ' ist fertig'), 'build'); }
  const roomMax = () => Math.min(5, Math.max(1, G.age - 4));
  function invent(t) { if (T_().relics[t.id] || room('labor') < t.r || !pay({ relikt: t.c })) return; T_().relics[t.id] = 1; recalc(); snd('level'); UI.toast('Erfunden: ' + t.n, 'relikt'); }
  function buildShip(k) { const S = SHIPS[k]; if (S.ally || room('werft') < S.k || (T_().ships[k] || 0) >= 3 || !pay(disc(shipCost(k)))) return; const first = !Object.keys(T_().ships).length; T_().ships[k] = (T_().ships[k] || 0) + 1; T_().ship = T_().ship || k; snd('sieg'); if (first) { T_().ship = k; Films.play('stapel', { ship: k }); } else UI.toast(S.n + ' ist startbereit', 'rocket'); }
  const power = () => Object.entries(T_().ships).reduce((a, [k, n]) => a + SHIPS[k].pw * n, 0);
  function sortie(id) { const s = SECTORS.find(s => s.id === id), k = T_().ship && T_().ships[T_().ship] ? T_().ship : Object.keys(T_().ships)[0]; if (!s || !k) return; UI.close(); Films.play('start', { ship: k }, () => { const m = genRaum(G.seed + (T_().sec[id] || 0), s); m.ship = k; enter(m, m.sx, m.sy); P.hp = maxHp(); P.a = -1.57; }); }
  function sectorWon() { const s = SECTORS.find(s => s.id === M.sector), n = T_().sec[s.id] = (T_().sec[s.id] || 0) + 1, k = Math.sqrt(timeFactor(G.age)) * (n > 1 ? .5 : 1.5); gain('sonnenerz', amount('sonnenerz', (s.erz ? 6 : 3) * k, Math.min(11, s.lv)), true); gain('relikt', 2 + s.lv / 2 | 0, true); if (s.race) addRel(s.race, n > 1 ? 4 : 15); const f = () => { toBunker(); UI.toast(s.n + ': gewonnen!', 'rocket'); }; if (s.boss && n === 1) Films.play('schlacht', { sec: s.id, ship: M.ship }, f); else f(); }

  const heimflug = () => { const s = SECTORS.find(s => s.id === M.sector); toBunker(); UI.toast(s.n + ': gewonnen!', 'rocket'); };

  /* ---------- Ueberfaelle ---------- */
  let raid = null, bunkerOpf = 0, wutT = 0;
  const guards = T => T_().sq.filter(s => s.o === 'wache' && s.c === T.id && !(s.trav > 0)).reduce((a, s) => a + force(s), 0);
  const da_ = (gate, T) => gate ? M.id === 'bunker' : M.id === T.m && !!M.home && Math.hypot(P.x / 16 - T.x, P.y / 16 - T.y) < 30;
  /* Angriff durch das Tor: Es wird von aussen angewaehlt, dann kommen die Gegner in Wellen. Der Schild haelt je Stufe eine Welle auf. */
  const alarm = () => !!(raid && raid.gate) || !!torFern || M.id === 'bunker' && M.mobs.some(m => m.feind);
  /* Mehrspieler: Einer fuehrt den Angriff, alle anderen im Bunker sehen Tor, Wellen und Schild und koennen den Hebel umlegen. Geht er weg, uebernimmt der Naechste. */
  let torFern = null, torS = 0, rufFern = 0;
  const imBunker = () => [...Netz.leute.values()].find(q => q.id !== Netz.id() && q.k === 'bunker');
  function torFremd(d, q) {
    if (!d) { if (!torFern) return; torFern = null; UI.alarm(null); if (M.id === 'bunker') { if (M.gate) M.gate.shut = 1.5; snd('sieg'); UI.toast('Der Angriff ist abgewehrt!', 'star'); } return; }
    if (raid && raid.gate && raid.ruf == null) return; const neu = !torFern; torFern = { w: d[0], W: d[1], uhr: d[2], sh: d[3], zu: d[4], n: d[5], ge: d[6], q, t: 0 }; if (neu && M.id === 'bunker') { dialing = null; if (!M.gate) M.gate = { o: 0, lit: 0, on: 0 }; UI.close(); UI.toast('Unerwartete Anwahl! Jemand kommt durch das Tor. Stell dich davor!', 'star'); }
  }
  function torFremdTakt(dt) {
    const r = torFern, g = M.gate; if (M.id !== 'bunker') { if (r) { torFern = null; UI.alarm(null); } return; } if (!r) return;
    if ((r.t += dt) > 2.5) { torFern = null; if (r.t < 9 && !Netz.hier().some(q => q.id < Netz.id())) { raid = { gate: 1, t: 400, w: r.w, W: r.W, n: r.n, uhr: r.uhr, sh: r.sh, zu: r.zu, ge: r.ge, l: -1 }; if (raid.w === 0 && raid.uhr == null) raid.uhr = 4; } else UI.alarm(null); return; }
    if (r.uhr != null) r.uhr = Math.max(0, r.uhr - dt); torBild(r, g, dt); UI.alarm(r.w ? `${tr('Welle')} ${r.w} ${tr('von')} ${r.W}` : 'Unerwartete Anwahl!');
  }
  function torBild(r, g, dt) { if (!g) return; g.shut = 1; if ((r.al = (r.al || 0) - dt) < 0) { r.al = 3.2; snd('alarm'); } if (r.w === 0) { const l = Math.min(6, 8 - r.uhr | 0); if (l > g.lit) { g.lit = l; snd('lamp'); } if (r.uhr < 1.6) { if (g.o === 0) snd('gate'); g.o = Math.min(1, g.o + dt); g.on = Math.min(1, Math.max(0, 1.2 - r.uhr)); } } else { g.lit = 6; g.o = g.on = 1; } }
  function torRuf(s) { rufFern = s > 0 ? G.time + s : 0; if (!rufFern) UI.alarm(null); else if (M.id !== 'bunker') { snd('alarm'); } }
  function torAlarm(n) {
    raid = { gate: 1, t: 400, w: 0, W: 2 + Math.min(3, Math.max(0, G.age - 5) >> 1), n: Math.max(2, Math.round(n * .6)), uhr: 8, sh: room('schild'), zu: 0, l: -1 }; bunkerOpf = 0; Militaer.melde('bunker', {}); Militaer.alarm('ALARM'); if (!M.gate) M.gate = { o: 0, lit: 0, on: 0 }; dialing = null; UI.close();
    UI.toast(raid.sh ? 'Unerwartete Anwahl! Schließ den Schild am Leitstand oder stell dich vor das Tor.' : 'Unerwartete Anwahl! Jemand kommt durch das Tor. Stell dich davor!', 'star'); snd('alarm'); UI.alarm('Unerwartete Anwahl!');
  }
  function schildZu() {
    if (torFern) return Netz.ev({ a: 'torhebel' }, { an: torFern.q });
    if (!raid || !raid.gate) return UI.toast(room('schild') ? `Der Schild ist bereit. Er hält ${room('schild')} Wellen auf, wenn jemand das Tor von außen öffnet.` : 'Hier schließt du den Schild vor dem Tor. Dafür braucht es erst den Schildraum.', 'door');
    if (!raid.sh) return UI.toast('Der Schild hat keine Kraft mehr. Kämpfen!', 'door'); raid.zu = raid.zu ? 0 : 1; snd('door'); UI.toast(raid.zu ? 'Der Schild ist geschlossen.' : 'Der Schild ist offen.', 'door');
  }
  // Kommt niemand gegen die Angreifer an, erwischt es die Leute im Bunker
  const imWeg = dt => { if (!M.mobs.some(m => m.feind)) { wutT = 0; return; } if ((wutT += dt) < 13) return; wutT = 0; if (bunkerOpf < 3 + (G.age >> 2)) { bunkerOpf++; const n = (M.folk || []).find(n => n.mensch && M.mobs.some(m => m.feind && Math.hypot(m.x - n.x, m.y - n.y) < 170)); if (n) { M.folk = M.folk.filter(x => x !== n); burst(n.x, n.y - 8, '#b01c12', 16); snd('ouch'); } Not.opfer(G.towns[0], 'bunker'); } };
  function torTakt(dt) {
    imWeg(dt); const r = raid; torBild(r, M.gate, dt); if (Netz.an && (torS -= dt) <= 0) { torS = .5; Netz.ev({ a: 'tor', d: [r.w, r.W, r.uhr, r.sh, r.zu, r.n, r.ge || 0] }, { k: M.nk }); }
    if (r.uhr != null) {
      if ((r.uhr -= dt) > 0) return; r.uhr = null; r.w++; const x = M.gx * 16 + 8, y = (M.gy + 1.6) * 16; UI.alarm(`${tr('Welle')} ${r.w} ${tr('von')} ${r.W}`);
      if (r.zu && r.sh > 0) { r.sh--; r.ge = (r.ge || 0) + 1; for (let i = 0; i < 5; i++) burst(x + (i - 2) * 12, y - 20, '#8fe0d0', 14); snd('dumpf'); UI.toast(r.sh ? `Der Schild hält! Noch Kraft für ${r.sh} ${r.sh > 1 ? 'Wellen' : 'Welle'}.` : 'Der Schild hält, aber jetzt ist er leer.', 'door'); if (!r.sh) r.zu = 0; r.uhr = 4.5; if (r.w >= r.W) return geschafft(); return; }
      const lv = Math.min(G.age, G.gear.weapon); for (let i = 0; i < r.n + r.w - 1; i++) spawn(i % 3 === 2 ? 'lanze' : i % 4 === 3 ? 'gluthund' : 'garde', x + (i % 5 - 2) * 12, y + (i / 5 | 0) * 12, lv, { angry: 1 }); if (r.w === r.W) spawn('schmied', x, y + 6, lv, { angry: 1 });
      burst(x, y, '#ffd06a', 30); snd('ouch'); return;
    }
    if (!M.mobs.some(m => m.feind)) { if (r.w >= r.W) geschafft(); else { r.uhr = 5; UI.toast('Geschafft, aber das Tor ist noch offen. Gleich kommt die nächste Welle!', 'star'); } }
  }
  function geschafft() { if (Netz.an) Netz.ev({ a: 'tor' }, { k: M.nk }); const r = raid, k = r.W - (r.ge || 0) * .5; raid = null; UI.alarm(null); const a = amount('wissen', 2 + k, G.age), b = 2 + Math.round(k * 1.5); gain('wissen', a, true); gain('relikt', b, true); G.st.tor = (G.st.tor || 0) + 1; Militaer.melde('bunkgut'); M.gate.shut = 1.5; snd('sieg'); UI.toast(`Der Angriff ist abgewehrt! +${fmt(a)} Wissen, +${b} Relikte`, 'star'); save(); }
  // Du bist woanders: kurze Frist, um in den Bunker zu kommen
  function fernAlarm(n, los) { raid = { gate: 1, ruf: 50, n, los, t: 1e9 }; if (Netz.an) Netz.ev({ a: 'torruf', s: 50 }); snd('alarm'); Militaer.melde('bunker', {}, 'x'); }
  function rufTakt(dt) { const r = raid, q = Netz.an && imBunker(); if (M.id === 'bunker' || q) { raid = null; UI.alarm(null); if (Netz.an) Netz.ev({ a: 'torruf', s: 0 }); return q && M.id !== 'bunker' ? Netz.ev({ a: 'raid', gate: 1, T: G.towns[0].id, n: r.n }, { an: q.id }) : torAlarm(r.n); } r.ruf -= dt; UI.alarm(`Angriff auf das Tor in ${Math.max(0, Math.ceil(r.ruf))}`, 1); if (r.ruf <= 0) { raid = null; UI.alarm(null); r.los(); } }
  function ueberfall(gate, T, n, o, q) {   // hier und jetzt, beim Spieler
    if (!da_(gate, T)) return; if (gate) return torAlarm(n);
    if (o) return los_({ T, n, o, a: Math.random() * 6.283 });
    // Raeuber werden angekuendigt: Erst sieht man sie kommen, dann sind sie da
    raid = { T, n, a: Math.random() * 6.283, warn: Schutz.vorlauf(T), halt: 0, tot: 0, t: 100, sicher: 0, ...(q || {}) }; const r = tr(Schutz.richtung(raid.a)); snd(Schutz.glockeB(T) ? 'glocke' : 'horn'); Militaer.melde('raub', { S: T.n }, 't' + T.id); UI.toast(tr('Räuber kommen! Aus dem {R}, auf {S} zu.').replace('{R}', r).replace('{S}', T.n), 'star');
  }
  // Jetzt sind sie da: ausserhalb der Mauer, alle aus einer Richtung
  function los_(r) {
    const { T, n, o, a } = r, R = Math.max(17, Schutz.radius(T) + 5); let k = 0; for (let i = 0; i < 160 && k < n; i++) { const w = a + (Math.random() - .5) * (.7 + i / 60), d = R + (i % 9) * .7, x = T.x + Math.cos(w) * d, y = T.y + Math.sin(w) * d; if (!solid(x | 0, y | 0) && (i > 130 || Schutz.hin(T, x | 0, y | 0) >= 0)) { spawn(o ? o.k[k % 3] : M.welt ? 'garde' : Arten.raub(k), x * 16, y * 16, o ? o.lv : Math.min(G.age, G.gear.weapon), { raid: 1 }); k++; } }
    if (!k) { raid = null; if (o) Krieg.abgewehrt(true, T, o.id); return; } raid = Object.assign(r, { warn: null, t: o ? 260 : 130, halt: 0 }); Schutz.beginn(T, o ? o.lv : Math.min(G.age, G.gear.weapon)); UI.toast(o ? tr('{K} greift {S} an!').replace('{K}', tr(o.n)).replace('{S}', T.n) : `Räuber überfallen ${T.n}!`, 'star'); snd(o ? 'horn' : 'ouch');
  }
  function warnTakt(dt) {
    const r = raid; if (!da_(false, r.T)) { raid = null; UI.alarm(null); if (!r.fest) verlust(false, r.T, r.n); return; } r.warn -= dt; UI.alarm(tr('Räuber aus dem {R}: noch {N} s').replace('{R}', tr(Schutz.richtung(r.a))).replace('{N}', Math.max(0, Math.ceil(r.warn))), 0); if (r.warn <= 0) { UI.alarm(null); los_(r); }
  }
  const eins_ = L => L[rnd(L.length)] || G.towns[0], torN = () => Math.max(1, Math.round((3 + G.age * .7) * (1 - .15 * room('schild'))));
  // Jemand kommt durch das Tor: Die Regie des Militaers waehlt den Zeitpunkt
  const bunkerZiel = () => !!(best('bunker') && Object.values(T_().w).some(w => w.free) && !raid && !torFern && !rufFern && !dialing);
  function bunkerAngriff() { const n = torN(), T = G.towns[0]; if (Netz.an && !da_(1, T)) { const q = [...Netz.leute.values()].find(q => q.id !== Netz.id() && q.k === 'bunker'); if (q) return Netz.ev({ a: 'raid', gate: 1, T: T.id, n }, { an: q.id }); } if (da_(1, T)) return ueberfall(1, T, n); if (Netz.an || !M.ship) return fernAlarm(n, () => verlust(1, T, n)); verlust(1, T, n); }
  function raids(dt) {
    if (!Opt.get('raids') || !unruhig() || G.cit.length < 6 || D.god) return; if ((T_().raidT -= dt / Math.max(.4, 1 + Politik.eff('raub'))) > 0 || raid || !Netz.an && (scene || dialing || UI.modal())) return; T_().raidT = 800 + Math.random() * 600; if (G.hr.an || G.towns.some(T => T.bl)) { T_().raidT = 150; return; }
    const gate = best('bunker') && Object.values(T_().w).some(w => w.free) && Math.random() < .3, T = eins_(G.towns.filter(t => !t.bes && !t.bl)), n = gate ? torN() : Schutz.zahl();
    if (Netz.an && !da_(gate, T)) { const q = [...Netz.leute.values()].find(q => q.id !== Netz.id() && q.x != null && (gate ? q.k === 'bunker' : q.k === T.m && Math.hypot(q.x / 16 - T.x, q.y / 16 - T.y) < 30)); if (q) return Netz.ev({ a: 'raid', gate: gate ? 1 : 0, T: T.id, n }, { an: q.id }); }
    if (da_(gate, T)) return ueberfall(gate, T, n);
    if (gate && (Netz.an || !M.ship)) return fernAlarm(n, () => verlust(gate, T, n)); verlust(gate, T, n);
  }
  function verlust(gate, T, n) {
    const def = (gate ? room('schild') * 2 + guards(G.towns[0]) * 2 + team().length * 2 : Schutz.wert(T).n - 1.5) + 1.5, where_ = gate ? 'den Torbunker' : T.n;
    if (def >= n) return Militaer.melde(gate ? 'bunkgut' : 'raubab', { S: T.n }); Militaer.melde(gate ? 'bunkweg' : 'raubweg', { S: T.n }, gate ? null : 't' + T.id); if (gate) for (let i = Math.max(1, Math.round(1 + Math.random() * 2 * (1 - Politik.eff('opfer')))); i--;) Not.opfer(T, 'bunker'); const L = Object.keys(G.res).filter(r => RES[r] && r !== 'wissen' && have(r) > 40).sort(() => Math.random() - .5).slice(0, 2); if (!L.length) return; for (const r of L) G.res[r] *= .97; UI.toast(`Überfall auf ${where_}: Etwas ${L.map(r => RES[r].n).join(' und ')} ist weg. Türme, Mauern und Trupps helfen dagegen.`, 'home'); if (!gate && Math.random() < .45) Not.opfer(T);
  }
  function spawn(k, x, y, lv, o) { const m = Object.assign(mkMob(k, x, y, Math.max(0, lv)), { feind: 1 }, o); M.mobs.push(m); return m; }
  function camps() { // Raeuberlager fuellen sich, wenn man in die Naehe kommt. Auf fremden Welten sitzen dort die Gegner dieser Welt.
    const We = M.welt && weltOf(M.id); for (const f of M.f) if (f.t === 'camp') { const d = Math.hypot(f.x - P.x, f.y - P.y); if (d < 330 && !f.on && (We || unruhig()) && (T_().camps[f.id] || 0) < G.time) { f.on = 1; if (M.mobs.some(m => m.camp === f.id)) continue; const lv = We ? We.lv : Math.min(G.age, G.gear.weapon); for (let i = 0; i < 3 + Math.min(4, G.age >> 1); i++) for (let t = 0; t < 12; t++) { const x = f.x + (Math.random() - .5) * 90, y = f.y + (Math.random() - .3) * 70; if (!solid(x >> 4, y >> 4)) { spawn(We ? We.mobs[i % We.mobs.length] : Arten.raub(i), x, y, lv, { camp: f.id }); break; } } } else if (f.on && d > 700) { f.on = 0; M.mobs = M.mobs.filter(m => m.camp !== f.id || m.ow); } }
  }

  /* ---------- Kampf ---------- */
  const gun = () => !!(M && (M.ship || room('waffen'))), RNG = 128;
  const hostile = m => m.feind || !MOBINFO[m.k].flee;
  function aim(mb) { const R = M.ship ? 250 : RNG; if (P.hunt && Math.hypot(P.hunt.x - P.x, P.hunt.y - P.y) < R) return P.hunt; let b = null, bd = R; for (const m of M.mobs) if (hostile(m) || m === mb) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; b = m; } } return b; }
  function shot(x, y, a, sp, o) { Netz.schuss(x, y, a, sp, o); (M.shots || (M.shots = [])).push(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 1.6 }, o)); if (M.shots.length > 160) M.shots.shift(); }
  function fire(e, atk) {
    P.swing = M.ship ? .24 : .34; const a = e ? Math.atan2(e.y - P.y, e.x - P.x) : M.ship ? P.a : [1.57, -1.57, 0, 3.14][P.dir]; if (e && !M.ship) face(e.x - P.x, e.y - P.y); if (e && M.ship) P.a = a; const d = atk * (M.ship ? .8 : .6 + .2 * room('waffen')) * (D.god ? 50 : 1);
    for (let i = 0; i < (T_().relics.echo ? 2 : 1); i++) shot(P.x + Math.cos(a) * 8, P.y - (M.ship ? 0 : 6) + Math.sin(a) * 8, a + (i ? .09 : 0), M.ship ? 380 : 270, { d, own: 1, c: '#ffd06a' }); snd('fire');
  }
  function damage(m, d) { d = Arten.schaden(m, d); if (m.ow) { Netz.treffer(m, d); float(m.x, m.y - 14, fmt(Math.max(1, d)), null, '#ffd45c'); return; } m.hp -= d; m.hurt = m.boss || MOBINFO[m.k].boss ? 0 : .12; m.fl = .12; m.angry = 1; float(m.x, m.y - 14, fmt(Math.max(1, d)), null, '#ffd45c'); if (m.hp <= 0) { Arten.tot(m); killMob(m); } }
  function shots(dt) {
    const L = M.shots; if (!L || !L.length) return;
    for (const s of L) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (s.t <= 0) continue; const g = gB(M, (s.y >> 4) * M.w + (s.x >> 4)); if (g === 12 || g === 19 || g === undefined) { s.t = 0; continue; } const n = nodeAt(s.x >> 4, (s.y + 4) >> 4); if (n && n.k !== 'block' && !M.ship) { s.t = 0; burst(s.x, s.y, s.c, 3); continue; }
      if (s.own) { for (const m of M.mobs) { const r = MOBINFO[m.k].boss ? 24 : M.ship ? 14 : 11, cy = M.ship ? m.y : m.y - (MOBINFO[m.k].boss ? 18 : 7); if (Math.abs(m.x - s.x) < r && Math.abs(cy - s.y) < r) { s.t = 0; burst(s.x, s.y, '#ffd06a', 5); if (!s.geist) { damage(m, s.d); Krieg.blutM(m); Krieg.platzt(s); } schlag(m, 1); break; } } }
      else if (Krieg.geschoss(s) || Militaer.geschoss(s)) s.t = 0;
      else if (Math.abs(P.x - s.x) < (M.ship ? 12 : 7) && Math.abs(P.y - (M.ship ? 0 : 7) - s.y) < (M.ship ? 12 : 10)) { s.t = 0; if (s.m) hurt(s.m); }
    }
    M.shots = L.filter(s => s.t > 0);
  }
  function move(m, dt, fly) { const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt; if (m.vx) m.flip = m.vx < 0; const bad = (x, y) => fly ? x < 24 || y < 24 || x > M.w * 16 - 24 || y > M.h * 16 - 24 : solid(x >> 4, y >> 4); let hit = false; if (!bad(nx, m.y)) m.x = nx; else hit = true; if (!bad(m.x, ny)) m.y = ny; else hit = true; return hit; }
  function ai(m, dt, dx, dy, d, ich) {
    if (m.zahm) { Verlies.zahm(m, dt); return true; } const I = MOBINFO[m.k]; if (!(m.feind || I.rng || I.boss)) return false; m.fl = (m.fl || 0) - dt; if (d > 560 && !m.raid) return true; if (Arten.takt(m, dt, dx, dy, d, ich)) return true; const fly = I.ship || I.fly, see = d < (M.ship ? 400 : I.boss ? 200 : 145) || (m.angry && d < 320); m.cd -= dt;
    let vx = 0, vy = 0; const ux = dx / d, uy = dy / d; if (m.lahm > 0) { m.vx = m.vy = 0; if (ich && d < 13) hurt(m); return true; }
    if (m.hurt > 0) { vx = m.vx * .8; vy = m.vy * .8; }
    else if (m.raid && raid && raid.T && d > 130) { const tx = raid.T.x * 16 + 8 - m.x, ty = raid.T.y * 16 + 20 - m.y, q = Math.hypot(tx, ty) || 1; if (q < 44) { if (!raid.o) { steal(m); if (!raid.sicher && (raid.tot || 0) < (G.cit.length < 14 ? 1 : 2) && Math.random() < .5) { raid.tot = (raid.tot || 0) + 1; Not.opfer(raid.T); } return true; } if ((raid.wut = (raid.wut || 0) + dt) > 16) { raid.wut = 0; Militaer.wueten(raid.T); } if ((raid.halt += dt) > 90) raid.t = -1; m.vx = m.vy = 0; return true; } const Z = fly ? null : Schutz.weg(m, raid.T); vx = (Z ? Z[0] : tx / q) * I.sp; vy = (Z ? Z[1] : ty / q) * I.sp; if (m.side > 0) { m.side -= dt; [vx, vy] = [-vy * m.sg, vx * m.sg]; } }
    else if (see) {
      const R = I.rng || 0; if (R) { const k = d > R * .8 ? 1 : d < R * .45 ? -1 : 0, st = Math.sin(m.an * .9 + m.max) > 0 ? .55 : -.55; vx = (ux * k - uy * st * (k ? .3 : 1)) * I.sp; vy = (uy * k + ux * st * (k ? .3 : 1)) * I.sp; if (m.cd <= 0 && d < R) { m.cd = (I.boss ? 1.5 : 1.7) + Math.random() * .8; const a = Math.atan2(dy - (M.ship ? 0 : 7), dx), n = m.k === 'krone' ? 9 : m.mini ? 5 : m.k === 'dorn' ? 2 : m.k === 'fuerst' ? 3 + (m.hp < m.max / 2 ? 2 : 0) : 1; for (let i = 0; i < n; i++) shot(m.x, m.y - (M.ship ? 0 : I.boss ? 26 : 8), m.k === 'krone' && m.ring ? i / n * 6.283 : a + (i - (n - 1) / 2) * .22, M.ship ? 190 : 125, { m, c: '#f07a30' }); m.ring = !m.ring; snd('fire2'); } }
      else { vx = ux * I.sp; vy = uy * I.sp; if (I.boss) { m.rush = (m.rush == null ? 3 : m.rush) - dt; if (m.rush < 0) { vx *= 4.5; vy *= 4.5; if (m.rush < -.7) m.rush = 2.4 + Math.random() * 2; } } }
      if (I.boss && !m.half && m.hp < m.max * .5) { m.half = 1; for (let i = 0; i < 4; i++) { const a = i * 1.57, x = m.x + Math.cos(a) * 34, y = m.y + Math.sin(a) * 34; if (fly || !solid(x >> 4, y >> 4)) spawn(I.brut || (M.tempel != null ? Tempel.wach(M.tempel) : 'garde'), x, y, m.lv, m.kg ? { kg: m.kg } : null); } UI.toast((m.name || I.n) + ' ruft Verstärkung!', 'star'); }
    } else { if ((m.t -= dt) <= 0) { m.t = 1.5 + Math.random() * 2; const a = Math.random() * 6.283, s = Math.random() < .5 ? 0 : I.sp * .35; m.wx = Math.cos(a) * s; m.wy = Math.sin(a) * s; } vx = m.wx || 0; vy = m.wy || 0; }
    if (m.raid && raid && raid.T && raid.warn == null && Schutz.halt(m, dt, vx, vy, raid.T)) { m.vx = m.vy = 0; m.cd = Math.max(m.cd, .3); return true; }
    m.vx = vx; m.vy = vy; if (move(m, dt, fly)) { m.t = 0; if (m.raid && !(m.side > 0)) { m.side = .7; m.sg = Math.random() < .5 ? 1 : -1; } } if (ich && d < (I.boss ? 26 : M.ship ? 16 : 13)) hurt(m); return true;
  }
  function steal(m) { M.mobs.splice(M.mobs.indexOf(m), 1); const L = Object.keys(G.res).filter(r => RES[r] && r !== 'wissen' && have(r) > 60), r = L[rnd(L.length)]; if (r) { G.res[r] *= .99; UI.toast(`Ein Räuber ist mit etwas ${RES[r].n} entkommen.`, r); } }
  function kill(m) {   // true: Beute ist hier schon vergeben
    if (!m.feind) return !!M.verlies && Verlies.tot(m); burst(m.x, m.y, m.k === 'kaefer' ? '#c25b3a' : '#f07a30', 14); snd('good'); const e = Math.max(0, Math.min(G.age, m.lv)), drop = (r, n, i = 0) => { n = Math.max(1, Math.round(n)); gain(r, n); float(m.x, m.y - 8 - i * 9, '+' + fmt(n), r); };
    if (M.verlies) return Verlies.tot(m, drop); if (M.tempel != null && MOBINFO[m.k].boss) { Tempel.tot(m, drop); return true; }
    if (Militaer.eigen(m.camp)) { Militaer.tot(m); return true; }
    if (m.wd) { drop('fell', hitGain('fell') * 3 / D.spd); if (!M.mobs.some(x => x.wd === m.wd)) UI.toast('Geschafft! Die Räuber sind weg. Rede jetzt mit den Leuten.', 'star'); return true; }
    if (m.kg) { Koenig.tot(m, drop); return true; }
    if (m.camp) { drop('fell', hitGain('fell') * 4 / D.spd); if (!M.mobs.some(x => x.camp === m.camp)) { T_().camps[m.camp] = G.time + 1500; const f = M.f.find(f => f.id === m.camp) || { x: m.x, y: m.y }; f.on = 0; Koenig.lager(f); const L = Object.keys(MATS[e]).filter(r => G.seen[r]), l = { wissen: amount('wissen', 2, e), nahrung: amount('nahrung', 2, e) }; for (let i = 0; i < 2 && L.length; i++) { const r = L[rnd(L.length)]; l[r] = amount(r, 2.5, e); } let i = 0; for (const r in l) { gain(r, l[r]); float(f.x, f.y - 10 - i++ * 9, '+' + fmt(l[r]), r); } G.st.camp = (G.st.camp || 0) + 1; UI.toast(M.welt ? 'Das Lager ist leer. Die Beute gehört dir!' : 'Das Räuberlager ist leer. Die Beute gehört dir!', 'star'); } if (M.welt && weltOf(M.id).task.kill) progress(M.id); return true; }
    if (m.raid || M.id === 'bunker') { drop('wissen', amount('wissen', .4, e)); return true; }
    if (M.ship) { drop('sonnenerz', amount('sonnenerz', MOBINFO[m.k].boss ? 3 : .3, e)); return true; }
    if (M.welt) { drop(M.res, hitGain(M.res) * 5 / D.spd); if (Math.random() < .3) drop('relikt', 1, 1); if (m.mini) { W(M.id).mini = 1; const n = 5 + M.lv; gain('relikt', n); float(m.x, m.y - 26, '+' + n, 'relikt'); gain('wissen', amount('wissen', 6, G.age)); burst(m.x, m.y - 10, '#ffd45c', 40); UI.toast((m.name || MOBINFO[m.k].n) + ' ist besiegt!', 'star'); if (weltOf(M.id).task.kill) progress(M.id); } else if (MOBINFO[m.k].boss) { if (weltOf(M.id).task.boss && m.boss) liberate(M.id); } else if (weltOf(M.id).task.kill) progress(M.id); return true; } return true;
  }
  function down() { if (M.verlies) { Verlies.umgekippt(); return true; } if (M.ship) { UI.toast('Dein Schiff ist schwer getroffen. Der Autopilot bringt dich heim.', 'rocket'); toBunker(); P.hp = maxHp(); return true; } if (M.welt) { UI.toast('Dein Team hat dich durch das Tor zurückgezogen.', 'home'); toBunker(true); P.hp = maxHp(); return true; } if (M.id === 'bunker') { P.hp = maxHp(); M.mobs = M.mobs.filter(m => m.ow); raid = null; UI.alarm(null); toBunker(); M.gate = { o: 0, lit: 0, on: 0 }; UI.toast('Deine Leute haben die Angreifer zurückgedrängt.', 'home'); return true; } return false; }

  /* ---------- Benutzen ---------- */
  const NEAR = { ...Tempel.WAS, verlies: 'Hinein', vraus: 'Hinaus', vhort: 'Öffnen', vding: 'Nehmen', ...Grotte.WAS, stor: 'Tor', harfe: 'Wählen', hebel: 'Schild', npc: 'Reden', teil: 'Nehmen', schrein: 'Berühren', plan: 'Ausbauen', raum: 'Ansehen', lift: 'Aufzug', ruine: 'Ansehen', camp: 'Lager', wander: 'Reden', burg: 'Ansehen', dorf: 'Reden', aufgabe: 'Nehmen' };
  const hidden = f => f.t === 'aufgabe' ? Neben.weg(f) : f.t[0] === 'v' ? Verlies.versteckt(f) : Tempel.versteckt(f) || Grotte.versteckt(f) ? true : f.t === 'schrein' ? !!G.opened[f.id] : f.t === 'camp' ? true : f.t === 'ruine' ? T_().ring > 1 : f.t === 'burg' ? (Koenig.hol(f.kg) || {}).st !== 0 : false;
  const label = f => f.t === 'aufgabe' ? Neben.label(f) : f.t === 'vding' ? f.l : f.t === 'tempel' && !Tempel.auf(f.i) ? 'Ansehen' : NEAR[f.t];
  function use(f) {
    if (!NEAR[f.t]) return false; if (dialing) return true; if (f.los) { f.los(f); return true; } if (f.t === 'aufgabe') return Neben.use(f); if (Tempel.use(f) || Grotte.use(f) || Verlies.use(f)) return true;
    if (f.t === 'burg') { if ((Koenig.hol(f.kg) || {}).st !== 1) { snd('door'); UI.open('koenig', f.kg); } }
    else if (f.t === 'dorf') { snd('door'); UI.open('dorf', f.df); }
    else if (f.t === 'wander') Wander.talk(f.g);
    else if (f.t === 'stor') { if (M.welt) dial('bunker'); else UI.open('reich', 'tor'); }
    else if (f.t === 'hebel') schildZu();
    else if (f.t === 'harfe') { snd('gate'); UI.open('reich', 'tor'); }
    else if (f.t === 'npc') { if (!T_().met[f.race]) meet(f.race); else Sprache.rede(f.race); }
    else if (f.t === 'teil') { progress(M.id, f.i); M.f = M.f.filter(x => x !== f); burst(f.x, f.y - 6, '#8fe0d0', 20); snd('good'); if (!W(M.id).free) UI.toast(`${done(M.id)} von ${goal(M.id)} Teilen gefunden`, 'relikt'); }
    else if (f.t === 'schrein') { G.opened[f.id] = 1; const n = 2 + rnd(3) + (M.lv > 8 ? 2 : 0); gain('relikt', n); gain('wissen', amount('wissen', 2, G.age)); float(f.x, f.y - 20, '+' + n, 'relikt'); burst(f.x, f.y - 12, '#8fe0d0', 26); snd('good'); }
    else if (f.t === 'plan' || f.t === 'raum') UI.open('raum', f.room);
    else if (f.t === 'lift') surface();
    else if (f.t === 'ruine') { if (G.age < 5) UI.toast(['Der Sand ist hier warm. Sogar nachts.', 'Unter dem Sand summt etwas, ganz leise. Im Takt.'][rnd(2)], 'star'); else { if (!T_().ring) { T_().ring = 1; snd('neu'); } UI.open('ruine'); } }
    return true;
  }

  /* ---------- Quests ---------- */
  function prog(n) {
    if (!n.g) return qProg(n); const g = T_(); switch (n.g) {
      case 'ring': return [g.ring, n.n]; case 'seen': return [W(n.w).seen ? 1 : 0, 1]; case 'free': return [done(n.w), goal(n.w)]; case 'team': return [team().length, n.n]; case 'room': return [room(n.w), n.n]; case 'offtown': return [G.towns.filter(t => t.m !== 'erde').length, n.n];
      case 'rel': return n.n > 1 ? [Object.keys(RACES).filter(r => relOf(r) >= n.v).length, n.n] : [Math.floor(Math.max(0, ...Object.keys(RACES).map(relOf))), n.v]; case 'ships': return [Object.values(g.ships).reduce((a, b) => a + b, 0), n.n]; case 'sector': return [g.sec[n.w] ? 1 : 0, 1]; case 'rnd': return [g.rndFree, n.n]; } return [0, 1];
  }
  const quest = () => { const q = GSTORY[T_().q]; return q && G.age >= q.age ? q : null; };
  function checkQuest_() {
    const q = quest(); if (!q) return; if (T_().told !== T_().q) { T_().told = T_().q; UI.story(q); return; } const [a, b] = prog(q.need); if (a < b || (q.need.g === 'free' && !W(q.need.w).free) || !Netz.leiter()) return;
    const e = Math.max(0, G.age), k = Math.sqrt(timeFactor(e)) * 1.6, rew = { wissen: amount('wissen', q.r * k, e) }; if (e > 5) { rew.sonnenerz = amount('sonnenerz', q.r * .4 * k, e); rew.relikt = 1 + Math.round(q.r); } for (const r in rew) gain(r, rew[r], true); T_().q++; snd('good'); UI.questDone(q, rew);
  }

  /* Mehrspieler: ein anderer hat etwas an den Welten veraendert */
  let sig = '';
  function abgleich() {
    recalc(); for (const m of new Set([...worlds.values(), M])) { if (!m.welt) continue; const w = W(m.id); m.f = m.f.filter(f => f.t !== 'teil' || !w.teile[f.i] && !w.free); if (w.free && !m.frei_) { m.frei_ = 1; m.mobs = m.mobs.filter(b => !b.feind); m.shots = []; m.deco = m.deco.filter(x => x.k !== 'lager'); if (m === M) { const d = weltOf(m.id), msg = () => UI.toast(d.sieg, 'star'); Films.play(m.id === 'aschenthron' ? 'sieg' : d.boss ? 'boss' : 'frei', { id: m.id }, msg); } } }
    const s = JSON.stringify(T_().rooms); if (s !== sig) { sig = s; if (M.id === 'bunker' && bunkerMap && bunkerMap.sig !== s) { const x = P.x, y = P.y; enter(bunker(), x, y); } }
  }

  /* ---------- Takt ---------- */
  function tick(dt) { Versorg.tick(dt); Militaer.tick(dt); if (Netz.leiter()) raids(dt); if (M.weit) camps(); Koenig.tick(dt); Dorf.tick(dt); Neben.tick(dt); Freizeit.tick(); Krieg.tick(dt); Politik.tick(dt); Tempel.tick(dt); Grotte.tick(dt); Verlies.tick(dt); Tiere.tick(dt); if (Netz.an || !scene && !UI.talking()) checkQuest_(); if (torFern) torFremdTakt(dt); if (rufFern && !raid && !torFern) { const s = rufFern - G.time; if (s <= 0 || s > 60) torRuf(0); else if (M.id !== 'bunker') UI.alarm(`Angriff auf das Tor in ${Math.ceil(s)}`, 1); } if (raid && raid.ruf != null) { if (!scene || Netz.an) rufTakt(dt); } else if (raid && raid.gate) { if (M.id !== 'bunker') { raid = null; UI.alarm(null); } else torTakt(dt); } else if (raid && raid.warn != null) { if (!scene || Netz.an) warnTakt(dt); } else if (raid && raid.o && ((raid.t -= dt) < 0 || !M.mobs.some(m => m.raid))) { const r = raid; raid = null; Schutz.ende(); const da = M.mobs.some(m => m.raid); M.mobs = M.mobs.filter(m => !m.raid || m.ow); Krieg.abgewehrt(!da, r.T, r.o.id); } else if (raid && !raid.o && ((raid.t -= dt) < 0 || !M.mobs.some(m => m.feind))) { if (raid.t >= 0) { const n = amount('wissen', 2, G.age); gain('wissen', n, true); UI.toast(`Überfall abgewehrt! +${fmt(n)} Wissen`, 'star'); G.gt.rz = (G.gt.rz || 0) + 1; Not.melde('raub', raid); } M.mobs = M.mobs.filter(m => !m.raid || m.ow); Schutz.ende(); raid = null; } }
  function update(dt) {
    shots(dt); const g = M.gate; if (g) { if (dialing) { dialing.t += dt * (D.spd > 1 ? 2 : 1); const t = dialing.t; const l = Math.min(6, t / .3 | 0); if (l > g.lit) snd('lamp'); g.lit = Math.max(g.lit, l); g.o = Math.max(g.o, Math.min(1, (t - 1.6) * 1.1)); if (t > 2.3) g.on = Math.min(1, (t - 2.3) * 1.1); if (t > 2.1 && !dialing.sn) { dialing.sn = 1; snd('gate'); } if (t > 3.6) { const id = dialing.id; dialing = null; go(id); return; } } else if (g.shut > 0) g.shut -= dt; else if (g.lit || g.o > 0) { g.on = Math.max(0, g.on - dt); g.o = Math.max(0, g.o - dt * .6); if (g.o <= 0) g.lit = 0; } }
    if (M.ship) { if (P.moving) P.a = turn(P.a, Math.atan2(P.vy || 0, P.vx || 1), dt * 7); if (!M.mobs.some(m => m.feind) && Netz.wirt() && !Netz.wartet()) { if ((winT += dt) > 1.6) { winT = -1e9; Netz.ev({ a: 'sieg' }, { k: M.nk }); sectorWon(); return; } } }
    const atk = 4 * Math.pow(1.5, G.gear.weapon) * mult.a; mates.forEach((a, i) => {
      const sh = !!a.k, tx = P.x + (sh ? Math.cos(P.a + 2.3 + (i % 2) * 1.7) * (54 + (i >> 1) * 34) : [-16, 16, -26, 26][i]), ty = P.y + (sh ? Math.sin(P.a + 2.3 + (i % 2) * 1.7) * (54 + (i >> 1) * 34) : 8 + (i >> 1) * 8), d = Math.hypot(tx - a.x, ty - a.y); a.mv = d > 5; if (d > 260) { a.x = tx; a.y = ty; } else if (a.mv) { const s = Math.min(d / dt, (sh ? 110 : 60) + d * 1.4), vx = (tx - a.x) / d, vy = (ty - a.y) / d; a.x += vx * s * dt; a.y += vy * s * dt; if (sh) a.a = turn(a.a, Math.atan2(vy, vx), dt * 5); else { a.d = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1; a.fr += dt * 9; } }
      if ((a.cd -= dt) <= 0) { let b = null, bd = sh ? 230 : 125; for (const m of M.mobs) if (m.feind) { const q = Math.hypot(m.x - a.x, m.y - a.y); if (q < bd) { bd = q; b = m; } } a.cd = b ? .9 + Math.random() * .4 : .3; if (b) { const an = Math.atan2(b.y - a.y, b.x - a.x); if (sh) a.a = an; shot(a.x, a.y - (sh ? 0 : 6), an, sh ? 360 : 240, { own: 1, d: atk * (sh ? .25 * SHIPS[a.k].dmg : .3), c: '#9fe8dc' }); } }
    });
    Schutz.update(dt); Militaer.update(dt);
    if (M.waffe && room('waffen') && (gunT -= dt) <= 0) { gunT = .8; for (const [x, y] of M.waffe) { let t = null, bd = 190; for (const m of M.mobs) if (m.feind && !m.ow) { const q = Math.hypot(m.x - x, m.y - y); if (q < bd) { bd = q; t = m; } } if (t) shot(x, y - 8, Math.atan2(t.y - 6 - y + 8, t.x - x), 280, { own: 1, d: t.max * (.04 + .02 * room('waffen')), c: '#ffb45c' }); } }
    if (M.alarm) { const an = alarm(), p = tmA += dt; if (an || M.alarmAn) { M.alarmAn = an; for (const l of M.alarm) l.a = an ? .55 + Math.sin(p * 6) * .45 : .01; for (const l of M.lights) if (!M.alarm.includes(l)) { l.c = an && l.c0 == null ? [255, 120, 80] : l.c0; l.a = an ? l.a0 * (.62 + Math.sin(p * 6) * .14) : l.a0; } } }
    for (const n of M.folk || []) { if (n.w > 0) { n.w -= dt; n.vx = n.vy = 0; if (n.w <= 0) { const a = Math.random() * 6.283; n.vx = Math.cos(a) * 16; n.vy = Math.sin(a) * 16; n.go = 1 + Math.random() * 1.5; } continue; } const x = n.x + n.vx * dt, y = n.y + n.vy * dt; if ((n.go -= dt) < 0 || solid(x >> 4, y >> 4) || Math.hypot(x - n.hx, y - n.hy) > (n.mensch && Math.abs(n.hy - 288) < 4 ? 120 : 62)) { n.w = .6 + Math.random() * 4; continue; } n.x = x; n.y = y; n.fr += dt * 6; n.d = Math.abs(n.vx) > Math.abs(n.vy) ? (n.vx > 0 ? 2 : 3) : n.vy > 0 ? 0 : 1; }
  }
  const turn = (a, b, k) => { let d = (b - a + 9.4248) % 6.2832 - 3.1416; return a + Math.max(-k, Math.min(k, d)); };
  const boss = () => M && M.mobs.find(m => MOBINFO[m.k].boss && (m.angry || Math.hypot(m.x - P.x, m.y - P.y) < 260));

  // Kamera hebt sich zum Tor, solange es offen ist und du davor stehst
  const pan = () => M.gate && (dialing || M.gate.on > .3) && Math.abs(P.x - M.gx * 16 - 8) < 90 && P.y - M.gy * 16 < 110 && P.y > M.gy * 16 - 20 ? 46 : 0;
  // Begleiter auf der Heimatwelt, wenn es gegen einen Koenig geht
  const gefolge = L => { if (M.home) mates = L.map((c, i) => ({ c, x: P.x + (i % 2 ? 14 : -14), y: P.y + 10 + i * 4, cd: 1, fr: 0, d: 0 })); };
  return { NEAR, alarm, bunkerZiel, bunkerAngriff, wachen: guards, raidJetzt: () => raid && !raid.gate ? raid : null, test: { fern: n => fernAlarm(n, () => verlust(1, G.towns[0], n)), raid: () => raid }, fuehrt: () => !!(raid && raid.gate && raid.ruf == null), torFremd, torRuf, schildZu, shot, damage, gefolge, eigene, heimflug, ueberfall, abgleich, pan, init, spare, eff, room, roomMax, economy, folkOf, hidden, label, use, arrive, gun, aim, fire, kill, down, ai, update, tick, mapOf, bunker, toBunker, surface, foundErr, found, travel, ORD, sqMax, sqSize, men, team, teamMax, force, squadNew, squadSize, squadEnd, teamSize, placeName, places, sqRes, ordOk, squadGo, squadOrder, gather, buildT, fightT, W, goal, done, addrOk, blocked: blocked_, known, adresse, adrErr, dial, scan, relOf, relLv, addRel, giftCost, gift, digCost, dig, buildRoom, invent, buildShip, power, sortie, prog, quest, liberate, boss, freeWorld, mates: () => mates, dialing: () => dialing, addTown, townSpot, alarm, torJetzt: n => torAlarm(n || 5), raidNow: () => { T_().raidT = 0; } };
})();
window.Gate = Gate;
