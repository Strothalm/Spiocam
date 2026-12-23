'use strict';
/* Pixelgrafik: alles wird per Code auf kleine Canvas gemalt und gecacht. */
const Sprites = (() => {
  const cache = new Map();
  function mk(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    fn((col, a, b, ww = 1, hh = 1) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); }, x);
    return c;
  }
  const memo = (key, f) => { let s = cache.get(key); if (!s) cache.set(key, s = f()); return s; };
  // Muster aus Text: jedes Zeichen ist ein Pixel
  function art(rows, pal) {
    return mk(rows[0].length, rows.length, p => rows.forEach((r, y) => [...r].forEach((ch, x) => pal[ch] && p(pal[ch], x, y))));
  }
  function outline(src, col = '#1a1512') {
    return mk(src.width + 2, src.height + 2, (p, x) => {
      for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(src, dx, dy);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, src.width + 2, src.height + 2);
      x.globalCompositeOperation = 'source-over'; x.drawImage(src, 1, 1);
    });
  }

  const ICONS = {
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
    home: ['....aa....', '...aaaa...', '..aaaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', '.bbbbbbbb.', '.bbccbbbb.', '.bbccbbbb.', '.bbccbbbb.', '..........'],
  };
  const UIPAL = { a: '#f6edd2', b: '#b98a55', c: '#6d4a2b' };
  const icon = id => memo('i' + id, () => {
    const r = RES[id];
    if (!r) return outline(art(ICONS[id] || ICONS.star, UIPAL));
    return outline(art(ICONS[r.i], { a: r.c[0], b: r.c[1], c: r.c[2], g: r.i === 'food' ? '#4e8a3a' : '#7f8783', d: '#4c5452' }));
  });

  /* ---------- Boden ---------- */
  const GROUND = [
    ['#235a7d', '#2a668b', '#1e5072'], ['#3483a3', '#4193b1', '#2c7695'], ['#e2c98d', '#ecd9a4', '#d0b374'],
    ['#6fa644', '#7db351', '#61963a'], ['#4d8a3d', '#5a9747', '#417a35'], ['#97917c', '#a7a18c', '#837d6a'],
    ['#e6eef0', '#f6fbfc', '#cddadf'], ['#4b4350', '#564d5b', '#403946'], ['#a9a8a4', '#b8b7b2', '#93928f'],
    ['#c0613c', '#cd714a', '#a84f2f'], ['#6b625e', '#7b716b', '#58504d'], ['#2e7f78', '#3a9189', '#256b66'],
    ['#0b0c14', '#0b0c14', '#0b0c14'],
  ];
  const PRIO = [0, 1, 2, 4, 5, 3, 6, 2, 2, 2, 2, 2, 0];
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function groundTile(ctx, m, x, y, px, py) {
    const g = m.g[y * m.w + x], c = GROUND[g];
    const p = (col, a, b, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(px + a, py + b, w, h); };
    p(c[0], 0, 0, 16, 16);
    if (g === 12) { if (hash(x, y, 9) > .6) p(hash(x, y, 4) > .7 ? '#ffe9b0' : '#8f98b8', hash(x, y, 1) * 15 | 0, hash(x, y, 2) * 15 | 0); return; }
    for (let i = 0; i < 6; i++) {
      const a = hash(x, y, i + 10) * 14 | 0, b = hash(x, y, i + 30) * 15 | 0, l = hash(x, y, i + 50) > .5;
      if (g < 2) p(l ? c[1] : c[2], a, b, 3, 1);
      else if (g === 3 || g === 4) { p(l ? c[1] : c[2], a, b, 1, 2); p(l ? c[1] : c[2], a + 1, b + 1); }
      else p(l ? c[1] : c[2], a, b, 2, 1);
    }
    const d = hash(x, y, 77);
    if (g === 3 && d > .93) { const f = ['#f4d35e', '#f6edd2', '#e8604c'][d * 1000 % 3 | 0]; p(f, 6, 6, 2, 2); p(f, 11, 10, 2, 2); p('#417a35', 7, 8, 1, 2); }
    if ((g === 8 || g === 9 || g === 10) && d > .86) { p(c[2], 3, 4, 9, 1); p(c[2], 2, 5, 1, 5); p(c[1], 3, 10, 9, 1); p(c[1], 12, 5, 1, 5); p(c[2], 4, 5, 8, 2); }
    if (g === 11 && d > .85) { p('#5fe0b4', 5, 5, 1, 4); p('#5fe0b4', 9, 7, 1, 4); p('#e64a8b', 4, 4, 3, 1); p('#e64a8b', 8, 6, 3, 1); }
    if (g === 7 && d > .9) { p(c[2], 4, 6, 3, 2); p(c[1], 4, 5, 3, 1); }
    // ausgefranste Kanten zum Nachbarn
    const nb = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    nb.forEach(([dx, dy], i) => {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) return;
      const n = m.g[ny * m.w + nx]; if (n === g) return;
      if (g === 12) return;
      if (n === 12) { p(c[2], dx > 0 ? 13 : 0, dy > 0 ? 13 : 0, dx ? 3 : 16, dy ? 3 : 16); return; }
      if (PRIO[n] < PRIO[g]) return;
      for (let k = 0; k < 16; k += 2) {
        const t = 1 + (hash(x * 16 + k, y * 16 + i, 5) * 4 | 0), col = g < 2 && n > 1 ? '#bfe3e6' : GROUND[n][0];
        const put = (cc, len) => dx ? p(cc, dx > 0 ? 16 - len : 0, k, len, 2) : p(cc, k, dy > 0 ? 16 - len : 0, 2, len);
        if (g < 2 && n > 1) put(col, t + 1);
        put(GROUND[n][0], t);
      }
    });
  }

  /* ---------- Vorkommen ---------- */
  const blob = (p, cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); p(c, cx - w, cy + y, w * 2, 1); } };
  const NODE_ART = {
    baum0: () => mk(26, 34, p => { // Laubbaum
      p('#5b3820', 11, 22, 4, 11); p('#8a5a33', 11, 22, 2, 11); p('#5b3820', 9, 32, 8, 1);
      blob(p, 13, 14, 11, '#23552a'); blob(p, 12, 12, 10, '#357534'); blob(p, 10, 10, 7, '#4c9240'); blob(p, 8, 7, 4, '#72b254');
      [[17, 10], [6, 15], [19, 15], [12, 18], [14, 5]].forEach(([a, b]) => { p('#72b254', a, b, 2, 1); p('#23552a', a, b + 2, 2, 1); });
    }),
    baum1: () => mk(22, 34, p => { // Tanne mit Schnee
      p('#5b3820', 9, 28, 4, 5);
      [[2, 20, 9], [4, 12, 8], [6, 4, 8]].forEach(([x, y, h]) => { for (let i = 0; i < h; i++) { const w = Math.round((22 - 2 * x) * (i + 2) / (h + 1)); p('#1f5148', 11 - (w >> 1), y + i, w, 1); p('#e6eef0', 11 - (w >> 1), y + i, Math.max(1, w >> 2), 1); p('#2f6d5c', 11 - (w >> 1) + (w >> 2), y + i, w >> 2, 1); } });
      p('#f6fbfc', 10, 3, 2, 3);
    }),
    baum2: () => mk(18, 26, p => { // Kaktus
      p('#3c7a45', 6, 2, 6, 23); p('#5a9e58', 7, 2, 2, 23); p('#3c7a45', 1, 8, 3, 8); p('#3c7a45', 1, 14, 6, 3); p('#3c7a45', 14, 5, 3, 8); p('#3c7a45', 11, 11, 6, 3); p('#5a9e58', 1, 8, 1, 7); p('#e8604c', 7, 0, 4, 2);
      for (let i = 4; i < 24; i += 4) p('#d9eab0', 10, i, 1, 1);
    }),
    stein: () => mk(20, 18, p => { blob(p, 10, 10, 7, '#565e5c'); blob(p, 9, 9, 6, '#8d9490'); blob(p, 7, 7, 3, '#c3c9c1'); p('#565e5c', 11, 8, 1, 4); p('#565e5c', 12, 11, 3, 1); p('#6c7471', 4, 14, 12, 2); }),
    busch: () => mk(18, 16, p => { blob(p, 9, 9, 6, '#2c622e'); blob(p, 8, 8, 5, '#448a3b'); blob(p, 6, 6, 2, '#69aa4e'); [[5, 9], [10, 6], [12, 10], [8, 12], [4, 5]].forEach(([a, b]) => { p('#c9412f', a, b, 2, 2); p('#ffb09a', a, b); }); }),
    schilf: () => mk(14, 18, p => { for (const [x, h, l] of [[2, 11, 0], [5, 15, 1], [8, 16, 0], [11, 12, 1]]) { p('#56702a', x, 17 - h, 1, h); p('#8fae4a', x + 1, 18 - h, 1, h - 1); p('#8a5a33', x, 16 - h, 2, 4); p('#c7dc7d', l ? x + 2 : x - 1, 10, 1, 4); } }),
    sand: () => mk(20, 13, p => { blob(p, 10, 8, 4, '#a98d4e'); blob(p, 9, 7, 4, '#dcc283'); p('#f3e2b0', 5, 4, 6, 1); p('#f3e2b0', 8, 3, 3, 1); p('#a98d4e', 7, 8, 2, 1); p('#a98d4e', 12, 7, 2, 1); }),
    kalk: () => mk(20, 18, p => { blob(p, 10, 10, 7, '#98937f'); blob(p, 9, 9, 6, '#d5d0bd'); blob(p, 7, 7, 3, '#f7f3e4'); p('#98937f', 4, 11, 12, 1); p('#98937f', 6, 7, 9, 1); }),
    iridium: () => crystal(...RES.iridium.c), eis: () => crystal(...RES.eis.c), kristall: () => crystal(...RES.kristall.c),
    lehm: () => mk(20, 14, p => { blob(p, 10, 8, 5, '#74402b'); blob(p, 9, 7, 5, '#b06a48'); p('#dc9a72', 5, 5, 6, 1); p('#dc9a72', 8, 3, 4, 1); p('#74402b', 6, 9, 8, 1); }),
    quarz: () => crystal('#a9c7cf', '#f0fbff', '#5f838c'),
    oelq: () => mk(22, 14, p => { blob(p, 11, 7, 5, '#121015'); blob(p, 11, 6, 4, '#2d2a33'); p('#7d7690', 6, 4, 6, 1); p('#4a6a8a', 12, 7, 4, 1); p('#7d7690', 13, 5, 2, 1); }),
    rune: () => mk(16, 26, p => { p('#4f5557', 3, 3, 10, 22); p('#7c8584', 3, 3, 8, 21); p('#9aa39f', 4, 2, 6, 2); p('#5cc8e8', 6, 7, 1, 6); p('#5cc8e8', 7, 7, 2, 1); p('#5cc8e8', 8, 10, 1, 5); p('#5cc8e8', 5, 17, 5, 1); p('#5cc8e8', 7, 15, 1, 5); p('#3a4041', 2, 24, 12, 2); }),
    he3: () => crystal(...RES.he3.c), deut: () => crystal(...RES.deut.c), platin: () => crystal(...RES.platin.c), exo: () => crystal(...RES.exo.c), titan: () => crystal(...RES.titan.c),
    mstein: () => tint(NODE_ART.stein(), '#b0522f', .4),
  };
  function crystal(a, b, c) {
    return mk(20, 22, p => {
      const sp = (x, top, w, bot) => { for (let y = top; y < bot; y++) { const ww = Math.min(w, (y - top) + 1); p(a, x - (ww >> 1), y, ww, 1); p(b, x - (ww >> 1), y, Math.max(1, ww >> 1), 1); p(c, x - (ww >> 1) + ww - 1, y, 1, 1); } };
      sp(5, 9, 4, 19); sp(15, 7, 5, 19); sp(10, 1, 6, 20); p('#3a4041', 2, 19, 16, 2);
    });
  }
  function tint(src, col, a) { return mk(src.width, src.height, (p, x) => { x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, src.width, src.height); }); }
  const node = k => memo('n' + k, () => NODE_ART[k]());

  const WALLS = ['#6b5f70', '#7d6f72', '#63666f', '#75604f', '#6e6a3c', '#4c6152', '#6f4a4a', '#54486e'];
  // Fels-Kachel in Hoehlen, optional mit Erz; open = Boden darunter frei
  const wall = (theme, res, v, open) => memo('w' + theme + res + v + open, () => mk(16, 16, p => {
    const base = WALLS[theme], dk = shade(base, -.28), lt = shade(base, .2);
    p(base, 0, 0, 16, 16);
    for (let i = 0; i < 9; i++) p(hash(i, v, 3) > .5 ? lt : dk, hash(i, v, 1) * 13 | 0, hash(i, v, 2) * 14 | 0, 3, 1);
    if (open) { p(shade(base, -.45), 0, 11, 16, 5); p(dk, 0, 10, 16, 1); for (let i = 1; i < 16; i += 5) p(shade(base, -.6), i, 12, 1, 4); }
    else p(shade(base, -.1), 0, 15, 16, 1);
    if (res) { const c = RES[res].c; [[2, 2], [8, 4], [4, 8], [11, 9]].forEach(([a, b], i) => { const o = hash(i, v, 8) * 2 | 0; p(c[2], a + o, b, 4, 3); p(c[0], a + o, b, 3, 2); p(c[1], a + o, b, 1, 1); }); }
  }));
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    return '#' + [16, 8, 0].map(s => { const v = (n >> s) & 255; return Math.round(Math.max(0, Math.min(255, f < 0 ? v * (1 + f) : v + (255 - v) * f))).toString(16).padStart(2, '0'); }).join('');
  }

  /* ---------- Gebaeude ---------- */
  // [Wand, Dach, Fenster, Form]
  const STYLE = [
    ['#a87b4f', '#8a5a33', '#3a2415', 'tent'], ['#c4865c', '#cfa85a', '#4a2a1a', 'hut'], ['#9b6b3f', '#c99b4c', '#3a2415', 'gable'],
    ['#eadfc4', '#c65a3c', '#5b4a3a', 'gable'], ['#efe3c6', '#54627a', '#f3c95b', 'timber'], ['#a4513f', '#4a4650', '#ffd977', 'brick'],
    ['#b9c0bf', '#7c8584', '#8fd0ea', 'flat'], ['#5f9fbd', '#d9e6ec', '#d5f4ff', 'tower'], ['#eef2ee', '#46b8ab', '#c8fff6', 'dome'],
    ['#f3dcc8', '#e2674a', '#fff0b8', 'dome'], ['#30405a', '#ffd45c', '#fff3b0', 'spire'], ['#f4fff9', '#37c795', '#c9ffe8', 'spire'],
  ];
  function windows(p, x, y, w, h, c, gx = 5, gy = 6) { for (let b = y; b + 3 <= y + h; b += gy) for (let a = x; a + 3 <= x + w; a += gx) { p(c, a, b, 3, 3); p(shade(c, -.3), a, b + 2, 3, 1); } }
  // Betriebe bekommen eigene Dachfarben, damit man sie von Wohnhaeusern unterscheidet
  const ROOF = { holz: '#5f8a3a', bruch: '#8d9490', jagd: '#9a5a3a', wissen: '#2f7fa8', werk: '#b9523a', schmelze: '#5a4a48', markt: '#c9412f', chemie: '#4c9240', chipfab: '#1f8a5b', beschl: '#c23a78', schule: '#d9a441', werkstatt: '#6d7f8a' };
  function body(p, W, H, st, tall = 0, roof) {
    const [wa, ro0, wi, form] = STYLE[st], ro = roof || ro0, wd = shade(wa, -.22), rd = shade(ro, -.25), rl = shade(ro, .2);
    const b = H - 2; // Unterkante
    p('rgba(20,16,12,.28)', 2, b - 3, W - 2, 5);
    if (form === 'tent') {
      const h = Math.min(H - 6, 30); for (let i = 0; i < h; i++) { const w = Math.round((W - 6) * (i + 2) / (h + 1)); p(wa, (W - w) >> 1, b - h + i, w, 1); p(wd, W >> 1, b - h + i, w >> 1, 1); if (i % 9 === 6) p(ro, (W - w) >> 1, b - h + i, w, 1); }
      p(wi, (W >> 1) - 3, b - 12, 6, 12); p(shade(wi, .15), (W >> 1) - 1, b - 14, 2, 2); p(ro, (W >> 1) - 3, b - h - 3, 1, 4); p(ro, (W >> 1) + 2, b - h - 3, 1, 4);
    } else if (form === 'hut') {
      p(wa, 4, b - 15, W - 8, 15); p(wd, W - 10, b - 15, 6, 15); const h = 17;
      for (let i = 0; i < h; i++) { const w = Math.round((W - 2) * Math.sqrt((i + 1) / h)); p(i % 4 === 3 ? rd : ro, (W - w) >> 1, b - 15 - h + i + 3, w, 1); p(rl, (W - w) >> 1, b - 15 - h + i + 3, 2, 1); }
      p(wi, (W >> 1) - 3, b - 10, 6, 10);
    } else if (form === 'gable' || form === 'timber' || form === 'brick') {
      const wh = 16 + tall, rh = form === 'timber' ? 20 : 14;
      p(wa, 3, b - wh, W - 6, wh); p(wd, 3, b - 2, W - 6, 2); p(wd, W - 7, b - wh, 4, wh);
      if (form === 'timber') { for (let x = 3; x < W - 3; x += 8) p('#5b3820', x, b - wh, 2, wh); p('#5b3820', 3, b - wh + 7, W - 6, 2); p('#5b3820', W - 5, b - wh, 2, wh); }
      if (form === 'brick') for (let y = b - wh + 2; y < b; y += 3) for (let x = 4 + (y % 2) * 3; x < W - 6; x += 6) p(shade(wa, -.15), x, y, 3, 1);
      if (st === 3) for (let x = 4; x < W - 4; x += 7) { p('#fffaf0', x, b - wh, 3, wh); p(wd, x + 2, b - wh, 1, wh); }
      if (form === 'brick') { p('#7a3a2d', W - 10, b - wh - rh - 6, 5, 12); p('#4a4650', W - 11, b - wh - rh - 7, 7, 2); }
      for (let i = 0; i < rh; i++) { const w = Math.round((W - (form === 'timber' ? 14 : 10)) * (i + 1) / rh) + 10; const ww = Math.min(W, w); p(i % 4 === 3 ? rd : ro, (W - ww) >> 1, b - wh - rh + i + 2, ww, 1); p(rl, (W - ww) >> 1, b - wh - rh + i + 2, 2, 1); }
      p('#3a2415', (W >> 1) - 3, b - 9, 6, 9); p('#c98d52', (W >> 1) + 1, b - 5, 1, 1); if (W > 20) { p(wi, 6, b - 12, 4, 4); p(wi, W - 11, b - 12, 4, 4); }
    } else if (form === 'flat' || form === 'tower') {
      const h = Math.min(H - 8, form === 'flat' ? 32 + tall : 38 + tall), x0 = form === 'flat' ? 3 : 6;
      p(wa, x0, b - h, W - 2 * x0, h); p(shade(wa, .2), x0, b - h, 2, h); p(wd, W - x0 - 4, b - h, 4, h); p(ro, x0 - 1, b - h - 2, W - 2 * x0 + 2, 3);
      windows(p, x0 + 3, b - h + 4, W - 2 * x0 - 7, h - 12, wi, 5, form === 'flat' ? 7 : 5); p('#39424a', (W >> 1) - 3, b - 7, 6, 7); p('#50626e', W - 12, b - h - 7, 1, 6); p('#e8604c', W - 12, b - h - 8, 1, 1);
    } else if (form === 'dome') {
      const r = (W >> 1) - 3, cy = b - 9; for (let y = -r; y <= 0; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); p(wa, (W >> 1) - w, cy + y, w * 2, 1); p('#ffffff', (W >> 1) - w, cy + y, Math.max(1, w >> 2), 1); p(wd, (W >> 1) + w - (w >> 2), cy + y, w >> 2, 1); }
      p(wa, 3, cy, W - 6, 9); p(ro, 3, cy, W - 6, 2); p(wd, 3, b - 1, W - 6, 1); windows(p, 6, cy - 7, W - 14, 5, wi, 5, 6); p('#39424a', (W >> 1) - 3, b - 6, 6, 6); p(ro, (W >> 1) - 1, cy - r - 5, 2, 6);
      if (st === 9) { p(ro, 5, cy - 11, W - 10, 1); p(ro, W - 7, cy - r - 2, 3, r); }
    } else {
      const h = H - 7, wAt = i => Math.round(i < 16 ? 3 + (W - 13) * Math.sqrt(i / 16) : W - 10); // schlanker Turm mit runder Kuppel
      for (let i = 0; i < h; i++) { const w = wAt(i), x = (W - w) >> 1; p(wa, x, b - h + i, w, 1); p(shade(wa, .35), x, b - h + i, Math.max(1, w >> 3), 1); p(wd, x + w - (w >> 2), b - h + i, w >> 2, 1); }
      for (let i = 14; i < h - 9; i += 7) { const w = wAt(i), x = (W - w) >> 1; p(ro, x - 1, b - h + i, w + 2, 2); for (let a = x + 3; a < x + w - 3; a += 4) p(wi, a, b - h + i + 3, 2, 2); }
      p(ro, (W >> 1) - 1, b - h - 4, 2, 6); p(wi, (W >> 1) - 3, b - 8, 6, 8); p(ro, (W >> 1) - 4, b - 9, 8, 1); p(ro, 3, b - 2, W - 6, 2);
    }
  }
  const PROPS = {
    holz(p, W, b) { for (const [x, y] of [[W - 14, b - 4], [W - 9, b - 4], [W - 11, b - 8]]) { p('#5b3820', x, y, 5, 4); p('#c98d52', x + 1, y + 1, 3, 2); p('#8a5a33', x + 2, y + 1, 1, 1); } },
    bruch(p, W, b) { p('#565e5c', W - 14, b - 5, 13, 6); p('#8d9490', W - 14, b - 5, 6, 5); p('#c3c9c1', W - 13, b - 5, 3, 2); p('#a3aaa5', W - 7, b - 8, 5, 6); },
    wissen(p, W, b, st) { if (st < 3) { p('#5b3820', W - 7, b - 22, 5, 22); p('#c9412f', W - 7, b - 20, 5, 3); p('#f6edd2', W - 6, b - 16, 1, 2); p('#f6edd2', W - 4, b - 16, 1, 2); p('#2f7fa8', W - 7, b - 11, 5, 3); } else { p('#2f7fa8', 2, b - 22, 6, 12); p('#f6edd2', 3, b - 19, 4, 1); p('#f6edd2', 3, b - 16, 4, 1); p('#1b4c69', 2, b - 10, 2, 2); p('#1b4c69', 6, b - 10, 2, 2); } },
    werkstatt(p, W, b) { p('#39424a', W - 13, b - 7, 11, 3); p('#50626e', W - 13, b - 7, 11, 1); p('#39424a', W - 10, b - 4, 5, 4); p('#8a5a33', 1, b - 11, 2, 11); p('#8d9490', 0, b - 13, 6, 4); },
    schmelze(p, W, b) { p('#6b4438', W - 13, b - 17, 12, 17); p('#8a5a4a', W - 13, b - 17, 3, 17); p('#1a1512', W - 11, b - 8, 8, 8); p('#e8853d', W - 10, b - 6, 6, 6); p('#ffd45c', W - 8, b - 4, 3, 4); p('#4a2d25', W - 10, b - 28, 6, 12); },
    markt(p, W, b) { for (let x = 1; x < W - 1; x += 4) p((x >> 2) % 2 ? '#c9412f' : '#f6edd2', x, b - 15, 4, 6); p('#5b3820', 1, b - 9, 2, 9); p('#5b3820', W - 3, b - 9, 2, 9); p('#8a5a33', 3, b - 5, W - 6, 5); p('#c9412f', 6, b - 7, 3, 2); p('#f0c22e', 12, b - 7, 3, 2); p('#4c9240', 19, b - 7, 3, 2); },
    monument(p, W, b, st) { const c = st < 6 ? '#b5b0a2' : '#d9e6ec', d = shade(c, -.25); p(c, 11, b - 40, 10, 40); p(d, 18, b - 40, 3, 40); for (let i = 0; i < 10; i++) p('#54627a', 15 - (i >> 1), b - 50 + i, 2 + i, 1); p('#f0c22e', 15, b - 55, 2, 6); p('#f0c22e', 14, b - 53, 4, 1); blob(p, 16, b - 28, 3, '#5cc8e8'); p('#c9412f', 15, b - 29, 2, 3); p('#3a2415', 13, b - 9, 6, 9); },
    chemie(p, W, b) { for (const [x, c] of [[2, '#4c9240'], [11, '#e8604c']]) { p('#50626e', x, b - 14, 8, 14); p(c, x + 1, b - 13, 6, 9); p('#ffffff', x + 1, b - 13, 1, 7); p('#8fa3b0', x + 3, b - 24, 2, 10); } p('#8fa3b0', 3, b - 24, 12, 2); },
    werk(p, W, b) { p('#8a5a33', W - 15, b - 5, 14, 5); p('#c98d52', W - 15, b - 6, 14, 2); p('#b9523a', W - 13, b - 10, 5, 4); p('#de8468', W - 13, b - 10, 5, 1); p('#e8dfc6', W - 7, b - 9, 5, 3); p('#5b3820', 1, b - 8, 6, 8); p('#c98d52', 2, b - 7, 4, 2); },
    jagd(p, W, b) { p('#5b3820', W - 13, b - 15, 2, 15); p('#5b3820', W - 3, b - 15, 2, 15); p('#5b3820', W - 13, b - 15, 12, 2); p('#9a6a44', W - 11, b - 13, 8, 9); p('#cfa27a', W - 10, b - 12, 4, 5); p('#d9c39a', 2, b - 18, 1, 5); p('#d9c39a', 7, b - 18, 1, 5); p('#d9c39a', 2, b - 14, 6, 2); },
    schule(p, W, b) { p('#5b3820', W - 13, b - 13, 12, 9); p('#2b4a3a', W - 12, b - 12, 10, 7); p('#f6edd2', W - 10, b - 10, 5, 1); p('#f6edd2', W - 10, b - 8, 3, 1); p('#5b3820', W - 11, b - 4, 2, 4); p('#5b3820', W - 5, b - 4, 2, 4); p('#f0c22e', 3, b - 21, 4, 4); p('#a67a0d', 4, b - 17, 2, 1); },
    chipfab(p, W, b) { p('#1f8a5b', 6, b - 26, 14, 12); p('#f0d060', 9, b - 23, 8, 6); p('#0f4a31', 11, b - 21, 4, 2); for (let i = 7; i < 20; i += 3) { p('#f0d060', i, b - 28, 1, 2); p('#f0d060', i, b - 14, 1, 2); } },
    beschl(p, W, b) { for (let a = 0; a < 40; a++) { const t = a / 40 * 6.283; p(a % 5 ? '#e64a8b' : '#ffd0e4', 15 + Math.cos(t) * 13 | 0, b - 9 + Math.sin(t) * 6 | 0, 3, 3); } },
  };
  const SPECIAL = {
    zentrum(p, W, H, st) {
      const b = H - 2;
      if (st === 0) {
        p('#7a5a3a', 6, b - 26, 36, 24); p('#8c6a46', 9, b - 29, 30, 30);
        for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; p('#8d9490', 22 + Math.cos(t) * 13 | 0, b - 14 + Math.sin(t) * 9 | 0, 5, 4); p('#c3c9c1', 22 + Math.cos(t) * 13 | 0, b - 14 + Math.sin(t) * 9 | 0, 3, 1); }
        p('#5b3820', 15, b - 12, 18, 3); p('#8a5a33', 19, b - 15, 10, 3); p('#e8853d', 18, b - 23, 12, 10); p('#e8853d', 21, b - 29, 6, 7); p('#ffd45c', 21, b - 21, 6, 8); p('#fff3b0', 23, b - 17, 3, 4);
        p('#8a5a33', 2, b - 4, 9, 4); p('#8a5a33', 37, b - 4, 9, 4);
      } else {
        body(p, W, H, st, 10);
        const c = ['', '#c9412f', '#c9412f', '#c9412f', '#c9412f', '#2f7fa8', '#4c9240', '#2f7fa8', '#46b8ab', '#e2674a', '#ffd45c', '#37c795'][st];
        for (const x of [1, W - 3]) { p('#5b4a3a', x, b - 34, 2, 34); p(c, x === 1 ? 3 : W - 10, b - 33, 7, 5); p(shade(c, .3), x === 1 ? 3 : W - 10, b - 33, 7, 1); }
        if (st === 4) for (const x of [0, W - 11]) { p('#9aa39f', x, b - 40, 11, 40); p('#6c7471', x + 8, b - 40, 3, 40); for (let i = 0; i < 11; i += 4) p('#9aa39f', x + i, b - 43, 3, 3); p('#3a4041', x + 4, b - 30, 2, 5); }
      }
    },
    feld(p, W, H, st) {
      const y0 = H - 32, cr = st < 6 ? ['#e3bb45', '#f5dc7a'] : ['#4fb04a', '#9be27a'];
      p('#6e4a2c', 0, y0, 32, 32); for (let y = 2; y < 32; y += 6) { p('#553719', 0, y0 + y + 3, 32, 2); for (let x = 2; x < 31; x += 4) { p(cr[0], x, y0 + y - 2, 2, 5); p(cr[1], x, y0 + y - 2, 1, 2); } }
      if (st > 5) { p('rgba(200,240,250,.35)', 0, y0, 32, 32); for (let x = 0; x < 33; x += 8) p('#d9e6ec', Math.min(31, x), y0, 1, 32); p('#d9e6ec', 0, y0, 32, 1); p('#d9e6ec', 0, y0 + 31, 32, 1); } else { p('#8a5a33', 14, y0 + 6, 2, 14); p('#8a5a33', 9, y0 + 10, 12, 2); p('#c98d52', 12, y0 + 2, 6, 5); p('#c9412f', 11, y0 + 1, 8, 2); }
    },
    mine(p, W, H, st) {
      const b = H - 2; p('rgba(20,16,12,.28)', 1, b - 3, W - 1, 5); blob(p, 16, b - 13, 12, '#5f5a52'); blob(p, 14, b - 15, 11, '#857e70'); blob(p, 11, b - 19, 6, '#a7a18c'); p('#857e70', 2, b - 10, 28, 10); p('#5f5a52', 2, b - 2, 28, 2);
      p('#15110e', 9, b - 15, 14, 15); const c = st < 5 ? '#8a5a33' : '#8fa3b0'; p(c, 7, b - 17, 3, 17); p(c, 22, b - 17, 3, 17); p(shade(c, .2), 6, b - 18, 20, 3); p('#ffd45c', 15, b - 14, 2, 3);
      p('#50626e', 11, b - 5, 10, 4); p('#d9773a', 12, b - 7, 8, 2); p('#1a1512', 12, b - 1, 2, 2); p('#1a1512', 18, b - 1, 2, 2);
      if (st > 4) { p('#50626e', 26, b - 34, 2, 30); p('#50626e', 16, b - 34, 12, 2); blob(p, 17, b - 33, 2, '#e8604c'); }
    },
    kraftwerk(p, W, H, st) {
      const b = H - 2; p('rgba(20,16,12,.28)', 1, b - 3, W - 1, 5);
      if (st < 6) { body(p, W, H, 5); return; }
      for (const x of [1, 16]) for (let i = 0; i < 30; i++) { const w = Math.round(10 + 5 * Math.pow(Math.abs(i - 10) / 19, 1.3)); p('#d6d9d4', x + ((15 - w) >> 1), b - 30 + i, w, 1); p('#a5aba8', x + ((15 - w) >> 1) + w - 4, b - 30 + i, 4, 1); }
      p('#c9412f', 3, b - 27, 11, 2); p('#c9412f', 18, b - 27, 11, 2); if (st > 6) for (let x = 0; x < 30; x += 10) { p('#2f7fa8', x + 1, b - 7, 9, 6); p('#8fd0ea', x + 1, b - 7, 9, 1); }
    },
    pumpe(p, W, H) { const b = H - 2; p('rgba(20,16,12,.28)', 1, b - 3, W - 1, 5); for (let i = 0; i < 36; i++) { const w = 4 + i * .5 | 0; p('#50626e', 16 - w / 2 | 0, b - 36 + i, 2, 1); p('#50626e', 16 + w / 2 | 0, b - 36 + i, 2, 1); if (i % 7 === 0) p('#8fa3b0', 16 - w / 2 | 0, b - 36 + i, w + 2, 1); } p('#c9412f', 12, b - 39, 9, 4); p('#2d2a33', 3, b - 12, 9, 12); p('#7d7690', 3, b - 12, 2, 12); p('#2d2a33', 22, b - 9, 8, 9); p('#e8853d', 22, b - 6, 8, 2); },
    fusion(p, W, H) { body(p, W, H, 8); const b = H - 2; blob(p, 16, b - 19, 6, '#46b8ab'); blob(p, 16, b - 19, 4, '#c8fff6'); blob(p, 16, b - 19, 2, '#ffffff'); },
    rampe(p, W, H, st) {
      const y0 = H - 48; p('#7c8584', 0, y0, 48, 48); p('#98a19e', 1, y0 + 1, 46, 45); p('#50585a', 0, y0 + 46, 48, 2);
      for (let i = 0; i < 48; i += 8) { p('#f0c22e', i, y0 + 1, 4, 2); p('#f0c22e', i, y0 + 43, 4, 2); } blob(p, 24, y0 + 28, 12, '#5c6466'); blob(p, 24, y0 + 28, 10, '#39424a');
      p('#c9412f', 38, y0 - 14, 3, 48); p('#93281b', 40, y0 - 14, 1, 48); for (let i = 0; i < 46; i += 6) p('#f6edd2', 36, y0 - 12 + i, 7, 1);
      if (st > 8) { p('#46b8ab', 3, y0 + 36, 8, 4); p('#c8fff6', 3, y0 + 36, 8, 1); }
    },
    dyson(p, W, H) { const b = H - 2; p('rgba(20,16,12,.28)', 4, b - 3, 42, 5); p('#30405a', 8, b - 12, 32, 12); p('#4a5f80', 8, b - 12, 32, 2); p('#50626e', 22, b - 26, 5, 15); for (let y = -17; y <= 10; y++) { const w = Math.round(Math.sqrt(Math.max(0, 300 - y * y * 1.02))); p('#ffd45c', 24 - w, b - 36 + y, w * 2, 1); p('#fff3b0', 24 - w, b - 36 + y, w >> 1, 1); } blob(p, 24, b - 38, 6, '#ff9d4a'); for (let i = -14; i < 15; i += 7) p('#c98a1e', 24 + i, b - 50, 1, 22); p('#ff7d5c', 12, b - 7, 4, 3); p('#5cf0b4', 20, b - 7, 4, 3); },
    tor(p, W, H) { const b = H - 2; p('rgba(20,16,12,.28)', 2, b - 3, 46, 5); for (let y = -21; y <= 21; y++) for (let x = -21; x <= 21; x++) { const d = Math.hypot(x, y); if (d < 15) p(['#1d8fb0', '#46c6dc', '#a8f3fb'][(d * .6 + Math.atan2(y, x) * 2 + 20 | 0) % 3], 24 + x, b - 24 + y); else if (d < 21) p(d < 17 ? '#ffd45c' : d > 19 ? '#30405a' : '#4a5f80', 24 + x, b - 24 + y); } p('#30405a', 8, b - 6, 32, 6); p('#4a5f80', 8, b - 6, 32, 1); },
    galaxis(p, W, H) { const b = H - 2; body(p, W, H, 11); for (let i = 0; i < 110; i++) { const a = i * .11 + (i % 2) * 3.14, r = i * .17; p(i % 5 ? '#37c795' : '#ffffff', 24 + Math.cos(a) * r | 0, b - 34 + Math.sin(a) * r * .6 | 0, 2, 1); } blob(p, 24, b - 34, 2, '#fff3b0'); },
  };
  const building = (t, l) => { const st = buildStyle(t, l); return memo('b' + t + st, () => { const s = BUILD[t].s * 16, H = s + (BUILD[t].s === 3 ? 18 : 28); return mk(s, H, p => { if (SPECIAL[t]) SPECIAL[t](p, s, H, st); else { body(p, s, H, t === 'monument' ? Math.min(st, 7) : st, 0, ROOF[t]); PROPS[t] && PROPS[t](p, s, H - 2, st); } }); }); };

  const feature = k => memo('f' + k, () => ({
    cave: () => mk(32, 28, p => { blob(p, 16, 16, 11, '#5f5a52'); blob(p, 14, 14, 10, '#857e70'); blob(p, 10, 9, 5, '#a7a18c'); p('#857e70', 2, 18, 28, 9); p('#5f5a52', 2, 25, 28, 2); blob(p, 16, 19, 6, '#15110e'); p('#15110e', 9, 19, 14, 9); p('#2c2620', 11, 26, 10, 2); }),
    down: () => mk(16, 16, p => { p('#15110e', 1, 1, 14, 14); for (let i = 0; i < 5; i++) p(shade('#8d9490', -.15 * i), 2 + i, 2 + i * 2.5 | 0, 12 - i * 2, 2); }),
    up: () => mk(16, 22, p => { p('#d7eef2', 1, 10, 14, 11); p('#ffffff', 3, 12, 10, 8); p('#8a5a33', 4, 0, 2, 21); p('#8a5a33', 10, 0, 2, 21); for (let i = 2; i < 20; i += 4) p('#c98d52', 4, i, 8, 2); }),
    chest: () => mk(16, 14, p => { p('#5b3820', 1, 2, 14, 11); p('#a86b35', 2, 3, 12, 4); p('#8a5a33', 2, 8, 12, 4); p('#f0c22e', 7, 6, 3, 4); p('#f0c22e', 1, 7, 14, 1); }),
    chestopen: () => mk(16, 14, p => { p('#5b3820', 1, 0, 14, 5); p('#5b3820', 1, 6, 14, 7); p('#1a1512', 2, 6, 12, 3); p('#8a5a33', 2, 9, 12, 3); }),
    rocket: () => mk(16, 44, p => { for (let i = 0; i < 10; i++) p('#c9412f', 8 - (i + 2 >> 1), i, i + 2, 1); p('#eef2ee', 3, 10, 10, 26); p('#b9c0bf', 10, 10, 3, 26); p('#2f7fa8', 6, 15, 4, 4); p('#8fd0ea', 6, 15, 2, 2); p('#c9412f', 3, 24, 10, 2); p('#c9412f', 0, 29, 3, 10); p('#93281b', 13, 29, 3, 10); p('#50626e', 4, 36, 8, 3); p('#39424a', 5, 39, 6, 2); }),
    gate: () => building('tor', 1),
  })[k]());

  /* ---------- Figuren ---------- */
  const CLOTH = [['#a87b4f', '#7a5230'], ['#c99b6a', '#8a5a33'], ['#c08a34', '#8a5a33'], ['#eadfc4', '#c9412f'], ['#8d9490', '#c9412f'], ['#5b4a3a', '#2d2a33'], ['#2f7fa8', '#39424a'], ['#eef2ee', '#e8853d'], ['#eef2ee', '#46b8ab'], ['#e2674a', '#30405a'], ['#30405a', '#ffd45c'], ['#f4fff9', '#37c795']];
  // dir: 0 unten, 1 oben, 2 rechts, 3 links; fr: 0..3
  const person = (era, dir, fr, hair = 0, helm = false) => memo(['p', era, dir, fr, hair, helm].join(), () => {
    const base = mk(12, 17, p => {
      const [c, c2] = CLOTH[era], skin = ['#e2ab7f', '#c08055', '#8a5636', '#f0c39c'][hair % 4], h = ['#4a2d1a', '#1f1a1a', '#1f1a1a', '#b9772f'][hair % 4];
      const s = fr === 1 ? 1 : fr === 3 ? -1 : 0, up = fr % 2 ? 0 : 0;
      p(c2, 3, 13, 2, 3 - (s > 0 ? 1 : 0)); p(c2, 7, 13, 2, 3 - (s < 0 ? 1 : 0)); p('#2d2018', 3, 15 - (s > 0 ? 1 : 0), 2, 1); p('#2d2018', 7, 15 - (s < 0 ? 1 : 0), 2, 1);
      p(c, 2, 7 + up, 8, 6); p(shade(c, -.2), 8, 7, 2, 6); p(c2, 2, 11, 8, 1);
      p(skin, dir === 2 ? 5 : 1, 8 + (s > 0 ? 1 : 0), 1 + (dir > 1), 4); if (dir < 2) p(skin, 10, 8 + (s < 0 ? 1 : 0), 1, 4);
      p(skin, 2, 2, 8, 6); p(h, 2, 0, 8, 3); p(h, 1, 1, 1, 4); p(h, 10, 1, 1, 4);
      if (dir === 1) p(h, 2, 1, 8, 6); else if (dir === 0) { p('#1a1512', 4, 4, 1, 2); p('#1a1512', 7, 4, 1, 2); if (era < 2) p(h, 4, 7, 4, 1); } else { p(h, 2, 1, 3, 5); p('#1a1512', 8, 4, 1, 2); }
      if (helm) { p('#eef2ee', 1, 0, 10, 2); p('#eef2ee', 0, 2, 1, 5); p('#eef2ee', 11, 2, 1, 5); p('#eef2ee', 1, 7, 10, 1); p('rgba(120,210,240,.4)', 1, 2, 10, 5); }
      if (!helm && era === 4) { p('#9aa39f', 1, 0, 10, 3); p('#c9412f', 5, 0, 2, 1); }
      if (era === 5) { p('#2d2a33', 2, 0, 8, 2); p('#2d2a33', 1, 2, 10, 1); }
    });
    let s = outline(base);
    if (dir === 3) s = mk(s.width, s.height, (p, x) => { x.translate(s.width, 0); x.scale(-1, 1); x.drawImage(outline(base), 0, 0); });
    return s;
  });
  const MOBS = {
    hase: f => mk(11, 10, p => { p('#b08e6a', 2, 4, 7, 4 + f); p('#d2b48f', 3, 6, 4, 2); p('#b08e6a', 7, 2, 3, 4); p('#b08e6a', 7, 0, 1, 3); p('#b08e6a', 9, 0, 1, 3); p('#1a1512', 9, 3); p('#fff', 1, 5, 2, 2); }),
    hirsch: f => mk(19, 19, p => { p('#9a6238', 3, 8, 11, 6); p('#c08a58', 3, 12, 11, 2); p('#9a6238', 12, 4, 3, 6); p('#9a6238', 13, 4, 5, 3); p('#1a1512', 15, 5); p('#6b4224', 4 + f, 14, 2, 5); p('#6b4224', 11 - f, 14, 2, 5); p('#d9c39a', 12, 0, 1, 4); p('#d9c39a', 15, 0, 1, 4); p('#d9c39a', 10, 1, 3, 1); p('#d9c39a', 15, 1, 3, 1); p('#fff', 2, 8, 1, 3); }),
    wolf: f => mk(18, 13, p => { p('#6c7471', 3, 4, 10, 5); p('#9aa39f', 3, 7, 10, 2); p('#6c7471', 11, 2, 5, 5); p('#6c7471', 11, 0, 2, 2); p('#9aa39f', 15, 4, 3, 2); p('#ffd45c', 14, 3); p('#50585a', 4 + f, 9, 2, 4); p('#50585a', 11 - f, 9, 2, 4); p('#6c7471', 0, 3, 3, 2); }),
    maus: f => mk(17, 10, p => { p('#5a4470', 6, 2, 5, 6); p('#e8604c', 7, 4); p('#e8604c', 9, 4); p('#5a4470', 6, 0, 1, 2); p('#5a4470', 10, 0, 1, 2); const y = f ? 1 : 5; p('#7c6096', 1, y, 5, 3); p('#7c6096', 11, y, 5, 3); p('#5a4470', 0, y + 2, 2, 3); p('#5a4470', 15, y + 2, 2, 3); }),
    schleim: f => mk(15, 12, p => { p('#4f9e52', 1 + f, 4 - f + 1, 13 - 2 * f, 7 + f); p('#4f9e52', 3, 2 - f + 1, 9, 9 + f); p('#9be27a', 3, 4 - f + 1, 3, 2); p('#1a1512', 5, 6, 2, 2); p('#1a1512', 9, 6, 2, 2); p('#357534', 1, 11, 13, 1); }),
    spinne: f => mk(17, 12, p => { p('#2d2a33', 5, 3, 7, 6); p('#c9412f', 7, 3, 3, 2); p('#ffd45c', 6, 7); p('#ffd45c', 10, 7); for (const [x, d] of [[1, 0], [3, 1], [12, 1], [14, 0]]) { p('#2d2a33', x, 2 + d + f, 3, 1); p('#2d2a33', x < 8 ? x : x + 2, 3 + d + f, 1, 7 - d); } }),
    golem: f => mk(18, 20, p => { p('#75706a', 3, 5, 12, 9); p('#9a948a', 3, 5, 5, 4); p('#75706a', 6, 0, 6, 5); p('#ffb23d', 7, 2, 1, 2); p('#ffb23d', 10, 2, 1, 2); p('#5a5550', 0, 6 + f, 3, 9); p('#5a5550', 15, 7 - f, 3, 9); p('#5a5550', 4, 14, 4, 6); p('#5a5550', 10, 14, 4, 6); }),
    alien: f => mk(16, 17, p => { p('#e64a8b', 3, 3, 10, 8); p('#ffa0c6', 4, 3, 4, 2); p('#fff', 5, 5, 6, 4); p('#1a1512', 7, 6, 2, 2); for (let i = 0; i < 4; i++) p('#a42a60', 3 + i * 3, 11, 1, 4 + ((i + f) % 2)); p('#e64a8b', 4, 0, 1, 3); p('#e64a8b', 11, 0, 1, 3); }),
  };
  const mob = (k, f, flip) => memo('m' + k + f + flip, () => { const s = outline(MOBS[k](f)); return flip ? mk(s.width, s.height, (p, x) => { x.translate(s.width, 0); x.scale(-1, 1); x.drawImage(s, 0, 0); }) : s; });

  const light = memo('light', () => mk(128, 128, (p, x) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  const urls = new Map();
  const url = (key, cv) => { if (!urls.has(key)) urls.set(key, cv().toDataURL()); return urls.get(key); };
  return { mk, icon, groundTile, GROUND, node, wall, building, feature, person, mob, light, hash, shade, blob, iconUrl: id => url('i' + id, () => icon(id)), buildUrl: (t, l) => url('b' + t + buildStyle(t, l), () => building(t, l)) };
})();
