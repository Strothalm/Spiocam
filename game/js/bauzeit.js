'use strict';
/* Baustellen und Bauleute: neue Gebaeude entstehen sichtbar.
   b.bz = Bauarbeit, die noch fehlt (Sekunden), b.bg = Bauarbeit gesamt, b.bk = was der Bau gekostet hat (fuer Abbrechen). Ohne bz ist ein Haus fertig, so wie in allen alten Spielstaenden.
   Nur der Leiter zaehlt herunter. Schlaege der anderen kommen als Ereignis 'bau'. */
const Bauzeit = (() => {
  const { Buf, RAMP: Q, hash, noise, css, dark } = Art, T_ = 32, WARM = [255, 176, 92], COOL = [130, 230, 220];
  const era = () => Math.max(0, G.age), art = (e = era()) => e < 2 ? 0 : e < 5 ? 1 : e < 8 ? 2 : 3;   // Aeste, Balken, Stahl, Licht
  let L = [], pruefT = 0, taktT = 0, bekannt = new Map(), fuer = null, meldN = 0, meldT = 0, meldId = 0, haut = { id: 0, t: -9 };
  const sicht = new Map(), helfer = new Map(), gebaut = new Set(), neuT = new Map();   // sicht: gezeigter Rest, helfer: wer gerade mithilft, neuT: frisch ausgebaut

  /* ---------- Dauer ---------- */
  const mitte = b => ({ x: (b.x + BUILD[b.t].s / 2) * 16, y: (b.y + BUILD[b.t].s) * 16 });
  // Steinzeit etwa 15 Sekunden, spaeter hoechstens zwei Minuten. Das allererste Zelt und die erste Werkstatt gehen ganz schnell.
  function dauer(t, b) {
    const e = era(), B = BUILD[t]; if (B.kunst || t === 'zentrum' || D.free) return 0; if (!e && (t === 'haus' || t === 'werkstatt') && !G.b.some(q => q.t === t && q !== b)) return 7;
    return Math.round(Math.min(120, (15 + 6.5 * e) * (.8 + .5 * B.w) * (.7 + .1 * B.s)));
  }
  const ersparnis = (mehr = 0) => { let s = mehr; for (const b of G.b) if (b.t === 'bauhuette' && imDienst(b)) s += b.l; return .6 * (1 - Math.exp(-s / 16)); }, tempo = () => 1 / (1 - ersparnis());
  const schlagWert = b => .8 + .02 * (b.bg || 15), rest = b => sicht.has(b.id) ? sicht.get(b.id) : b.bz || 0, anteil = b => Math.max(0, Math.min(1, 1 - rest(b) / (b.bg || 1)));

  /* ---------- Anfangen, fertig werden, abbrechen ---------- */
  function beginne(b, kosten) { const e = zeitMax(), d = dauer(b.t, b); if (e > BUILD[b.t].u && b.t !== 'zentrum') b.ae = e; gebaut.add(b.id); if (d) { b.bz = b.bg = d; b.bk = { ...kosten }; L.push(b); } }
  function fertig(b) { delete b.bz; delete b.bg; delete b.bk; recalc(); refreshAge(); if (isProd(b.t)) { if (!b.p) b.p = pickList(b)[0]; if (G.autoJob) autoAssign(); } if (!bekannt.has(b.id)) feier(b, 1); }
  function abbruch(b) { const i = G.b.indexOf(b); if (i < 0) return; const c = b.bk || levelCost(b.t, 1); G.b.splice(i, 1); for (const r in c) if (RES[r]) gain(r, c[r], true); L = L.filter(q => q !== b); bekannt.delete(b.id); rebuild(); snd('click'); save(); }
  // Bei jedem, der zusieht: Staub, Funken und Klang
  function feier(b, still) {
    if (gebaut.has(b.id)) { gebaut.delete(b.id); if (b.t === 'bunker') Films.play('bunker'); } if (still || M !== OM || !onMap(b)) return; const m = mitte(b); if (Math.hypot(m.x - P.x, m.y - P.y) > 420) return UI.toast(tr('{H} ist fertig.').replace('{H}', tr(buildName(b.t, b.l, b.ae))), 'build');
    burst(m.x, m.y, '#d9c39a', 20); burst(m.x, m.y - 14, ['#ffd45c', '#ffd45c', '#ffb35c', '#8fe0d0'][art()], 16); snd('build');
  }

  /* ---------- Zeit ---------- */
  // Laeuft nur beim Leiter, aus economy(). Geschrieben wird alle halbe Sekunde, das haelt die Leitung frei.
  function takt(dt) { if ((taktT += dt) < .5) return; const d = taktT * tempo(); taktT = 0; for (const b of [...G.b]) if (rohbau(b)) arbeite(b, d); }
  function arbeite(b, d) { const n = Math.round((b.bz - d) * 100) / 100; if (n > .03) b.bz = n; else fertig(b); }
  // War das Spiel zu, haben die Leute weitergebaut
  function init() { sicht.clear(); helfer.clear(); gebaut.clear(); neuT.clear(); L = []; leute = []; taktT = 0; fuer = null; if (!Netz.leiter()) return; const weg = Math.max(0, (Date.now() - G.last) / 1000); if (weg > 3) for (const b of [...G.b]) if (rohbau(b)) arbeite(b, weg * tempo()); pruefe(); }
  function pruefe() {
    if (fuer !== G) { fuer = G; bekannt = new Map(G.b.map(b => [b.id, rohbau(b) ? 0 : b.l])); }
    L = []; const da = new Set(); for (const b of G.b) { const r = rohbau(b), v = bekannt.get(b.id), l = r ? 0 : b.l; da.add(b.id); if (r) L.push(b); else if (v === 0) feier(b); else if (v && l > v && b.t !== 'zentrum' && l - v < 9) neuT.set(b.id, G.time + 1.3); bekannt.set(b.id, l); }
    if (bekannt.size > da.size) for (const i of bekannt.keys()) if (!da.has(i)) bekannt.delete(i); for (const i of sicht.keys()) if (!L.some(b => b.id === i)) { sicht.delete(i); helfer.delete(i); } for (const [i, t] of neuT) if (t < G.time) neuT.delete(i);
  }
  function update(dt) {
    if ((pruefT -= dt) <= 0) { pruefT = .25; pruefe(); } const v = tempo(); if (meldN && (meldT -= dt) <= 0) { Netz.ev({ a: 'bau', id: meldId, n: meldN }); meldN = 0; }
    for (const b of L) { if (!rohbau(b)) continue; let r = sicht.has(b.id) ? sicht.get(b.id) : b.bz; r = Math.max(0, r - dt * v); r += (b.bz - (b.id === meldId ? meldN * schlagWert(b) : 0) - r) * Math.min(1, dt * (Math.abs(b.bz - r) > 1.2 ? 4 : .8)); sicht.set(b.id, r); }
    laufe_(dt);
  }

  /* ---------- Mithelfen ---------- */
  const amBau = (b, x = P.x, y = P.y) => { const s = BUILD[b.t].s * 16, dx = Math.max(b.x * 16 - x, 0, x - b.x * 16 - s), dy = Math.max(b.y * 16 - y, 0, y - b.y * 16 - s); return Math.hypot(dx, dy) < 15; };
  const nah = () => { if (M !== OM || !M.home || build || P.in) return null; if (P.bau) { const b = L.find(b => b.id === P.bau); if (b && rohbau(b) && onMap(b) && amBau(b)) return b; } return L.find(b => rohbau(b) && onMap(b) && G.b.includes(b) && amBau(b)) || null; };
  const merke = (id, wer, n) => { let h = helfer.get(id); if (!h) helfer.set(id, h = new Map()); h.set(wer, { n, t: G.time }); };
  // Ein Hammerschlag des Spielers. true = es gab hier etwas zu bauen
  function schlag() {
    const b = nah(); if (!b) return false; const s = BUILD[b.t].s * 16, x = Math.max(b.x * 16 + 4, Math.min(b.x * 16 + s - 4, P.x)), y = Math.max(b.y * 16 + 4, Math.min(b.y * 16 + s - 4, P.y)); P.swing = .36; P.hitting = true; if (Math.hypot(x - P.x, y - P.y) > 2) face(x - P.x, y - P.y); haut = { id: b.id, t: G.time };
    const e = art(); burst(x + (P.x - x) * .3, y - 6, ['#d89a48', '#cf8d4a', '#ffd45c', '#86e0cc'][e], 3); snd(e === 0 || e === 1 ? 'chop' : 'mine'); merke(b.id, 'ich', G.name); if (Netz.leiter()) { arbeite(b, schlagWert(b)); if (Netz.an) { meldId = b.id; meldN = Math.max(meldN, .01); } } else { if (meldId !== b.id && meldN) { Netz.ev({ a: 'bau', id: meldId, n: meldN }); meldN = 0; } if (!meldN) meldT = .5; meldId = b.id; meldN++; }
    return true;
  }
  function hoer(d, q) { const b = G.b.find(b => b.id === d.id); if (!b || !rohbau(b)) return; merke(b.id, q.id, q.n); const n = Math.min(8, Math.floor(+d.n || 0)); if (n > 0 && Netz.leiter()) arbeite(b, n * schlagWert(b)); }
  // Baustelle angetippt: hinlaufen und mithelfen, bis sie fertig ist. Wer schon dabei ist, bekommt das Fenster.
  function geh(b) {
    UI.close(); const dabei = haut.id === b.id && G.time - haut.t < 1.2; if (!rohbau(b)) return geheZu(b); if (!onMap(b) || !M.home) return geheZu(b); stop(); if (amBau(b)) { if (dabei) return UI.open('geb', b); P.bau = b.id; return; }
    const s = BUILD[b.t].s, im = (x, y) => x >= b.x && x < b.x + s && y >= b.y && y < b.y + s, p = findPath((x, y) => !im(x, y) && (x >= b.x && x < b.x + s && (y === b.y + s || y === b.y - 1) || y >= b.y && y < b.y + s && (x === b.x - 1 || x === b.x + s)), 3e5); if (!p) return UI.toast('Von hier führt kein Weg dorthin.'); P.path = p; P.bau = b.id;
  }
  function weiter() { const b = L.find(b => b.id === P.bau); if (!b || !rohbau(b) || !G.b.includes(b) || !amBau(b)) { P.bau = 0; return; } strike(); }
  const label = () => nah() ? 'Mithelfen' : '';

  /* ---------- Fenster ---------- */
  const zeit = b => { const s = Math.ceil(rest(b) / tempo()); return s > 90 ? tr('Noch etwa {N} Minuten').replace('{N}', Math.round(s / 60)) : tr('Noch etwa {N} Sekunden').replace('{N}', Math.max(1, s)); };
  function fenster(b) {
    const { spr, btn, esc } = UI.kit, B = BUILD[b.t], p = anteil(b), e = ersparnis(), h = [...(helfer.get(b.id) || new Map()).values()].filter(q => G.time - q.t < 4).map(q => `<b translate="no">${esc(q.n)}</b>`), n = leute.filter(a => a.b === b.id && a.c).map(a => `<b translate="no">${esc(a.c.n)}</b>`), alle = h.concat(n);
    return [`${tr('Baustelle')}: ${tr(buildName(b.t, b.l, b.ae))}`, `<div class="row">${spr(b.t, b.l, b.v, b.ae)}<div class="grow"><p>${B.d}</p><p class="dim">Wird gerade gebaut. Erst wenn alles steht, kann es benutzt werden.</p></div></div><div class="card"><div class="row"><b class="grow">${Math.floor(p * 100)} %</b><span class="dim">${zeit(b)}</span></div><span class="bar"><i style="width:${p * 100}%"></i></span><p>${alle.length ? `${tr('Es bauen mit:')} ${alle.join(', ')}` : tr('Das Dorf baut. Zusammen mit dir geht es viel schneller.')}</p>${e > .005 ? `<p class="ok">${tr('Eure Bauleute sparen {N} % der Bauzeit.').replace('{N}', Math.round(e * 100))}</p>` : ''}<div class="row wrap">${btn('bauhilf', b.id, 'Mithelfen', { c: 'go' })}${btn('bauab', b.id, 'Bau abbrechen', { c: 'red' })}</div><p class="dim">Beim Abbrechen bekommst du alles Material zurück.</p></div>`];
  }
  const huette = b => imDienst(b) ? `<div class="card"><h3>${tr('Neue Gebäude: {N} % weniger Bauzeit').replace('{N}', Math.round(ersparnis() * 100))}</h3><p>${tr('Auf der nächsten Stufe sind es {N} %.').replace('{N}', Math.round(ersparnis(1) * 100))} ${tr('Mehrere davon zählen zusammen.')}</p>${L.length ? `<p class="dim">${tr(L.length === 1 ? 'Gerade wird an einer Stelle gebaut.' : 'Gerade wird an {N} Stellen gebaut.').replace('{N}', L.length)}</p>` : ''}</div>` : '';
  Object.assign(UI.kit.A, { bauhilf: id => { const b = G.b.find(b => b.id === +id); if (b) geh(b); return true; }, bauab: id => { const b = G.b.find(b => b.id === +id); if (b && rohbau(b)) { UI.close(); abbruch(b); UI.toast('Abgebrochen. Das Material ist wieder da.', 'build'); } return true; } });

  /* ---------- Bilder: alles einmal gemalt und gemerkt ---------- */
  const memo = new Map(), einmal = (k, f) => { let v = memo.get(k); if (!v) memo.set(k, v = f()); return v; }, neu = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const masse = new WeakMap();   // wo im Hausbild etwas steht
  function mass(im) { let m = masse.get(im); if (m) return m; const w = im.width, h = im.height, d = im.getContext('2d').getImageData(0, 0, w, h).data, top = new Int16Array(w).fill(h); let l = w, r = 0, t = h; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 200) { top[x] = y; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; break; } masse.set(im, m = { top, l, r, t }); return m; }
  // Festgetretene Erde unter der Baustelle, Rand ausgefranst
  const boden = s => einmal('b' + s, () => { const w = s * T_, b = new Buf(w + 24, w + 24); b.tex(0, 0, w + 24, w + 24, Q.dirt, (x, y) => { const R = 15, dx = Math.max(R + 6 - x, 0, x - w - 17 + R), dy = Math.max(R + 5 - y, 0, y - w - 14 + R), r = Math.hypot(dx, dy) / R + (noise(x * .13, y * .13) - .5) * .62 + (hash(x >> 1, y >> 1, 3) - .5) * .16; return r > .98 ? null : .8 - (r > .8 ? .16 : 0) + (noise(x * .09 + 7, y * .14) - .5) * .3 + (hash(x >> 1, y >> 1, 8) > .96 ? -.22 : 0); }, .5); return b.canvas(); });
  // Material, das bereitliegt: v = Art, n = 2 viel, 1 wenig
  const stapel = (v, n) => einmal('s' + v + n, () => {
    const b = new Buf(40, 30), y0 = 27;
    if (v === 0) { const z = n > 1 ? [[2, 0], [9, 0], [16, 0], [5, 6], [12, 6], [9, 12]] : [[2, 0], [9, 0]]; for (const [x, y] of z) { b.tex(x + 6, y0 - 7 - y, 20, 6, Q.log, (a, c) => .82 - c * .1 + (hash(a >> 2, c, x) - .5) * .16); b.ball(x + 6, y0 - 4 - y, 3, 3, Q.straw, { lo: .3 }); b.set(x + 6, y0 - 4 - y, Q.wood[2]); } }
    else if (v === 1) { for (let i = 0; i < (n > 1 ? 5 : 2); i++) b.tex(4 + (i & 1) * 2, y0 - 4 - i * 4, 30, 4, Q.wood, (a, c) => .95 - c * .16 + (hash(a >> 3, i, 5) - .5) * .12); b.rect(5, y0, 4, 2, Q.dwood[2]).rect(28, y0, 4, 2, Q.dwood[2]); if (n > 1) for (let i = 0; i < 3; i++) b.ball(9 + i * 10, y0 - 22 - (i === 1 ? 1 : 0), 5, 4, Q.stone, { rough: .3, seed: i }); }
    else if (v === 2) { for (let r = 0; r < (n > 1 ? 4 : 2); r++) for (let i = 0; i < 5 - (r >> 1); i++) b.tex(3 + i * 7 + (r & 1) * 2, y0 - 4 - r * 4, 6, 4, Q.brick, (a, c) => .85 - c * .14 + (hash(i, r, 4) - .5) * .25); if (n > 1) b.tex(2, y0 - 20, 35, 4, Q.metal, (a, c) => .9 - c * .2).rect(6, y0 - 24, 26, 3, Q.metal[3]); }
    else for (let i = 0; i < (n > 1 ? 3 : 1); i++) { const x = [3, 20, 11][i], y = i > 1 ? y0 - 25 : y0 - 13; b.tex(x, y, 15, 13, Q.slate, (a, c) => .85 - c * .04 - a * .02).rect(x + 2, y + 5, 11, 2, Q.teal[5]).rect(x + 2, y + 7, 11, 1, Q.teal[3]); }
    return b.outline(.4).shadow(19, y0 + 1, 16, 2).canvas();
  });
  // Geruest vor dem Haus: h = Hoehe, w = Breite. Aeste mit Bast, Balken mit Brettern, Stahlrohr
  const geruest = (w, h, a) => einmal('g' + w + '_' + h + a, () => {
    const b = new Buf(w + 8, h + 8), n = Math.max(2, Math.round(w / 34)), stufe = 26, R = a === 0 ? Q.log : a === 1 ? Q.wood : Q.metal, y0 = h + 5;
    for (let y = y0 - stufe; y > 6; y -= stufe) { if (a < 2) { b.tex(2, y, w + 4, 3, R, (x, c) => .92 - c * .25 + (hash(x >> 4, y, 2) - .5) * .2); if (a) b.rect(2, y + 3, w + 4, 1, Q.dwood[1]); } else { b.rect(2, y + 1, w + 4, 2, Q.wood[4]).rect(2, y + 3, w + 4, 1, Q.dwood[2]).rect(2, y - 7, w + 4, 1, Q.metal[3]); } }
    for (let i = 0; i <= n; i++) { const x = 3 + Math.round(i * (w - 2) / n), k = a === 0 ? (hash(i, w, 5) - .5) * 5 : 0, th = a === 2 ? 2 : 3; for (let y = 2 + (a === 0 ? hash(i, 3) * 6 | 0 : 0); y < y0; y++) { const X = Math.round(x + k * Math.sin(y * .045 + i)); b.rect(X, y, 1, 1, R[4]).rect(X + 1, y, 1, 1, R[3]); if (th > 2) b.set(X + 2, y, R[2]); } for (let y = y0 - stufe; y > 6; y -= stufe) { const X = Math.round(x + k * Math.sin(y * .045 + i)); b.rect(X - 1, y, 5, 3, a === 0 ? Q.straw[3] : a === 1 ? Q.straw[2] : Q.red[4]); if (a < 2) b.rect(X - 1, y + 1, 5, 1, Q.straw[4]); } }
    if (a) for (let y = y0 - stufe, i = 0; y > 6; y -= stufe, i++) { const x = 3 + Math.round((i % n) * (w - 2) / n), X = 3 + Math.round((i % n + 1) * (w - 2) / n); b.line(x + 2, y + stufe - 2, X, y + 3, R[a === 2 ? 2 : 3], a === 2 ? 1 : 2); }
    { const x = w - 16; for (let y = Math.max(4, y0 - stufe * 2 - 5); y < y0 + 1; y++) b.rect(x, y, 2, 1, Q.log[4]).rect(x + 9, y, 2, 1, Q.log[2]); for (let y = y0 - 4; y > Math.max(5, y0 - stufe * 2 - 3); y -= 5) b.rect(x + 1, y, 9, 1, Q.log[5]).rect(x + 1, y + 1, 9, 1, Q.log[1]); }
    return b.outline(.36).canvas();
  });
  // Fachwerk in der Form des Hauses: das steht, bevor die Waende kommen
  const rahmen = new WeakMap(); function gerippe(im, a) {
    let c = rahmen.get(im); if (c) return c; c = neu(im.width, im.height); const x = c.getContext('2d'), w = im.width, h = im.height, m = mass(im); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = a === 3 ? 'rgba(66,144,128,.42)' : css(Q.dwood[a === 2 ? 0 : 1]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-atop'; const [f, g] = [[Q.log[3], Q.log[1]], [Q.wood[4], Q.wood[2]], [Q.red[4], Q.red[2]], [Q.teal[5], Q.teal[3]]][a].map(css), z = a === 3 ? 1 : 3;
    for (let i = m.l + 2; i < m.r; i += a === 0 ? 11 : 14) { x.fillStyle = f; x.fillRect(i, 0, z, h); x.fillStyle = g; x.fillRect(i + z, 0, 1, h); } for (let y = m.t + 6; y < h; y += a === 0 ? 17 : 15) { x.fillStyle = f; x.fillRect(0, y, w, z - (z > 1 ? 1 : 0)); x.fillStyle = g; x.fillRect(0, y + z - (z > 1 ? 1 : 0), w, 1); }
    rahmen.set(im, c); return c;
  }
  // Das Bild einer Baustelle. Wird nur neu zusammengesetzt, wenn wirklich etwas dazugekommen ist.
  const FLACH = new Set(['feld', 'garten', 'rampe', 'bruch', 'mine', 'friedhof', 'malstein', 'tor', 'galaxis']), bilder = new Map(), RX = 12, RY = 76, STUFEN = 64;
  function bild(b, im, a) {
    const p = anteil(b), k = Math.floor(p * STUFEN), s = BUILD[b.t].s, w = s * T_, alt = bilder.get(b.id); if (alt && alt.k === k && alt.im === im) return alt; const c = alt ? alt.c : neu(w + 2 * RX, w + RY + 18), x = c.getContext('2d'), m = mass(im), u = RY + w, flach = FLACH.has(b.t), f = Math.max(0, Math.min(1, (k / STUFEN - .2) / .64)), hx = RX - 8, hy = RY - 64; if (bilder.size > 24 && !alt) bilder.clear();
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); if (f < 1) x.drawImage(boden(s), 0, RY - 9);
    const g = (co, X, Y, W, H) => { x.fillStyle = css(co); x.fillRect(X, Y, W, H); };
    if (f <= 0) {   // Pfloecke, Schnur, erste Steine
      const R_ = Q[a === 3 ? 'slate' : a === 2 ? 'stone' : 'rock'], F = []; for (let X = RX + 7; X < RX + w - 12; X += 9) F.push([X, u - 9, 7, 4]); for (let Y = u - 16; Y > RY + 12; Y -= 7) F.push([RX + 7, Y, 5, 4], [RX + w - 15, Y, 5, 4]); for (let X = RX + 7; X < RX + w - 12; X += 9) F.push([X, RY + 8, 7, 3]);
      F.slice(0, Math.ceil(k / STUFEN / .19 * F.length)).forEach(([X, Y, W, H], i) => { g(Q.dark[1], X - 1, Y - 1, W + 2, H + 3); g(R_[3 + (hash(i, s) * 2 | 0)], X, Y, W, H); g(R_[2], X, Y + H, W, 1); });
      const E = [[RX + 2, RY + 2], [RX + w - 5, RY + 2], [RX + w - 5, u - 5], [RX + 2, u - 5]]; E.forEach(([X, Y], i) => { const [U, V] = E[(i + 1) % 4], n = Math.max(Math.abs(U - X), Math.abs(V - Y)); for (let q = 0; q < n; q++) { const sg = Math.sin(q / n * Math.PI) * 3; g(a === 3 ? Q.teal[4] : Q.straw[q % 5 ? 4 : 2], X + 1 + (U - X) * q / n | 0, Y - 7 + (V - Y) * q / n + (V === Y ? sg : 0) | 0, a === 3 ? 1 : 1, 1); } }); for (const [X, Y] of E) { g(Q.dark[1], X - 1, Y - 11, 5, 15); g(Q.log[4], X, Y - 10, 2, 13); g(Q.log[2], X + 2, Y - 10, 1, 13); g(a === 3 ? Q.teal[5] : Q.red[4], X, Y - 10, 3, 2); }
    } else if (f < 1) {   // Waende wachsen, darueber steht schon das Geruest
      const H = im.height, tief = Math.min(H, 64 + w), yT = tief - f * (tief - m.t), G_ = gerippe(im, a); for (let i = 0; i < im.width; i += 4) {
        const y = Math.max(0, Math.round((yT + (hash(i >> 2, b.id, 7) - .5) * 14 * Math.min(1, 4 * (1 - f)) + (hash(i >> 4, b.id, 9) - .5) * 10 * (1 - f)) / 2) * 2), v = a === 3 ? 0 : Math.max(0, y - 26 - (hash(i >> 4, b.id, 4) * 10 | 0)); if (v < y) x.drawImage(G_, i, v, 4, Math.min(H, y) - v, hx + i, hy + v, 4, Math.min(H, y) - v); if (y < H) { x.drawImage(im, i, y, 4, H - y, hx + i, hy + y, 4, H - y); const t = Math.min(m.top[i] || H, m.top[i + 1] || H, m.top[i + 2] || H, m.top[i + 3] || H); if (t < y - 1 && y < tief - 6) { g(Q.dark[1], hx + i, hy + y - 1, 4, 1); g([Q.log[4], Q.plaster[3], Q.stone[5], Q.teal[5]][a], hx + i, hy + y, 4, 2); } } }
      if (!flach && a < 3) { const L_ = Math.max(4, m.l - 3), W = Math.min(im.width, m.r + 4) - L_, H_ = tief - Math.max(4, m.t - 4), ge = geruest(W, H_, a), sicht_ = Math.min(ge.height, Math.ceil((tief - yT + 30) / 26) * 26 + 6); x.drawImage(ge, 0, ge.height - sicht_, ge.width, sicht_, hx + L_ - 4, hy + tief - sicht_ + 1, ge.width, sicht_); }
    } else {   // Letzte Handgriffe: nur noch links ein Stueck Geruest
      x.drawImage(im, hx, hy); const tief = Math.min(im.height, 64 + w); if (!flach && a < 3) { const L_ = Math.max(4, m.l - 3), W = Math.min(im.width, m.r + 4) - L_, H_ = tief - Math.max(4, m.t - 4), ge = geruest(W, H_, a), h = Math.max(32, Math.round(ge.height * (1 - (k / STUFEN - .84) * 4))), br = Math.round(ge.width * .5); x.drawImage(ge, 0, ge.height - h, br, h, hx + L_ - 4, hy + tief - h + 1, br, h); }
    }
    { const n = f >= 1 ? 0 : f > .6 ? 1 : 2; if (n) { x.drawImage(stapel(a, n), RX - 8, u - 20); if (s > 2 && f < .35) x.drawImage(stapel(a === 3 ? 3 : a ? a - 1 : 0, 1), RX + w - 34, u - 18); } }
    if (a < 3 && s > 1) { const X = RX + w - 3, Y = u - 22; g(Q.dark[1], X - 1, Y - 1, 5, 24); g(Q.wood[4], X, Y, 2, 22); g(Q.wood[2], X + 2, Y, 1, 22); g(Q.dark[1], X - 6, Y + 2, 6, 8); g(Q.gold[5], X - 5, Y + 3, 4, 5); g(Q.gold[3], X - 5, Y + 7, 4, 2); }   // Laterne
    const r = { k, im, c, y: hy + Math.min(im.height, 64 + w) - f * (Math.min(im.height, 64 + w) - m.t), f, l: hx + m.l, r: hx + m.r }; bilder.set(b.id, r); return r;
  }
  const drohne = () => einmal('dr', () => { const b = new Buf(22, 14); b.ball(11, 7, 7, 4, Q.metal, { lo: .35 }).rect(2, 3, 5, 2, Q.metal[4]).rect(15, 3, 5, 2, Q.metal[3]).rect(9, 9, 4, 2, Q.teal[5]).rect(8, 5, 2, 1, Q.gold[4]); return b.outline(.36).canvas(); });
  function mal(cx, b, h, tm, light) {
    const a = art(Math.max(b.ae || 0, buildStyle(b.t, b.l, b.ae), 0)), q = bild(b, h.out, a), X = b.x * T_ - RX, Y = b.y * T_ - RY, w = BUILD[b.t].s * T_; cx.drawImage(q.c, X, Y); if (a < 3) return light(X + RX + w - 6, Y + RY + w - 16, 90, WARM, .8, .12); const f = Math.min(1, q.f), y = Y + (q.f > 0 ? q.y : RY + w - 8); if (f >= 1) return light(X + RX + w / 2, y + 20, 80, COOL, .5, .1);
    for (let i = 0; i < (w > 64 ? 2 : 1); i++) { const u = (Math.sin(tm * .9 + i * 3.1 + b.id) + 1) / 2, dx = Math.round(X + q.l + (q.r - q.l) * u), dy = Math.round(y - 30 + Math.sin(tm * 2.3 + i) * 3); cx.fillStyle = 'rgba(212,232,184,.5)'; for (let k = 0; k < 5; k++) cx.fillRect(dx + (k - 2) * 1.5 * (k & 1 ? 1 : -1) * (tm * 9 + k & 1) | 0, dy + 6 + k * 5, k > 3 ? 4 : 2, 4); cx.fillStyle = '#d4e8b8'; cx.fillRect(dx - 7, Math.round(y) - 1, 14, 2); cx.drawImage(drohne(), dx - 11, dy - 7); light(dx, y, 70, COOL, .9, .2); }
  }
  const hammer = a => einmal('h' + a, () => { const b = new Buf(16, 20); b.line(7, 6, 7, 18, Q.wood[4], 2); if (a === 0) b.ball(8, 5, 5, 4, Q.rock, { rough: .2 }); else if (a === 1) b.tex(2, 2, 12, 6, Q.log, (x, y) => .9 - y * .1 - (x < 2 || x > 9 ? .2 : 0)); else if (a === 2) b.tex(2, 3, 11, 4, Q.metal, (x, y) => .95 - y * .16).rect(12, 4, 2, 2, Q.metal[2]); else b.tex(4, 1, 8, 7, Q.metal, (x, y) => .9 - y * .08).rect(6, 0, 4, 2, Q.teal[5]); return b.outline(.36).canvas(); });
  const last = a => einmal('l' + a, () => { const b = new Buf(30, 14); if (a === 0) { b.tex(2, 3, 25, 4, Q.log, (x, y) => .85 - y * .12).tex(4, 7, 23, 4, Q.log, (x, y) => .75 - y * .12); b.rect(10, 2, 2, 10, Q.straw[4]).rect(19, 2, 2, 10, Q.straw[4]); } else if (a === 1) b.tex(1, 4, 28, 3, Q.wood, (x, y) => .95 - y * .2).tex(2, 7, 26, 3, Q.wood, (x, y) => .8 - y * .2); else if (a === 2) b.tex(1, 5, 28, 2, Q.metal, () => .95).rect(1, 7, 28, 1, Q.metal[1]).tex(1, 8, 28, 2, Q.metal, () => .75); else b.tex(8, 1, 14, 11, Q.slate, (x, y) => .85 - y * .05).rect(10, 5, 10, 2, Q.teal[5]); return b.outline(.36).canvas(); });

  /* ---------- Bauleute: ein bis drei Buerger je Baustelle ---------- */
  let leute = [], einT = 0; const frei = (x, y) => !solid(x, y) && !raumAt(x, y);
  const baut = c => leute.some(a => a.c === c);
  function route(ax, ay, zx, zy) {
    if (!frei(zx, zy)) return null; const W = OM.w, s = ay * W + ax, z = zy * W + zx, von = new Map([[s, -1]]), Q_ = [s], x0 = Math.min(ax, zx) - 12, x1 = Math.max(ax, zx) + 12, y0 = Math.min(ay, zy) - 12, y1 = Math.max(ay, zy) + 12;
    for (let i = 0; i < Q_.length && i < 3500; i++) { const k = Q_[i]; if (k === z) { const p = []; for (let q = k; q !== s; q = von.get(q)) p.push(q); return p.reverse(); } const x = k % W, y = k / W | 0; for (const [a, c] of DIRS) { const X = x + a, Y = y + c, n = Y * W + X; if (X < x0 || X > x1 || Y < y0 || Y > y1 || von.has(n) || !frei(X, Y)) continue; von.set(n, k); Q_.push(n); } } return null;
  }
  // Plaetze zum Haemmern: vor der Baustelle und an beiden Seiten
  function plaetze(b) { const s = BUILD[b.t].s, o = []; for (let i = 0; i < s; i++) o.push([b.x + i, b.y + s, 1]); for (let j = Math.max(0, s - 2); j < s; j++) o.push([b.x - 1, b.y + j, 2], [b.x + s, b.y + j, 3]); return o.filter(([x, y]) => frei(x, y)).map(([x, y, d]) => ({ tx: x, ty: y, d, x: x * 16 + (d === 2 ? 11 : d === 3 ? 5 : 8), y: y * 16 + (d === 1 ? 6 : 9) })); }
  function schick(a, z, was) { const p = route(a.x >> 4, a.y >> 4, z.tx, z.ty); if (!p) { a.w = 1.5; a.fehl = (a.fehl || 0) + 1; return false; } a.fehl = 0; a.p = p; a.z = z; a.was = was; a.w = 0; return true; }
  function stelle(b) {   // einen Buerger holen, der gerade draussen unterwegs ist, sonst einen vom Dorfplatz
    const T = townOf(b), m = mitte(b); let i = -1, bd = 1e9; npcs.forEach((n, j) => { const d = Math.hypot(n.x - m.x, n.y - m.y) + (n.in ? 1e6 : 0); if (n.c && !n.c.kid && !baut(n.c) && d < bd) { bd = d; i = j; } });
    if (i >= 0 && bd < 700) { const n = npcs[i]; npcs.splice(i, 1); wPool = wPool.filter(c => c !== n.c); leute.push({ x: n.x, y: n.y, c: n.c, d: n.d, fr: 0, b: b.id, w: 0 }); return; }
    const c = Gate.folkOf(T).filter(c => !c.kid && !baut(c)).sort((p, q) => (p.j ? 1 : 0) - (q.j ? 1 : 0))[0]; if (!c && G.cit.length) return; leute.push({ x: T.x * 16 + 8, y: (T.y + 2) * 16 + 9, c: c || null, h: c ? null : lookOf({ id: 11 + leute.length, n: 'Bero', h: 0 }), d: 0, fr: 0, b: b.id, w: 0 });
  }
  function laufe_(dt) {
    if (M !== OM || !M.home) { leute = []; return; }
    if ((einT -= dt) <= 0) {
      einT = .6; const T = town(), S = L.filter(b => rohbau(b) && onMap(b) && (b.c || 0) === T.id && Math.hypot(b.x * 16 - P.x, b.y * 16 - P.y) < 520), max = Math.min(9, Math.max(1, View.crowd() / 4 | 0));
      for (const a of leute) if (a.b && !S.some(b => b.id === a.b)) { a.b = 0; a.p = null; a.w = 0; a.last = 0; } for (const b of S) { const n = leute.filter(a => a.b === b.id).length, will = G.cit.length ? Math.max(1, Math.min(3, BUILD[b.t].s - 1, 1 + (G.cit.length >> 1))) : 1; if (n < will) { const f = leute.find(a => !a.b); if (f) { f.b = b.id; f.p = null; f.w = 0; } else if (leute.length < max) stelle(b); } }
      leute = leute.filter(a => (!a.c || G.cit.includes(a.c)) && !(a.fehl > 6));
    }
    for (const a of leute) {
      a.sw = Math.max(0, (a.sw || 0) - dt); if (a.p && a.p.length) { const k = a.p[0], e = a.p.length === 1, X = e ? a.z.x : k % OM.w * 16 + 8, Y = e ? a.z.y : (k / OM.w | 0) * 16 + 9, d = Math.hypot(X - a.x, Y - a.y), v = (a.last ? 34 : 46) * dt; if (d <= v) { a.x = X; a.y = Y; a.p.shift(); } else { const vx = (X - a.x) / d, vy = (Y - a.y) / d; a.x += vx * v; a.y += vy * v; a.d = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1; a.fr += dt * 8; } a.mv = 1; continue; }
      a.mv = 0; const b = a.b && L.find(b => b.id === a.b); if (!b) { if (a.heim && a.p) { a.weg = 1; continue; } const T = town(); a.heim = 1; if (!schick(a, { tx: T.x, ty: T.y + 2, x: T.x * 16 + 8, y: (T.y + 2) * 16 + 9, d: 0 }, '')) a.weg = 1; continue; } a.heim = 0;
      if (a.p) { a.p = null; if (a.was === 'hol') { a.w = .9; a.last = 1; } else if (a.was === 'bau') { a.d = a.z.d; a.last = 0; a.n = 5 + Math.random() * 6 | 0; a.w = .2; } }
      if ((a.w -= dt) > 0) continue; if (a.n > 0 && a.was === 'bau') { a.n--; a.sw = .34; a.w = .62; if (Math.hypot(a.x - P.x, a.y - P.y) < 220) burst(a.x + [0, 0, 9, -9][a.d], a.y - (a.d === 1 ? 12 : 8), ['#d89a48', '#d9c39a', '#ffd45c', '#86e0cc'][art()], 2); continue; }
      const N = plaetze(b).filter(z => !leute.some(q => q !== a && q.b === b.id && q.z && q.was === 'bau' && q.z.tx === z.tx && q.z.ty === z.ty)); if (!a.last && a.was === 'bau' && Math.random() < .6) { const m = mitte(b), F = []; for (const k of pathTiles) { const x = k % OM.w, y = k / OM.w | 0, d = Math.hypot(x * 16 - m.x, y * 16 - m.y); if (d > 60 && d < 120 && frei(x, y)) F.push([x, y]); } const z = F[Math.random() * F.length | 0]; if (z && schick(a, { tx: z[0], ty: z[1], x: z[0] * 16 + 8, y: z[1] * 16 + 9, d: 0 }, 'hol')) continue; }
      const z = N[Math.random() * N.length | 0]; if (z) schick(a, z, 'bau'); else a.w = 1.5;
    }
    if (leute.some(a => a.weg)) leute = leute.filter(a => !a.weg);
  }
  let cx = null, tm = 0;
  function dMann(a) {
    const x = Math.round(a.x * 2), y = Math.round(a.y * 2), e = art(), im = Sprites.person(era(), a.d || 0, a.mv ? a.fr % 4 | 0 : 0, a.c ? lookOf(a.c) : a.h, false, M === EARTH && Season.now() === 3); cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3);
    const h = () => { const q = Math.floor((1 - a.sw / .34) * 4) / 4; cx.save(); cx.translate(x + [7, -7, 9, -9][a.d], y - 14); cx.rotate((a.d === 3 || a.d === 1 ? -1 : 1) * (a.sw > 0 ? -1.2 + q * 2.4 : .5)); cx.drawImage(hammer(e), -8, -18); cx.restore(); }, tut = a.was === 'bau' && !a.mv && a.b; if (tut && a.d === 1) h(); cx.drawImage(im, x - 13, y - 34); if (tut && a.d !== 1) h(); if (a.last) cx.drawImage(last(e), x - 15, y - 41 - (a.mv && a.fr & 1 ? 1 : 0));
  }
  // Kurzes Geruest, wenn ein Haus ausgebaut wurde
  function dNeu(b) { const im = Sprites.house(b.t, b.l, M === EARTH ? Season.now() : 1, b.v, b.ae).out, m = mass(im), w = BUILD[b.t].s * T_, tief = Math.min(im.height, 64 + w), a = Math.min(2, art()), L_ = Math.max(4, m.l - 3), W = Math.min(im.width, m.r + 4) - L_, ge = geruest(W, tief - Math.max(4, m.t - 4), a), r = Math.max(0, neuT.get(b.id) - G.time) / 1.3, h = Math.ceil(ge.height * Math.min(1, r * 1.6)); if (FLACH.has(b.t) || h < 6) return; cx.drawImage(ge, 0, ge.height - h, ge.width, h, b.x * T_ - 8 + L_ - 4, b.y * T_ - 64 + tief - h + 1, ge.width, h); if (hash(tm * 20 | 0, b.id) > .6) parts.push({ x: b.x * 16 + Math.random() * w / 2, y: b.y * 16 + w / 2, vx: (Math.random() - .5) * 40, vy: -20 - Math.random() * 30, t: .4, c: '#d9c39a' }); }
  function listen(add, see, c, t) { cx = c; tm = t; if (M !== OM) return; for (const a of leute) if (see(a.x * 2 - 20, a.y * 2 - 50, 40, 56)) add(a.y, dMann, a); if (neuT.size) for (const b of G.b) if (neuT.has(b.id) && onMap(b) && see(b.x * 32 - 10, b.y * 32 - 70, 150, 200)) add((b.y + BUILD[b.t].s) * 16 - 2.5, dNeu, b); }
  // Fortschritt ueber der Baustelle: nur in der Naehe oder unter der Maus
  function balken(cx, m) {
    if (M !== OM || build) return; for (const b of L) { if (!rohbau(b) || !onMap(b)) continue; const s = BUILD[b.t].s, x = b.x * 16, y = b.y * 16, dx = Math.max(x - P.x, 0, P.x - x - s * 16), dy = Math.max(y - P.y, 0, P.y - y - s * 16); if (Math.hypot(dx, dy) > 34 && !(m && m[0] > x && m[0] < x + s * 16 && m[1] > y - 10 && m[1] < y + s * 16)) continue; const q = bilder.get(b.id), w = 46, X = x * 2 + s * 16 - (w >> 1), Y = Math.max(y * 2 - 66, y * 2 - RY + (q ? Math.min(q.y, RY + 6) : RY) - 24) | 0; cx.fillStyle = '#1c0d0a'; cx.fillRect(X - 2, Y - 2, w + 4, 9); cx.fillStyle = '#4b2434'; cx.fillRect(X, Y, w, 5); const f = Math.round(w * anteil(b)); cx.fillStyle = '#facc4e'; cx.fillRect(X, Y, f, 5); cx.fillStyle = '#fff0a8'; cx.fillRect(X, Y, f, 2); }
  }
  const zuletzt = () => haut.id && G.time - haut.t < .5, werkzeug = () => hammer(art());
  return { dauer, ersparnis, beginne, fertig, abbruch, takt, init, update, schlag, hoer, geh, weiter, label, fenster, huette, mal, listen, balken, baut, zuletzt, werkzeug, anteil, rest, liste: () => L, leute: () => leute };
})();
window.Bauzeit = Bauzeit;
