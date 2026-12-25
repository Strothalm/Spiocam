'use strict';
/* Verteidigung: Tuerme, Schleudern, Blitztuerme, Schildkuppeln, Mauerring und Fallgruben, alles Stufe fuer Stufe ausbaubar (ohne Wartezeit).
   Je Stadt: T.mw Stufe der Mauer, T.fg Stufe der Fallgruben. Gebaeude mit BUILD[t].schutz zaehlen nicht zum Fortschritt der Zweige.
   Ein Ueberfall hat zwei Teile: Vorwarnung (raid.warn) und Kampf. Den Kampf selbst fuehrt gate.js. */
const Schutz = (() => {
  const { Buf, RAMP: Q, C, hash } = Art, rnd = n => Math.random() * n | 0, era = () => Math.max(0, G.age);
  Object.assign(BUILD.wache, { ab: 2, zus: 1, schutz: 1, names: ['Wachturm', 'Holzturm', 'Bogenturm', 'Steinturm', 'Schützenturm', 'Wachposten', 'Geschützturm', 'Laserturm', 'Plasmaturm', 'Quantenturm', 'Sternenturm'], d: 'Schießt schnell auf den nächsten Angreifer. Mit jeder Stufe wird er stärker.' }); delete BUILD.wache.maxL;
  Object.assign(BUILD, {
    schleuder: { line: 'hand', u: 2, ab: 3, s: 2, w: .55, zus: 1, schutz: 1, max: s => 1 + (s > 4) + (s > 8), names: ['Steinschleuder', 'Katapult', 'Kanone', 'Haubitze', 'Raketenwerfer', 'Lenkraketen', 'Schienenkanone', 'Plasmawerfer', 'Antimaterie-Werfer', 'Sternenwerfer'], d: 'Schießt langsam, trifft aber alle, die dicht beieinander stehen.' },
    blitz: { line: 'ener', u: 6, s: 2, w: .7, zus: 1, schutz: 1, max: s => 1 + (s > 8), names: ['Blitzturm', 'Starkstromturm', 'Kugelblitz', 'Ionenturm', 'Sternenblitz', 'Galaxisblitz'], d: 'Ein Blitz springt von Angreifer zu Angreifer und lähmt sie kurz.' },
    schirm: { line: 'ener', u: 9, s: 2, w: .9, zus: 1, schutz: 1, max: () => 1, names: ['Schildkuppel', 'Sternenschild', 'Galaxisschild'], d: 'Hält Räuber länger auf und schützt alle Bürger im Inneren.' },
    glocke: { line: 'sied', u: 1, ab: 2, s: 2, w: .35, zus: 1, schutz: 1, max: () => 1, names: ['Alarmtrommel', 'Alarmglocke', 'Signalhorn', 'Sturmglocke', 'Dampfsirene', 'Sirene', 'Radarwarnung', 'Satellitenwarnung', 'Weltraumradar', 'Sternenradar', 'Galaxisradar'], d: 'Warnt früher vor Überfällen. Läute sie, dann bringen sich alle Bürger in Sicherheit.' },
    heiler: { line: 'wiss', u: 1, s: 3, w: .45, zus: 1, schutz: 1, max: () => 1, names: ['Kräuterhütte', 'Heilerhaus', 'Badehaus', 'Spital', 'Krankenhaus', 'Klinik', 'Raumklinik', 'Nanoklinik', 'Quantenklinik', 'Sternenklinik', 'Lichtklinik'], d: 'Rettet Verletzte und Kranke, die es sonst nicht schaffen würden. Und ihr habt bei Krankheiten mehr Zeit.' },
    wehr: { line: 'sied', u: 2, s: 2, w: .4, zus: 1, schutz: 1, max: () => 1, names: ['Löschbrunnen', 'Eimerkette', 'Brandwache', 'Spritzenhaus', 'Löschzug', 'Feuerwehr', 'Löschroboter', 'Schaumkanone', 'Frostwerfer', 'Zeitlöscher'], d: 'Brände breiten sich langsamer aus und sind schneller gelöscht.' },
    friedhof: { line: 'sied', u: 0, ab: 2, s: 3, w: .2, zus: 1, schutz: 1, max: () => 1, maxL: () => 1, names: ['Friedhof'], d: 'Hier nehmt ihr Abschied. Die Namen bleiben.' },
  });
  for (const t of ['friedhof']) UNIQUE.add(t);
  // Wie viel eine Abwehr der Stufe l gegen Angreifer der Staerke lv taugt. 1 = genau passend
  const kr = (u, l, lv = angLv()) => Math.max(.3, Math.min(2, Math.pow(1.45, lvEra(u, l) - lv - .4))), angLv = () => Math.min(era(), Math.max(1, G.gear.weapon));
  const TURM = { wache: { cd: .95, r: 190, d: .34, n: 2.4 }, schleuder: { cd: 2.8, r: 240, d: .55, n: 2.4 }, blitz: { cd: 1.7, r: 175, d: .22, n: 3 } };

  /* ---------- Mauer und Fallgruben: gehoeren der ganzen Stadt ---------- */
  const TEIL = { mw: { n: ['Palisade', 'Pfahlwall', 'Steinmauer', 'Stadtmauer', 'Bastion', 'Betonwall', 'Stahlwall', 'Energiezaun', 'Plasmawall', 'Quantenwall', 'Sternenwall'], w: 1, d: 'Ein Ring um die ganze Stadt. Räuber müssen ihn erst einreißen, und solange sie das tun, schießen deine Türme. Eure Leute gehen einfach durch die Tore.' }, fg: { n: ['Fallgruben', 'Spitze Pfähle', 'Fußangeln', 'Steingruben', 'Stolperdraht', 'Stachelgraben', 'Stromfallen', 'Laserfallen', 'Plasmafallen', 'Quantenfallen', 'Sternenfallen'], w: .4, d: 'Liegen gut versteckt vor der Mauer. Jede erwischt bei einem Überfall einen Räuber.' } };
  const teilMax = () => unruhig() ? Math.max(0, Math.min(G.line.sied, zeitMax())) * LV : 0, teilName = (k, l) => TEIL[k].n[Math.min(10, Math.floor((Math.max(1, l) - 1) / LV))], teilPreis = (k, l) => disc(matCost(l === 1 ? .9 : lvEra(1, l), TEIL[k].w, k + l, 3));
  function teilBau(T, k) { const l = (T[k] || 0) + 1; if (l > teilMax() || !pay(teilPreis(k, l))) return; T[k] = l; ringe.clear(); snd('build'); if (OM && T.m === M.id) for (let i = 0; i < 12; i++) burst(T.x * 16 + Math.cos(i / 2) * 60, T.y * 16 + Math.sin(i / 2) * 60, '#d9c39a', 3); UI.toast(`${tr(teilName(k, l))}: ${tr('Stufe')} ${l}`, 'build'); save(); }

  const SEK = 12, ringe = new Map(), radius = T => townR(T) + 2;
  // Wo der Ring steht: { x, y, s Abschnitt, tor }. Im Wasser und an Haeusern ist er unterbrochen.
  function ring(T) {
    const R = radius(T), k = T.id + ':' + R + ':' + T.x + ',' + T.y, c = ringe.get(k); if (c && c.p === pathTiles.size) return c; const N = Math.round(6.2832 * R * 16 / 12.5), L = [], F = [];
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832, x = T.x * 16 + 8 + Math.cos(a) * R * 16, y = T.y * 16 + 8 + Math.sin(a) * R * 16, X = x >> 4, Y = y >> 4, j = Y * OM.w + X; if (SOLID.has(gB(OM, j)) || occ.has(j) || occ.has(j - OM.w)) continue; const v = Math.min(...[0, 1.5708, 3.1416, 4.7124, 6.2832].map(q => Math.abs(q - a))) * R * 16; L.push({ x, y, s: i / N * SEK | 0, tor: v < 20 || pathTiles.has(j) ? 1 : v < 27 ? 2 : 0 }); }
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 6.2832, r = (R + 2.4 + (i & 1)) * 16, x = T.x * 16 + 8 + Math.cos(a) * r, y = T.y * 16 + 8 + Math.sin(a) * r; if (!SOLID.has(gB(OM, (y >> 4) * OM.w + (x >> 4)))) F.push({ x, y, i }); }
    if (ringe.size > 12) ringe.clear(); const o = { L, F: F.sort((a, b) => a.i * 7 % 24 - b.i * 7 % 24), p: pathTiles.size }; ringe.set(k, o); return o;
  }
  const fallen = T => T.fg ? ring(T).F.slice(0, 4 + Math.floor(T.fg / 3) * 2) : [];

  /* ---------- Waehrend eines Ueberfalls ---------- */
  let K = null, cd = new Map(), blitze = [];   // K = { T, hp je Abschnitt, max, weg benutzte Fallen }
  /* Wegekarte: von ueberall der kuerzeste Weg zur Dorfmitte, um Baeume, Felsen und Haeuser herum */
  const FN = 104; let feld = null;
  function wege(T) {
    if (feld && feld.T === T.id && feld.m === M.id && Math.abs(G.time - feld.t) < 6) return feld; const d = new Int16Array(FN * FN).fill(-1), x0 = T.x - FN / 2, y0 = T.y - FN / 2, q = []; for (let y = -2; y <= 4; y++) for (let x = -3; x <= 3; x++) if (!solid(T.x + x, T.y + y)) { const i = (y + FN / 2) * FN + x + FN / 2; d[i] = Math.abs(x) + Math.abs(y); q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % FN, y = i / FN | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * FN + X; if (X < 0 || Y < 0 || X >= FN || Y >= FN || d[j] >= 0 || solid(x0 + X, y0 + Y)) continue; d[j] = d[i] + 1; q.push(j); } }
    return feld = { T: T.id, m: M.id, t: G.time, d, x0, y0 };
  }
  const hin = (T, x, y) => { const f = wege(T), X = x - f.x0, Y = y - f.y0; return X < 0 || Y < 0 || X >= FN || Y >= FN ? -1 : f.d[Y * FN + X]; };
  function weg(m, T) {   // Richtung zum naechsten Feld, null = kein Weg bekannt
    const f = wege(T), X = (m.x >> 4) - f.x0, Y = (m.y >> 4) - f.y0, D_ = (x, y) => x < 0 || y < 0 || x >= FN || y >= FN ? -1 : f.d[y * FN + x]; let b = D_(X, Y), z = null; if (b < 0) b = 1e9; if (b < 3) return null;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const v = D_(X + a, Y + c); if (v < 0 || a && c && (D_(X + a, Y) < 0 || D_(X, Y + c) < 0)) continue; if (v < b) { b = v; z = [a, c]; } } if (!z) return null; const x = (f.x0 + X + z[0]) * 16 + 8 - m.x, y = (f.y0 + Y + z[1]) * 16 + 9 - m.y, q = Math.hypot(x, y) || 1; return [x / q, y / q];
  }
  function beginn(T, lv) { const h = T.mw ? 26 * kr(1, T.mw, lv) * (1 + schirmKr(T) * .6) : 0; K = { T, lv, max: h, hp: Array(SEK).fill(h), weg: new Set() }; }
  const schirmB = T => G.b.find(b => b.t === 'schirm' && (b.c || 0) === T.id && !b.kap), schirmKr = T => { const b = schirmB(T); return b ? kr(9, b.l) : 0; }, ende = () => { K = null; };
  const sektor = (T, x, y) => { let a = Math.atan2(y - T.y * 16 - 8, x - T.x * 16 - 8); if (a < 0) a += 6.2832; return Math.min(SEK - 1, a / 6.2832 * SEK | 0); };
  /* Ein Raeuber will nach (vx, vy). true = er haengt an der Mauer und reisst daran */
  function halt(m, dt, vx, vy, T) {
    if (!K || K.T.id !== T.id || MOBINFO[m.k].fly) return false; const cx_ = T.x * 16 + 8, cy = T.y * 16 + 8, r0 = Math.hypot(m.x - cx_, m.y - cy), r1 = Math.hypot(m.x + vx * .1 - cx_, m.y + vy * .1 - cy), R = radius(T) * 16;
    if (T.fg && r0 > R && r0 < R + 80) for (const f of fallen(T)) if (!K.weg.has(f.i) && Math.hypot(f.x - m.x, f.y - m.y) < 13) { K.weg.add(f.i); m.lahm = 2.6; burst(f.x, f.y, '#7a4526', 16); snd('dumpf'); Gate.damage(m, m.max * .42 * kr(1, T.fg, K.lv)); return !M.mobs.includes(m); }
    if (!K.max || r0 < R - 6 || r1 > R + 5) return false; const s = sektor(T, m.x, m.y); if (K.hp[s] <= 0) return false; if (!ring(T).L.some(q => q.s === s && Math.abs(q.x - m.x) + Math.abs(q.y - m.y) < 26)) return false;
    if (m.k === 'rspreng' && !m.bum) { Arten.bombe(m); K.hp[s] -= K.max * .45; } K.hp[s] -= dt; m.reiss = (m.reiss || 0) - dt; if (m.reiss <= 0) { m.reiss = .55; burst(m.x, m.y - 8, '#c9a06a', 4); snd('chop'); } if (K.hp[s] <= 0) { burst(m.x, m.y - 6, '#8a5a34', 34); snd('falle'); UI.toast('Die Mauer ist an einer Stelle durchbrochen!', 'home'); Netz.ev({ a: 'mw', s }, { k: M.nk }); } return true;
  }
  function update(dt) {
    blitze = blitze.filter(b => (b.t -= dt) > 0); if (M !== OM) return; for (const m of M.mobs) if (m.lahm > 0) m.lahm -= dt; const F = M.mobs.filter(m => m.feind && !m.ow); if (!F.length) return; const weit = K ? Math.max(1, radius(K.T) / 13.5) : 1.2;   // grosse Staedte: Tuerme reichen weiter
    for (const b of G.b) {
      const A = TURM[b.t]; if (!A || b.kap || !onMap(b)) continue; const RW = A.r * weit; const c = (cd.get(b.id) || 0) - dt; if (c > 0) { cd.set(b.id, c); continue; } const x = b.x * 16 + 16, y = b.y * 16 + (b.t === 'wache' ? -6 : b.t === 'blitz' ? -18 : 4); let t = null, bd = RW; for (const m of F) if (m.hp > 0) { const q = Math.hypot(m.x - x, m.y - y); if (q < bd && !(b.t === 'schleuder' && q < 44)) { bd = q; t = m; } }
      if (!t) { cd.set(b.id, .2); continue; } cd.set(b.id, A.cd * (.92 + Math.random() * .16)); const p = A.d * kr(BUILD[b.t].u, b.l, Math.max(0, t.lv)), st = buildStyle(b.t, b.l), wk = Math.atan2(t.y - 6 - y, t.x - x);
      if (b.t === 'blitz') { let von = { x, y }, L = []; for (let i = 0; i < 3 + (b.l > 12); i++) { let z = null, zd = i ? 80 : RW; for (const m of F) if (!L.includes(m) && m.hp > 0) { const q = Math.hypot(m.x - von.x, m.y - von.y); if (q < zd) { zd = q; z = m; } } if (!z) break; L.push(z); blitze.push({ x: von.x, y: von.y, u: z.x, v: z.y - 7, t: .22 }); von = z; } for (const m of L) { m.lahm = 1.1; Gate.damage(m, m.max * p); } snd('fire'); }
      else { const flug = b.t === 'schleuder'; Gate.shot(x, y, wk, flug ? 215 : 260, { own: 1, d: t.max * p, c: st > 8 ? '#9fe8ff' : st > 4 ? '#ffd06a' : flug ? '#cbb8a0' : '#e8d0a0', ...(flug ? { gross: 38 + b.l * .4, gr: 3 } : {}) }); if (flug) snd(st > 3 ? 'dumpf' : 'schwung'); else if (st > 4) snd('fire'); }
    }
  }

  /* ---------- Wie gut ist die Stadt geschuetzt? In Angreifern gemessen ---------- */
  function wert(T) {
    const R = [], B = t => G.b.filter(b => b.t === t && (b.c || 0) === T.id && !b.kap); for (const t in TURM) { const L = B(t); if (L.length) R.push([buildName(t, Math.max(...L.map(b => b.l))) + (L.length > 1 ? ' ×' + L.length : ''), L.reduce((s, b) => s + TURM[t].n * kr(BUILD[t].u, b.l), 0)]); }
    if (T.mw) R.push([teilName('mw', T.mw), 2 * kr(1, T.mw)]); if (T.fg) R.push([teilName('fg', T.fg), 1.5 * kr(1, T.fg)]); const s = schirmKr(T); if (s) R.push([buildName('schirm', schirmB(T).l), 3 * s]); const w = Gate.wachen(T); if (w) R.push(['Trupps, die hier wachen', w * 2]); const sw = Militaer.wacheWert(T); if (sw) R.push(['Stadtwache und Posten', sw]); if (!T.id) { const k = Krieg.bereit().length; if (k) R.push(['Soldaten', Math.min(8, k * .6)]); } R.push(['Du und deine Leute', 1.5]);
    return { n: R.reduce((s, r) => s + r[1], 0), R };
  }
  const zahl = () => Math.round((3 + era() * .75) * (1 + Math.min(.35, (G.gt.rz || 0) * .02))), glockeB = T => G.b.find(b => b.t === 'glocke' && (b.c || 0) === T.id && !b.kap), vorlauf = T => { const b = glockeB(T); return 22 + (b ? Math.round(10 * kr(1, b.l) + 4) : 0); };
  const WO = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'], richtung = a => WO[(Math.round(a / 6.2832 * 8) % 8 + 8) % 8];

  /* ---------- Alarm schlagen ---------- */
  const nahGlocke = () => { const r = Gate.raidJetzt(); if (!r || r.sicher || !r.T || M !== OM || P.in) return null; const b = glockeB(r.T); return b && Math.hypot(b.x * 16 + 16 - P.x, b.y * 16 + 26 - P.y) < 44 ? b : null; };
  function laeute() { const b = nahGlocke(), r = Gate.raidJetzt(); if (!b) return false; r.sicher = 1; snd(buildStyle('glocke', b.l) > 4 ? 'alarm' : 'glocke'); setTimeout(() => snd('glocke'), 500); burst(b.x * 16 + 16, b.y * 16, '#ffd45c', 24); UI.toast('Alle Bürger sind in Sicherheit. Jetzt halte die Räuber auf!', 'people'); Netz.ev({ a: 'mw', sicher: 1 }, { k: M.nk }); return true; }
  const hoer = d => { if (d.sicher) { const r = Gate.raidJetzt(); if (r) r.sicher = 1; return; } if (K && d.s >= 0 && d.s < SEK) K.hp[d.s] = 0; };

  /* ---------- Werte je Stufe fuer das Ausbaufenster: [Text, jetzt, danach] ---------- */
  function nutzen(b) {
    const u = BUILD[b.t].u, p = l => Math.round(100 * Math.pow(1.45, lvEra(u, l) - u)), z = (l, f) => String(f(kr(u, l))); if (TURM[b.t]) return [['Schaden', p(b.l), p(b.l + 1)], ['Hält Angreifer auf', z(b.l, k => (TURM[b.t].n * k).toFixed(1).replace('.', DEC())), z(b.l + 1, k => (TURM[b.t].n * k).toFixed(1).replace('.', DEC()))]];
    if (b.t === 'glocke') { const f = k => Math.round(10 * k + 4) + ' s'; return [['Frühere Warnung', z(b.l, f), z(b.l + 1, f)]]; } if (b.t === 'heiler') { const f = l => Math.round(rette(l) * 100) + ' %'; return [['Rettet Verletzte und Kranke', f(b.l), f(b.l + 1)]]; } if (b.t === 'wehr') { const f = l => '+' + Math.round(zeitBonus(2, l)) + ' s'; return [['Mehr Zeit bei einem Brand', f(b.l), f(b.l + 1)]]; } return [['Hält Angreifer auf', z(b.l, k => (3 * k).toFixed(1).replace('.', DEC())), z(b.l + 1, k => (3 * k).toFixed(1).replace('.', DEC()))]];
  }
  const rette = l => l ? Math.min(.75, .28 + .2 * kr(1, l, era())) : 0, zeitBonus = (u, l) => l ? 25 + 25 * kr(u, l, era()) : 0;

  /* ---------- Bilder ---------- */
  const einmal = new Map(), bild = (k, f) => { let b = einmal.get(k); if (!b) einmal.set(k, b = f()); return b; };
  // Ein Stueck Mauer: 28 breit, je Zeitalter anders. art 0 Mauer, 1 Durchgang, 2 Torpfosten, 3 Truemmer
  const stueck = (g, art, v) => bild('m' + g + art + v, () => {
    const b = new Buf(30, 56), y0 = 52, holz = g < 3, R = [Q.log, Q.log, Q.wood, Q.stone, Q.rock, Q.brick, Q.slate, Q.metal, Q.metal, Q.dark, Q.dark, Q.marble][g], E = g > 7;
    if (art === 1) return b.tex(1, y0 - 4, 28, 5, Q.dirt, (x, y) => hash(x, y, 4) > .6 ? .5 : null).canvas();
    if (art === 3) { for (let i = 0; i < 7; i++) b.ball(4 + i * 3.6, y0 - 2 - hash(i, v, 3) * 5, 3 + hash(i, v, 5) * 2, 3, R); return b.outline(.4).canvas(); }
    const h = art === 2 ? 44 : holz ? 30 : 28;
    if (holz) { for (let i = 0; i < 4; i++) { const w = 7, x = 1 + i * 7, H = h + (hash(i, v, 7) * 5 | 0) - (i === 1 ? 2 : 0); b.tex(x, y0 - H, w, H, R, (a, y) => y < 6 && Math.abs(a - 3) > y * .6 ? null : .9 - a * .1 - y * .004 + (hash(a, y >> 2, v) - .5) * .12); } b.tex(0, y0 - 20, 30, 4, Q.dwood, (x, y) => .75 - y * .1).tex(0, y0 - 9, 30, 3, Q.dwood, () => .6); if (art === 2) b.tex(9, y0 - 52, 12, 8, Q.red, (x, y) => .85 - y * .04); }
    else if (E) { for (const x of [1, 23]) b.tex(x, y0 - h - 4, 6, h + 4, Q.metal, (a, y) => .9 - a * .12 - y * .004); const f = [C('8affd8'), C('9fe8ff'), C('d89cff'), C('ffe28a')][Math.min(3, g - 8)]; for (let y = y0 - h; y < y0 - 2; y++) for (let x = 7; x < 23; x++) if ((y + v * 2) % 5 < 2 || hash(x, y, v) > .8) b.set(x, y, (f & 0xffffff | (((y + v * 2) % 5 < 2 ? 220 : 90) << 24)) >>> 0); if (art === 2) b.ball(15, y0 - h - 6, 5, 5, [f]); }
    else { b.tex(0, y0 - h, 30, h, R, (x, y) => { const fu = g === 7 || g === 6 ? x % 15 < 1 : y % 7 === 0 || (x + (y / 7 & 1) * 6) % 12 === 0; return .92 - y * .011 - (fu ? .22 : 0) + (hash(x >> 1, y >> 1, v + g) - .5) * .1; }); if (g < 7) for (let i = 0; i < 3; i++) b.tex(1 + i * 10, y0 - h - 6, 7, 7, R, (x, y) => .95 - x * .03 - y * .02); else b.tex(0, y0 - h - 4, 30, 4, Q.gold, (x, y) => (x + y) % 8 < 4 ? .8 : .1); if (art === 2) b.tex(4, y0 - h - 16, 22, 16, R, (x, y) => .9 - y * .02).tex(2, y0 - h - 20, 26, 6, Q.tile, (x, y) => .85 - y * .06); }
    return b.outline(.42).canvas();
  });
  const grube = (g, zu) => bild('g' + g + zu, () => { const b = new Buf(34, 26); b.ell(17, 15, 14, 8, Q.dirt[1]).ell(17, 16, 12, 6, Q.dark[0]); if (zu) for (let i = 0; i < 16; i++) b.line(5 + hash(i, 1) * 20, 9 + hash(i, 2) * 11, 9 + hash(i, 3) * 20, 9 + hash(i, 4) * 11, (g > 6 ? Q.metal : Q.leafD)[2 + (i & 1)]); else for (let i = 0; i < 5; i++) b.line(8 + i * 4.4, 19, 8 + i * 4.4, 9 + (i & 1) * 2, (g > 5 ? Q.teal : g > 1 ? Q.metal : Q.log)[4], 2); return b.canvas(); });
  let cx = null; const zeig = (s, z) => { const b = s.b; cx.drawImage(b, s.x * 2 - (b.width >> 1) | 0, s.y * 2 - b.height + (z || 4) | 0); };
  function listen(add, see, c, tm) {
    cx = c; if (M !== OM) return; for (const T of G.towns) {
      if ((T.m || 'erde') !== M.id || !T.mw && !T.fg) continue; const o = ring(T), da = K && K.T.id === T.id, g = T.mw ? Math.min(11, 1 + Math.floor((T.mw - 1) / LV)) : 0;
      if (T.fg) for (const f of fallen(T)) if (see(f.x * 2 - 20, f.y * 2 - 20, 40, 40)) add(-1e8 + f.y, zeig, { b: grube(1 + Math.floor((T.fg - 1) / LV), !(da && K.weg.has(f.i))), x: f.x, y: f.y }, 12);
      if (T.mw) for (let i = 0; i < o.L.length; i++) { const q = o.L[i]; if (!see(q.x * 2 - 20, q.y * 2 - 60, 40, 70)) continue; const kaputt = da && K.max && K.hp[q.s] <= 0; add(q.tor === 1 ? -1e8 : q.y, zeig, { b: stueck(g, kaputt && !q.tor ? 3 : q.tor, i % 3), x: q.x, y: q.y }); }
    }
    for (const b of blitze) add(1e9, blitzMal, b); const r = Gate.raidJetzt(); if (r && r.T && !r.sicher && !scene) { const b = glockeB(r.T); if (b) add(1e9, pfeil, { x: b.x * 16 + 16, y: b.y * 16 - 30 + Math.sin(tm * 5) * 3 }); }
  }
  const blitzMal = b => { cx.lineWidth = 3; for (const [f, w] of [['rgba(120,200,255,.8)', 4], ['#fff', 1.5]]) { cx.strokeStyle = f; cx.lineWidth = w; cx.beginPath(); cx.moveTo(b.x * 2, b.y * 2); for (let i = 1; i < 6; i++) cx.lineTo((b.x + (b.u - b.x) * i / 6) * 2 + (Math.random() - .5) * 18, (b.y + (b.v - b.y) * i / 6) * 2 + (Math.random() - .5) * 18); cx.lineTo(b.u * 2, b.v * 2); cx.stroke(); } };
  const pfeil = p => { const x = p.x * 2 | 0, y = p.y * 2 | 0; cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 5, y - 14, 10, 14); cx.fillStyle = '#ffd45c'; cx.fillRect(x - 3, y - 12, 6, 10); for (let i = 0; i < 9; i++) { cx.fillRect(x - 9 + i, y - 2 + i, 18 - i * 2, 1); } };

  function haus(t, st, size, sn, v) {
    const TOP = Houses.TOP, M_ = Houses.M, FW = BUILD[t].s * 32;
    if (t === 'heiler') { const h = mk0('schule', Math.max(st, 1), size, sn, v), o = document.createElement('canvas'); o.width = h.out.width; o.height = h.out.height; const x = o.getContext('2d'); x.drawImage(h.out, 0, 0); const X = M_ + 48, Y = TOP + 34; if (st < 5) { const k = new Buf(26, 30); for (const [a, c] of [[-8, -11], [-4, -13], [0, -14], [4, -13], [8, -11]]) k.line(13, 18, 13 + a, 18 + c, Q.leafU[3], 2).ball(13 + a, 18 + c, 2.6, 3, a & 4 ? Q.leafS : a ? Q.leafU : Q.blossom); k.line(13, 18, 9, 26, Q.leafU[2], 2).line(13, 18, 17, 26, Q.leafU[2], 2).rect(10, 17, 7, 3, Q.straw[5]); x.drawImage(k.outline(.4).canvas(), X - 13, Y - 14); return { out: o, fires: h.fires }; } x.fillStyle = '#1c0d0a'; x.fillRect(X - 13, Y - 13, 26, 26); x.fillStyle = '#fffaec'; x.fillRect(X - 11, Y - 11, 22, 22); x.fillStyle = st < 6 ? '#5f861a' : '#d8402a'; x.fillRect(X - 3, Y - 9, 6, 18); x.fillRect(X - 9, Y - 3, 18, 6); return { out: o, fires: h.fires }; }
    const b = new Buf(FW + 2 * M_, FW + TOP + 6), L = M_, m = M_ + FW / 2, y0 = TOP + FW - 4, F = [], P_ = st < 3 ? Q.log : st < 6 ? Q.stone : st < 9 ? Q.metal : Q.marble, G_ = [C('8affd8'), C('9fe8ff'), C('ffe28a')][Math.max(0, Math.min(2, st - 9))];
    const sockel = (h = 14) => { b.ell(m, y0 - 10, 29, 13, P_[1]); b.tex(m - 29, y0 - 10 - h, 58, h, P_, (x, y) => .82 - x * .008 - (y % 7 === 0 || (x + (y / 7 & 1) * 5) % 11 === 0 ? .18 : 0) + (hash(x >> 1, y, st) - .5) * .08); for (let i = -29; i < 29; i++) { const q = Math.sqrt(1 - (i / 29) ** 2) * 13; b.tex(m + i, y0 - 10, 1, q, P_, (x, y) => .62 - (i + 29) * .006 - (y === 6 ? .15 : 0)); } b.ell(m, y0 - 10 - h, 29, 13, P_[4]).ell(m, y0 - 10 - h, 26, 11, P_[3]); return y0 - 10 - h; };
    if (t === 'schleuder') {
      const y = sockel(12); if (st < 4) { b.line(m - 18, y + 2, m - 2, y - 26, Q.wood[4], 4).line(m + 14, y + 2, m - 2, y - 26, Q.wood[2], 4).tex(m - 22, y - 2, 42, 6, Q.wood, (a, c) => .85 - c * .08).line(m - 2, y - 22, m + 24, y - 44, Q.log[4], 4).line(m - 2, y - 22, m - 20, y - 8, Q.log[3], 5).ball(m - 20, y - 6, 7, 7, st > 2 ? Q.metal : Q.stone).ball(m + 26, y - 46, 6, 5, Q.stone); }
      else if (st < 6) { b.line(m - 12, y - 6, m + 24, y - 24, Q.metal[2], 12).line(m - 12, y - 9, m + 24, y - 27, Q.metal[5], 3).ball(m + 25, y - 22, 7, 7, Q.dark).ball(m - 12, y - 2, 11, 10, Q.metal); for (const x of [m - 14, m + 8]) b.ball(x, y + 4, 9, 9, Q.wood).ball(x, y + 4, 3, 3, Q.gold); for (let i = 0; i < 3; i++) b.ball(m + 20 + (i & 1) * 6, y + 4 - (i >> 1) * 6, 4, 4, Q.dark); }
      else if (st < 9) { b.tex(m - 12, y - 14, 24, 16, Q.metal, (a, c) => .85 - a * .02 - c * .02); for (const [dx, dy] of [[0, 0], [10, 5], [0, 12], [10, 17]]) { b.line(m - 16 + dx, y - 14 + dy - 10, m + 12 + dx, y - 34 + dy - 10, Q.leafU[2], 8).line(m - 16 + dx, y - 16 + dy - 10, m + 12 + dx, y - 36 + dy - 10, Q.leafU[4], 2).ball(m + 15 + dx, y - 33 + dy - 10, 4, 4, Q.red); } }
      else { b.ball(m, y - 10, 16, 13, Q.metal).line(m, y - 14, m + 26, y - 36, Q.dark[2], 11).line(m + 2, y - 16, m + 27, y - 38, G_, 3).ball(m, y - 14, 7, 7, [G_]).ball(m + 28, y - 36, 6, 6, [G_]); F.push([m, y - 14, 70, 2], [m + 28, y - 36, 50, 2]); }
    } else if (t === 'blitz') { const y = sockel(12), h = 62; for (let q = 0; q < h; q++) { const w = 4 + q * .1; b.tex(m - w, y - h + q, w * 2, 1, q % 8 < 4 ? Q.fallO : Q.dark, x => .92 - x / (w * 2) * .5); } b.ell(m, y - h, 18, 6, Q.metal[2]).ell(m, y - h - 2, 18, 6, Q.metal[4]).ball(m, y - h - 12, 11, 11, st < 8 ? Q.metal : [C('9fe8ff'), C('ffffff')]); F.push([m, y - h - 10, 120, 2]); }
    else if (t === 'schirm') { const y = sockel(12); b.ball(m, y - 6, 20, 14, Q.metal).ball(m, y - 20, 11, 13, [G_, C('ffffff')]); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.line(m + Math.cos(a) * 22, y + Math.sin(a) * 8, m + Math.cos(a) * 13, y - 32, Q.gold[3], 4).ball(m + Math.cos(a) * 13, y - 34, 4, 4, [G_]); } F.push([m, y - 20, 150, 2]); }
    else if (t === 'glocke') {
      const y = sockel(8); if (st < 5) { for (const x of [m - 20, m + 16]) b.tex(x, y - 50, 5, 54, Q.log, (a, c) => .9 - a * .1); b.tex(m - 26, y - 56, 54, 7, Q.wood, (a, c) => .9 - c * .08); for (let i = 0; i < 12; i++) b.tex(m - 28 + i * 2, y - 57 - i, 58 - i * 4, 2, st < 3 ? Q.straw : Q.tile, x => .85 - x * .006); if (st === 1) b.ball(m, y - 20, 17, 17, Q.hide).ell(m - 2, y - 22, 12, 12, Q.straw[4]).ell(m - 2, y - 22, 10, 10, Q.straw[5]); else for (let q = 0; q < 28; q++) { const w = 5 + (q > 20 ? (q - 20) * 1.4 : 0) + Math.min(6, q * .7); b.tex(m - w, y - 48 + q, w * 2, 1, Q.gold, x => .95 - x / (w * 2) * .55); } if (st > 1) b.ball(m, y - 18, 3, 4, Q.dark); }
      else if (st < 7) { b.tex(m - 3, y - 66, 6, 68, Q.metal, a => .9 - a * .1); for (const s of [-1, 1]) for (let i = 0; i < 20; i++) b.tex(m + s * (4 + i) - (s < 0 ? 1 : 0), y - 60 - 2 - i * .4, 2, 6 + i * .8, Q.red, (a, c) => .9 - c * .03); b.ball(m, y - 58, 6, 6, Q.metal).ball(m, y - 70, 4, 4, Q.gold); F.push([m, y - 70, 60, 0]); }
      else { b.tex(m - 4, y - 34, 8, 36, Q.metal, a => .9 - a * .08); for (let q = -24; q <= 24; q++) for (let c = -19; c <= 19; c++) { const e = (q / 24) ** 2 + (c / 19) ** 2; if (e <= 1) b.set(m + q + c * .3, y - 50 + c, Art.lev(e > .86 ? Q.metal : Q.white, .5 + e * .4 - q * .006, q + 40, c + 40)); } b.line(m, y - 50, m + 18, y - 66, Q.metal[3], 2).ball(m + 19, y - 67, 4, 4, st > 8 ? [G_] : Q.red); F.push([m + 19, y - 67, 60, st > 8 ? 2 : 0]); }
    } else if (t === 'wehr') {
      if (st < 5) { b.ell(m, y0 - 14, 25, 14, Q.stone[1]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; b.ball(m + Math.cos(a) * 21, y0 - 18 + Math.sin(a) * 11, 6, 6, Q.stone); } b.ell(m, y0 - 20, 15, 7, Q.water[2]).ell(m - 3, y0 - 21, 7, 2, Q.water[4]); for (const x of [m - 22, m + 18]) b.tex(x, y0 - 62, 4, 44, Q.log, a => .9 - a * .12); b.tex(m - 24, y0 - 58, 50, 4, Q.log, () => .8); for (let i = 0; i < 12; i++) b.tex(m - 30 + i * 2, y0 - 60 - i, 62 - i * 4, 2, Q.tile, x => .85 - x * .006); b.line(m, y0 - 55, m, y0 - 38, Q.straw[3], 2).tex(m - 5, y0 - 38, 11, 10, Q.red, a => .9 - a * .05); }
      else { b.tex(L + 3, y0 - 46, 58, 46, st < 7 ? Q.brick : Q.metal, (x, y) => .85 - x * .003 - (y % 6 === 0 ? .15 : 0)).tex(L, y0 - 54, 64, 9, st < 7 ? Q.tile : Q.teal, (x, y) => .9 - y * .05); for (const x of [8, 35]) { b.rect(L + x - 1, y0 - 33, 23, 33, Q.dark[1]).tex(L + x, y0 - 32, 21, 32, Q.red, (a, c) => .85 - (c % 8 < 1 ? .3 : 0) - a * .01); } b.tex(m + 12, y0 - 92, 14, 40, st < 7 ? Q.brick : Q.metal, (a, c) => .88 - a * .03 - (c % 6 === 0 ? .12 : 0)).ball(m + 19, y0 - 96, 6, 6, Q.gold).ball(m, y0 - 58, 5, 4, Q.red); F.push([m, y0 - 58, 50, 0]); }
    } else {   // Friedhof: Wiese, Zaun, alter Baum. Die Steine kommen einzeln dazu, siehe steine()
      b.tex(L + 1, TOP + 4, FW - 2, FW - 6, sn === 3 ? Q.snow : Q.grassS, (x, y) => .52 + (Art.noise(x * .1, y * .1) - .5) * .4, .5); b.tex(m - 6, TOP + 20, 12, FW - 24, Q.dirt, (x, y) => .62 + (hash(x >> 1, y >> 1, 3) - .5) * .2); const pf = (x, y) => b.tex(x, y - 16, 4, 16, Q.stone, a => .9 - a * .12); for (let i = 0; i < 9; i++) { pf(L + 1 + i * 11.3, TOP + 12); if (i !== 4) pf(L + 1 + i * 11.3, y0 + 2); } for (let i = 1; i < 8; i++) { pf(L + 1, TOP + 12 + i * 10.5); pf(L + 91, TOP + 12 + i * 10.5); } b.tex(L + 3, TOP + 2, 90, 2, Q.dwood, () => .7).tex(L + 3, y0 - 8, 38, 2, Q.dwood, () => .7).tex(L + 56, y0 - 8, 37, 2, Q.dwood, () => .7);
      b.tex(L + 74, TOP - 14, 7, 44, Q.dwood, a => .8 - a * .08).ball(L + 78, TOP - 24, 21, 19, [Q.leafD, Q.leafU, Q.fallO, Q.snow][sn] || Q.leafD, { rough: .3, seed: 4 }); b.tex(m - 9, y0 - 26, 3, 28, Q.wood, () => .8).tex(m + 7, y0 - 26, 3, 28, Q.wood, () => .7).tex(m - 12, y0 - 30, 25, 5, Q.wood, (a, c) => .9 - c * .1); F.push([L + 14, TOP + 22, 60, 0]); b.tex(L + 11, TOP + 16, 7, 9, Q.metal, () => .5).tex(L + 12, TOP + 18, 5, 5, Q.gold, () => .95);
    }
    return { out: b.outline(.38).shadow(m, y0 + 1, FW / 2, 5).canvas(), fires: F };
  }
  const mk0 = Houses.make; Houses.make = (t, st, size, sn, v) => BUILD[t] && BUILD[t].schutz && t !== 'wache' ? haus(t, st, size, sn, v) : mk0(t, st, size, sn, v);

  /* ---------- Fenster ---------- */
  const rund = n => n.toFixed(1).replace('.', DEC());
  function lage(T) { const w = wert(T), n = zahl(), q = w.n / n; return { ...w, z: n, t: q >= 1.25 ? 'Sehr gut geschützt' : q >= .95 ? 'Gut geschützt' : q >= .6 ? 'Es wird knapp' : 'Kaum geschützt', c: q >= .95 ? 'ok' : 'no', q }; }
  function kit() {
    const { btn, cost, esc } = UI.kit;
    UI.kit.schutzBox = T => { const l = lage(T); return `<div class="card"><div class="row"><h3 class="grow">Schutz von <span translate="no">${esc(T.n)}</span></h3><b class="${l.c}">${l.t}</b></div><span class="bar"><i style="width:${Math.min(100, l.q * 100)}%"></i></span><p>${tr('Eure Abwehr hält etwa {A} Angreifer auf. Beim nächsten Überfall kommen etwa {B}.').replace('{A}', Math.round(l.n)).replace('{B}', l.z)}</p></div>`; };
    UI.kit.VIEWS.schutz = () => {
      const T = town(), l = lage(T), M_ = teilMax(); let h = UI.kit.schutzBox(T) + `<div class="card">${l.R.map(([n, x]) => `<div class="lz"><span>${n}</span><b>${rund(x)}</b></div>`).join('')}</div>`;
      h += Object.keys(TEIL).map(k => { const s = T[k] || 0, c = teilPreis(k, s + 1); return `<div class="card" data-k="t-${k}"><div class="row"><h3 class="grow">${teilName(k, s || 1)}</h3><span class="dim">${s ? tr('Stufe {A} von derzeit {B}').replace('{A}', s).replace('{B}', M_) : ''}</span></div><p>${TEIL[k].d}</p>${s < M_ ? `${s && s % LV === 0 ? `<p class="ok">${tr('Wird zu: ')}${tr(teilName(k, s + 1))}</p>` : ''}${cost(c)}${btn('teil', k, s ? 'Ausbauen' : 'Bauen', { c: 'go', dis: !can(c) })}` : `<p class="dim">${!unruhig() ? `Ab Zeitalter: ${ERAS[UNRUHE].n}` : G.age > 10 ? 'Vollständig entwickelt' : G.line.sied >= zeitMax() ? 'Im nächsten Zeitalter geht es weiter.' : 'Entwickle den Zweig Siedlung weiter, dann geht es hier höher.'}</p>`}</div>`; }).join('');
      h += `<div class="row wrap">${btn('open', 'bauen', 'Türme bauen', { c: 'go' })}${btn('hilf', 'ueberfall', 'Wie wehre ich Räuber ab?')}</div>`; return ['Verteidigung', h];
    };
    Object.assign(UI.kit.A, { teil: k => { teilBau(town(), k); } });
    UI.kit.schutz = b => b.t === 'friedhof' ? Not.friedhof() : b.t === 'heiler' || b.t === 'wehr' ? '' : UI.kit.schutzBox(townOf(b)) + btn('open', 'schutz', 'Mauer und Fallgruben');
  }
  function init() { K = null; cd.clear(); blitze = []; ringe.clear(); if (!G.sv) { G.sv = 1; for (const b of G.b) if (b.t === 'wache') b.l = Math.max(1, Math.min(maxLevel('wache', Math.max(1, era())), (era() - 1) * LV + 2)); } }
  kit();
  return { weg, hin, init, update, halt, beginn, ende, wert, lage, zahl, vorlauf, richtung, radius, ring, laeute, nahGlocke, hoer, nutzen, listen, teilMax, teilBau, rette, zeitBonus, kr, TURM, stand: () => K, glockeB, schirmB };
})();
window.Schutz = Schutz;
