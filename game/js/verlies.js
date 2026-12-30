'use strict';
/* Verliese: Hoehlen, Verstecke, Gruefte, Bunker und Wracks. Diese Datei enthaelt nur die Bausteine, die Arten stehen in eigenen Dateien
   (erdverlies.js fuer die Erde, fernverlies.js fuer fremde Welten), die im HTML einfach danach geladen werden.

   EINE NEUE ART HINZUFUEGEN: ein Eintrag und ein Bild vom Eingang reichen.
     Verlies.art('schluessel', {               // Buchstaben und Ziffern, kein Strich. Danach nie mehr aendern (steht im Spielstand)
       n: 'Bärenhöhle',                        // Name
       ab: 0,                                  // ab diesem Zeitalter offen. Vorher steht dort nur ein bewachsener Huegel
       wo: ['mond', 'eis'],                    // Kennungen von Welten oder Landschaften (WELT, BIOM), oder (id, W) => ja/nein. Weglassen = Erde
       kern: [[30, 60], [90, 150]],            // nur Erde: je Eintrag ein fester Ort so viele Kacheln vom Startplatz
       lv: 1, viech: ['baer'], zahl: 5, boss: null,   // Staerke, Bewohner (MOBINFO), Anzahl, wer am Ziel wartet
       zahm: 1,                                // Tiere: nach der geloesten Aufgabe friedlich statt fort
       plan: 'hoehle',                         // Grundriss: hoehle, raeume, stollen, irr, schiff (eigene: Verlies.PLAN.name = B => …)
       wand: 'erde', bo: 7, amb: [96, 78, 70], // Wandart (Verlies.WAND), Bodenkachel, Grundlicht. licht: Farbe des Schimmers in den Raeumen
       deko: ['vknochen', '_vlaub'],           // Bilder aus WArt.DECO an den Waenden, mit _ davor liegen sie flach im Raum
       ein: 'v_baer', fuss: [2, 3],            // Bild des Eingangs, dazu halbe Breite und Tiefe der festen Kacheln darunter
       aufg: { k: 'tragen', … },               // Aufgabe, siehe AUFG weiter unten. Ohne Eintrag ist der Schatz gleich frei
       hort: 'vtruhe',                         // Bild am Ziel, 0 zu und 1 leer
       t: { hin, rein, noch, auf, ja, karte }, // Saetze: wird sichtbar, beim Betreten, Ziel noch zu, Aufgabe geloest, Schatz geholt, Landkarte
       klein: { n, i, eff: { g: .02 }, bild }, // Andenken: Name, ein Satz, kleine Wirkung (zaehlt je Art einmal), Bild
       zeichen: b => {},                       // Zeichen auf der Landkarte, gemalt in einen Art.Buf 26 x 22
     });
   Alles andere geht von allein: Orte (nur aus Saat, Welt und Platz), Betreten, Verlassen, Speichern, Mehrspieler, Karte, Wirkung.
   Spielstand: G.vl[id] = { a: { … geloeste Teile }, f: Aufgabe fertig, o: Schatz geholt }, G.vo[id] = fester Ort im Kernland.
   id = Art-Platz, Platz auf fremden Welten = Welt-Gebiet_Nummer. Karte eines Verlieses: M.verlies = id, M.vf = Eingang, M.art = Art. */
const Verlies = (() => {
  const { RAMP: Q, lev, hash, noise, Buf, C } = Art, INK = C('1c1016'), W = 48, H = 56, LEER = Object.freeze({ a: Object.freeze({}) }), ART = {}, PLAN = {}, AUFG = {}, WAND = {}, bilder = new Map();
  const art = (k, o) => { ART[k] = { k, ab: 0, lv: 1, viech: [], zahl: 6, plan: 'hoehle', wand: 'erde', bo: 7, amb: [96, 78, 70], deko: [], fuss: [2, 3], hort: 'vtruhe', ...o, t: { rein: '', ...o.t } }; };
  const sah = id => G.vl && G.vl[id] || LEER, st = id => { const L = G.vl || (G.vl = {}), s = L[id] || (L[id] = { a: {} }); return s.a ? s : Object.assign(s, { a: {} }); };
  const alter = () => Math.max(0, G.age), offen = f => { const A = ART[f.k]; return !!A && (alter() >= A.ab && !(alter() > A.bis) || !!sah(f.id).o); };

  /* ---------- Wo sie stehen ---------- */
  const passt = (A, id, w) => { if (!A.wo) return id === 'erde'; if (id === 'erde') return false; return typeof A.wo === 'function' ? !!A.wo(id, w) : A.wo.includes(id) || !!w && A.wo.includes(w.b); };
  const arten = (id, w) => Object.values(ART).filter(A => passt(A, id, w));
  // Jeder Platz sucht sich die Art mit der hoechsten Losnummer. Kommt spaeter eine Art dazu, aendern sich dadurch nur wenige Plaetze, und Betretenes bleibt
  function wahl(L, platz) { if (typeof G !== 'undefined' && G) for (const id in G.vl || {}) if (id.endsWith('-' + platz) && ART[id.slice(0, -platz.length - 1)]) return ART[id.slice(0, -platz.length - 1)]; let b = null, bs = -1; for (const A of L) { const s = hash(strHash(A.k), strHash(platz), 77); if (s > bs) { bs = s; b = A; } } return b; }
  const ort_ = (A, platz, x, y, mehr) => ({ t: 'verlies', k: A.k, id: A.k + '-' + platz, x: x * 16 + 8, y: y * 16 + 8, r: 26, ...mehr });
  // Vom Weltgenerator fuer jedes neue Gebiet (256 x 256 Kacheln) gerufen, als Letztes, damit alles andere an seinem Platz bleibt
  function gebiet({ id, W: w, rid, ort, leer, block, nimm, F, lv }) {
    const L = arten(id, w); if (!L.length) return; for (let i = 0, n = Math.min(3, L.length + 1); i < n; i++) {
      const b = ort(12, 5, 12, 16); if (!b || b[2] < .9) continue; const [x, y] = b, platz = (id === 'erde' ? '' : id + '-') + rid + '_' + i, A = wahl(L, platz), [f, t] = A.fuss; if (typeof G !== 'undefined' && G && G.b.some(q => (q.m || 'erde') === id && q.x > x - 9 && q.x < x + 6 && q.y > y - 9 && q.y < y + 3)) continue;
      nimm(x, y, 11); leer(x, y - 1, f + 4, t + 2); for (let q = -t; q <= -1; q++) for (let a = -f; a <= f; a++) block(x + a, y + q); F(ort_(A, platz, x, y, { lv: A.wo ? lv : Math.max(A.lv, Math.min(A.lv + 2, lv)) }));
    }
  }
  // Feste Orte im Kernland der Erde. Sie werden einmal gesucht und gemerkt, weil dort schon Haeuser und Koenigreiche stehen koennen
  function kern() {
    const m = EARTH, { k, A: P_, S: B, seiten } = m.weit, c = B / 2, vo = G.vo || (G.vo = {}), da = []; let ok = null;
    const setz = (x, y, o) => { const p = seiten.get((y + P_ >> 6) * 1024 + (x + P_ >> 6)); k.o[y * B + x] = o; if (p) p.o[(y + P_ & 63) * 64 + (x + P_ & 63)] = o; };
    const nah = (L, x, y, d) => (L || []).some(q => Math.hypot(q.x / 16 - P_ - x, q.y / 16 - P_ - y) < (typeof d === 'number' ? d : d(q)));
    const such = (von, bis, r) => {
      ok = ok || reach(k, c, c + 3, n => k.g[n] > 1); const gut = (x, y) => { let n = 0; for (let b = -6; b <= 4; b++) for (let a = -6; a <= 6; a++) { const j = (y + b) * B + x + a, o = k.o[j]; if (o && o.k === 'block' || k.g[j] === 26) return 0; if (ok[j]) n++; } return n / 143; };
      let best = null; for (let t = 0; t < 700; t++) {
        const w = r() * 6.283, d = von + r() * (bis - von), x = c + Math.cos(w) * d | 0, y = c + Math.sin(w) * d | 0; if (x < 14 || y < 14 || x > B - 15 || y > B - 15 || !ok[y * B + x] || !ok[(y + 2) * B + x]) continue;
        if (da.some(q => Math.hypot(q[0] - x, q[1] - y) < 24) || nah(m.f, x, y, f => f.t === 'tempel' ? 19 : f.t === 'chest' ? 7 : 12) || nah(m.deco, x, y, 8) || nah(m.vork, x, y, 10)) continue;
        if (Object.values(G.kg || {}).some(q => Math.hypot(q.x - P_ - x, q.y - P_ - y) < 22) || G.b.some(q => (q.m || 'erde') === 'erde' && Math.hypot(q.x - P_ - x, q.y - P_ - y) < 10)) continue;
        const v = gut(x, y) + r() * .05; if (!best || v > best[2]) best = [x, y, v]; if (v > 1.03) break;
      } return best && best[2] > .8 ? [best[0], best[1]] : 0;
    };
    for (const id in vo) if (vo[id]) da.push(vo[id]);
    for (const A of arten('erde')) (A.kern || []).forEach(([von, bis], n) => {
      const id = A.k + '-k' + n; if (vo[id] === undefined) { vo[id] = such(von, bis, rng((G.seed + strHash(id)) >>> 0)); if (vo[id]) da.push(vo[id]); } if (!vo[id]) return; const [x, y] = vo[id], [f, t] = A.fuss;
      for (let b = -t - 3; b <= t; b++) for (let a = -f - 4; a <= f + 4; a++) if (Math.hypot(a / (f + 4.5), (b + 1) / (t + 2.5)) <= 1) { const q = k.o[(y + b) * B + x + a]; if (q && q.k !== 'block') setz(x + a, y + b, null); }
      for (let b = -t; b <= -1; b++) for (let a = -f; a <= f; a++) setz(x + a, y + b, { k: 'block', dead: 0 }); m.f.push(ort_(A, 'k' + n, x + P_, y + P_, { lv: A.lv + n }));
    });
  }

  /* ---------- Grundrisse: B.raum[0] ist der Eingang unten, der fernste Raum wird das Ziel ---------- */
  const messe = (frei, x, y) => { const D = new Int16Array(W * H).fill(-1), q = [y * W + x]; D[q[0]] = 0; for (let i = 0; i < q.length; i++) for (const d of [1, -1, W, -W]) { const j = q[i] + d; if (j >= 0 && j < D.length && D[j] < 0 && frei[j]) { D[j] = D[q[i]] + 1; q.push(j); } } return D; };
  function Riss(r) {
    const frei = new Uint8Array(W * H), B = { r, W, H, frei, raum: [],
      auf: (x, y) => { if (x > 1 && y > 2 && x < W - 2 && y < H - 2) frei[y * W + x] = 1; }, zu: (x, y) => { frei[y * W + x] = 0; },
      neu: (x, y, rx, ry) => { const R = { x, y, rx, ry }; B.raum.push(R); return R; },
      oval: (x, y, rx, ry) => { for (let b = -ry - 1; b <= ry + 1; b++) for (let a = -rx - 1; a <= rx + 1; a++) if ((a / (rx + .4)) ** 2 + (b / (ry + .4)) ** 2 < 1 + (r() - .5) * .34) B.auf(x + a, y + b); },
      eck: (x, y, rx, ry) => { for (let b = -ry; b <= ry; b++) for (let a = -rx; a <= rx; a++) B.auf(x + a, y + b); },
      krumm: (p, q) => { let x = p.x, y = p.y, n = 0; const disc = () => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (a * a + b * b < 2 || r() < .5) B.auf(Math.round(x) + a, Math.round(y) + b); }; disc(); while (Math.hypot(q.x - x, q.y - y) > 1 && n++ < 300) { const w = Math.atan2(q.y - y, q.x - x) + (n < 200 ? (r() - .5) * 1.9 : 0); x += Math.cos(w) * .8; y += Math.sin(w) * .8; disc(); } },
      gerade: (p, q, b = 1) => { const s = r() < .5; for (let x = Math.min(p.x, q.x) - b; x <= Math.max(p.x, q.x) + b; x++) for (let k = -b; k <= b; k++) B.auf(x, (s ? p.y : q.y) + k); for (let y = Math.min(p.y, q.y) - b; y <= Math.max(p.y, q.y) + b; y++) for (let k = -b; k <= b; k++) B.auf((s ? q.x : p.x) + k, y); },
      netz: (form, gang) => {
        const L = [B.neu(24, 46, 5, 3)], N = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) N.push([9 + i * 15 + (r() * 5 - 2.5 | 0), 9 + j * 12 + (r() * 4 - 2 | 0)]); N.splice(6 + (r() * 3 | 0), 1); N.splice(r() * 6 | 0, 1); for (const [x, y] of N) B.neu(x, y, 4 + (r() * 3 | 0), 3 + (r() * 2 | 0));
        const rest = B.raum.slice(1); while (rest.length) { let b = null; for (const p of L) for (const q of rest) { const d = Math.hypot(p.x - q.x, (p.y - q.y) * 1.2) + r(); if (!b || d < b[2]) b = [p, q, d]; } gang(b[0], b[1]); L.push(b[1]); rest.splice(rest.indexOf(b[1]), 1); } for (const R of B.raum) form(R.x, R.y, R.rx, R.ry);
      },
    }; return B;
  }
  Object.assign(PLAN, {
    hoehle: B => B.netz(B.oval, B.krumm), raeume: B => B.netz(B.eck, (p, q) => B.gerade(p, q)),
    stollen(B) { const { r } = B; let x = 24, v = B.neu(24, 47, 4, 2); B.eck(24, 47, 4, 2); for (let i = 0; i < 4; i++) { const y = 39 - i * 10, n = { x: Math.max(18, Math.min(30, x + (r() * 9 - 4 | 0))), y }; B.gerade(v, n); for (const s of i & 1 ? [-1, 1] : [1, -1]) if (r() < .8 || s > 0) { const R = B.neu(s < 0 ? 7 + (r() * 3 | 0) : 38 + (r() * 3 | 0), y + (r() * 5 - 2 | 0), 3 + (r() * 2 | 0), 2 + (r() * 2 | 0)); B.gerade(n, R); B.eck(R.x, R.y, R.rx, R.ry); } v = n; x = n.x; } const Z = B.neu(x, 5, 5, 2); B.gerade(v, Z); B.eck(Z.x, Z.y, 5, 2); },
    irr(B) {
      const { r } = B, n = 9, X = c => 4 + c * 5, Y = c => 6 + c * 5, da = new Set([8 * n + 4]), weg = new Map(), q = [8 * n + 4], tuer = (a, b) => { for (const [p, z] of [[a, b], [b, a]]) (weg.get(p) || weg.set(p, []).get(p)).push(z); for (let y = Math.min(Y(a / n | 0), Y(b / n | 0)) - 1; y <= Math.max(Y(a / n | 0), Y(b / n | 0)) + 1; y++) for (let x = Math.min(X(a % n), X(b % n)) - 1; x <= Math.max(X(a % n), X(b % n)) + 1; x++) B.auf(x, y); }, um = c => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c % n + a, (c / n | 0) + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => b * n + a);
      while (q.length) { const c = q[q.length - 1], L = um(c).filter(z => !da.has(z)); if (!L.length) { q.pop(); continue; } const z = L[r() * L.length | 0]; tuer(c, z); da.add(z); q.push(z); }
      const E = [...weg].filter(([c, L]) => L.length === 1 && c !== 8 * n + 4).map(e => e[0]); for (const c of E.slice()) if (r() < .3 && E.length > 7) { const L = um(c).filter(z => !weg.get(c).includes(z)); if (L.length) { tuer(c, L[r() * L.length | 0]); E.splice(E.indexOf(c), 1); } }
      B.neu(X(4), Y(8), 1, 1); for (const c of E.slice(0, 9)) B.neu(X(c % n), Y(c / n | 0), 1, 1);
    },
    // Rumpf eines Schiffs: Bug oben, Querwaende mit versetzten Durchgaengen, links und rechts Kammern
    schiff(B) {
      const { r } = B, breit = y => Math.round(12 * Math.sqrt(Math.max(0, 1 - ((y < 18 ? 18 - y : y > 44 ? (y - 44) * 2.2 : 0) / 15) ** 2))); for (let y = 4; y < 49; y++) for (let x = -breit(y); x <= breit(y); x++) B.auf(24 + x, y); let s = r() < .5 ? 1 : -1; B.neu(24, 45, 5, 2);
      for (const y of [41, 32, 23, 14]) { for (let x = 6; x < 43; x++) if (Math.abs(x - 24 - s * 7) > 1) { B.zu(x, y); B.zu(x, y - 1); } const w = breit(y - 5); if (w > 9) { for (let q = y - 8; q < y - 1; q++) if (Math.abs(q - (y - 4)) > 1) B.zu(24, q); B.neu(24 - (w >> 1) - 1, y - 5, 3, 1); B.neu(24 + (w >> 1) + 1, y - 5, 3, 1); } else B.neu(24, y - 5, 3, 2); s = -s; }
    },
  });

  /* ---------- Ein Verlies entsteht bei jedem Besuch gleich neu aus der Saat ---------- */
  function gen(f) {
    const A = ART[f.k], r = rng((G.seed + strHash(f.id)) >>> 0), B = Riss(r), m = blank('verlies', W, H, A.bo), s = sah(f.id); PLAN[A.plan](B); const { frei } = B, E = B.raum[0]; let ey = E.y; while (frei[(ey + 1) * W + E.x]) ey++;
    const D = messe(frei, E.x, ey - 1); B.raum = [E, ...B.raum.slice(1).filter(R => D[R.y * W + R.x] > 0).sort((a, b) => D[a.y * W + a.x] - D[b.y * W + b.x])]; const Z = B.raum[B.raum.length - 1], fest = [], voll = [[E.x, ey, 3], [Z.x, Z.y, 2]]; m.lights = []; m.deco = [];
    for (let i = 0; i < frei.length; i++) if (!frei[i]) m.o[i] = { k: 'block', wall: 1, dead: 0 };
    const platz = (x, y, e = 1) => { for (let b = -e; b <= e; b++) for (let a = -e; a <= e; a++) if (!frei[(y + b) * W + x + a]) return false; return true; };
    Object.assign(B, { D, tief: D[Z.y * W + Z.x], ziel: Z, m, voll, A, id: f.id,
      // freie Stelle in einem Raum, mit Abstand zu allem anderen
      stelle: (R, ab = 3) => { let best = null; for (let t = 0; t < 60; t++) { const k = Math.min(1, .3 + t / 30), x = Math.round(R.x + (r() * 2 - 1) * R.rx * k), y = Math.round(R.y + (r() * 2 - 1) * R.ry * k); if (x < 2 || y < 3 || x > W - 3 || y > H - 3 || !platz(x, y) || D[y * W + x] < 5) continue; const d = Math.min(ab, ...voll.map(v => Math.hypot(v[0] - x, v[1] - y) - v[2] + 1)); if (!best || d > best[2]) best = [x, y, d]; if (d >= ab) break; } const [x, y] = best || [R.x, R.y]; voll.push([x, y, 1]); return { x: x * 16 + 8, y: y * 16 + 10, tx: x, ty: y }; },
      raeume: n => { const L = B.raum.slice(1, -1), out = []; if (!L.length) L.push(Z); for (let i = 0; i < n; i++) out.push(L[Math.floor((i + .5) * L.length / n) % L.length]); return out; },   // n Raeume, gleichmaessig zwischen Eingang und Ziel
      ding: o => { if (o.fest) fest.push([o.tx, o.ty]); m.f.push({ t: 'vding', r: 22, ...o }); } });
    m.f.push({ t: 'vraus', x: E.x * 16 + 8, y: ey * 16 + 8, r: 20 }, { t: 'vhort', x: Z.x * 16 + 8, y: Z.y * 16 + 10, r: 24 });
    const lv = f.lv == null ? A.lv : f.lv; B.mob = (k, R, o) => { for (let t = 0; t < 40; t++) { const x = Math.round(R.x + (r() * 2 - 1) * R.rx), y = Math.round(R.y + (r() * 2 - 1) * R.ry); if (x > 1 && y > 1 && x < W - 1 && y < H - 1 && frei[y * W + x] && D[y * W + x] > 9) { const I = MOBINFO[k], q = mkMob(k, x * 16 + 8, y * 16 + 8, lv); if (I.man || I.rng || I.boss) q.feind = 1; m.mobs.push(Object.assign(q, o)); return q; } } return null; };
    if (!s.o || A.zahm) { const L = B.raum.slice(1); if (A.viech.length) for (let i = 0; i < A.zahl; i++) B.mob(A.viech[i % A.viech.length], L[i % L.length]); if (A.boss) B.mob(A.boss, Z, { chef: 1 }); }
    const T = A.aufg && AUFG[A.aufg.k]; if (T) T.bau(B, A.aufg, s); m.mobs = m.mobs.filter(q => !SOLID.has(m.g[(q.y >> 4) * W + (q.x >> 4)]));
    for (const R of B.raum) m.lights.push({ x: R.x * 16 + 8, y: R.y * 16, r: 90 + R.rx * 22, c: A.licht || [255, 214, 160], a: .72 });
    // Schmuck: an Waenden stehend oder flach auf dem Boden, nie im Weg
    const wand = [], flach = []; for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { if (!frei[y * W + x] || SOLID.has(m.g[y * W + x])) continue; if (!frei[(y - 1) * W + x] && platz(x, y + 1)) wand.push([x, y]); else if (platz(x, y)) flach.push([x, y]); }
    const hin = (L, k, n, ab) => { for (let t = n * 14; t > 0 && n > 0; t--) { const [x, y] = L[r() * L.length | 0]; if (voll.some(v => Math.hypot(v[0] - x, v[1] - y) < v[2] + ab)) continue; voll.push([x, y, 1]); m.deco.push({ k, a: r() * 4 | 0, x: x * 16 + 8, y: y * 16 + (ab > 1 ? 13 : 12) }); if (ab > 1) fest.push([x, y]); n--; } };
    const je = Math.ceil((A.dicht || 22) / Math.max(1, A.deko.length)); for (const k of A.deko) if (k[0] === '_') { if (flach.length) hin(flach, k.slice(1), je, 1); } else if (wand.length) hin(wand, k, je, 1.6);
    for (const [x, y] of fest) m.o[y * W + x] = { k: 'block', dead: 0 };
    return Object.assign(m, { id: 'verlies', verlies: f.id, vf: f, art: A, name: A.n, lv, tier: 0, res: A.res || 'stein', theme: 0, amb: A.amb.slice(), sx: E.x * 16 + 8, sy: (ey - 1) * 16 + 4, wk: 'verlies' + f.id, B });
  }
  function hinein(f) { P.verlies = f; P.trag = null; const m = gen(f), s = sah(f.id); enter(m, m.sx, m.sy); UI.toast(m.art.n, 'star'); if (!s.o && m.art.t.rein) UI.toast(m.art.t.rein, 'scroll'); }
  function raus() { const f = M.vf; P.trag = null; enter(Gate.mapOf(f.mw || 'erde'), f.x, f.y + 12); }
  function umgekippt() { raus(); P.hp = maxHp(); UI.toast('Du bist umgekippt. Draußen vor dem Eingang kommst du wieder zu dir.', 'home'); }
  const ort = () => M.verlies && M.vf.mw ? [M.vf.mw, Math.round(M.vf.x), Math.round(M.vf.y + 12)] : null;   // zum Speichern: hier wacht man wieder auf

  /* ---------- Aufgaben ----------
     Jede hat bau(B, o, s) beim Entstehen und fertig(s, o, m). Dazu, wenn noetig: tick(dt, m, s, o), ruhig(mob, s, o, m) fuer friedliche Tiere, tot(mob, s, o), boden und oben zum Malen.
     Bilder sind Namen aus WArt.DECO oder [Name, Art]. Geloeste Teile stehen in s.a und gelten im Mehrspieler fuer alle. */
  const S = () => st(M.verlies), bn = b => Array.isArray(b) ? b : [b, 0], zaehl = (s, v) => Object.keys(s.a).filter(k => k[0] === v && s.a[k]).length, puff = (x, y, c, n = 18) => burst(x, y - 10, c, n);
  function geloest(k, x, y, lied = 'gate') { const s = S(), o = M.art.aufg; s.a[k] = 1; snd(lied); puff(x, y, '#ffd45c', 26); if (!AUFG[o.k].fertig(s, o, M)) UI.toast(tr('{A} von {B} geschafft').replace('{A}', zaehl(s, k[0])).replace('{B}', M.soll || 3), 'star'); }
  Object.assign(AUFG, {
    /* tragen: Sachen aufheben und wegbringen. n Anzahl, ding Bild, dl Knopf, hat Satz dabei, ziel [leer, voll], zl Knopf, leer Satz ohne Ding, ein: 1 alles an eine Stelle (Bildart = Anzahl),
       paar: 1 jedes Ding hat seinen Platz (Bildart = Nummer), lockt: Tier, das satt zum Platz geht und dort bleibt, still: Tier, das nichts tut, solange man etwas traegt */
    tragen: {
      bau(B, o) {
        const n = o.n || 3, PL = [1, 2, 0, 4, 5, 3], a = () => sah(B.id).a, RA = B.raeume(n), ZP = (o.ein ? [B.raum[Math.max(1, B.raum.length - 2)]] : B.raeume(n).reverse()).map(R => B.stelle(R, 4)); B.m.soll = n; B.m.zp = ZP;
        for (let i = 0; i < n; i++) { const bild = [bn(o.ding)[0], o.paar ? i : i % 4]; B.ding({ ...B.stelle(RA[i], 3), l: o.dl || 'Nehmen', bild: () => bild, glanz: 1, weg: () => !!a()['z' + i] || !!P.trag && P.trag.i === i, tu(f) { if (P.trag) return UI.toast('Du trägst schon etwas.', 'star'); P.trag = { i, bild }; snd('click'); puff(f.x, f.y, '#fff0cf', 8); if (o.hat) UI.toast(o.hat, 'star'); } }); }
        ZP.forEach((p, j) => { const zahl = () => o.ein ? zaehl(sah(B.id), 'z') : a()['p' + j] ? 1 : 0; B.ding({ ...p, z: 1, r: 26, l: o.zl || 'Ablegen', bild: () => { const v = zahl(), b = bn(o.ziel[v ? 1 : 0]); return [b[0], o.paar ? j : o.ein ? v : b[1]]; }, licht: () => zahl() ? 1 : .35, stumm: () => o.ein ? zahl() >= n : !!zahl(),
          tu(f) { if (!P.trag) return UI.toast(o.leer || 'Hier fehlt noch etwas. Such in den anderen Räumen.', 'scroll'); const i = P.trag.i; if (o.paar && PL[i] % n !== j) { snd('dumpf'); return UI.toast('Das passt hier nicht hin.', 'star'); } P.trag = null; if (!o.ein) S().a['p' + j] = 1; geloest('z' + i, f.x, f.y); } }); });
      },
      fertig: (s, o) => zaehl(s, 'z') >= (o.n || 3),
      ruhig(m, s, o, M_) { if (o.still === m.k && P.trag) return 1; if (o.lockt !== m.k) return 0; const L = M_.mobs.filter(q => q.k === o.lockt), i = L.indexOf(m), n = zaehl(s, 'z'); if (o.ein ? n < Math.ceil((i + 1) * (o.n || 3) / L.length) : i >= n) return 0; const J = o.ein ? [0] : Object.keys(s.a).filter(k => k[0] === 'p').map(k => +k.slice(1)), p = M_.zp[J[i % J.length] || 0]; m.zx = p.x + (i & 1 ? -20 : 20); m.zy = p.y + 8; return 2; },
    },
    /* hebel: jeder Hebel schaltet seine Lampe und die naechste. n Hebel (3), bild [aus, an] */
    hebel: {
      bau(B, o) { const n = o.n || 3, z = 1 + (B.r() * ((1 << n) - 2) | 0), h = () => { const v = sah(B.id).a.h; return v == null ? B.m.h0 : v; }; let h0 = 0; for (let i = 0; i < n; i++) if (z >> i & 1) h0 ^= 1 << i ^ 1 << (i + 1) % n; B.m.h0 = (1 << n) - 1 ^ h0;
        B.raeume(n).forEach((R, i) => B.ding({ ...B.stelle(R, 3), fest: 1, r: 26, z: 1, l: o.l || 'Umlegen', bild: () => bn(o.bild[h() >> i & 1]), licht: () => h() >> i & 1, tu(f) { S().a.h = h() ^ 1 << i ^ 1 << (i + 1) % n; snd('klack'); puff(f.x, f.y - 14, '#ffd45c', 12); let k = 0; for (let j = 0; j < n; j++) k += h() >> j & 1; if (k < n) UI.toast(tr('{A} von {B} leuchten').replace('{A}', k).replace('{B}', n), 'star'); } })); },
      fertig: (s, o, m) => (s.a.h == null ? m.h0 : s.a.h) === (1 << (o.n || 3)) - 1,
    },
    /* eilig: n Raeder kurz nacheinander drehen, die Zeit reicht fuer den Weg. bild [zu, auf] */
    eilig: {
      bau(B, o) { const n = o.n || 3, m = B.m, L = B.raeume(n).map(R => B.stelle(R, 3)), an = i => sah(B.id).f || m.an.has(i); let w = 0; m.soll = n; L.forEach((p, i) => { if (i) w += messe(B.frei, L[i - 1].tx, L[i - 1].ty)[p.ty * W + p.tx]; }); m.eil = Math.max(20, Math.round(w / 4.6 * 1.7 + 8)); m.an = new Set();
        L.forEach((p, i) => B.ding({ ...p, fest: 1, r: 26, z: 1, l: o.l || 'Drehen', bild: () => bn(o.bild[an(i) ? 1 : 0]), licht: () => an(i) ? 1 : .3, stumm: () => !!an(i), tu(f) { if (!m.an.size) { m.zeit = m.eil; UI.toast(tr('Schnell! In {N} Sekunden ist alles wieder zu.').replace('{N}', m.eil), 'star'); } m.an.add(i); snd('klack'); puff(f.x, f.y, '#cfe8ea', 24); if (m.an.size === n) S().a.e = 1; } })); },
      fertig: s => !!s.a.e, tick(dt, m, s) { if (!m.an.size || s.a.e) return; const v = Math.ceil(m.zeit); m.zeit -= dt; if (Math.ceil(m.zeit) !== v) { if (v <= 6) snd('klack'); float(P.x, P.y - 26, String(Math.max(0, v - 1)), null, v < 7 ? '#ff7d6b' : '#ffd45c'); } if (m.zeit <= 0) { m.an.clear(); snd('dumpf'); UI.toast('Zu langsam, alles ist wieder zu. Merk dir den Weg und versuch es noch einmal.', 'star'); } },
    },
    /* wasser: Wasser versperrt den Weg, jeder Stoepsel laesst den naechsten Teil ablaufen. n Teile, bild [zu, offen], nass und trocken Bodenkacheln */
    wasser: {
      bau(B, o, s) {
        const n = o.n || 2, { D, frei, m, r } = B; m.soll = n; m.zone = []; m.leer_ = {}; let von = 5;
        for (let k = 0; k < n; k++) {
          const c = Math.round(B.tief * (k + 1) / (n + 1)) + 2, L = [], N = [], G_ = [], a = () => sah(B.id).a['w' + k]; for (let i = 0; i < D.length; i++) if (D[i] >= c - 2 && D[i] <= c + 3) L.push(i); else if (D[i] >= von && D[i] < c - 4) { N.push(i); if ([1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1].every(d => frei[i + d] && D[i + d] < c - 2 && D[i + d] >= von - 1)) G_.push(i); }
          const X = G_.length ? G_ : N, i = X.length ? X[r() * X.length | 0] : B.raum[0].y * W + B.raum[0].x, x = i % W, y = i / W | 0; m.zone.push(L); B.voll.push([x, y, 2]); von = c + 5; if (s.a['w' + k]) m.leer_[k] = 1; for (const j of L) { m.g[j] = s.a['w' + k] ? o.trocken || 2 : o.nass || 39; B.voll.push([j % W, j / W | 0, 1]); }
          B.ding({ x: x * 16 + 8, y: y * 16 + 10, tx: x, ty: y, z: 1, r: 26, l: o.l || 'Ziehen', bild: () => bn(o.bild[a() ? 1 : 0]), licht: () => a() ? .2 : .6, stumm: () => !!a(), tu(f) { geloest('w' + k, f.x, f.y, 'platsch'); } });
        }
      },
      fertig: (s, o) => zaehl(s, 'w') >= (o.n || 2), tick(dt, m, s, o) { m.zone.forEach((L, k) => { if (!s.a['w' + k] || m.leer_[k]) return; m.leer_[k] = 1; for (const j of L) m.g[j] = o.trocken || 2; m.chunks.clear(); for (let i = 0; i < 24; i++) { const j = L[Math.random() * L.length | 0]; puff(j % W * 16 + 8, (j / W | 0) * 16 + 14, '#8fd0d8', 3); } }); },
    },
    /* schleich: am Ziel schlaeft jemand (boss). Wer dreimal auf Knackendes tritt, weckt ihn. n Aeste, bild flaches Bild, wach Satz */
    schleich: {
      bau(B, o) { const { D, m, r } = B, L = []; for (let i = 0; i < D.length; i++) if (D[i] > B.tief - 15 && D[i] < B.tief - 1 && !B.voll.some(v => Math.hypot(v[0] - i % W, v[1] - (i / W | 0)) < 1.5)) L.push(i); m.zweig = []; for (let t = 0; t < 400 && m.zweig.length < (o.n || 20) && L.length; t++) { const i = L[r() * L.length | 0], x = i % W * 16 + 8, y = (i / W | 0) * 16 + 10; if (m.zweig.every(q => Math.hypot(q.x - x, q.y - y) > 22)) m.zweig.push({ x, y, a: t % 4 }); } m.laerm = 0; },
      fertig: () => true, ruhig: (m, s) => m.chef && !(s.a.w > G.time) ? 1 : 0,
      tick(dt, m, s, o) { m.laerm = Math.max(0, m.laerm - dt * .06); if (s.a.w > 0 && s.a.w <= G.time) { s.a.w = 0; for (const q of m.mobs) q.angry = 0; } if (s.o || s.a.w > G.time) return; const c = m.mobs.find(q => q.chef); if (!c) return; if (c.angry) { s.a.w = G.time + 14; return; }
        for (const q of m.zweig) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < 7 && !q.t) { q.t = 1; m.laerm++; snd('rasch'); puff(q.x, q.y + 8, '#c9a06a', 6); if (m.laerm > 2.4) { s.a.w = G.time + 14; m.laerm = 0; c.angry = 1; snd('knurr', 60); UI.toast(o.wach, 'star'); } else float(q.x, q.y - 14, tr('Knack!'), null, '#ffd45c'); } else if (d > 14) q.t = 0; } },
      boden(cx, m, see, o) { for (const q of m.zweig) if (see(q.x * 2 - 20, q.y * 2 - 20, 40, 40)) { const im = WArt.deco(bn(o.bild)[0], q.a); cx.drawImage(im, q.x * 2 - (im.width >> 1) | 0, q.y * 2 - (im.height >> 1) | 0); } }, oben(cx, m, s) { if (!s.o && m.laerm > .1 && !(s.a.w > G.time)) balken(cx, m.laerm / 2.4, m.laerm > 1.6 ? '#ff7d4a' : '#ffd45c'); },
    },
    /* schluessel: wer am Ziel wartet (boss), hat den Schluessel. Damit n Schloesser oeffnen. bild [zu, auf], zu und hat Saetze, dank Saetze der Befreiten */
    schluessel: {
      bau(B, o, s) { const n = o.n || 3; B.m.soll = n; if (s.a.s) B.m.mobs = B.m.mobs.filter(q => !q.chef); B.raeume(n).forEach((R, i) => { const a = () => sah(B.id).a['k' + i]; B.ding({ ...B.stelle(R, 3), fest: 1, r: 28, z: 1, l: o.l || 'Öffnen', bild: () => [bn(o.bild[a() ? 1 : 0])[0], i], licht: () => a() ? 0 : .5, stumm: () => !!a(), tu(f) { if (!S().a.s) { snd('dumpf'); return UI.toast(o.zu, 'scroll'); } geloest('k' + i, f.x, f.y, 'klack'); if (o.dank) UI.toast(o.dank[i % o.dank.length], 'leute'); } }); }); },
      fertig: (s, o) => zaehl(s, 'k') >= (o.n || 3), tot(m, s, o) { if (m.chef && !s.a.s) { s.a.s = 1; snd('sieg'); puff(m.x, m.y, '#ffd45c', 40); UI.toast(o.hat, 'star'); } },
    },
    /* spiel: an jeder Stelle ein kleines Raetsel aus Spiel.ARTEN. spiele: [[Kennung, Werte, Titel], …], bild [aus, an], hell: Licht je geloester Stelle */
    spiel: {
      bau(B, o) { const n = o.spiele.length; B.m.soll = n; B.raeume(n).forEach((R, i) => { const [k, w, titel] = o.spiele[i], a = () => sah(B.id).a['s' + i]; B.ding({ ...B.stelle(R, 3), fest: 1, r: 26, z: 1, l: o.l || 'Reparieren', bild: () => bn(o.bild[a() ? 1 : 0]), licht: () => a() ? 1 : .3, stumm: () => !!a(), tu(f) { const m = M; stop(); Spiel.los({ titel, phasen: [{ k, ...w }], fertig: () => { if (M === m) geloest('s' + i, f.x, f.y, 'lamp'); } }); } }); }); },
      fertig: (s, o) => zaehl(s, 's') >= o.spiele.length, tick(dt, m, s, o) { const v = zaehl(s, 's') * (o.hell || 24); m.amb = m.art.amb.map(q => Math.min(210, q + v)); },
    },
    /* suchen: n verschuettete Teile. Es piept schneller, je naeher man kommt, erst dicht davor sieht man sie. bild (Bildart = Nummer) */
    suchen: {
      bau(B, o) { const n = o.n || 4; B.m.soll = n; B.m.such = []; B.raeume(n).forEach((R, i) => { const p = B.stelle(R, 4); B.m.such.push(p); B.ding({ ...p, glanz: 1, l: o.l || 'Ausgraben', bild: () => [bn(o.bild)[0], i], weg: () => !!sah(B.id).a['t' + i] || Math.hypot(p.x - P.x, p.y - P.y) > 40, tu(f) { geloest('t' + i, f.x, f.y, 'muenze'); } }); }); },
      fertig: (s, o) => zaehl(s, 't') >= (o.n || 4), tick(dt, m, s) { let d = 1e9; m.such.forEach((p, i) => { if (!s.a['t' + i]) d = Math.min(d, Math.hypot(p.x - P.x, p.y - P.y)); }); m.piepR = (m.piepR == null ? 1 : m.piepR) + dt; if (d > 260) return; if ((m.piep = (m.piep || 0) - dt * Math.max(.35, 3.2 - d / 80)) <= 0) { m.piep = 1; m.piepR = 0; snd('klack'); } },
      oben(cx, m, s) { if (s.f || !(m.piepR < .5)) return; const R = 14 + m.piepR * 70; cx.globalAlpha = (1 - m.piepR * 2) * .8; cx.fillStyle = '#9fe8dc'; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; cx.fillRect(P.x * 2 + Math.cos(a) * R - 1 | 0, P.y * 2 - 20 + Math.sin(a) * R * .8 | 0, 3, 3); } cx.globalAlpha = 1; },
    },
    /* luft: der Vorrat (sek Sekunden) haelt nur kurz, am Eingang und an laufenden Geraeten fuellt er sich. n Geraete, bild [aus, an], knapp Satz */
    luft: {
      bau(B, o) { const n = o.n || 3, m = B.m; m.soll = n; m.luft = 1; m.quell = [{ x: B.raum[0].x * 16 + 8, y: B.raum[0].y * 16 }]; B.raeume(n).forEach((R, i) => { const p = B.stelle(R, 3), a = () => sah(B.id).a['g' + i]; m.quell.push({ ...p, i }); B.ding({ ...p, fest: 1, r: 26, z: 1, l: o.l || 'Anwerfen', bild: () => bn(o.bild[a() ? 1 : 0]), licht: () => a() ? 1 : .25, stumm: () => !!a(), tu(f) { geloest('g' + i, f.x, f.y, 'anlauf2'); } }); }); },
      fertig: (s, o) => zaehl(s, 'g') >= (o.n || 3), tick(dt, m, s, o) { const gut = s.f || m.quell.some(q => (q.i == null || s.a['g' + q.i]) && Math.hypot(q.x - P.x, q.y - P.y) < 70), v = m.luft; m.luft = Math.max(0, Math.min(1, m.luft + (gut ? dt * .5 : -dt / (o.sek || 50)))); if (v > .25 && m.luft <= .25) { snd('alarm'); UI.toast(o.knapp || 'Die Luft wird knapp! Schnell zurück zur Schleuse.', 'star'); } if (m.luft <= 0) { m.luft = 1; stop(); P.x = m.sx; P.y = m.sy; P.trag = null; View.fade(); UI.toast('Gerade noch! Dein Anzug hat dich zur Schleuse zurückgezogen.', 'star'); } },
      oben(cx, m, s) { if (!s.f && m.luft < .995) balken(cx, m.luft, m.luft < .3 ? '#ff7d4a' : '#9fe8dc'); },
    },
    /* flut: jeder zweite Abschnitt laeuft im Takt voll. Wer dann dort steht, wird zurueckgespuelt. Unterwegs n Sachen bergen. bild [voll, leer], nass und trocken Bodenkacheln */
    flut: {
      T: 17, hoch: 6, bau(B, o) { const n = o.n || 3, { D, m } = B; m.soll = n; m.tief = new Uint8Array(D.length); for (let i = 0; i < D.length; i++) { m.tief[i] = D[i] > 8 && (D[i] / 8 | 0) % 2 && B.tief - D[i] > 3 ? 1 : 0; if (D[i] >= 0) m.g[i] = m.tief[i] ? o.nass || 2 : o.trocken || 29; } B.raeume(n).forEach((R, i) => { const a = () => sah(B.id).a['b' + i]; B.ding({ ...B.stelle(R, 3), glanz: 1, z: 1, r: 24, l: o.l || 'Bergen', bild: () => bn(o.bild[a() ? 1 : 0]), stumm: () => !!a(), tu(f) { geloest('b' + i, f.x, f.y, 'muenze'); } }); }); m.gut = { x: 0, y: 0 }; },
      stand() { const t = G.time % this.T, h = this.hoch; return t < 1.2 ? t / 1.2 : t < h ? 1 : t < h + 1.2 ? (h + 1.2 - t) / 1.2 : t > this.T - 2 ? .12 * (t - this.T + 2) / 2 : 0; }, fertig: (s, o) => zaehl(s, 'b') >= (o.n || 3),
      tick(dt, m) { const i = (P.y >> 4) * W + (P.x >> 4), v = this.stand(); if (!m.tief[i]) { m.gut.x = P.x; m.gut.y = P.y; } else if (v > .55 && !D.god) { puff(P.x, P.y, '#bfe8e4', 30); if (m.gut.x) { stop(); P.x = m.gut.x; P.y = m.gut.y; } float(P.x, P.y - 20, tr('Platsch!'), null, '#9fe8dc'); } if (v > 0 && !(m.vor > 0)) snd('platsch'); m.vor = v; },
      boden(cx, m, see, o, tm) { const v = this.stand(); if (v <= 0) return; const x0 = Math.max(0, (P.x >> 4) - 20), x1 = Math.min(W - 1, (P.x >> 4) + 20), y0 = Math.max(0, (P.y >> 4) - 16), y1 = Math.min(H - 1, (P.y >> 4) + 16); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m.tief[y * W + x] && see(x * 32, y * 32, 32, 32)) { cx.globalAlpha = Math.min(.82, v * .85); cx.fillStyle = hash(x, y, 8) < .5 ? '#1f6468' : '#1c5a5e'; cx.fillRect(x * 32, y * 32, 32, 32); cx.globalAlpha = Math.min(1, v); cx.fillStyle = '#9fd8cc'; const a = hash(x, y, 3) * 16 + Math.sin(tm * 2 + x) * 4 | 0; cx.fillRect(x * 32 + 3 + a, y * 32 + 6 + (hash(x, y, 4) * 20 | 0), 8, 2); } cx.globalAlpha = 1; },
    },
    /* waechter: Lichtkegel wandern zwischen den Raeumen. Wer hineinlaeuft, ruft Verstaerkung (viech[0]). n Schalter loeschen je ein Licht. bild [an, aus], alarm Satz */
    waechter: {
      bau(B, o) { const n = o.n || 3, { m } = B; m.soll = n; m.ruhe = 0; m.licht = B.raeume(n).map((R, i) => { const a = () => sah(B.id).a['l' + i]; B.ding({ ...B.stelle(R, 3), fest: 1, r: 26, z: 1, l: o.l || 'Abschalten', bild: () => bn(o.bild[a() ? 1 : 0]), licht: () => a() ? .2 : .8, stumm: () => !!a(), tu(f) { geloest('l' + i, f.x, f.y, 'lamp'); } }); const E = messe(B.frei, R.x, R.y), j = B.raum.indexOf(R), Z = B.raum[j + 1] || B.raum[1], weg = []; let q = Z.y * W + Z.x; for (;;) { weg.push(q); const v = [W, -W, 1, -1].find(d => E[q + d] === E[q] - 1); if (!v || !E[q]) break; q += v; } return weg; }); },
      wo(m, i) { const L = m.licht[i], n = Math.max(1, L.length - 1), q = Math.abs((G.time * 1.9 + i * 9) % (n * 2) - n), a = Math.min(L.length - 1, Math.floor(q)), b = Math.min(L.length - 1, a + 1), f = q - a, X = j => j % W * 16 + 8, Y = j => (j / W | 0) * 16 + 10; return [X(L[a]) * (1 - f) + X(L[b]) * f, Y(L[a]) * (1 - f) + Y(L[b]) * f]; },
      fertig: (s, o) => zaehl(s, 'l') >= (o.n || 3), tick(dt, m, s, o) { if ((m.ruhe -= dt) > 0 || s.f) return; for (let i = 0; i < m.licht.length; i++) { if (s.a['l' + i]) continue; const [x, y] = this.wo(m, i); if (Math.hypot(x - P.x, (y - P.y) * 1.25) > 25) continue; m.ruhe = 6; snd('sirene'); UI.toast(o.alarm, 'star'); if (Netz.wirt() && m.mobs.length < 14) for (const a of [0, 2.1]) { let X = x + Math.cos(a + G.time) * 44, Y = y + Math.sin(a + G.time) * 44; if (solid(X >> 4, Y >> 4)) { X = x; Y = y; } const q = mkMob(m.art.viech[0], X, Y, m.lv), I = MOBINFO[q.k]; q.angry = 1; if (I.man || I.rng) q.feind = 1; m.mobs.push(q); puff(X, Y, '#ff7d4a', 16); } break; } },
      boden(cx, m, see, o, tm, light, s) { m.licht.forEach((L, i) => { if (s.a['l' + i] || s.f) return; const [x, y] = this.wo(m, i), X = x * 2, Y = y * 2; if (!see(X - 60, Y - 60, 120, 120)) return; const an = m.ruhe > 0; cx.fillStyle = an ? '#ff6a4a' : '#ffe6a0'; for (const [R, a] of [[50, .16], [42, .2], [30, .2]]) { cx.globalAlpha = a; for (let b = -R * .8; b < R * .8; b += 2) { const w = Math.sqrt(1 - (b / (R * .8)) ** 2) * R | 0; cx.fillRect(X - w | 0, Y + b | 0, w * 2, 2); } } cx.globalAlpha = 1; light(X, Y, 120, an ? [255, 120, 90] : [255, 226, 160], .9); }); },
    },
  });
  function balken(cx, v, c) { const x = P.x * 2 - 22 | 0, y = P.y * 2 - 50 | 0; cx.fillStyle = '#1c0d0a'; cx.fillRect(x, y, 44, 7); cx.fillStyle = '#4a2a20'; cx.fillRect(x + 2, y + 2, 40, 3); cx.fillStyle = c; cx.fillRect(x + 2, y + 2, Math.round(40 * Math.max(0, Math.min(1, v))), 3); }

  /* ---------- Benutzen ---------- */
  const WAS = { verlies: 'Hinein', vraus: 'Hinaus', vhort: 'Öffnen', vding: 'Nehmen' }, label = f => f.t === 'vding' ? f.l : WAS[f.t], fertig = () => { const o = M.art.aufg, s = sah(M.verlies); return !o || !!s.f || AUFG[o.k].fertig(s, o, M); };
  const versteckt = f => f.t === 'verlies' ? !offen(f) : f.t === 'vding' ? !!(f.weg && f.weg() || f.stumm && f.stumm()) : f.t === 'vhort' ? !!sah(M.verlies).o : false;
  function use(f) {
    if (!WAS[f.t]) return false; if (f.t === 'verlies') { snd('door'); hinein(f); } else if (f.t === 'vraus') { snd('door'); raus(); } else if (f.t === 'vding') f.tu(f);
    else if (!fertig()) { snd('dumpf'); UI.toast(M.art.t.noch || 'Noch geht das nicht auf.', 'scroll'); } else hort(f); return true;
  }
  function hort(f) {
    const A = M.art, s = S(), neu = !hat(A.k), id = strHash(M.verlies); if (s.o) return; s.o = 1; const a = alter(), L = { wissen: amount('wissen', neu ? 7 : 4, a) }; for (const r of Object.keys(MATS[a]).filter(r => G.seen[r]).sort((p, q) => hash(strHash(p), id) - hash(strHash(q), id)).slice(0, 3)) L[r] = amount(r, neu ? 4 : 3, a);
    if (A.lohn) Object.assign(L, A.lohn(M.vf, neu, a)); for (const r in L) gain(r, L[r], true); if (neu && A.klein) { recalc(); P.hp = maxHp(); } G.st.verlies = (G.st.verlies || 0) + 1; snd('truheauf', 1); burst(f.x, f.y - 16, '#ffd45c', 50); if (A.t.ja) UI.toast(A.t.ja, 'star');
    Fund.zeige({ truhe: L, kopf: 'Truhe geöffnet', n: Object.keys(L).map(r => tr(RES[r].n)).join(', ') }); if (neu && A.klein) Fund.zeige({ bild: 'v:' + A.k, kopf: 'Ein Andenken', n: A.klein.n, d: tr(A.klein.i) + ' ' + wirkung(A.klein.eff), lied: 'neu' }); save();
  }
  const EFF = { p: '{N} % Produktion', g: '{N} % Ertrag beim Abbau', s: '{N} % Lauftempo', h: '{N} Leben', w: '{N} % Wissen', c: '{N} % günstiger bauen', n: '{N} % Nahrung', a: '{N} % Schaden', l: '{N} % Licht in der Tiefe' };
  const wirkung = e => Object.keys(e || {}).map(k => tr(EFF[k]).replace('{N}', '+' + (k === 'h' ? e[k] : Math.round(e[k] * 1000) / 10))).join(', ');
  const hat = k => { for (const id in G.vl || {}) if (G.vl[id].o && id.startsWith(k + '-')) return true; return false; }, eff = k => { let s = 0; for (const a in ART) { const e = ART[a].klein && ART[a].klein.eff; if (e && e[k] && hat(a)) s += e[k]; } return s; };
  // Ein Bewohner ist besiegt. true: Beute ist vergeben
  function tot(m, drop) { const o = M.art.aufg; if (o && AUFG[o.k].tot) AUFG[o.k].tot(m, S(), o); if (!m.feind) return false; drop('wissen', amount('wissen', m.chef ? 1.5 : .3, alter())); if (m.chef) drop(M.res, amount(M.res, 1, alter()), 1); return true; }
  // Friedliche Tiere: schlafen, oder gehen zu ihrem Futter
  function zahm(m, dt) { m.vx = m.vy = 0; if (m.zahm !== 2) return; const d = Math.hypot(m.zx - m.x, m.zy - m.y); if (d < 3) return; const [X, Y] = d > 24 && schritt(m) || [m.zx, m.zy], e = Math.hypot(X - m.x, Y - m.y) || 1; m.vx = (X - m.x) / e * 30; m.vy = (Y - m.y) / e * 30; m.x += m.vx * dt; m.y += m.vy * dt; m.flip = m.vx < 0; }
  function schritt(m) { const k = (m.zx >> 4) + '.' + (m.zy >> 4), L = M.spur || (M.spur = {}), E = L[k] || (L[k] = messe(M.o.map((o, i) => o && o.k === 'block' || SOLID.has(M.g[i]) ? 0 : 1), m.zx >> 4, m.zy >> 4)), j = (m.y >> 4) * W + (m.x >> 4), d = [1, -1, W, -W].find(d => E[j + d] >= 0 && E[j + d] < E[j]); return d ? [(j + d) % W * 16 + 8, ((j + d) / W | 0) * 16 + 8] : null; }

  /* ---------- Takt ---------- */
  let zeit = 0, zeitG = null, sagT = 0; const sag = [];
  function tick(dt) {
    if (zeitG !== G) { zeitG = G; zeit = alter(); sag.length = 0; } if (alter() > zeit) { const L = arten('erde').filter(A => A.ab > zeit && A.ab <= alter() && A.t.hin && A.kern); if (L.length) sag.push(L[L.length - 1].t.hin); zeit = alter(); sagT = 6; }
    if (sag.length && !scene && !UI.modal() && (sagT -= dt) < 0) { UI.toast(sag.shift(), 'star'); sagT = 5; }
    if (!M.verlies) return; const A = M.art, o = A.aufg, T = o && AUFG[o.k], s = T ? S() : sah(M.verlies); if (T && T.tick && (Netz.an || !scene && !UI.modal())) T.tick(dt, M, s, o);
    if (T && !s.f && o.k !== 'schleich' && T.fertig(s, o, M)) { s.f = 1; snd('gate'); const h = M.f.find(f => f.t === 'vhort'); burst(h.x, h.y - 10, '#ffd45c', 40); if (!s.o) UI.toast(A.t.auf || 'Geschafft! Jetzt ist der Weg zum Schatz frei.', 'star'); }
    for (const m of M.mobs) if (!m.feind) m.zahm = A.zahm && (s.f || s.o) && !(T && T.ruhig && o.lockt === m.k) ? 1 : T && T.ruhig ? T.ruhig(m, s, o, M) : 0;
  }

  /* ---------- Malen ---------- */
  function male(cx, f, tm, light, FEUER) {
    if (!WAS[f.t]) return false; const bild = (k, a, dy = 0) => { const im = WArt.deco(k, a), x = f.x * 2 - (im.width >> 1) | 0, y = f.y * 2 - im.height + dy | 0; cx.drawImage(im, x, y); for (const l of im.lit || []) light(x + l[0], y + l[1], l[2], l[3], l[4], .1); };
    if (f.t === 'verlies') { if (offen(f)) bild(ART[f.k].ein, 0, -8); else bild('huegel', (f.x >> 4) % 3, -8); }
    else if (f.t === 'vraus') { bild('ausgang', 0, 10); light(f.x * 2, f.y * 2, 130, FEUER, .8); }
    else if (f.t === 'vhort') { const o = sah(M.verlies).o, z = !o && fertig(); bild(M.art.hort, o ? 1 : 0, 6); if (!o) light(f.x * 2, f.y * 2 - 16, z ? 110 : 60, FEUER, z ? 1 : .5, .15); }
    else { if (f.weg && f.weg()) return true; const [k, a] = f.bild(), v = f.licht ? f.licht() : 0; bild(k, a, 6); if (v) light(f.x * 2, f.y * 2 - 20, 90 * v + 20, FEUER, v * .9, .08); if (f.glanz && !(f.stumm && f.stumm())) { const t = (tm * .8 + f.x * .01) % 1; if (t < .4) { cx.globalAlpha = 1 - t * 2.5; cx.fillStyle = '#fff3c0'; const x = f.x * 2 + 5 | 0, y = f.y * 2 - 18 | 0; cx.fillRect(x - 3, y, 7, 1); cx.fillRect(x, y - 3, 1, 7); cx.globalAlpha = 1; } light(f.x * 2, f.y * 2 - 8, 50, FEUER, .6); } } return true;
  }
  const mitT = (n, ...a) => { const T = M.art.aufg && AUFG[M.art.aufg.k]; if (T && T[n]) T[n](...a); };
  const boden = (cx, see, light, tm) => { if (M.verlies) mitT('boden', cx, M, see, M.art.aufg, tm, light, sah(M.verlies)); };
  function oben(cx, tm) {
    if (!M.verlies) return; mitT('oben', cx, M, sah(M.verlies)); if (P.trag) { const im = WArt.deco(...P.trag.bild); cx.drawImage(im, P.x * 2 - (im.width >> 1) | 0, P.y * 2 - 34 - im.height + (P.moving ? Math.sin(tm * 14) * 1.5 : 0) | 0); }
    for (const m of M.mobs) if (m.zahm === 1 && !P.trag) for (let i = 0; i < 2; i++) { const t = (tm * .5 + i * .5 + m.x * .01) % 1, x = m.x * 2 + 14 + t * 12 | 0, y = m.y * 2 - 34 - t * 24 | 0, s = i ? 5 : 7; cx.globalAlpha = Math.min(1, (1 - t) * 2) * .9; cx.fillStyle = '#fff0d0'; cx.fillRect(x, y, s, 1); cx.fillRect(x, y + s - 1, s, 1); for (let q = 1; q < s - 1; q++) cx.fillRect(x + s - 1 - q, y + q, 1, 1); cx.globalAlpha = 1; }
  }
  // Truhe fuer alle Arten: 0 zu, 1 leer
  WArt.DECO.vtruhe = a => { const b = new Buf(52, 50), S_ = [5, 24, 43]; if (a) { b.tex(6, 6, 40, 18, Q.dwood, (x, y) => .42 - y * .01 - (y % 6 === 0 ? .14 : 0)); for (const x of S_) b.tex(x, 6, 4, 18, Q.metal, () => .5); b.tex(8, 22, 36, 6, Q.dark, () => .25); } else { for (let q = 0; q < 13; q++) { const k = q < 4 ? 4 - q : 0; b.tex(5 + k, 12 + q, 42 - k * 2, 1, Q.wood, x => .95 - q * .035 - Math.abs(x - 21) * .008); } for (const x of S_) b.tex(x, 13, 4, 12, Q.metal, (k, y) => .95 - y * .03); }
    b.tex(5, 25, 42, 19, Q.wood, (x, y) => .74 - y * .014 - (y % 7 === 0 ? .2 : 0) + (noise(x * .3, y * .2) - .5) * .2); for (const x of S_) b.tex(x, 25, 4, 19, Q.metal, (k, y) => .85 - y * .02); if (!a) b.tex(21, 22, 10, 9, Q.gold, (x, y) => .95 - y * .05).rect(25, 25, 2, 4, Q.dark[0]); return b.outline(.4).shadow(26, 44, 22, 3); };
  /* Waende: WAND.name = { r Farben, f(x, y, v) Helligkeit der Vorderseite, o Farben oben, h Hoehe vorn, plus(b, v, y0) fuer Einzelheiten } */
  const korn = (x, y, a = .2) => noise(x * a, y * a) - .5;
  Object.assign(WAND, {
    erde: { r: Q.soil, f: (x, y, v) => .62 - y * .012 + korn(x + v * 40, y, .16) * .6, h: 19, plus: (b, v, y) => { for (let i = 0; i < 3; i++) { const x = 3 + hash(i, v, 4) * 25 | 0, l = 5 + hash(i, v, 5) * 9 | 0; b.line(x, y + 1, x + (hash(i, v, 6) - .5) * 5, y + l, Q.dirt[4]); } b.ball(6 + v * 6, y + 13, 3, 2, Q.stone); } },
    fels: { r: Q.rock, f: (x, y, v) => .64 - y * .014 + korn(x + v * 40, y, .13) * .75 - (Math.abs((x + y * .6 + v * 9) % 17 - 8) < 1 ? .16 : 0), h: 21 },
    tropf: { r: Q.slate, f: (x, y, v) => .66 - y * .013 + korn(x + v * 40, y * .4, .22) * .5, h: 22, plus: (b, v, y) => { for (let i = 0; i < 4; i++) { const x = 2 + i * 8 + hash(i, v, 2) * 4 | 0, l = 6 + hash(i, v, 3) * 11 | 0; for (let q = 0; q < l; q++) { const w = 2.6 * (1 - q / l); b.rect(x - w, y + q, w * 2 + 1, 1, Q.slate[4]).rect(x - w, y + q, 1, 1, Q.slate[5]); } } } },
    holz: { r: Q.wood, f: (x, y, v) => .74 - y * .012 - (x % 8 === 0 ? .32 : x % 8 === 1 ? -.08 : 0) + korn(x + v * 9, y * .3, .3) * .3, h: 21, plus: (b, v, y) => { b.rect(0, y + 5, 32, 2, Q.wood[1]).rect(0, y + 5, 32, 1, Q.wood[4]); if (v & 1) for (const x of [4, 20]) b.rect(x, y + 9, 2, 2, Q.dark[1]); } },
    stollen: { r: Q.stone, f: (x, y, v) => .58 - y * .014 + korn(x + v * 40, y, .16) * .7, h: 21, plus: (b, v, y) => { if (v < 2) b.tex(v ? 24 : 2, y - 2, 6, 23, Q.wood, (x, q) => .85 - x * .09 + korn(x, q * .4, .4) * .3); b.tex(0, y - 2, 32, 5, Q.wood, (x, q) => .9 - q * .12); } },
    quader: { r: Q.stone, f: (x, y, v) => { const z = y / 7 | 0, o = (x + (z & 1) * 8) % 16; return .74 - y * .009 - (y % 7 === 0 || o === 0 ? .26 : 0) + korn(x + v * 13, y, .2) * .3; }, h: 21, plus: (b, v, y) => { if (v === 3) for (let i = 0; i < 6; i++) b.ball(hash(i, 3) * 32, y + 12 + hash(i, 4) * 8, 4, 2, Q.leafD, { rough: .5, seed: i }); } },
    ziegel: { r: Q.brick, f: (x, y, v) => { const z = y / 5 | 0, o = (x + (z & 1) * 5) % 10; return .74 - y * .009 - (y % 5 === 0 || o === 0 ? .3 : 0) + (hash((x + (z & 1) * 5) / 10 | 0, z, v) - .5) * .2; }, h: 21 },
    beton: { r: Q.slate, f: (x, y, v) => .72 - y * .008 - (y === 10 || x === 0 ? .2 : 0) + korn(x + v * 20, y, .12) * .22, h: 22, plus: (b, v, y) => { for (const x of [7, 23]) b.rect(x, y + 4, 2, 2, Q.slate[1]).rect(x, y + 14, 2, 2, Q.slate[1]); if (v === 2) b.line(12, y, 17, y + 12, Q.slate[1]).line(17, y + 12, 15, y + 19, Q.slate[1]); } },
    stahl: { r: Q.metal, f: (x, y, v) => .72 - y * .01 - (x % 16 === 0 || y === 12 ? .26 : x % 16 === 1 ? -.12 : 0) + korn(x + v * 20, y, .1) * .12, h: 22, plus: (b, v, y) => { for (const x of [3, 13, 19, 29]) b.set(x, y + 3, Q.metal[5]).set(x, y + 19, Q.metal[1]); if (v === 1) b.rect(5, y + 7, 22, 2, Q.teal[4]); if (v === 3) for (let x = 0; x < 32; x += 8) for (let q = 0; q < 4; q++) b.rect(x + q, y + 15 + q, 4, 1, Q.gold[3]); } },
    huelle: { r: Q.white, f: (x, y, v) => .8 - y * .012 - (x % 16 === 0 || y === 8 ? .24 : 0) + korn(x + v * 20, y, .1) * .14, o: Q.metal, h: 21, plus: (b, v, y) => { if (v === 1) b.ball(16, y + 13, 5, 5, Q.dark).ball(16, y + 13, 3, 3, Q.blue); if (v === 2) for (let i = 0; i < 5; i++) b.rect(6 + i * 4, y + 12, 2, 6, Q.dark[2]); b.rect(0, y + 2, 32, 1, Q.fallO[3]); } },
  });
  function mauer(v, offen, oben) { const k = M.art.wand, id = k + v + offen + oben; let im = bilder.get(id); if (im) return im; const w = WAND[k], b = new Buf(32, 32), h = offen ? w.h : 0; b.tex(0, 0, 32, 32 - h, w.o || w.r, (x, y) => .2 + korn(x + v * 40, y, .15) * .24 + (oben && y < 3 ? .26 : 0), .4); if (h) { b.tex(0, 32 - h, 32, h, w.r, (x, y) => y < 2 ? .95 : w.f(x, y, v), .4); if (w.plus) w.plus(b, v, 32 - h); b.rect(0, 31, 32, 1, INK); } bilder.set(id, im = b.canvas()); return im; }
  // Zeichen fuer die Landkarte und Bild des Andenkens
  const icon = k => { let c = bilder.get('i' + k); if (!c) { const A = ART[k], b = new Buf(26, 22); if (A.zeichen) A.zeichen(b); else b.ball(13, 13, 11, 8, Q.rock, { rough: .2 }).ball(13, 16, 5, 6, Q.dark); bilder.set('i' + k, c = b.outline(.35).canvas()); } return c; }, kleinBild = k => WArt.deco(ART[k].klein.bild || ART[k].hort, 0);
  const orte = (f, L) => { if (!offen(f)) return; const A = ART[f.k]; L.push({ k: 'vl_' + f.k, id: f.id, x: f.x, y: f.y, n: A.n, d: sah(f.id).o ? 'Hier warst du schon und hast alles gefunden.' : A.t.karte || 'Hier gibt es etwas zu entdecken.' }); };
  const legende = m => { const A = arten(m === EARTH ? 'erde' : m.id, m === EARTH ? null : weltOf(m.id)).filter(A => alter() >= A.ab).pop(); return A ? 'vl_' + A.k : null; };
  return { art, ART, PLAN, AUFG, WAND, gebiet, kern, gen, hinein, raus, umgekippt, ort, use, label, versteckt, WAS, offen, sah, st, eff, hat, tot, zahm, tick, male, boden, oben, mauer, icon, kleinBild, wirkung, orte, legende, arten, messe };
})();
window.Verlies = Verlies;
