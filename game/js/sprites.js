'use strict';
/* Zwischenspeicher: malt jedes Bild genau einmal und merkt es sich als Canvas. */
const Sprites = (() => {
  const cache = new Map(), memo = (k, f) => { let s = cache.get(k); if (s === undefined) cache.set(k, s = f()); return s; };
  const { C, RAMP: Q, Buf, css, hash } = Art;
  function mk(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn((col, a, b, ww = 1, hh = 1) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); }, x); return c; }
  const ICONS = {
    fish: ['..........', '....bb....', '...bbbb..a', '.abbbbb.aa', 'abdbbbbaaa', 'aabbbbbaaa', '.aabbbb.aa', '...aaab..a', '....aa....', '..........'],
    log: ['..........', '......bbb.', '....bbabb.', '..bbaabbc.', '.bbaabbacc', '.bcbbaacc.', '.bbbaacc..', '.cbbcc....', '..cc......', '..........'],
    rock: ['..........', '...bbb....', '..bbaaa...', '.bbaaaaa..', '.baaaaaac.', 'baaacaaacc', 'aaaaaaaacc', 'aacaaaaccc', '.ccccccc..', '..........'],
    ore: ['..........', '...ggg....', '..gbbgg...', '.ggbagggg.', '.ggggggbg.', 'gggbbggagd', 'ggbbagggdd', 'gggaggbgdd', '.ddddddd..', '..........'],
    bar: ['..........', '..........', '...bbbbb..', '..baaaaac.', '.baaaaaacc', 'bbbbbbbacc', 'aaaaaaaccc', 'aaaaaaacc.', 'cccccccc..', '..........'],
    drop: ['....aa....', '....aa....', '...aaaa...', '...baaa...', '..baaaaa..', '..baaaac..', '.bbaaaaac.', '.baaaaacc.', '..aaaacc..', '...cccc...'],
    gem: ['..........', '....bb....', '...bbaa...', '..bbbaaa..', '..bbaaac..', '.bbbaaaac.', '.bbaaaacc.', '..baaacc..', '...aacc...', '....cc....'],
    food: ['....g.g...', '.....g....', '..aa.g.aa.', '.abaaaaaac', '.baaaaaaac', '.aaaaaaacc', '.aaaaaaacc', '..aaaaacc.', '...aaccc..', '..........'],
    book: ['..........', '.aaaaaaaa.', '.abbbbbba.', '.accccbba.', '.abbbbbba.', '.accccbba.', '.abbbbbba.', '.aaaaaaaa.', '.cccccccc.', '..........'],
    chip: ['..b.b.b...', '..b.b.b...', 'bbaaaaabb.', '..acccaa..', 'bbacbcabb.', '..acccaa..', 'bbaaaaabb.', '..b.b.b...', '..b.b.b...', '..........'],
    orb: ['...aaaa...', '..abbaaa..', '.abbbaaaa.', 'aabbaaaaac', 'aaaaaaaaac', 'aaacaaaaac', 'aaaaaaaacc', '.aaaaaacc.', '..aaaccc..', '...cccc...'],
    plant: ['.b.....b..', '.a..b..a..', '..a.a.a...', '..a.a.a.b.', 'b.a.aa..a.', 'a..aaa.a..', '.a.aaaa...', '..aaca....', '..acca....', '...cc.....'],
    cloth: ['..........', '.bbbbbbb..', '.baaaaaab.', '.baaaaaac.', '.cccccccc.', '.bbbbbbbb.', '.baaaaaac.', '.baaaaaac.', '.cccccccc.', '..........'],
    heap: ['..........', '..........', '....bb....', '...bbaa...', '...baaaa..', '..bbaaaa..', '..baaacaa.', '.bbacaaaac', '.baaaaacac', 'cccccccccc'],
    plank: ['.......bb.', '.....bbaac', '...bbaaac.', '.bbaaaccbb', 'baaaccbbaa', '.accbbaaac', '..bbaaacc.', 'bbaaacc...', 'aaacc.....', '.cc.......'],
    brick: ['..........', '..........', 'bbbb.bbbbb', 'aaac.aaaac', 'cccc.ccccc', '..........', 'bbbbbb.bbb', 'aaaaac.aac', 'cccccc.ccc', '..........'],
    pane: ['.bbbbbbbb.', '.baaabaac.', '.baabaaac.', '.babaaaac.', '.baaaaabc.', '.baaaabac.', '.baaabaac.', '.baaaaaac.', '.cccccccc.', '..........'],
    coil: ['..........', '..aaaaaa..', '.abbbbbba.', '.acccccca.', '.abbbbbba.', '.acccccca.', '.abbbbbba.', '.acccccca.', '..aaaaaa..', '......aaa.'],
    rocket: ['....aa....', '...aaaa...', '...abba...', '...abba...', '...aaaa...', '..caaaac..', '.ccaaaacc.', '.c.aaaa.c.', '....bb....', '....bb....'],
    people: ['...aa.....', '..aaaa.bb.', '..aaaabbbb', '...aa..bb.', '..aaaa.bbb', '.aaaaaabbb', '.aaaaaabbb', '.aaaaaabbb', '.aaaaaabbb', '..........'],
    scroll: ['.aaaaaaaa.', 'abaaaaaaba', '.accccca..', '.aaaaaaa..', '.accccca..', '.aaaaaaa..', '.acccaaa..', '.aaaaaaaa.', 'abaaaaaaba', '.aaaaaaaa.'],
    build: ['.....ccc..', '....caaac.', '...caaaac.', '....caac..', '...bcc.c..', '..bb......', '.bb.......', 'bb........', 'b.........', '..........'],
    map: ['..........', 'aa..bb..aa', 'aaaabbbbaa', 'acaabbcbaa', 'aacabcbbaa', 'aaacbbbbca', 'aaaabbbcaa', 'aa..bb..aa', '..........', '..........'],
    menu: ['..........', '.aaaaaaaa.', '.aaaaaaaa.', '..........', '.aaaaaaaa.', '.aaaaaaaa.', '..........', '.aaaaaaaa.', '.aaaaaaaa.', '..........'],
    star: ['....aa....', '....aa....', '...abba...', 'aaaabbaaaa', '.aabbbbaa.', '..abbbba..', '..abbbba..', '.aabaabaa.', '.aa....aa.', '..........'],
    auto: ['...aaaa...', '..a....a.a', '.a......aa', '.a.....aaa', '..........', 'aaa.....a.', 'aa......a.', 'a.a....a..', '...aaaa...', '..........'],
    pick: ['..aaaaa...', '.a....aa..', '.......aa.', '......bcaa', '.....bb.aa', '....bb...a', '...bb....a', '..bb......', '.bb.......', 'bb........'],
    door: ['..cccccc..', '.caaaaaac.', 'caabbbbaac', 'cabbbbbbac', 'cabbbbbbac', 'cabbbbbbac', 'cabbbbbbac', 'cabbbbbbac', 'cabbbbbbac', 'cccccccccc'],
    zsonne: ['....aa....', '.a..aa..a.', '..a....a..', '...aaaa...', 'aa.abba.aa', 'aa.abba.aa', '...aaaa...', '..a....a..', '.a..aa..a.', '....aa....'],
    zwelle: ['..........', '..aaa.....', '.a...a..a.', 'a.....aa..', '..........', '..aaa.....', '.a...a..a.', 'a.....aa..', '..........', '..........'],
    zberg: ['..........', '....a.....', '...aaa....', '...a.a....', '..a...a.a.', '..a...aaa.', '.a.....a.a', '.a.......a', 'aaaaaaaaaa', '..........'],
    zbaum: ['...aaaa...', '..aaaaaa..', '.aaabbaaa.', '.aabaabaa.', '..aaaaaa..', '....aa....', '....aa....', '....aa....', '..aaaaaa..', '..........'],
    zstern: ['....aa....', '....aa....', '.a.aaaa.a.', '..aabbaa..', 'aaabbbbaaa', 'aaabbbbaaa', '..aabbaa..', '.a.aaaa.a.', '....aa....', '....aa....'],
    zmond: ['...aaaa...', '..aaa.....', '.aaa......', '.aaa...b..', '.aaa......', '.aaa......', '.aaaa....a', '..aaaaaaa.', '...aaaaa..', '..........'],
    zflamme: ['.....a....', '....aa....', '...aaa....', '...aaaa.a.', '.a.aabaaa.', '.aaabbaaa.', '.aabbbbaa.', '.aabbbbaa.', '..aabbaa..', '...aaaa...'],
    zauge: ['..........', '..aaaaaa..', '.aa....aa.', 'aa..bb..aa', 'a..baab..a', 'a..baab..a', 'aa..bb..aa', '.aa....aa.', '..aaaaaa..', '..........'],
    zhand: ['..a.a.a...', '..a.a.a.a.', '..a.a.a.a.', '..a.a.a.a.', '..aaaaaaa.', 'a.aaabaaa.', 'aaaabbbaa.', '.aaaabaaa.', '..aaaaaa..', '...aaaa...'],
    zrad: ['...aaaa...', '..a.aa.a..', '.a..aa..a.', 'a...aa...a', 'aaaabbaaaa', 'aaaabbaaaa', 'a...aa...a', '.a..aa..a.', '..a.aa.a..', '...aaaa...'],
    ztropfen: ['....aa....', '....aa....', '...aaaa...', '...abaa...', '..aabaaa..', '..abaaaa..', '.aabaaaaa.', '.aaabaaaa.', '..aaaaaa..', '...aaaa...'],
    zkrone: ['..........', 'a...aa...a', 'aa..aa..aa', 'aa.aaaa.aa', 'aaaaaaaaaa', 'abaabbaaba', 'aaaaaaaaaa', '..........', 'aaaaaaaaaa', '..........'],
    schild: ['aaaaaaaaaa', 'abbbabbbba', 'abbbabbbba', 'abbbabbbba', 'aaaaaaaaaa', 'abbbabbbba', '.abbabbba.', '.abbabbba.', '...abba...', '....aa....'],
    home: ['....aa....', '...aaaa...', '..aaaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', '.bbbbbbbb.', '.bbccbbbb.', '.bbccbbbb.', '.bbccbbbb.', '..........'],
  };
  // Symbol aus Textmuster, mit Scale2x geglaettet und plastisch schattiert
  function icon(id) {
    return memo('i' + id, () => {
      const r = RES[id], rows = ICONS[r ? r.i : id] || ICONS.star, g = (x, y) => (rows[y] || '')[x] || '.', ramp = r ? Nature.oreRamp(id) : null, big = [];
      for (let y = 0; y < 10; y++) { const u = [], v = []; for (let x = 0; x < 10; x++) { const e = g(x, y), b = g(x, y - 1), d = g(x - 1, y), f = g(x + 1, y), h = g(x, y + 1), k = b !== h && d !== f; u.push(k && d === b ? d : e, k && b === f ? f : e); v.push(k && d === h ? d : e, k && h === f ? f : e); } big.push(u, v); }
      const pal = r ? { a: ramp[3], b: ramp[4], c: ramp[1], g: r.i === 'food' ? Q.leafU[2] : Q.stone[2], d: Q.stone[1] } : { a: Q.gold[4], b: Q.log[3], c: Q.wood[1] }, hi = r ? { a: ramp[4], b: ramp[5], c: ramp[2], g: r.i === 'food' ? Q.leafU[4] : Q.stone[4], d: Q.stone[2] } : { a: Q.gold[5], b: Q.log[4], c: Q.wood[2] };
      const b = new Buf(24, 24), at = (x, y) => (big[y] || [])[x] || '.'; for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const e = at(x, y); if (e === '.') continue; b.set(x + 2, y + 2, at(x - 1, y - 1) === '.' || at(x, y - 1) === '.' ? hi[e] : at(x + 1, y + 1) === '.' ? Art.dark(pal[e], .72) : pal[e]); }
      return b.outline(.32).canvas();
    });
  }
  const oreHue = id => css(Nature.oreRamp(id)[3]);
  const sizeOf = t => BUILD[t].s;
  // Jahreszeit spielt nur bei Feldern (Wuchs) und im Winter (Schnee) eine Rolle
  const sKey = (t, s) => t === 'feld' ? s : s === 3 ? 3 : 1;
  const house = (t, l, s = 1, v = 0, ae = 0) => { const st = buildStyle(t, l, ae), q = sKey(t, s); v = v % Forms.N(t) || 0; return memo('b' + t + st + '_' + q + '_' + v, () => Houses.make(t, st, sizeOf(t), q, v)); };
  const tree = (biome, v, s) => memo('t' + biome + v + s, () => Nature.tree(biome, v, s).canvas());
  const S3 = new Set(['stein', 'kalk', 'sand', 'lehm']);
  const node = (k, s = 1, v = 0) => { const q = k === 'busch' || k === 'schilf' ? s : S3.has(k) ? (s === 3 ? 3 : 1) : 1, w = k === 'stein' || k === 'kalk' || k === 'mstein' ? v & 1 : 0; return memo('n' + k + q + w, () => Nature.NODE[k](q, w).canvas()); };
  const wall = (th, res, v, open, top) => memo('w' + th + res + v + open + top, () => Nature.wall(th, res, v, open, top).canvas());
  
  const person = (era, dir, fr, look = 0, helm = false, winter = false, sick = false) => memo('p' + era + dir + fr + look + helm + winter + sick, () => Figures.person(era, dir, fr, look, { helm, winter, sick }).canvas());
  const portrait = (era, look, seed) => memo('P' + era + look + seed, () => Figures.portrait(era, look, seed).canvas());
  const mob = (k, f, flip) => WArt.MOB[k] ? WArt.mob(k, f, flip) : memo('m' + k + f + flip, () => { const b = Figures.MOBS[k](f); return (flip ? b.flip() : b).canvas(); });
  const feature = (k, s = 1) => { const q = k === 'cave' ? (s === 3 ? 3 : 1) : 1; return memo('f' + k + q, () => { if (k === 'gate') return house('tor', 1).out; const b = Figures.FEATURE[k](q), c = b.canvas(); c.fires = b.fire || []; return c; }); };
  // Flammen (8 Bilder, 2 Groessen), Rauchwolken, Schatten, Werkzeug
  const flame = (f, big) => memo('F' + f + big, () => { const w = big ? 30 : 14, h = big ? 44 : 20, b = new Buf(w, h), T = f / 8 * 6.283; for (let y = 0; y < h; y++) { const q = 1 - y / h, ww = Math.sin(Math.pow(1 - q, .7) * 2.55) * w * .46, sx = Math.sin(T + q * 5) * q * w * .16 + Math.sin(T * 2 + q * 9) * q * w * .07; for (let x = 0; x < w; x++) { const d = Math.abs(x + .5 - w / 2 - sx) / Math.max(.6, ww); if (d > 1 || y < 2 && f % 2) continue; const v = (1 - d) * .75 + (1 - q) * .55 - q * .28; b.set(x, y, v < .22 ? Q.fallR[3] : v < .42 ? Q.fallO[4] : v < .66 ? Q.gold[3] : v < .9 ? Q.gold[4] : Q.gold[5]); } } return b.canvas(); });
  const puff = i => memo('u' + i, () => { const r = 3 + i * 1.6, b = new Buf(r * 2 + 3, r * 2 + 3); b.ball(r + 1, r + 1, r, r * .9, Q.plaster, { rough: .3, seed: i, lo: .35 }); return b.canvas(); });
  const shadow = (rx, ry) => memo('s' + rx + ry, () => new Buf(rx * 2 + 2, ry * 2 + 2).ell(rx, ry, rx, ry, C('160a10', 95)).canvas());
  const HEAD = [Q.wood, Q.stone, Q.stone, Q.gold, Q.metal, Q.metal, Q.red, Q.blue, Q.white, Q.fallO, Q.purple, Q.teal, Q.gold];
  const tool = t => memo('T' + t, () => { const b = new Buf(20, 22), r = HEAD[t]; b.line(9, 5, 9, 21, Q.wood[4], 2).line(10, 5, 10, 21, Q.wood[2]); if (t) { b.tex(3, 2, 15, 5, r, (x, y) => (y > 2 && x > 4 && x < 10) || (y < 1 && (x < 3 || x > 11)) ? null : .85 - y * .12 - x * .02); b.rect(2, 5, 2, 3, r[2]).rect(17, 5, 2, 3, r[2]); } return b.outline(.35).canvas(); });
  // weiche Lichtkreise
  const glow = (r, g, b) => memo('g' + r + g + b, () => mk(128, 128, (p, x) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64), c = a => `rgba(${r},${g},${b},${a})`; q.addColorStop(0, c(1)); q.addColorStop(.3, c(.62)); q.addColorStop(.65, c(.2)); q.addColorStop(1, c(0)); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }));
  // Lichtschein auf dem Boden: vier unrunde Flecken statt eines Kreises, etwas schwaecher als glow
  const schein = (i, r, g, b) => memo('s' + (i & 3) + r + g + b, () => mk(64, 64, (p, x) => { const im = x.createImageData(64, 64), n = (a, f) => { const q = f, u = a / 6.2832 * q, k = Math.floor(u), t = u - k, s = t * t * (3 - 2 * t), h = z => hash((z % q + q) % q, i & 3, 60 + f); return h(k) * (1 - s) + h(k + 1) * s; }; for (let j = 0; j < 4096; j++) { const X = (j & 63) - 31.5, Y = (j >> 6) - 31.5, a = Math.atan2(Y, X) + 3.1416, d = Math.sqrt(X * X + Y * Y) / 32 / (.74 + n(a, 5) * .17 + n(a, 11) * .09), v = d >= 1 ? 0 : (1 - d) * (1 - d) * (1 + d * .9); im.data[j * 4] = r; im.data[j * 4 + 1] = g; im.data[j * 4 + 2] = b; im.data[j * 4 + 3] = v * 235; } x.putImageData(im, 0, 0); }));
  const clouds = () => memo('clouds', () => mk(256, 256, (p, x) => { const im = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const a = i & 255, b = i >> 8, n = f => { const q = 256 / f, h = (u, v) => hash((u + q) % q, (v + q) % q, 77 + f), X = a / f, Y = b / f, x0 = X | 0, y0 = Y | 0, s = t => t * t * (3 - 2 * t), u = s(X - x0), v = s(Y - y0); return (h(x0, y0) * (1 - u) + h(x0 + 1, y0) * u) * (1 - v) + (h(x0, y0 + 1) * (1 - u) + h(x0 + 1, y0 + 1) * u) * v; }; const v = n(64) * .46 + n(32) * .34 + n(16) * .2; im.data[i * 4] = 40; im.data[i * 4 + 1] = 22; im.data[i * 4 + 2] = 52; im.data[i * 4 + 3] = Math.max(0, Math.min(1, (v - .49) * 3.6)) * 54; } x.putImageData(im, 0, 0); }));
  const trim = c => { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = 0, f = 0; for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i] > 200) { const u = n % c.width, v = n / c.width | 0; if (u < a) a = u; if (u > e) e = u; if (v < b) b = v; if (v > f) f = v; } const o = document.createElement('canvas'); o.width = e - a + 1; o.height = f - b + 1; o.getContext('2d').drawImage(c, -a, -b); return o; };
  const urls = new Map(), url = (key, cv) => { if (!urls.has(key)) urls.set(key, cv().toDataURL()); return urls.get(key); };
  const GROUND = [Q.water[0], Q.water[2], Q.sand[3], Q.grassU[3], Q.leafU[1], Q.rock[2], Q.snow[4], Q.cave[1], Q.moon[3], Q.mars[3], Q.astro[2], Q.exo[2], C('0d0a16'), Q.stone[2], Q.stone[2], Q.stone[2], Q.rock[1], Q.rock[2], Q.stone[3], Q.stone[1], Q.cave[1], Q.tile[4], Q.marble[4], C('8fb0c0'), Q.tile[2], Q.leafD[2], Q.stone[4], Q.dark[3], Q.marble[5], Q.wood[3], C('74445a'), Q.marble[4], C('d09a86'), Q.fallO[3], Q.exo[2], C('e09a70'), C('756338'), Q.metal[2], C('46305e'), C('0c121c')].map(css);
  return { mk, icon, oreHue, node, tree, wall, house, feature, person, portrait, mob, flame, puff, shadow, tool, glow, schein, clouds, hash, GROUND, cache,
    blob: (p, cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); p(c, cx - w, cy + y, w * 2, 1); } },
    iconUrl: id => url('i' + id, () => icon(id)), buildUrl: (t, l, v = 0, ae = 0) => url('b' + t + buildStyle(t, l, ae) + '_' + v, () => trim(house(t, l, 1, v, ae).out)), faceUrl: (era, h) => url('p' + era + h, () => person(era, 0, 0, h)), portraitUrl: (era, look, seed) => url('P' + era + look + seed, () => portrait(era, look, seed)) };
})();
