'use strict';
/* Menschen draussen und das Zusammenleben im Dorf.
   G.wd = { t naechste Gruppe, n, L Gruppen, j Aufgenommene, z Zusammenhalt 0..100, fr Freundschaften [a, b, Staerke], log, fest, still }
   Gruppe = { id, k Art, x, y, p Leute, st 0 rastet | 1 kommt mit | 2 wartet auf Platz | 3 geht allein vor, w Wunsch, ... }
   Kinder haben j = -2 (spielen und lernen), bis sie erwachsen sind. */
const Wander = (() => {
  const rnd = n => Math.random() * n | 0, one = a => a[rnd(a.length)], KIND = -2, GROW = 900; let trail = [], lifeT = 0, talkT = 0;
  // gut: welche Antwort (0 Arbeit, 1 Schutz, 2 Gemeinschaft) die Gruppe ueberzeugt
  const ART = {
    familie: { n: 'Familie', min: 2, max: 4, gut: 2, t: ['Kommt ans Feuer, wir teilen gern. Wir sind seit dem letzten Mond unterwegs.', 'Die Kleinen fragen jeden Abend, wann wir endlich irgendwo bleiben.'], f: 'Wie ist das Leben bei euch?' },
    jaeger: { n: 'Jäger', min: 1, max: 2, gut: 0, xp: 60, t: ['Leise. Hier war eben noch ein Hirsch.', 'Allein jagen geht. Allein essen macht keinen Spaß.'], f: 'Was hättet ihr denn für uns zu tun?' },
    handwerk: { n: 'Handwerker', min: 1, max: 2, gut: 0, xp: 150, t: ['Siehst du die Naht an meinem Beutel? Selbst gemacht. Hält ewig.', 'Mir fehlt nur ein Ort, an dem man so etwas braucht.'], f: 'Braucht ihr dort jemanden mit geschickten Händen?' },
    flucht: { n: 'Geflohene', min: 2, max: 4, gut: 1, t: ['Wir haben alles zurückgelassen. Zuerst kam der Rauch, dann kamen die Räuber.', 'Seitdem schläft immer nur die Hälfte von uns.'], f: 'Sind wir bei euch sicher?' },
    gelehrt: { n: 'Gelehrte', min: 1, max: 2, gut: 2, xp: 90, wissen: 1, t: ['Ich zähle die Schritte bis zum Horizont. Bisher bin ich bei elftausend.', 'Wissen wird mehr, wenn man es teilt. Aber hier draußen hört nur der Wind zu.'], f: 'Hört bei euch jemand zu, wenn man etwas erzählt?' },
    haendler: { n: 'Händler', min: 1, max: 3, gut: 0, ware: 1, t: ['Gute Ware, müde Füße. So geht das seit Jahren.', 'Irgendwann will man ankommen, statt immer nur anzukündigen.'], f: 'Läuft das Geschäft in deinem Ort?' },
  };
  const ANTW = ['Bei uns hat jeder eine Aufgabe, die er gut kann.', 'Bei uns passt einer auf den anderen auf. Nachts brennt immer Licht.', 'Bei uns sitzt niemand allein am Feuer.'];
  const JA = ['Das klingt nach einem guten Ort.', 'Genau das haben wir gesucht.', 'Dann packen wir zusammen.'], NEIN = ['Hm. Das haben uns schon andere erzählt. Gib uns etwas Zeit.', 'Schön für euch. Aber das ist es nicht, was uns fehlt.'];
  const W = () => G.wd, cap = () => capCit() - G.cit.length - hold(), hold = () => W() ? W().L.reduce((n, g) => n + (g.st ? g.p.length : 0), 0) : 0;
  const era = () => Math.max(0, G.age), feat = g => EARTH.f.find(f => f.g === g);
  function init() {
    G.wd = Object.assign({ t: 25, n: 1, L: [], j: 0, z: 30, fr: [], log: [], fest: 0, still: false }, G.wd); trail = []; lifeT = 0;
    EARTH.f = EARTH.f.filter(f => f.t !== 'wander'); for (const g of W().L) { if (g.st === 1 && !Netz.an) g.st = 3, g.an = G.time + 20; if (Netz.an && g.go) stell(g); else put(g); }
  }
  const put = g => { if (!feat(g)) EARTH.f.push({ t: 'wander', g, x: g.x, y: g.y, r: 34 }); }, drop = g => { EARTH.f = EARTH.f.filter(f => f.g !== g); W().L = W().L.filter(q => q !== g); };
  const stell = g => g.p.forEach((p, i) => { if (p.x == null) { p.x = g.x + i * 8; p.y = g.y + 6; p.fr = 0; } });
  /* Mehrspieler: Gruppen am Feuer zeigen, die ein anderer gefunden, abgeholt oder heimgebracht hat */
  function abgleich() { EARTH.f = EARTH.f.filter(f => f.t !== 'wander' || W().L.includes(f.g) && !f.g.go); for (const g of W().L) if (g.go) stell(g); else if (!feat(g)) { put(g); if (!g.seen) rauch(g); } }
  const log = t => { W().log.unshift(t); W().log.length = Math.min(8, W().log.length); };

  /* ---------- Neue Gruppen ---------- */
  function place(nah) {   // begehbarer, freier Platz rund um die Hauptstadt, zu Fuss erreichbar
    const T = G.towns[0], km = M, kO = OM; M = EARTH; const W_ = EARTH.w, s = (T.y + 3) * W_ + T.x, seen = new Set([s]), q = [s], ok = [], R0 = townR(T) + 4;
    for (let i = 0; i < q.length && i < 9000; i++) { const c = q[i], cx = c % W_, cy = c / W_ | 0, d = Math.hypot(cx - T.x, cy - T.y); if (d > R0 + (nah ? 7 : 20)) continue; if (d > R0 && i % 7 === 0) ok.push([cx, cy]); for (const [a, b] of DIRS) { const k = (cy + b) * W_ + cx + a; if (!seen.has(k) && !solid(cx + a, cy + b)) { seen.add(k); q.push(k); } } }
    let at = null; for (let t = 0; t < 60 && ok.length && !at; t++) { const [x, y] = one(ok); let fr = 0; for (let b = -2; b <= 1; b++) for (let a = -2; a <= 2; a++) if (!solid(x + a, y + b)) fr++; if (fr > 17 && !EARTH.f.some(f => Math.hypot(f.x / 16 - x, f.y / 16 - y) < 7) && !G.towns.some(t => t.m === 'erde' && Math.hypot(t.x - x, t.y - y) < townR(t) + 2)) at = [x, y]; }
    M = km; OM = kO; return at;
  }
  function names(n) { const used = new Set(G.cit.map(c => c.n)); for (const g of W().L) for (const p of g.p) used.add(p.n); return Array.from({ length: n }, () => { const pool = NAMES.filter(x => !used.has(x)), x = pool.length ? one(pool) : one(NAMES) + ' ' + (rnd(90) + 2); used.add(x); return x; }); }
  function spawn(kind) {
    const first = !W().j && W().n === 1, at = (first && place(1)) || place(); if (!at) return null; const k = kind || (first ? 'familie' : one(Object.keys(ART).filter(a => a !== 'flucht' || G.age > 0))), A = ART[k], n = first ? 2 : A.min + rnd(A.max - A.min + 1);
    const g = { id: W().n++, k, x: at[0] * 16 + 8, y: at[1] * 16 + 8, st: 0, end: G.time + 1100, tr: 0, p: names(n).map((nm, i) => ({ id: G.nid++, n: nm, h: rnd(4), xp: i && k === 'familie' ? 0 : Math.round((A.xp || 10) * (.6 + Math.random() * .8) * (1 + era() * .4)), kid: k === 'familie' && i > 1 ? 1 : 0 })) };
    g.w = first ? null : k === 'flucht' && Opt.get('raids') && Math.random() < .7 ? 'schutz' : Math.random() < .45 ? 'essen' : null; W().L.push(g); put(g);
    rauch(g); return g;
  }
  function rauch(g) {
    const T = G.towns[0], a = Math.atan2(g.y / 16 - T.y, g.x / 16 - T.x), dir = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][Math.round(a / 6.283 * 8 + 8) % 8]; UI.toast(`Rauch im ${dir}. Dort rasten Menschen.`, 'people');
  }

  /* ---------- Gespraeche ---------- */
  const wish = g => ({ r: 'nahrung', n: amount('nahrung', 1.2 + g.p.length * .4, era()) });
  function say(g, t, o = {}) { const p = g.p[0]; UI.say({ w: p.n, x: era(), look: lookOf(p), t, ...o }); }
  const later = ['Ich komme später wieder.', () => { }];
  function talk(g) {
    const A = ART[g.k]; stop(); g.seen = 1; g.end = Math.max(g.end, G.time + 500);
    if (g.w === 'schutz') { if (!g.dg) { g.dg = 1; raiders(g); return say(g, ['Pst! Runter! Sie sind uns gefolgt.', 'Hilf uns, bitte. Danach reden wir.']); } if (M.mobs.some(m => m.wd === g.id)) return say(g, ['Hinter dir! Sie sind noch da!']); g.w = null; g.tr = 1; return say(g, ['Du hast dich vor uns gestellt. Das macht sonst niemand.', 'Wo auch immer du wohnst: Dort wollen wir hin.'], { done: () => offer(g) }); }
    if (g.st === 2) return offer(g); if (g.tr) return offer(g);
    if (g.cool > G.time) return say(g, ['Wir überlegen noch. Komm gleich noch mal vorbei.']);
    const ask = [A.f, 'Was antwortest du?'], open = g.told ? [] : A.t; g.told = 1; const ord = [0, 1, 2].sort(() => Math.random() - .5);
    say(g, [...open, ask[0]], { pick: ord.map(i => [ANTW[i], () => { if (i === A.gut || !W().j || Math.random() < .25) { g.tr = 1; snd('good'); say(g, [one(JA)], { done: () => offer(g) }); } else { g.cool = G.time + 40; say(g, [one(NEIN)]); } }]) });
  }
  function offer(g) {
    const n = g.p.length;
    if (g.w === 'essen') { const q = wish(g); return say(g, [`Wir haben seit Tagen nichts Richtiges gegessen. Hättest du ${fmt(q.n)} Nahrung für uns?`], { pick: [[`${fmt(q.n)} Nahrung geben`, () => { if (!pay({ [q.r]: q.n })) return say(g, ['Du hast selbst kaum etwas. Trotzdem danke. Wir warten hier.']); g.w = null; snd('good'); bond(4); say(g, ['Warm. Und genug für alle. Danke.'], { done: () => offer(g) }); }], later] }); }
    if (cap() + (g.st ? n : 0) < n) { const neu = g.st !== 2; g.st = 2; g.end = G.time + 1e6; return say(g, [neu ? 'Wir würden sofort mitkommen. Aber wo sollen wir schlafen?' : 'Habt ihr jetzt ein Dach für uns?', `Baue in {S} Wohnraum für ${n} Leute. Wir warten hier und lassen das Feuer brennen.`], { g: 'Schaffe Platz und hol die Leute ab' }); }
    say(g, [n > 1 ? 'Wir sind bereit. Nimmst du uns mit?' : 'Ich bin bereit. Nimmst du mich mit?'], { pick: [['Kommt mit mir!', () => { g.st = 1; if (Netz.an) g.ow = Netz.id(); g.end = G.time + 1e6; follow(g); snd('good'); UI.toast('Führe sie nach Hause zum Dorfplatz.', 'home'); }], ['Geht schon vor, immer dem Weg nach.', () => { g.st = 3; const T = G.towns[0]; g.an = G.time + Math.hypot(g.x / 16 - T.x, g.y / 16 - T.y) * 16 / 30; g.end = G.time + 1e6; follow(g); UI.toast('Sie machen sich auf den Weg.', 'people'); }], later] });
  }
  function raiders(g) { const n = 2 + (era() > 3) + (era() > 7), lv = Math.max(0, Math.min(G.age, G.gear.weapon)); for (let i = 0; i < n; i++) for (let t = 0; t < 14; t++) { const a = Math.random() * 6.283, x = g.x + Math.cos(a) * 80, y = g.y + Math.sin(a) * 70; if (solid(x >> 4, y >> 4)) continue; M.mobs.push(Object.assign(mkMob('raeuber', x, y, lv), { feind: 1, wd: g.id, angry: 1 })); break; } }

  /* ---------- Mitgehen und Ankommen ---------- */
  function follow(g) { const f = feat(g); if (f) EARTH.f = EARTH.f.filter(q => q !== f); g.p.forEach((p, i) => { p.x = g.x + [-14, 14, -8, 10][i % 4]; p.y = g.y + [6, 8, 16, 18][i % 4]; p.fr = 0; }); g.go = 1; if (g.st === 1) trail = [[P.x, P.y]]; }
  function home(g) {
    drop(g); const T = G.towns[0], fam = g.p.length > 1 ? g.p[0].id : 0;
    for (const p of g.p) { const c = { id: p.id, n: p.n, h: p.h, j: p.kid ? KIND : null, xp: p.xp }; if (fam) c.f = fam; if (p.kid) c.kid = G.time + GROW; G.cit.push(c); W().j++; }
    if (G.autoJob) autoAssign(); bond(6); snd('level'); if (OM === EARTH) burst(T.x * 16 + 8, T.y * 16 + 20, '#ffd45c', 34); const A = ART[g.k]; log(`${list(g.p)} ${g.p.length > 1 ? 'sind' : 'ist'} eingezogen`);
    if (A.wissen) { const n = amount('wissen', 4, era()); gain('wissen', n, true); UI.toast(`${g.p[0].n} bringt alte Schriften mit: +${fmt(n)} Wissen`, 'wissen'); } else if (A.ware) { const L = Object.keys(MATS[era()]).filter(r => G.seen[r]); const r = L.length ? one(L) : 'holz', n = amount(r, 4, era()); gain(r, n, true); UI.toast(`${g.p[0].n} bringt Ware mit: +${fmt(n)} ${RES[r].n}`, r); } else UI.toast(`${list(g.p)} ${g.p.length > 1 ? 'wohnen' : 'wohnt'} jetzt in ${G.town}`, 'home');
  }
  const list = p => p.length < 2 ? p[0].n : p.length < 4 ? p.map(x => x.n).join(` ${tr('und')} `) : `${p[0].n} ${tr('und')} ${p.length - 1} ${tr('weitere')}`;
  const fuehre = g => !Netz.an || g.ow === Netz.id();
  function step(p, x, y, dt, sp) { const d = Math.hypot(x - p.x, y - p.y); p.mv = d > 3; if (!p.mv) return d; const s = Math.min(d, sp * dt), vx = (x - p.x) / d, vy = (y - p.y) / d; p.x += vx * s; p.y += vy * s; p.d = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1; p.fr = (p.fr || 0) + dt * 8; return d; }
  function update(dt) {   // jedes Bild, nur wenn das Spiel laeuft
    if (M !== EARTH) return; const mit = W().L.filter(g => g.st === 1 && fuehre(g)); if (mit.length) { const l = trail[0]; if (!l || Math.hypot(l[0] - P.x, l[1] - P.y) > 6) { trail.unshift([P.x, P.y]); if (trail.length > 120) trail.pop(); } }
    let i = 2; const T = G.towns[0];
    for (const g of W().L) if (g.go) {
      if (g.st === 1 && !fuehre(g)) { const q = Netz.leute.get(g.ow); if (q && q.k === 'erde' && q.x != null) g.p.forEach((p, k) => { const far = Math.hypot(q.x - p.x, q.y - p.y); if (far > 420) { p.x = q.x; p.y = q.y; } step(p, q.x + [-14, 14, -8, 10][k % 4], q.y + [8, 10, 18, 20][k % 4], dt, 70 + far * .7); }); }
      else if (g.st === 1) { for (const p of g.p) { const q = trail[Math.min(trail.length - 1, i)] || [P.x, P.y]; i += 2; const far = Math.hypot(P.x - p.x, P.y - p.y); if (far > 420) { p.x = q[0]; p.y = q[1]; } step(p, q[0], q[1], dt, 70 + far * .7); } const near = G.towns.some(t => t.m === 'erde' && Math.hypot(P.x / 16 - t.x, P.y / 16 - t.y) < 7); if (near && !UI.talking()) { home(g); break; } }
      else for (const p of g.p) step(p, T.x * 16 + 8, T.y * 16 + 40, dt, 30);
    }
  }
  function tick(dt) {   // viermal je Sekunde
    if (!W()) return; const w = W(); for (const g of [...w.L]) { if (g.st === 3 && G.time > (g.an || 0)) home(g); else if (g.st === 1 && (Netz.an ? Netz.ort(g.ow) !== 'erde' : M !== EARTH)) { g.st = 3; g.an = G.time + 40; } else if (!g.st && G.time > g.end && !(UI.talking())) { if ((Math.hypot(g.x - P.x, g.y - P.y) > 200 || M !== EARTH) && !Netz.hier().some(q => Math.hypot(g.x - q.x, g.y - q.y) < 200)) { if (g.seen) UI.toast('Die Leute am Feuer sind weitergezogen.', 'people'); drop(g); } } }
    if (!Netz.an && (scene || UI.talking())) return; if (capCit() > 0 && (w.t -= dt) <= 0) { w.t = 260 + Math.random() * 220; if (w.L.filter(g => !g.st || g.st === 2).length < 2 + (G.age > 4)) { if (!spawn()) w.t = 60; } }
    if ((lifeT += dt) > 38) { lifeT = 0; life(); }
  }

  /* ---------- Zusammenleben ---------- */
  const key = (a, b) => a.id < b.id ? [a.id, b.id] : [b.id, a.id], byId = id => G.cit.find(c => c.id === id);
  function rel(a, b) { const [x, y] = key(a, b); return W().fr.find(f => f[0] === x && f[1] === y); }
  function bond(n) { const o = W().z; W().z = Math.max(0, Math.min(100, o + n)); if ((o / 10 | 0) !== (W().z / 10 | 0)) recalc(); }
  function friend(a, b, n = 1) {
    if (a === b) return; let f = rel(a, b); if (!f) { f = [...key(a, b), 0]; W().fr.push(f); if (W().fr.length > 160) W().fr.sort((p, q) => q[2] - p[2]).length = 140; } const o = f[2]; f[2] = Math.min(9, o + n);
    if (o < 2 && f[2] >= 2) { log(`${a.n} und ${b.n} sind Freunde geworden`); bond(3); }
    else if (o < 5 && f[2] >= 5 && !a.kid && !b.kid && !a.pa && !b.pa && !(a.f && a.f === b.f)) { a.pa = b.id; b.pa = a.id; const q = Math.min(a.id, b.id); a.f = a.f || q; b.f = a.f; log(`${a.n} und ${b.n} leben jetzt zusammen`); bond(5); UI.toast(`${a.n} und ${b.n} sind ein Paar!`, 'people'); }
  }
  function life() {
    const w = W(); if (G.cit.length < 2) return; const ids = new Set(G.cit.map(c => c.id)); w.fr = w.fr.filter(f => ids.has(f[0]) && ids.has(f[1])); for (const c of G.cit) { if (c.pa && !ids.has(c.pa)) delete c.pa; if (c.kid && G.time > c.kid) { delete c.kid; if (c.j === KIND) c.j = null; log(`${c.n} ist erwachsen`); UI.toast(`${c.n} ist jetzt erwachsen und sucht Arbeit`, 'people'); if (G.autoJob) autoAssign(); } }
    // Wer zusammen arbeitet, lernt sich eher kennen
    const a = one(G.cit), L = G.cit.filter(c => c !== a), k = L.filter(c => (c.j > 0 && c.j === a.j) || rel(a, c)), b = k.length && Math.random() < .75 ? one(k) : one(L); friend(a, b);
    const ziel = Math.min(100, 22 + Math.min(40, w.fr.filter(f => f[2] > 1).length * 60 / G.cit.length) + (w.j ? 10 : 0) + Math.min(12, (G.reqs || 0)) + (G.hungry ? -30 : 6)); bond((ziel - w.z) * .08);
    const pair = G.cit.filter(c => c.pa && c.id < c.pa); if (pair.length && !G.hungry && cap() > 0 && G.cit.filter(c => c.kid).length < Math.max(1, G.cit.length * .2) && Math.random() < .3) { const m = one(pair), v = byId(m.pa), n = names(1)[0]; G.cit.push({ id: G.nid++, n, h: rnd(4), j: KIND, xp: 0, f: m.f, kid: G.time + GROW }); log(`${m.n} und ${v ? v.n : '…'} haben ein Kind: ${n}`); UI.toast(`Nachwuchs in ${G.town}: ${n} ist da!`, 'star'); bond(3); }
  }
  const boost = () => G && G.wd ? Math.floor(G.wd.z / 10) * .006 : 0;
  const festCost = () => ({ nahrung: amount('nahrung', 2 + Math.min(6, G.cit.length * .12), era()), holz: amount('holz', 1.5, era()) }), festWait = () => Math.max(0, W().fest - G.time);
  function feast() { if (festWait() || G.cit.length < 3 || !pay(festCost())) return; W().fest = G.time + 900; W().fire = G.time + 45; bond(18); for (let i = 0; i < Math.min(12, G.cit.length); i++) { const a = one(G.cit), b = one(G.cit); friend(a, b); } log(`Ganz ${G.town} hat zusammen gefeiert`); UI.close(); if (M !== EARTH) goHome(); snd('era'); UI.toast(`${G.town} feiert! Der Zusammenhalt steigt.`, 'star'); }
  const feasting = () => W() && W().fire > G.time;
  // Spaziergaenger bleiben stehen und reden miteinander
  function chat(dt) {
    if ((talkT -= dt) > 0) return; talkT = .7; for (const n of npcs) if (n.say && n.w <= 0) n.say = 0; let voll = npcs.filter(n => n.say).length;
    for (let i = 0; i < npcs.length && voll < (feasting() ? 12 : 6); i++) { const a = npcs[i]; if (!a.c || a.say || Math.random() < .6) continue; for (let k = i + 1; k < npcs.length; k++) { const b = npcs[k]; if (!b.c || b.say || Math.hypot(a.x - b.x, a.y - b.y) > 22 || Math.hypot(a.x - b.x, a.y - b.y) < 5) continue; const w = 3 + Math.random() * 4, f = rel(a.c, b.c); a.w = b.w = w; a.mv = b.mv = 0; a.say = b.say = f && f[2] > 4 ? 2 : f && f[2] > 1 ? 1 : 3; const r = a.x < b.x; if (Math.abs(a.x - b.x) > Math.abs(a.y - b.y)) { a.d = r ? 2 : 3; b.d = r ? 3 : 2; } else { a.d = a.y < b.y ? 0 : 1; b.d = 1 - a.d; } if (Math.random() < .08) friend(a.c, b.c); voll += 2; break; } }
    if (feasting() && OM === EARTH) { const T = G.towns[0]; if (Math.random() < .7) burst(T.x * 16 + 8 + (Math.random() - .5) * 60, T.y * 16 - 20 - Math.random() * 40, one(['#ffd45c', '#ff8a5c', '#8fe0d0', '#f07a90']), 14); }
  }
  function villager(c) {   // Antippen eines Buergers
    const L = [], b = G.b.find(b => b.id === c.j), pa = c.pa && byId(c.pa), fr = W().fr.filter(f => f[2] > 1 && (f[0] === c.id || f[1] === c.id)).map(f => byId(f[0] === c.id ? f[1] : f[0])).filter(Boolean), s = Season.now();
    if (c.kid) L.push('Fang mich!', 'Wenn ich groß bin, baue ich ein Haus, das höher ist als alle Bäume.', 'Wusstest du, dass Käfer sechs Beine haben? Ich habe nachgezählt.');
    else { if (G.hungry) L.push('Mein Magen knurrt lauter als die Wölfe. Wir brauchen mehr zu essen.'); if (!c.j) L.push('Ich habe gerade nichts zu tun. Hast du Arbeit für mich?'); if (b) L.push(skill(c) > 6 ? `${tr(buildName(b.t, b.l))}: Das kann ich inzwischen im Schlaf.` : `Ich arbeite hier: ${tr(buildName(b.t, b.l))}. Jeden Tag klappt es ein bisschen besser.`); if (pa) L.push(`${pa.n} kocht heute. Ich tue so, als würde ich helfen.`); if (fr.length) L.push(`${one(fr).n} und ich kennen uns schon lange. Ohne solche Leute wäre das hier nur ein Haufen Häuser.`); if (capCit() <= G.cit.length) L.push('Eng ist es geworden. Ein neues Haus wäre schön.'); L.push([['Riechst du das? Alles wird grün.', 'Diese Hitze. Haben wir genug Wasser?', 'Der Wind frischt auf. Mach lieber die Türen fest.', 'Kalt heute. Am Feuer geht es.'][s], 'Schön, dass du vorbeischaust, {N}.'][rnd(2)]); if (feasting()) return UI.say({ w: c.n, x: era(), look: lookOf(c), t: ['Komm, tanz mit! Arbeiten können wir morgen wieder.'] }); }
    UI.say({ w: c.n, x: era(), look: lookOf(c), t: [one(L)] });
  }
  const npcAt = (x, y, r) => { let b = null, bd = r; for (const n of npcs) if (n.c) { const d = Math.hypot(n.x - x, n.y - 7 - y); if (d < bd) { bd = d; b = n; } } return b; };
  function tapNpc(x, y) { if (M !== OM) return false; const n = npcAt(x, y, 11); if (!n) return false; n.w = 2; villager(n.c); return true; }
  const nearNpc = () => { if (M !== OM) return null; const n = npcAt(P.x, P.y - 7, 18); return n && n.c; };
  const info = c => { const o = []; if (c.kid) o.push('Kind'); const pa = c.pa && byId(c.pa); if (pa) o.push(`lebt mit ${pa.n}`); const f = W().fr.filter(f => f[2] > 1 && (f[0] === c.id || f[1] === c.id)).length; if (f) o.push(f === 1 ? '1 Freundschaft' : f + ' Freundschaften'); return o; };
  const walk = g => { const f = feat(g); if (!f) return; if (M !== EARTH) goHome(); stop(); const p = findPath((a, b) => Math.hypot(a * 16 + 8 - f.x, b * 16 + 8 - f.y) < 28, 26000); if (p) { P.path = p; P.use = f; } else UI.toast('Von hier führt kein Weg dorthin.'); };
  return { init, abgleich, tick, update, spawn, talk, hold, cap, boost, chat, tapNpc, nearNpc, villager, info, feast, feasting, festCost, festWait, walk, KIND, ART, L: () => W() ? W().L : [], z: () => W().z, wait: () => W().L.filter(g => !g.st || g.st === 2) };
})();
window.Wander = Wander;
