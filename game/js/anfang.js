'use strict';
/* Der Anfang: kleine Erlebnisse zwischen den ersten Zielen der Geschichte.
   Feuer anfachen, einer Spur folgen, einen Stein bemalen, der erste Fisch, der Sternentraum.
   G.zw = { id: 1 erlebt, 2 abgehakt }, G.mb = Malerei auf dem Stein am Feuer (48 x 24 Zeichen).
   Die Nummern der Geschichte bleiben gleich: Ein Erlebnis haengt an der Stelle v und kommt vor STORY[v]. */
const Anfang = (() => {
  const { W, H, Buf, Q, once, schrift, funken, ARTEN } = Spiel, BW = 48, BH = 24;
  const Z = [
    { id: 'feuer', v: 1, c: 0, w: 'Ura', x: 0, t: ['Gerade rechtzeitig! Siehst du? Nur noch Glut.', 'Nimm den Stab und dreh ihn ganz schnell hin und her. Wenn es raucht, pustest du. Aber sanft!'], g: 'Fache das Feuer wieder an', need: { zw: 'feuer' }, r: .3 },
    { id: 'jagd', v: 4, c: 0, w: 'Ura', x: 0, t: ['Still! … Hörst du das? Da draußen läuft unser Abendessen.', 'Folge den Spuren im Gras. Schleich dich nicht an, du bist sowieso zu laut. Lauf einfach.'], g: 'Folge der Spur und jage ein Tier', need: { zw: 'jagd' }, r: .4 },
    { id: 'malen', v: 5, c: 0, w: 'Ura', x: 0, t: ['Satt und warm. So muss ein Abend sein.', 'Meine Großmutter hat an solchen Abenden gemalt. Mit Erde, Ruß und Fett. Hier, der Stein neben dem Feuer ist noch leer.', 'Mal etwas, das bleiben soll. In tausend Jahren sieht es vielleicht jemand an.'], g: 'Bemale den Stein am Feuer', need: { zw: 'malen' }, r: .4 },
    { id: 'angeln', v: 6, c: 0, w: 'Ura', x: 0, t: ['Während die anderen arbeiten, zeige ich dir etwas. Kannst du still sitzen?', 'Bau dir aus Holz und Fasern eine Angel und geh ans Wasser. Wenn der Schwimmer untertaucht, zieh!'], g: 'Fang deinen ersten Fisch', need: { zw: 'angeln' }, r: .6 },
    { id: 'traum', v: 7, c: 0, w: 'Ura', x: 0, t: ['Du bist ganz blass. Hat der Stein zu dir gesprochen?', 'Setz dich ans Feuer und mach die Augen zu. Sieh hin, wohin die Sterne dich führen.'], g: 'Ruh dich am Feuer aus und träume', need: { zw: 'traum' }, r: .8 },
  ], ZZ = Object.fromEntries(Z.map(z => [z.id, z]));
  const st = id => (G.zw || {})[id] || 0, offen = () => { const z = G.zw && Z.find(z => z.v === G.q && st(z.id) < 2); return z || null; }, jetzt = () => offen() || STORY[G.q], ist = id => { const z = offen(); return !!z && z.id === id && !st(id); };
  function init() { if (!G.zw) { G.zw = {}; if (G.q > 0 || G.age > 0) for (const z of Z) if (z.v <= G.q || G.age > 0) G.zw[z.id] = 2; } spur = null; wasser = undefined; uhr = 0; if (ist('feuer') && !amFeuer()) G.zw.feuer = 2; }
  const fertig = id => { if (!st(id)) { G.zw[id] = 1; save(); } };
  const melde = (k, a) => { if (k === 'tot' && ist('jagd') && /^(hase|hirsch|eber|wolf)$/.test(a)) fertig('jagd'); if (k === 'fisch' && ist('angeln')) fertig('angeln'); };

  /* ---------- Orte ---------- */
  const zen = () => G.b.find(b => b.t === 'zentrum' && (b.c || 0) === 0), amFeuer = () => { const b = zen(); return b && feuer(b) ? { x: FX(b), y: FY(b) } : null; }, glutOrt = () => { const b = zen(); return amFeuer() || (b ? { x: b.x * 16 + 32, y: b.y * 16 + 76 } : null); };
  const stein = () => { const b = zen(); return b ? { x: b.x * 16 - 4, y: b.y * 16 + 62 } : null; };
  let wasser, spur = null, uhr = 0;
  function suche() { const px = P.x >> 4, py = P.y >> 4; let o = null, bd = 1e9; for (let r = 1; r < 150 && r * r < bd; r += r < 40 ? 1 : 2) for (let a = -r; a <= r; a += r < 40 ? 1 : 3) for (const [x, y] of [[px + a, py - r], [px + a, py + r], [px - r, py + a], [px + r, py + a]]) { if (x < 1 || y < 1 || x > M.w - 2 || y > M.h - 2) continue; const d = (x - px) ** 2 + (y - py) ** 2; if (d >= bd || SOLID.has(gB(M, y * M.w + x)) || nodeAt(x, y)) continue; const k = [gB(M, y * M.w + x + 1), gB(M, y * M.w + x - 1), gB(M, (y + 1) * M.w + x), gB(M, (y - 1) * M.w + x)]; if (k.some(g => g === 0 || g === 1)) { bd = d; o = { x: x * 16 + 8, y: y * 16 + 8 }; } } return o; }
  function tierNah() { let o = null, bd = 1e9; for (const m of M.mobs) if (/^(hase|hirsch)$/.test(m.k)) { const d = Math.hypot(m.x - P.x, m.y - P.y) - (m.k === 'hase' ? 60 : 0); if (d < bd) { bd = d; o = m; } } return o; }
  function ziel() {
    if (M !== EARTH || !G.zw) return null; const z = offen(); if (!z || st(z.id)) return null; if (z.id === 'feuer' || z.id === 'traum') return glutOrt(); if (z.id === 'malen') return stein();
    if (z.id === 'jagd') return spur && M.mobs.includes(spur.m) ? { x: spur.m.x, y: spur.m.y } : null; if (z.id === 'angeln') return G.an.r ? wasser || null : null; return null;
  }
  function update(dt) {
    if (M !== EARTH || !G.zw || (uhr -= dt) > 0) return; uhr = .25; const z = offen(); if (!z || st(z.id)) { spur = null; return; }
    if (z.id === 'jagd') { if (!spur || !M.mobs.includes(spur.m)) { const m = tierNah(); spur = m ? { m, l: [] } : null; if (m) { const n = Math.min(26, Math.hypot(m.x - P.x, m.y - P.y) / 11 | 0); for (let i = 1; i < n; i++) { const f = i / n, w = Math.sin(f * 7 + m.x) * 16 * Math.sin(f * 3.14); spur.l.push([P.x + (m.x - P.x) * f + w, P.y + (m.y - P.y) * f + w * .6]); } } } if (spur) { const l = spur.l, e = l[l.length - 1]; if (!e || Math.hypot(e[0] - spur.m.x, e[1] - spur.m.y) > 11) { l.push([spur.m.x, spur.m.y]); if (l.length > 34) l.shift(); } } }
    if (z.id === 'angeln' && G.an.r) { if (wasser === undefined || wasser && Math.hypot(wasser.x - P.x, wasser.y - P.y) > 900) { wasser = suche(); if (!wasser) { G.zw.angeln = 2; UI.story(jetzt()); } } }
  }

  /* ---------- Benutzen ---------- */
  function nah() { if (M !== EARTH || M.depth || P.in || !G.zw || build) return ''; const a = glutOrt(), s = stein(); if (a && (ist('feuer') || ist('traum')) && Math.hypot(P.x - a.x, P.y - a.y) < 46) return ist('feuer') ? 'feuer' : 'traum'; if (s && Math.hypot(P.x - s.x, P.y - s.y) < (ist('malen') ? 34 : 15) && (ist('malen') || st('malen'))) return 'malen'; return ''; }
  function tipp(x, y) { if (M !== EARTH) return false; const s = stein(), a = glutOrt(), k = s && (ist('malen') || st('malen')) && Math.abs(x - s.x) < 17 && y < s.y + 6 && y > s.y - 28 ? 'malen' : a && (ist('feuer') || ist('traum')) && Math.hypot(x - a.x, y - a.y) < 24 ? 'x' : ''; if (!k) return false; if (nah()) return los(); const z = k === 'malen' ? s : a, p = findPath((u, v) => Math.hypot(u * 16 + 8 - z.x, v * 16 + 8 - z.y) < 26); if (p) { P.path = p; P.dann = () => los(); } return true; }
  const label = () => ({ feuer: 'Anfachen', traum: 'Ausruhen', malen: 'Malen' })[nah()] || '';
  function los(k = nah()) {
    if (!k) return false; stop(); UI.close();
    if (k === 'feuer') Spiel.los({ titel: 'Das letzte Feuer', phasen: [{ k: 'quirl' }, { k: 'pusten' }], fertig: () => { fertig('feuer'); snd('era', 0); const a = glutOrt(); if (a) burst(a.x, a.y - 10, '#ffb04a', 40); } });
    if (k === 'malen') Spiel.los({ titel: 'Der Malstein', zu: 'Weg hier', phasen: [{ k: 'malen' }], fertig: () => { fertig('malen'); save(); } });
    if (k === 'traum') Spiel.los({ titel: 'Der Traum', phasen: [{ k: 'traum' }], fertig: () => fertig('traum') }); return true;
  }

  /* ---------- Feuer ---------- */
  const leute = () => { const L = [[86, 0, 3], [150, 1, 11], [330, 2, 7], [398, 3, 20]]; return L; };
  function nacht(c, hell, t) {   // hell 0..1: wie weit das Licht reicht
    c.fillStyle = '#0b0a18'; c.fillRect(0, 0, W, H); const hi = once('nachtwald', () => { const b = new Buf(W, 190); for (let i = 0; i < 70; i++) b.set(Art.hash(i, 1, 4) * W | 0, Art.hash(i, 2, 4) * 90 | 0, Q.white[4]); for (let i = 0; i < 26; i++) { const x = i * 19 + Art.hash(i, 3, 5) * 12, h = 70 + Art.hash(i, 5, 5) * 60; for (let y = 0; y < h; y++) { const w = (y % 22) * .55 + y * .12 + 2; for (let q = -w; q <= w; q++) b.set(x + q | 0, 190 - h + y | 0, Q.dark[q < 0 ? 1 : 0]); } } return b.canvas(); });
    c.drawImage(hi, 0, 0); const bo = once('nachtboden', () => { const b = new Buf(W, 120); b.tex(0, 0, W, 120, Q.wood, (x, y) => .42 + (Art.hash(x >> 1, y >> 1, 8) - .5) * .2 - y * .0012); return b.canvas(); }); c.drawImage(bo, 0, 182);
    leute().forEach(([x, i, look], n) => { const im = Sprites.person(0, 2, 0, look), s = n === 0 || n === 3 ? 4 : 3, y = n === 0 || n === 3 ? 176 : 142; c.save(); if (x > 240) { c.translate(x * 2, 0); c.scale(-1, 1); } c.drawImage(im, x - im.width * s / 2 | 0, y - im.height * s * .32 + Math.sin(t * 1.6 + i) * 1.5 | 0, im.width * s, im.height * s); c.restore(); });
    c.fillStyle = '#0b0a18'; const r = 60 + hell * 330, g = c.createRadialGradient(240, 220, 8, 240, 220, r); g.addColorStop(0, 'rgba(11,10,24,0)'); g.addColorStop(.45, `rgba(11,10,24,${.35 * (1 - hell * .7)})`); g.addColorStop(1, `rgba(11,10,24,${.97 - hell * .5})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter'; const g2 = c.createRadialGradient(240, 226, 4, 240, 226, 40 + hell * 220 + Math.sin(t * 13) * 4); g2.addColorStop(0, `rgba(255,170,70,${.3 + hell * .4})`); g2.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g2; c.fillRect(0, 0, W, H); c.restore();
  }
  const kranz = () => once('kranz', () => { const b = new Buf(150, 60); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (Math.sin(a) < 0) b.ball(75 + Math.cos(a) * 60, 28 + Math.sin(a) * 18, 11, 9, Q.stone); } b.line(38, 40, 108, 20, Q.log[2], 9).line(42, 20, 112, 40, Q.log[3], 9).line(74, 12, 78, 44, Q.log[1], 8); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (Math.sin(a) >= 0) b.ball(75 + Math.cos(a) * 60, 28 + Math.sin(a) * 18, 12, 10, Q.stone); } return b.outline(.4).canvas(); });
  const flamme = (c, k, t) => { if (k <= .02) return; const f = Sprites.flame((t * 11 | 0) % 8, true), w = f.width * 4.4 * k, h = f.height * 4.4 * k; c.imageSmoothingEnabled = false; c.drawImage(f, 240 - w / 2 | 0, 238 - h | 0, w | 0, h | 0); };
  const rauch = (c, t, n) => { for (let i = 0; i < n; i++) { const p = (t * .5 + i / n) % 1; c.fillStyle = `rgba(220,205,190,${.3 * (1 - p)})`; const r = 5 + p * 16; c.fillRect(240 + Math.sin(p * 6 + i * 2) * 12 - r / 2 | 0, 222 - p * 120 | 0, r | 0, r | 0); } };
  ARTEN.quirl = () => {
    let w = 0, dir = 0, a = 0, ton = 0, tip = 0; return { hint: '', upd(dt, m) {
      let v = Math.abs(m.wx); if (m.key.arrowleft || m.key.a) { if (dir !== -1) { v += 46; dir = -1; } } else if (m.key.arrowright || m.key.d) { if (dir !== 1) { v += 46; dir = 1; } } else if (m.p) v += 30; a += v * .05 * (m.wx < 0 ? -1 : 1); w = Math.max(0, Math.min(1, w + Math.min(v, 70) * .00115 - dt * .07)); if ((ton -= dt) < 0 && v > 3) { ton = .13; snd('rasch'); }
      this.hint = w < .35 ? 'Beweg die Maus oder den Finger schnell hin und her.' : w < .8 ? 'Es raucht schon. Nicht aufhören!' : 'Gleich glüht es!'; if (w > .97) { this.fertig = true; this.guete = 1; funken(240, 214, '#ff9a3c', 26, 90); snd('fire'); } },
      mal(c, t) { nacht(c, .04 + w * .12, t); c.drawImage(kranz(), 165, 208); c.save(); c.translate(240, 226); c.fillStyle = '#2a140c'; c.fillRect(-5, -132, 10, 134); for (let y = -132; y < 0; y += 6) { const q = Math.sin(a + y * .05); c.fillStyle = q > 0 ? '#a8683a' : '#7a4526'; c.fillRect(-4 + (q > 0 ? 2 : 0), y, 6, 6); } c.fillStyle = '#e8b27c'; const h = -92 + Math.sin(a * .5) * 14; c.fillRect(-20, h, 18, 13); c.fillRect(2, h + 3, 18, 13); c.fillStyle = '#8a4a2a'; c.fillRect(-20, h + 11, 18, 2); c.fillRect(2, h + 14, 18, 2); c.restore(); rauch(c, t, w * 9 | 0); if (w > .4) { c.fillStyle = `rgba(255,${110 + w * 80 | 0},40,${w})`; c.fillRect(232, 222, 16, 6); } Spiel.balken(c, 140, 274, 200, w, 0, 0, '#ff8a3a'); }, nach: .5 };
  };
  ARTEN.pusten = () => {
    let k = .22, p = 0, gut = 0, zu = 0, ton = 0; return { hint: '', nach: 2.6, upd(dt, m) {
      p += ((m.d ? 1 : 0) - p) * Math.min(1, dt * 2.6); const ok = p > .3 && p < .68; k = Math.max(.12, Math.min(1, k + dt * (ok ? .19 : p > .68 ? -.1 : -.04))); if (ok) gut += dt; else zu += dt; if (m.d && (ton -= dt) < 0) { ton = .34; snd('wind'); } if (ok && Math.random() < .2) funken(236 + Math.random() * 8, 214, '#ffb04a', 1, 60);
      this.hint = p > .68 ? 'Zu fest! Lass kurz los.' : ok ? 'Genau so. Schön sanft.' : 'Halte gedrückt, um zu pusten. Bleib im grünen Bereich.'; if (k >= .99) { this.fertig = true; this.guete = Math.max(.5, 1 - zu * .05); this.hint = 'Es brennt! Alle rücken näher zusammen.'; funken(240, 190, '#ffd45c', 60, 220); this.tz = 0; } },
      mal(c, t, dt) { const e = this.fertig ? Math.min(1, (this.tz += dt || .016) / 1.1) : 0; nacht(c, .16 + k * .45 + e * .39, t); c.drawImage(kranz(), 165, 208); flamme(c, k * .8 + e * .25, t); if (!this.fertig) { rauch(c, t, 4); Spiel.balken(c, 140, 274, 200, p, .3, .68, '#fff0cf'); if (p > .1) for (let i = 0; i < 5; i++) { const q = (t * 2 + i / 5) % 1; c.fillStyle = `rgba(230,240,255,${p * .5 * (1 - q)})`; c.fillRect(120 + q * 100, 222 + Math.sin(i * 3 + t * 5) * 8 | 0, 18, 2); } } } };
  };

  /* ---------- Malen ---------- */
  const FARBE = { a: '#8e3a1c', b: '#d98a2e', c: '#241512', d: '#f2e2c0', e: '#5a2a18' }, NAMEN = 'abcde', STEMPEL = {
    hand: ['.#..#..#.', '.#.##.##.', '.######..#'.slice(0, 9), '.#######.', '.######.#', '..#####.#', '..######.', '...####..'], hirsch: ['#.#.........', '.##.........', '.###........', '#######.....', '..#########.', '...########.', '...#.#..#.#.', '...#.#..#.#.'], mensch: ['..##...', '..##..#', '.####.#', '#.##.##', '..##..#', '.#..#.#', '.#..#..'], stern: ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'], ring: ['..####..', '.#....#.', '#......#', '#......#', '#......#', '#......#', '.#....#.', '..####..'] };
  const leer = '.'.repeat(BW * BH), bild = () => typeof G.mb === 'string' && G.mb.length === BW * BH ? G.mb : leer;
  const wand = () => once('malwand', () => { const b = new Buf(400, 212); b.tex(0, 0, 400, 212, Q.stone, (x, y) => { const r = Math.hypot((x - 200) / 206, (y - 106) / 112), n = (Art.hash(x >> 2, y >> 2, 5) - .5) * .1 + Math.sin(x * .03 + Math.sin(y * .05) * 2) * .06; return r + n > 1.02 ? null : .86 - r * .22 - y * .0008 + n + (Art.hash(x >> 4, y >> 5, 6) < .04 ? -.14 : 0); }); return b.outline(.4).canvas(); });
  ARTEN.malen = () => {
    const F = [...bild()]; let farbe = 'a', art = 0, letzt = null, dreck = false; const S = ['', ...Object.keys(STEMPEL)], setz = (x, y, f) => { if (x >= 0 && y >= 0 && x < BW && y < BH && F[y * BW + x] !== f) { F[y * BW + x] = f; dreck = true; } };
    const zelle = m => [Math.floor((m.x - 48) / 8), Math.floor((m.y - 12) / 8)]; return { hint: 'Such dir eine Farbe oder eine Figur aus und mal auf den Stein. Wenn es dir gefällt, tippe auf „Fertig“.', nach: .6, upd(dt, m) {
      const u = m.y > 216; if (m.p && u) { snd('click'); if (m.x > 396) { G.mb = F.join(''); this.fertig = true; this.guete = 1; return; } if (m.x > 340 && m.x < 392) { F.fill('.'); return; } const i = Math.floor((m.x - 8) / 27); if (m.x < 170) { if (i >= 0 && i < 6) farbe = i < 5 ? NAMEN[i] : '.'; } else { const j = Math.floor((m.x - 172) / 28); if (j >= 0 && j < 6) art = j; } return; }
      if (u) { letzt = null; return; } const [x, y] = zelle(m); if (art && m.p) { const s = STEMPEL[S[art]], w = s[0].length, h = s.length; s.forEach((z, b) => [...z].forEach((q, a) => { if (q === '#') setz(x - (w >> 1) + a, y - (h >> 1) + b, farbe); })); snd('dumpf'); } else if (!art && m.d) { const [a, b] = letzt || [x, y], n = Math.max(1, Math.abs(x - a), Math.abs(y - b)); for (let i = 0; i <= n; i++) { const X = Math.round(a + (x - a) * i / n), Y = Math.round(b + (y - b) * i / n); setz(X, Y, farbe); setz(X + 1, Y, farbe); setz(X, Y + 1, farbe); setz(X + 1, Y + 1, farbe); } letzt = [x, y]; } if (!m.d) letzt = null; this.mz = [x, y]; },
      mal(c, t) { c.fillStyle = '#1a0d10'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(240, 110, 40, 240, 110, 300); g.addColorStop(0, '#6e3415'); g.addColorStop(1, '#160a0c'); c.fillStyle = g; c.fillRect(0, 0, W, 216); c.drawImage(wand(), 40, 2); for (let i = 0; i < F.length; i++) if (F[i] !== '.') { const x = i % BW, y = i / BW | 0; c.fillStyle = FARBE[F[i]]; c.globalAlpha = .82 + Art.hash(x, y, 2) * .18; c.fillRect(48 + x * 8, 12 + y * 8, 8, 8); } c.globalAlpha = 1; const fl = .06 + Math.sin(t * 9) * .02; c.fillStyle = `rgba(255,140,50,${fl})`; c.fillRect(0, 0, W, 216);
        if (art && this.mz && this.mz[1] < 25) { c.globalAlpha = .45; c.fillStyle = FARBE[farbe] || '#cbbba0'; const s = STEMPEL[S[art]]; s.forEach((z, b) => [...z].forEach((q, a) => { if (q === '#') c.fillRect(48 + (this.mz[0] - (s[0].length >> 1) + a) * 8, 12 + (this.mz[1] - (s.length >> 1) + b) * 8, 8, 8); })); c.globalAlpha = 1; }
        c.fillStyle = '#2a140f'; c.fillRect(0, 216, W, 84); for (let i = 0; i < 6; i++) { const x = 8 + i * 27, on = farbe === (i < 5 ? NAMEN[i] : '.'); c.fillStyle = on ? '#ffd45c' : '#120806'; c.fillRect(x, 238, 25, 42); c.fillStyle = i < 5 ? FARBE[NAMEN[i]] : '#8d8076'; c.fillRect(x + 3, 241, 19, 36); if (i === 5) schrift(c, '×', x + 12, 260, 20); }
        for (let i = 0; i < 6; i++) { const x = 172 + i * 28; c.fillStyle = art === i ? '#ffd45c' : '#120806'; c.fillRect(x, 238, 26, 42); c.fillStyle = '#7a4a2e'; c.fillRect(x + 3, 241, 20, 36); c.fillStyle = '#fff0cf'; if (!i) { c.fillRect(x + 11, 250, 5, 18); } else { const s = STEMPEL[S[i]], q = s[0].length > 9 ? 1.5 : 2; s.forEach((z, b) => [...z].forEach((k, a) => { if (k === '#') c.fillRect(x + 13 - s[0].length * q / 2 + a * q, 259 - s.length * q / 2 + b * q, q, q); })); } }
        for (const [x, w, s, f] of [[342, 50, 'Leeren', '#4a261a'], [396, 78, 'Fertig', '#c8641e']]) { c.fillStyle = '#120806'; c.fillRect(x, 238, w, 42); c.fillStyle = f; c.fillRect(x + 3, 241, w - 6, 36); schrift(c, tr(s), x + w / 2, 260, w > 60 ? 20 : 15); } } };
  };
  let steinB = null, steinK = null;
  function steinBild() { const k = bild(); if (steinB && steinK === k) return steinB; steinK = k; const b = new Buf(66, 52); b.shadow(33, 48, 30, 4).tex(2, 2, 62, 46, Q.stone, (x, y) => { const r = Math.hypot((x - 31) / 32, (y - 26) / 27), n = (Art.hash(x >> 1, y >> 1, 5) - .5) * .12; return y < 26 && r + n > 1 || y >= 26 && (x < 1 + (y & 3) || x > 60 - (y & 3)) ? null : .92 - x * .004 - y * .006 + n; }); const c = b.outline(.4).canvas(), o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0); for (let i = 0; i < k.length; i++) if (k[i] !== '.') { x.fillStyle = FARBE[k[i]] || '#000'; x.fillRect(o.width / 2 - 24 + i % BW | 0, 14 + (i / BW | 0), 1, 1); } return steinB = o; }

  /* ---------- Der Traum: Sterne nachzeichnen ---------- */
  ARTEN.traum = () => {
    const n = 7, S = Array.from({ length: n }, (_, i) => { const a = -1.5708 + i / n * 6.283; return [240 + Math.cos(a) * 104, 142 + Math.sin(a) * 104]; }), folge = []; let runde = 0, phase = 'zeig', t0 = -.8, i = 0, an = -1, anT = 0, falsch = 0, ende = 0;
    const neu = () => { while (folge.length < 3 + runde) { let q; do q = Math.random() * n | 0; while (q === folge[folge.length - 1]); folge.push(q); } phase = 'zeig'; i = 0; t0 = -.7; }; neu();
    const leuchte = q => { an = q; anT = .42; snd('pling', [0, 3, 5, 7, 10, 12, 15][q]); }; return { hint: '', nach: 3.4, upd(dt, m) {
      anT -= dt; if (phase === 'zeig') { t0 += dt; if (t0 > .62) { t0 = 0; if (i < folge.length) leuchte(folge[i++]); else { phase = 'du'; i = 0; } } this.hint = 'Sieh hin: In welcher Reihenfolge leuchten die Sterne?'; return; } if (phase === 'warte') { if ((t0 += dt) > .5) neu(); return; }
      this.hint = `${tr('Jetzt du. Tippe die Sterne in derselben Reihenfolge an.')} ${i} / ${folge.length}`; let q = -1; if (m.p) S.forEach((s, k) => { if (Math.hypot(s[0] - m.x, s[1] - m.y) < 34) q = k; }); for (let k = 0; k < n; k++) if (m.key[k + 1]) { q = k; m.key[k + 1] = false; } if (q < 0) return; leuchte(q);
      if (q === folge[i]) { funken(S[q][0], S[q][1], '#bfe8ff', 8, 80); if (++i >= folge.length) { if (++runde > 2) { this.fertig = true; this.guete = Math.max(.6, 1 - falsch * .08); this.tz = 0; this.hint = 'Ein Ring aus Sternen. Und dahinter wartet etwas.'; snd('neu'); return; } phase = 'warte'; t0 = 0; snd('good'); } } else { falsch++; snd('dumpf'); i = 0; t0 = -.6; phase = 'zeig'; } },
      mal(c, t, dt) {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0826'); g.addColorStop(.7, '#2a1440'); g.addColorStop(1, '#6a2a3a'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let k = 0; k < 90; k++) { const x = Art.hash(k, 1, 9) * W | 0, y = Art.hash(k, 2, 9) * 270 | 0; c.fillStyle = `rgba(255,240,220,${.25 + .4 * Math.abs(Math.sin(t * .8 + k))})`; c.fillRect(x, y, 1 + (k % 9 ? 0 : 1), 1 + (k % 9 ? 0 : 1)); }
        c.fillStyle = '#120816'; for (let x = 0; x < W; x += 4) { const h = 14 + Math.sin(x * .02) * 8 + Math.sin(x * .07) * 4; c.fillRect(x, H - h, 4, h); } if (phase === 'du' || this.fertig) { c.strokeStyle = 'rgba(160,220,255,.7)'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < (this.fertig ? 0 : i); k++) { const s = S[folge[k]]; k ? c.lineTo(...s) : c.moveTo(...s); } c.stroke(); }
        if (this.fertig) { const e = Math.min(1, (this.tz += dt || .016) / 1.6); c.save(); c.globalCompositeOperation = 'lighter'; const r = c.createRadialGradient(240, 142, 2, 240, 142, 104); r.addColorStop(0, `rgba(190,235,255,${e * .85})`); r.addColorStop(.7, `rgba(70,130,220,${e * .5})`); r.addColorStop(1, 'rgba(20,40,120,0)'); c.fillStyle = r; c.beginPath(); c.arc(240, 142, 104 + Math.sin(t * 5) * 2, 0, 6.283); c.fill(); c.strokeStyle = `rgba(220,245,255,${e})`; c.lineWidth = 5; c.beginPath(); c.arc(240, 142, 104, -1.57, -1.57 + e * 6.283); c.stroke(); c.restore(); const im = Sprites.person(0, 1, 0, G.hair); c.drawImage(im, 240 - im.width * 1.5 | 0, 226, im.width * 3, im.height * 3); }
        S.forEach((s, k) => { const h = an === k && anT > 0, r = h ? 13 : 6 + Math.sin(t * 2 + k); c.save(); c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(s[0], s[1], 1, s[0], s[1], r * 3.4); q.addColorStop(0, h ? 'rgba(255,245,200,1)' : 'rgba(150,200,255,.75)'); q.addColorStop(1, 'rgba(80,120,255,0)'); c.fillStyle = q; c.fillRect(s[0] - 50, s[1] - 50, 100, 100); c.restore(); c.fillStyle = '#fff'; c.fillRect(s[0] - r / 5 | 0, s[1] - r | 0, Math.max(2, r / 2.5 | 0), r * 2 | 0); c.fillRect(s[0] - r | 0, s[1] - r / 5 | 0, r * 2 | 0, Math.max(2, r / 2.5 | 0)); });
      } };
  };

  /* ---------- In der Welt ---------- */
  function listen(add, see, c) {
    if (M !== EARTH || !G.zw) return; if (st('malen') || ist('malen')) { const s = stein(); if (s && see(s.x * 2 - 40, s.y * 2 - 60, 80, 70)) add(s.y, () => { const b = steinBild(); c.drawImage(b, s.x * 2 - (b.width >> 1) | 0, s.y * 2 - b.height + 4 | 0); }); }
    if (spur) for (let i = 0; i < spur.l.length; i++) { const [x, y] = spur.l[i]; if (!see(x * 2 - 6, y * 2 - 6, 12, 12)) continue; add(-1e9, () => { c.fillStyle = `rgba(40,20,10,${.25 + i / spur.l.length * .45})`; const X = x * 2 | 0, Y = y * 2 | 0, k = i & 1 ? 3 : -3; c.fillRect(X + k, Y, 3, 4); c.fillRect(X + k - 2, Y - 3, 2, 2); c.fillRect(X + k + 1, Y - 4, 2, 2); c.fillRect(X + k + 4, Y - 3, 2, 2); }); }
  }
  const glut = () => ist('feuer');
  // Schritte fuer das Story-Fenster
  function weg(id) {
    const { btn } = UI.kit, hin = btn('zwgeh', id, 'Hinlaufen', { c: 'go' }); if (id === 'feuer') return [{ t: 'Geh zum Feuer in der Mitte und drück die große Taste.', b: hin }]; if (id === 'malen') return [{ t: 'Geh zum Stein links neben dem Feuer und drück die große Taste.', b: hin }]; if (id === 'traum') return [{ t: 'Geh zum Feuer und drück die große Taste.', b: hin }];
    if (id === 'jagd') return [{ t: 'Folge den Spuren im Gras bis zum Tier.', b: ziel() ? hin : '' }, { t: 'Halte die große Taste, wenn du nah genug bist.' }]; const L = []; if (!G.an.r) L.push({ t: tr('Baue deine erste Angel.'), c: disc(Angeln.preis(1)), b: btn('open', 'angeln', 'Angel bauen', { c: 'go' }) }); L.push({ t: 'Geh ans Wasser und drück die große Taste.', b: G.an.r && ziel() ? hin : '' }, { t: 'Tippe, wenn der Schwimmer untertaucht. Halte dann den hellen Bereich auf dem Fisch.' }); return L;
  }
  UI.kit.A.zwgeh = () => { const z = ziel(); UI.close(); if (z) Karte.geh({ x: z.x, y: z.y + 10 }); return true; };
  return { Z, ZZ, init, jetzt, offen, ist, tipp, st, melde, update, ziel, label, los, listen, glut, weg, fertig };
})();
window.Anfang = Anfang;
