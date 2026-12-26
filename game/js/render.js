'use strict';
/* Darstellung. Die Logik rechnet mit 16 Einheiten je Kachel, gemalt wird mit 32 Bildpunkten (Faktor 2).
   Die Leinwand ist klein und wird ganzzahlig vergroessert; der Rest hinter dem Komma wird per CSS verschoben,
   dadurch gleitet die Karte weich, ohne dass Bildpunkte flimmern. */
const View = (() => {
  const cx = cv.getContext('2d', { alpha: false }), T = 32, CP = Nature.CP, LM = 4, MAXC = 130;
  let SC = 2, VW = 0, VH = 0, dpr = 1, ox = 0, oy = 0, zoomBy = 0, black = 0, mouse = null, X0 = 0, Y0 = 0, X1 = 0, Y1 = 0, S = 0, tm = 0, nightV = 0, low = false, slowT = 0, mid = false;
  try { zoomBy = Math.max(-2, Math.min(3, +localStorage.getItem('funke.zoom') || 0)); } catch (e) { /* ohne Speicher */ }
  const lm = document.createElement('canvas'), lx = lm.getContext('2d'), roof = new Map();
  function resize() {
    dpr = window.devicePixelRatio || 1; const w = innerWidth * dpr, h = innerHeight * dpr, base = Math.max(1, Math.round(Math.min(w / 400, h / 500))); SC = Math.max(1, base + zoomBy);
    VW = Math.ceil(w / SC) + 2; VH = Math.ceil(h / SC) + 2; cv.width = VW; cv.height = VH; cv.style.width = VW * SC / dpr + 'px'; cv.style.height = VH * SC / dpr + 'px'; lm.width = Math.ceil(VW / LM) + 2; lm.height = Math.ceil(VH / LM) + 2;
  }
  addEventListener('resize', resize);
  function zoom(d) { zoomBy = Math.max(-2, Math.min(3, zoomBy + d)); resize(); try { localStorage.setItem('funke.zoom', zoomBy); } catch (e) { /* egal */ } }
  let wheel = 0; cv.addEventListener('wheel', e => { e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) > 60) { zoom(wheel < 0 ? 1 : -1); wheel = 0; } }, { passive: false });
  addEventListener('pointermove', e => { mouse = e.pointerType === 'mouse' && e.target === cv ? [e.clientX, e.clientY] : null; });
  const world = (px, py) => [(px * dpr / SC + ox) / 2, (py * dpr / SC + oy) / 2];

  /* ---------- Boden: Stuecke zu 8 x 8 Kacheln, in kleinen Scheiben vorberechnet ---------- */
  let job = null, px0 = 0, py0 = 0;
  const key = (a, b) => b * 8192 + a, sNow = () => M === EARTH ? S : 1;
  function paths(old, alt, altH = new Map()) { if (!OM) return; const age = G.age, W = OM.w, touch = k => { const x = k % W, y = k / W | 0; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = OM.chunks.get(key((x + a) >> 3, (y + b) >> 3)); if (c) c.old = 1; } }; const all = OM.pAge !== age; if (OM.pAge < 2 !== age < 2) for (const c of OM.chunks.values()) c.old = 1; OM.pAge = age; for (const k of pathTiles) if (all || !old.has(k)) touch(k); for (const k of old) if (!pathTiles.has(k)) touch(k); for (const [k, x] of OM.tuer) if (alt.get(k) !== x) touch(k); for (const k of alt.keys()) if (!OM.tuer.has(k)) touch(k); const H = OM.haupt || new Map(); for (const k of H.keys()) if (!altH.has(k)) touch(k); for (const k of altH.keys()) if (!H.has(k)) touch(k); job = null; }
  const newJob = (a, b) => ({ m: M, a, b, s: sNow(), it: M.paint ? WArt[M.paint](M, a, b) : Nature.chunkJob(M, a, b, sNow(), Math.max(0, G.age), M === OM ? pathTiles : null, M === OM ? OM.tuer : null) });
  const put = (j, c) => { const cs = j.m.chunks; cs.set(key(j.a, j.b), { c, s: j.s, u: tm }); if (cs.size > MAXC) { let o = null, ou = 1e18; for (const [k, v] of cs) if (v.u < ou) { ou = v.u; o = k; } cs.delete(o); } };
  function runJob(j, until) { for (;;) { const r = j.it.next(); if (r.done) { put(j, r.value); return true; } if (performance.now() > until) return false; } }
  // Waehrend eines Films die Karte in der neuen Jahreszeit fertig malen. Gibt zurueck, wie viele Stuecke noch fehlen
  function vorlauf(budget, rand = 2) {
    if (!M || !M.chunks) return 0; S = M === EARTH ? Season.now() : 1; const a0 = Math.floor(ox / CP) - rand, b0 = Math.floor(oy / CP) - rand, a1 = Math.floor((ox + VW - 1) / CP) + rand, b1 = Math.floor((oy + VH - 1) / CP) + rand, na = Math.ceil(M.w / 8), nb = Math.ceil(M.h / 8), s = sNow(), L = []; tm++;
    for (let b = Math.max(0, b0); b <= Math.min(nb - 1, b1); b++) for (let a = Math.max(0, a0); a <= Math.min(na - 1, a1); a++) { const c = M.chunks.get(key(a, b)); if (c) c.u = tm; if (!c || c.old || c.s !== s) L.push([Math.hypot(a - (a0 + a1) / 2, b - (b0 + b1) / 2), a, b]); }
    if (!L.length || L.length > MAXC) return 0; L.sort((x, y) => x[0] - y[0]); if (job && (job.m !== M || job.s !== s)) job = null; if (!job) job = newJob(L[0][1], L[0][2]); if (runJob(job, performance.now() + budget)) { job = null; return L.length - 1; } return L.length;
  }
  function ground(budget) {
    const a0 = Math.floor(ox / CP), b0 = Math.floor(oy / CP), a1 = Math.floor((ox + VW - 1) / CP), b1 = Math.floor((oy + VH - 1) / CP), na = Math.ceil(M.w / 8), nb = Math.ceil(M.h / 8), s = sNow(); let want = null, wd = 1e9; const mx = (a0 + a1) / 2, my = (b0 + b1) / 2, vx = Math.sign(Math.trunc((P.x - px0) * 4)), vy = Math.sign(Math.trunc((P.y - py0) * 4)); px0 = P.x; py0 = P.y;
    for (let b = b0 - 1; b <= b1 + 1; b++) for (let a = a0 - 1; a <= a1 + 1; a++) {
      if (a < 0 || b < 0 || a >= na || b >= nb) continue; const vis = a >= a0 && a <= a1 && b >= b0 && b <= b1; let c = M.chunks.get(key(a, b));
      if (vis && !c) { if (job && job.m === M && job.a === a && job.b === b) { runJob(job, 1e18); job = null; } else runJob(newJob(a, b), 1e18); c = M.chunks.get(key(a, b)); }
      if (c) c.u = tm; if (vis) cx.drawImage(c.c, a * CP, b * CP);
      if (!c || c.old || c.s !== s) { const d = Math.hypot(a - mx, b - my) + (vis ? 0 : 4) + (c ? 9 : 0) - ((a - mx) * vx + (b - my) * vy) * 1.5; if (d < wd) { wd = d; want = [a, b]; } }
    }
    if (job && job.m !== M) job = null; if (!job && want) job = newJob(...want); if (job && runJob(job, performance.now() + budget)) job = null;
  }

  /* ---------- Zeichenliste, nach Tiefe sortiert ---------- */
  const pool = []; let pn = 0; const list = [];
  const add = (y, f, a, b, c) => { const e = pool[pn] || (pool[pn] = {}); pn++; e.y = y; e.f = f; e.a = a; e.b = b; e.c = c; list.push(e); };
  const see = (x, y, w, h) => x < ox + VW && y < oy + VH && x + w > ox && y + h > oy;
  const lights = []; let ln = 0; // x, y, Radius, Farbe, Staerke, Nachleuchten
  const light = (x, y, r, c, a = 1, bloom = 0) => { if (x + r < ox || y + r < oy || x - r > ox + VW || y - r > oy + VH) return; const e = lights[ln] || (lights[ln] = {}); ln++; e.x = x; e.y = y; e.r = r; e.c = c; e.a = a; e.bl = bloom; };
  const WARM = [255, 176, 92], COOL = [130, 230, 220], FIRE = [255, 150, 60];
  function fires(L, x, y, a = 1) { for (const [fx, fy, r, k] of L) { const X = x + fx, Y = y + fy, fl = .92 + Math.sin(tm * 9 + fx) * .05 + Math.sin(tm * 23 + fy) * .03; if (k === 1 || k === 3) { const big = k === 3 && r === 150 && fy > 90, im = Sprites.flame((tm * 11 + fx | 0) % 8, big); if (big && Anfang.glut()) { cx.drawImage(im, X - im.width * .17 | 0, Y - im.height * .3 + 6 | 0, im.width * .34 | 0, im.height * .34 | 0); light(X, Y, r * .7 * fl, WARM, a, .16); continue; } if (k === 1 || big) { cx.globalAlpha = a; cx.drawImage(im, X - (im.width >> 1) | 0, Y - im.height + (big ? 8 : 3) | 0); cx.globalAlpha = 1; } } light(X, Y, r * 1.5 * fl, k === 2 ? COOL : WARM, a, (k === 2 ? .16 : .3) * a); } }

  const busyOf = b => !!b.kg || !isProd(b.t) || (!b.off && !b.idle && workers.has(b.id)); let workers = new Map();
  function dBuild(b, h, a) {
    const X = b.x * T - Houses.M, Y = b.y * T - Houses.TOP, FW = BUILD[b.t].s * T, st = buildStyle(b.t, b.l, b.ae), lit = Math.max(nightV, S === 3 ? .25 : 0);
    if (h.inn && a > 0) { // Vorderwand links und rechts der Tuer: verdeckt die Fuesse, wenn man drinnen davorsteht
      const w = (FW - h.dw) / 2 + Houses.M | 0, y = Houses.TOP + FW - 12, q = h.inn.height - y, r = h.inn.width - w; cx.drawImage(h.inn, 0, y, w, q, X, Y + y, w, q); cx.drawImage(h.inn, r, y, w, q, X + r, Y + y, w, q);
    }
    if (a < 1) dHaut(b, h, a, X, Y, FW, st, lit);
    dSchild(b, h, a, X, Y, FW);
  }
  function dBoden(b, h, a) {
    const X = b.x * T - Houses.M, Y = b.y * T - Houses.TOP, FW = BUILD[b.t].s * T; {
      cx.drawImage(h.inn, X, Y); fires(h.innFires, X, Y, a); if (nightV > .05) light(X + 8 + FW / 2, Y + 64 + FW / 2, FW * 1.05, WARM, a);
      const w = workers.get(b.id) || [], n = b.t === 'haus' ? homes.get(b.id) || [] : w, spots = FW > 64 ? [[26, 44], [70, 44], [22, 74], [74, 74], [70, 58]] : [[19, 39], [45, 40], [32, 53]];
      n.slice(0, spots.length).forEach((c, i) => { const hop = b.t !== 'haus' && busyOf(b) ? (tm * 3 + i * 1.7 | 0) % 2 : 0, p = Sprites.person(Math.max(0, G.age), b.t === 'haus' ? [0, 2, 3][(c.id + (tm / 4 | 0)) % 3] : i % 2 ? 0 : 1, hop, lookOf(c), false, false, Season.sick() && c.id % 3 === 0); add(b.y * 16 + spots[i][1] / 2, dImg, p, X + 8 + spots[i][0] - 13, Y + 64 + spots[i][1] - 34); });
    }
  }
  function dHaut(b, h, a, X, Y, FW, st, lit) {
    {
      cx.globalAlpha = 1 - a; cx.drawImage(h.out, X, Y);
      if (h.glow && lit > .02) { cx.globalAlpha = (1 - a) * lit * (.9 + Math.sin(tm * 3 + b.id * 2) * .06); cx.drawImage(h.glow, X, Y); }
      cx.globalAlpha = 1; fires(h.fires, X, Y, 1 - a); if (h.glow && nightV > .05) light(X + 8 + FW / 2, Y + 60 + FW, FW * .95, st > 5 ? [255, 214, 160] : WARM, (1 - a) * .85, .1);
      if (h.smoke && (busyOf(b) && b.t !== 'haus' || b.t === 'haus' && (S === 3 || nightV > .3))) for (let i = 0; i < 5; i++) { const q = (tm * .22 + i / 5 + b.id * .13) % 1, im = Sprites.puff(q * 5 | 0); cx.globalAlpha = .5 * (1 - q) * (1 - a); cx.drawImage(im, X + h.smoke[0] - (im.width >> 1) + Math.sin(q * 4 + i) * 3 + q * 12 | 0, Y + h.smoke[1] - 4 - q * 42 | 0); } cx.globalAlpha = 1;
    }
  }
  function dSchild(b, h, a, X, Y, FW) {
    if (b.kap) { for (let i = 0; i < 5; i++) { const q = (tm * .3 + i / 5 + b.id * .17) % 1, im = Sprites.puff(q * 5 | 0); cx.globalAlpha = .7 * (1 - q); cx.drawImage(im, X + 8 + FW * (.3 + i % 2 * .4) - (im.width >> 1) + q * 14 | 0, Y + 50 - q * 46 | 0); } cx.globalAlpha = 1; cx.fillStyle = '#1c0d0a'; for (let i = 0; i < 7; i++) cx.fillRect(X + 8 + (Art.hash(b.id, i, 3) * (FW - 14) | 0), Y + 60 + (Art.hash(b.id, i, 5) * (FW - 16) | 0), 8 + (i & 1) * 5, 4); }
    if (b.t === 'rampe' && Object.values(G.dest).some(d => d.parts)) { const k = Object.keys(G.dest).find(d => G.dest[d].parts), r = Sprites.feature(Figures.FEATURE['rocket_' + k] ? 'rocket_' + k : 'rocket'); cx.drawImage(r, X + 8 + 48 - (r.width >> 1), Y + 64 + 58 - r.height); }
    if (started && !b.kg && isProd(b.t) && !busyOf(b)) { const x = X + 8 + FW / 2 - 8 | 0, y = Y + (h.roofY || 40) * (1 - a) + 40 * a - 20 + (tm * 2 % 2 | 0) * 2 | 0; cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 2, y - 2, 20, 18); cx.fillStyle = b.off ? '#a8968a' : '#f3c648'; cx.fillRect(x, y, 16, 14); cx.fillStyle = '#1c0d0a'; cx.fillRect(x + 7, y + 2, 3, 6); cx.fillRect(x + 7, y + 10, 3, 2); }
  }
  const homes = new Map();
  function person(im, x, y, kid) { if (!kid) return cx.drawImage(im, x - 13, y - 34); const s = kid > .5 && kid < 1 ? kid : .76; cx.drawImage(im, x - 13 * s | 0, y - 34 * s | 0, im.width * s | 0, im.height * s | 0); }
  // Sprechblase: 1 plaudern, 2 Herz, 3 kennenlernen
  function bubble(x, y, k) { const u = y - 50 + (tm * 2.5 % 2 | 0); cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 9, u, 20, 14); cx.fillRect(x - 1, u + 14, 4, 3); cx.fillStyle = '#fbeccb'; cx.fillRect(x - 7, u + 2, 16, 10); if (k === 2) { cx.fillStyle = '#d5432a'; cx.fillRect(x - 3, u + 3, 3, 3); cx.fillRect(x + 2, u + 3, 3, 3); cx.fillRect(x - 3, u + 5, 8, 2); cx.fillRect(x - 1, u + 7, 4, 2); cx.fillRect(x, u + 9, 2, 1); } else { cx.fillStyle = k === 1 ? '#c8641e' : '#74482c'; for (let i = 0; i < 3; i++) if ((tm * 3 | 0) % 4 >= i) cx.fillRect(x - 5 + i * 5, u + 6, 3, 3); } }
  function dNpc(n) { const im = Sprites.person(Math.max(0, G.age), n.d, n.mv ? n.fr % 4 | 0 : 0, lookOf(n.c), false, S === 3, Season.sick() && n.c.id % 3 === 0), x = Math.round(n.x * 2), y = Math.round(n.y * 2); cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); person(im, x, y, n.c.kid && Familie.mass(n.c)); if (n.say && n.w > 0) bubble(x, y + (n.c.kid ? 8 : 0), n.say); if (nightV > .3 && n.c.id % 2) light(x + 6, y - 14, 60, WARM, .8, .12); }
  // Baeume wiegen sich: obere Streifen um einen Bildpunkt versetzt
  function dTree(im, x, y, al) { const X = x * T + 16 - (im.width >> 1), Y = y * T + T - im.height + 3, w = im.width, h = im.height, A = low || mid ? 0 : gust, p = Math.sin(tm * (1.1 + A * .5) + x * .9 + y * .5); if (al < 1) cx.globalAlpha = al; const s1 = Math.round(p * A), s2 = Math.round(p * A * .5), h1 = h * .3 | 0, h2 = h * .55 | 0; if (s1 || s2) { cx.drawImage(im, 0, 0, w, h1, X + s1, Y, w, h1); cx.drawImage(im, 0, h1, w, h2 - h1, X + s2, Y + h1, w, h2 - h1); cx.drawImage(im, 0, h2, w, h - h2, X, Y + h2, w, h - h2); } else cx.drawImage(im, X, Y); if (al < 1) cx.globalAlpha = 1; }
  const dImg = (im, x, y) => cx.drawImage(im, x, y);
  let gust = 1;
  function dShipMob(m) { const a = m.k === 'krone' ? tm * .25 : Math.atan2(P.y - m.y, P.x - m.x), im = WArt.shipDir(m.k, ((a / 6.2832 * 16 + .5 | 0) % 16 + 16) % 16), x = Math.round(m.x * 2), y = Math.round(m.y * 2); if (m.fl > 0) cx.globalAlpha = .55; cx.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); cx.globalAlpha = 1; light(x, y, m.k === 'krone' ? 190 : 60, FIRE, .9, .18); hpBar(m, x, y - (m.k === 'krone' ? 84 : 28)); }
  function hpBar(m, x, y) { if (m.hp >= m.max) return; const w = MOBINFO[m.k].boss ? 60 : 34; cx.fillStyle = '#1c0d0a'; cx.fillRect(x - w / 2, y, w, 6); cx.fillStyle = '#d5432a'; cx.fillRect(x - w / 2 + 2, y + 2, (w - 4) * Math.max(0, m.hp / m.max), 2); }
  function dMob(m) { if (MOBINFO[m.k].ship) return dShipMob(m); const im = Sprites.mob(m.k, m.an * 6 % 2 | 0, !!m.flip), x = Math.round(m.x * 2), y = Math.round(m.y * 2), fly = MOBINFO[m.k].fly ? 14 + Math.sin(m.an * 6) * 4 | 0 : 0; cx.drawImage(Sprites.shadow(im.width * .32 | 0, 3), x - (im.width * .32 | 0), y - 1); if (m.hurt > 0 || m.fl > 0) cx.globalAlpha = .6; cx.drawImage(im, x - (im.width >> 1), y - im.height + 4 - fly); cx.globalAlpha = 1; if (m.k === 'schleim' || m.k === 'alien' || m.k === 'golem') light(x, y - 14, 50, m.k === 'golem' ? FIRE : COOL, .5); if (m.k === 'garde' || m.k === 'lanze' || m.k === 'fuerst') light(x, y - 26, m.k === 'fuerst' ? 130 : 44, FIRE, .7, m.k === 'fuerst' ? .15 : 0); if (m.k === 'irrlicht' || m.k === 'rphase' || m.k === 'kristaller') light(x, y - 20, 70, COOL, .7, .12); if (m.k === 'kugel' || m.k === 'rdrohne') light(x, y - 24, 50, FIRE, .6); if (m.k === 'hohler') light(x, y - 24, 50, COOL, .6); hpBar(m, x, y - im.height - 8 - fly); }
  const dirOf = a => ((a / 6.2832 * 16 + .5 | 0) % 16 + 16) % 16;
  function dShip(k, X, Y, a, me) { const im = WArt.shipDir(k, dirOf(a)), x = Math.round(X * 2), y = Math.round(Y * 2), L = WArt.ship(k).width * .45; for (let i = 0; i < 5; i++) { cx.fillStyle = ['#ffd06a', '#f07a30', '#fff3c0'][i % 3]; const q = L + Math.random() * (me && P.moving ? 22 : 9); cx.fillRect(x - Math.cos(a) * q + Math.random() * 6 - 3 | 0, y - Math.sin(a) * q + Math.random() * 6 - 3 | 0, 3, 3); } cx.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); light(x, y, 110, WARM, .8, .1); }
  function dMate(a) { if (a.k) return dShip(a.k, a.x, a.y, a.a); const im = Sprites.person(Math.max(0, G.age), a.d, a.mv ? a.fr % 4 | 0 : 0, lookOf(a.c)), x = Math.round(a.x * 2), y = Math.round(a.y * 2); cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); cx.drawImage(im, x - 13, y - 34); }
  function dHeer(u) { const x = Math.round(u.x * 2), y = Math.round(u.y * 2); if (u.fl > 0) cx.globalAlpha = .6; Krieg.mal(cx, u, x, y, u.e == null ? Math.max(0, G.age) : u.e); cx.globalAlpha = 1; if (u.max && u.hp < u.max) { const h = y - (u.tr === 'reiter' ? 66 : 46); cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 15, h, 30, 6); cx.fillStyle = '#8fc43a'; cx.fillRect(x - 13, h + 2, 26 * Math.max(0, u.hp / u.max), 2); } if (u.tr !== 'gross') light(x, y - 16, 60, WARM, .35); }
  // Blutflecken und Gefallene liegen unter allem anderen
  function flecken() { for (const f of Krieg.flecken()) { const x = f.x * 2 | 0, y = f.y * 2 | 0; if (!see(x - 30, y - 30, 60, 60)) continue; cx.globalAlpha = Math.min(1, f.t / 8) * (f.k ? 1 : .78); if (!f.k) { const r = f.r * 2 | 0; cx.fillStyle = '#7d1410'; cx.fillRect(x - r, y - (r >> 1), r * 2, Math.max(2, r)); cx.fillStyle = '#a8241a'; cx.fillRect(x - r + 2, y - (r >> 1), Math.max(1, r), Math.max(1, r >> 1)); } else { const im = f.k === 1 ? Sprites.person(Math.max(0, G.age), 0, 0, lookOf(f.u.c)) : Sprites.mob(f.m, 0, false); cx.save(); cx.translate(x, y - 4); cx.rotate(f.f ? 1.571 : -1.571); cx.drawImage(im, -(im.width >> 1), -(im.height >> 1)); cx.restore(); } } cx.globalAlpha = 1; }
  function dFolk(n) { const f = n.w > 0 ? 0 : n.fr | 0, x = Math.round(n.x * 2), y = Math.round(n.y * 2), im = n.sol ? Sprites.mob(n.sol, f & 1, n.d === 3) : n.mensch ? Sprites.person(Math.max(0, G.age), n.d || 0, f % 4, lookOf({ id: n.hx * 3 + n.hy | 0, n: '', h: 0 })) : WArt.folk(n.race, f & 1); cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); cx.drawImage(im, n.sol ? x - (im.width >> 1) : x - 13, y - im.height + 2); }
  // Rastende und mitgehende Menschen
  function dRast(f) { const e = G.age < 3 ? 0 : G.age < 6 ? 1 : G.age < 8 ? 2 : 3, im = WArt.deco('rast', e), x = f.x * 2 | 0, y = f.y * 2 | 0; cx.drawImage(im, x - 84, y - im.height - 4); }
  function dGlut(f) { const im = WArt.deco('glut'), x = f.x * 2 | 0, y = f.y * 2 | 0; cx.drawImage(im, x - (im.width >> 1), y - 12); const fl = Sprites.flame((tm * 11 + f.x | 0) % 8, true); cx.drawImage(fl, x - (fl.width * .36 | 0), y - (fl.height * .72 | 0) + 4, fl.width * .72 | 0, fl.height * .72 | 0); light(x, y - 8, 130, WARM, .95, .16); }
  function dGast(p) { const im = Sprites.person(era_(), p.d || 0, p.mv ? p.fr % 4 | 0 : 0, lookOf(p), false, S === 3), x = Math.round(p.x * 2), y = Math.round(p.y * 2); cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); person(im, x, y, p.kid); }
  const era_ = () => Math.max(0, G.age), SITZ = [[17, 1, 3], [-15, 5, 2], [6, 13, 1], [-5, 14, 1]];
  function gaeste() { for (const g of Wander.L()) { if (g.go) { for (const p of g.p) if (see(p.x * 2 - 14, p.y * 2 - 40, 28, 44)) add(p.y, dGast, p); } else if (see(g.x * 2 - 120, g.y * 2 - 100, 240, 170)) { add(g.y - 3, dRast, g); add(g.y, dGlut, g); g.p.forEach((p, i) => { const q = SITZ[i % 4]; p.x = g.x + q[0]; p.y = g.y + q[1]; p.d = q[2]; p.mv = 0; add(p.y, dGast, p); }); } } }
  // Wegweiser: Pfeil ueber dem Ziel oder am Bildrand
  function guide(x, y) { const X = x * 2, Y = y * 2 - 40, m = 44, a = Math.max(ox + m, Math.min(ox + VW - m, X)), b = Math.max(oy + m + 40, Math.min(oy + VH - m - 50, Y)), w = Math.sin(tm * 5) * 4; if (Math.abs(a - X) < 2 && Math.abs(b - Y) < 2) { arrow(X, Y + w, 1.571); return; } const r = Math.atan2(Y - b, X - a); arrow(a + Math.cos(r) * w, b + Math.sin(r) * w, r); }
  function arrow(x, y, r) { const c = Math.cos(r), s = Math.sin(r); for (const [k, co] of [[2, '#1c0d0a'], [0, '#ffd06a']]) for (let i = 0; i < 9; i++) for (let q = -(9 - i); q <= 9 - i; q += 2) { cx.fillStyle = co; const u = i * 1.6 - 4, v = q * 1.25; cx.fillRect(Math.round(x + c * u - s * v) - 1 - k, Math.round(y + s * u + c * v) - 1 - k, 3 + k * 2, 3 + k * 2); } }
  function dGate(f) { WArt.drawGate(cx, f.x * 2, f.y * 2 + 2, M.gate || { o: 0, lit: 0, on: 0 }, tm, light); }
  function mark(f) { const y = f.y * 2 - ({ npc: 46, stor: 178, ruine: 100, teil: 48, schrein: 66 }[f.t] || 44) + (Math.sin(tm * 4) * 3 | 0), x = f.x * 2 | 0; cx.fillStyle = '#1c0d0a'; cx.fillRect(x - 6, y - 2, 12, 5); cx.fillRect(x - 4, y + 3, 8, 3); cx.fillRect(x - 2, y + 6, 4, 2); cx.fillStyle = '#ffd06a'; cx.fillRect(x - 4, y, 8, 2); cx.fillRect(x - 2, y + 2, 4, 2); }
  function dSelf(f) { if (f.male) return f.male(cx, f, tm, light); if (f.t === 'aufgabe') { if (!Neben.weg(f)) Neben.male(cx, f, tm); return; } if (Tempel.male(cx, f, tm, light, FIRE, COOL) || Grotte.male(cx, f, tm, light) || Verlies.male(cx, f, tm, light, FIRE)) return; if (f.t === 'npc') { const im = WArt.folk(f.race, tm * 1.5 % 2 | 0), x = f.x * 2 | 0, y = f.y * 2 | 0; cx.drawImage(Sprites.shadow(10, 4), x - 10, y - 4); cx.drawImage(im, x - 13, y - im.height + 2); } else if (f.t === 'teil') { const im = Sprites.node('reliktstein'); cx.drawImage(im, f.x * 2 - (im.width >> 1) | 0, f.y * 2 - im.height | 0); light(f.x * 2, f.y * 2 - 20, 80, COOL, 1, .25); } else if (f.t === 'schrein') { const im = WArt.deco('schrein'), on = !G.opened[f.id]; cx.drawImage(im, f.x * 2 - (im.width >> 1) | 0, f.y * 2 - im.height + 4 | 0); if (on) light(f.x * 2, f.y * 2 - 48, 90, COOL, 1, .2); } else if (f.t === 'camp') { const im = WArt.deco('lager'); cx.drawImage(im, f.x * 2 - (im.width >> 1) | 0, f.y * 2 - 28 - im.height | 0); if (f.on) light(f.x * 2, f.y * 2, 130, WARM, .8, .12); } else if (f.t === 'ruine') { const im = WArt.deco(G.age < 5 || G.gt.ring > 1 ? 'duene' : 'ruine'); cx.drawImage(im, f.x * 2 - (im.width >> 1) | 0, f.y * 2 - im.height + 6 | 0); if (G.gt.ring < 2) light(f.x * 2, f.y * 2 - 24, 70 + Math.sin(tm * 2.6) * 16, COOL, .5, .1 + Math.sin(tm * 2.6) * .06); } }
  function dPutz(p) { const im = Forms.putz(0, p[2], p[3]), x = p[0] * T - 8, y = p[1] * T - 24; cx.drawImage(im, x, y); if (nightV > .05 && !low) for (const l of im.lit) light(x + l[0], y + l[1], l[2], l[3] === 2 ? COOL : WARM, l[4], .1); }
  function dDeco(d) { const alt = (d.k === 'saeule' || d.k === 'feuerschale') && M === EARTH && (d.ti == null ? Tempel.frueh() : !Tempel.auf(d.ti)), im = alt ? WArt.deco('findling', (d.x >> 4) % 4) : WArt.deco(d.k, d.a), x = Math.round(d.x * 2 - im.width / 2), y = Math.round(d.y * 2 - im.height), hide = im.height > 90 && P.y < d.y - 8 && Math.abs(P.x - d.x) < im.width / 4 && P.y * 2 > y + 20; if (hide) cx.globalAlpha = .45; cx.drawImage(im, x, y); if (hide) cx.globalAlpha = 1; for (const l of im.lit || []) light(x + l[0], y + l[1], l[2], l[3], l[4], .1); if (d.k === 'kern') light(d.x * 2, y + 50, 150, FIRE, 1, .25); if (d.k === 'schild') light(d.x * 2, y + 22, 110, COOL, 1, .2); if (d.k === 'turm') light(d.x * 2, y + 14, 70, COOL, .8, .15); if (d.k === 'pult' || d.k === 'karte') light(d.x * 2, y + 14, 80, COOL, .5, .08); }
  function dPlayer() { if (P.hurt > 0 && (P.hurt * 14 | 0) % 2) return; if (M.ship) return dShip(M.ship, P.x, P.y, P.a, true); P.bauer = 1; dMensch(P, G.hair); }
  function dAndere(q) { if (q.ship && SHIPS[q.ship]) return dShip(q.ship, q.x, q.y, q.a || 0, true); dMensch(q, q.h); }
  function dMensch(P, hair) {
    const x = Math.floor(P.x * 2), y = Math.floor(P.y * 2), im = Sprites.person(Math.max(0, G.age), P.dir || 0, P.moving ? P.fr % 4 | 0 : 0, hair, !!DEST[M.kind], M === EARTH && S === 3);
    const tl = () => { const a = 1 - P.swing / .34, tl = P.bauer && Bauzeit.zuletzt() ? Bauzeit.werkzeug() : Sprites.tool(G.gear.tool), q = Math.floor(a * 4) / 4; cx.save(); cx.translate(x + [8, -8, 9, -9][P.dir], y - 14); cx.rotate((P.dir === 3 || P.dir === 1 ? -1 : 1) * (-1.1 + q * 2.4)); cx.drawImage(tl, -10, -19); cx.restore(); };
    cx.drawImage(Sprites.shadow(9, 4), x - 9, y - 4); if (P.swing > .06 && P.dir === 1) tl(); cx.drawImage(im, x - 13, y - 34); if (P.swing > .06 && P.dir !== 1) tl();
  }
  function dRoh(b, h) { Bauzeit.mal(cx, b, h, tm, light, S); }
  const fogged = (x, y, w, top) => { const px = P.x * 2, py = P.y * 2; return py < y && py > y - top && Math.abs(px - x) < w ? .5 : 1; };

  /* ---------- Tageslicht ---------- */
  const DAY = [[0, 255, 196, 150], [.07, 255, 236, 206], [.22, 255, 250, 236], [.4, 255, 238, 206], [.49, 255, 190, 122], [.55, 226, 134, 104], [.62, 128, 84, 96], [.75, 98, 70, 92], [.88, 106, 76, 94], [.95, 186, 128, 122], [1, 255, 196, 150]];
  const TINT = [[1, 1, .97], [1, .985, .92], [1, .95, .87], [1, .96, .93]], amb = [0, 0, 0];
  function daylight() { const p = (G.time / 480) % 1; let i = 1; while (DAY[i][0] < p) i++; const a = DAY[i - 1], b = DAY[i], f = (p - a[0]) / (b[0] - a[0]), t = TINT[S]; for (let k = 0; k < 3; k++) amb[k] = (a[k + 1] + (b[k + 1] - a[k + 1]) * f) * t[k]; nightV = Math.max(0, Math.min(1, (215 - amb[1]) / 120)); }
  const PLAN = { mond: [225, 215, 220], mars: [255, 214, 180], astro: [190, 168, 176], exo: [190, 158, 200] };
  function lighting(w) {
    if (M.home) { if (w.k && w.k < 3) for (let k = 0; k < 3; k++) amb[k] *= 1 - w.a * [.2, .17, .1][k]; if (M.amb) for (let k = 0; k < 3; k++) amb[k] *= M.amb[k] / 255; } else { const c = M.amb || PLAN[M.kind] || [30, 20, 26]; for (let k = 0; k < 3; k++) amb[k] = c[k]; }
    lx.globalCompositeOperation = 'source-over'; lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalAlpha = 1; lx.fillStyle = `rgb(${amb.map(Math.round)})`; lx.fillRect(0, 0, lm.width, lm.height);
    if (M.home && nightV < .7 && !low && !mid) { const c = Sprites.clouds(), sx = ((Math.floor(ox / LM + tm * 2.2) % 256) + 256) % 256, sy = ((Math.floor(oy / LM + tm * .7) % 256) + 256) % 256; lx.globalAlpha = (1 - nightV) * (w.k ? 1 : .85); for (let y = -sy; y < lm.height; y += 256) for (let x = -sx; x < lm.width; x += 256) lx.drawImage(c, x, y); lx.globalAlpha = 1; }
    lx.globalCompositeOperation = 'lighter'; const dk = M.home ? Math.max(nightV, M.amb ? Math.max(0, 1 - M.amb[1] / 200) : 0) : 1, need = dk > .03; if (need) for (let i = 0; i < ln; i++) { const e = lights[i], r = e.r / LM; lx.globalAlpha = Math.min(1, e.a) * dk; lx.drawImage(Sprites.schein(e.x === P.x * 2 ? 0 : e.x + e.y >> 6, ...e.c), (e.x - ox) / LM - r, (e.y - oy) / LM - r, r * 2, r * 2); }
    lx.globalAlpha = 1; cx.globalCompositeOperation = 'multiply'; cx.imageSmoothingEnabled = !low; cx.drawImage(lm, ox, oy, lm.width * LM, lm.height * LM);
    cx.globalCompositeOperation = 'lighter'; const str = M.home ? .25 + dk * .75 : 1; for (let i = 0; i < ln; i++) { const e = lights[i]; if (!e.bl) continue; const r = e.r * .8; cx.globalAlpha = e.bl * str; cx.drawImage(Sprites.glow(...e.c), e.x - r, e.y - r, r * 2, r * 2); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.imageSmoothingEnabled = false;
  }

  /* ---------- Wetter und kleine Lebenszeichen ---------- */
  const H = (i, k) => Art.hash(i, k, 61), wrap = (v, n) => ((v % n) + n) % n;
  function drift(n, vx, vy, f) { for (let i = 0; i < n; i++) { const sp = .7 + H(i, 3) * .6, x = wrap(H(i, 1) * 4096 + tm * vx * sp - ox, VW + 24) - 12, y = wrap(H(i, 2) * 4096 + tm * vy * sp - oy, VH + 24) - 12; f(i, ox + x, oy + y); } }
  function weather(w) {
    const k = Math.min(2, VW * VH / 518400) * (low ? .35 : mid ? .6 : 1);
    if (w.k === 1 || w.k === 2) { cx.fillStyle = `rgba(226,214,206,${.34 * w.a})`; drift(150 * k | 0, w.k === 2 ? -260 : -70, 560, (i, x, y) => { for (let q = 0; q < 3; q++) cx.fillRect(x - q * (w.k === 2 ? 2 : .5) * -1 | 0, y - q * 4 | 0, 1, 4); }); }
    if (w.k === 3) { cx.fillStyle = `rgba(255,248,236,${.9 * w.a})`; drift(130 * k | 0, -26, 46, (i, x, y) => { const s = 1 + (i % 3 > 0); cx.fillRect(x + Math.sin(tm * 1.3 + i) * 7 | 0, y | 0, s, s); }); }
    const day = 1 - nightV; if (S === 0) { drift(20 * k | 0, -22, 18, (i, x, y) => { cx.fillStyle = i % 3 ? '#e8a3ac' : '#fbe3dc'; cx.fillRect(x + Math.sin(tm * 2 + i) * 9 | 0, y | 0, 2, (tm * 4 + i | 0) % 3 ? 2 : 1); }); }
    if (S === 1 && day > .4) { cx.fillStyle = `rgba(255,226,140,${.55 * day})`; drift(24 * k | 0, 8, -5, (i, x, y) => cx.fillRect(x + Math.sin(tm * .8 + i) * 10 | 0, y | 0, 1 + i % 2, 1)); }
    if (S === 2) drift((w.k === 2 ? 60 : 26) * k | 0, w.k === 2 ? -190 : -34, 34, (i, x, y) => { cx.fillStyle = ['#dc6424', '#b83c18', '#e8902a', '#b98f0e'][i % 4]; const o = (tm * 5 + i | 0) % 3; cx.fillRect(x + Math.sin(tm * 2 + i) * 9 | 0, y | 0, o ? 3 : 2, o === 2 ? 1 : 2); });
  }
  function fireflies() { if (S !== 1 || nightV < .4) return; drift(26, 5, -3, (i, x, y) => { const a = Math.sin(tm * 1.7 + i * 2) * nightV; if (a < .1) return; x += Math.sin(tm * .7 + i) * 16; y += Math.cos(tm * .9 + i) * 12; cx.fillStyle = `rgba(255,226,110,${a})`; cx.fillRect(x | 0, y | 0, 2, 2); cx.fillStyle = `rgba(255,200,80,${a * .25})`; cx.fillRect(x - 2 | 0, y - 2 | 0, 6, 6); }); }

  function text(s, x, y, c, big) { cx.font = (big || 8) + 'px Silkscreen,monospace'; cx.textAlign = 'center'; cx.fillStyle = '#1c0d0a'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) cx.fillText(s, x + a, y + b); cx.fillStyle = c; cx.fillText(s, x, y); }

  /* ---------- Ein Bild ---------- */
  function render(t, dt = 0) {
    tm = t; slowT = Math.max(-3, Math.min(3, slowT + (dt > .027 ? dt : -dt * .5))); { const q = Opt.get('gfx'); mid = q === 'mittel'; if (q !== 'auto') low = q === 'niedrig'; else if (slowT >= 3) low = true; else if (slowT <= -3) low = false;  if (slowT >= 3) Netz.kraft(true); else if (slowT <= -3) Netz.kraft(false); } // Sparmodus fuer langsame Rechner
    if (scene) { cv.style.transform = ''; return Scenes.draw(cx, VW, VH, text); }
    S = M === EARTH ? Season.now() : 1; if (M.home) daylight(); else nightV = 0; const pA = P.x * 2, pB = P.y * 2, ca = build ? cam.x * 2 : pA + Math.round(cam.x * 2 - pA), cb = build ? cam.y * 2 : pB + Math.round(cam.y * 2 - pB), lx0 = ca - (VW >> 1), ly0 = cb - (VH >> 1);
    ox = Math.floor(lx0); oy = Math.floor(ly0); cv.style.transform = `translate(${-Math.round((lx0 - ox) * SC) / dpr}px,${-Math.round((ly0 - oy) * SC) / dpr}px)`;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = false; cx.fillStyle = M === EARTH || gB(M, 0) === 1 ? '#123b4a' : '#0d070a'; cx.fillRect(0, 0, VW, VH); cx.translate(-ox, -oy); ground(low ? 4 : 3); Tempel.boden(cx, see, light, tm); Verlies.boden(cx, see, light, tm);
    X0 = Math.max(0, (ox >> 5) - 1); Y0 = Math.max(0, (oy >> 5) - 1); X1 = Math.min(M.w - 1, ((ox + VW) >> 5) + 1); Y1 = Math.min(M.h - 1, ((oy + VH) >> 5) + 2); pn = 0; ln = 0; list.length = 0; const w = M === EARTH ? Season.weather() : { k: 0, a: 0 }; gust = w.k === 2 ? 3 : w.k ? 2 : 1;
    if (M === OM) {
      cx.fillStyle = S === 3 ? 'rgba(255,250,238,.5)' : 'rgba(216,230,176,.5)'; for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) if (gB(M, y * M.w + x) < 2) { const h = Art.hash(x, y, 31), q = (t * .35 + h * 5) % 1; if (h > .55 && q < .5) { const l = 4 + h * 10 | 0; cx.fillRect(x * T + 6 + (h * 90 % 14 | 0) + (q * 8 | 0), y * T + 8 + (h * 50 % 16 | 0), l, 1); if (h > .8) cx.fillRect(x * T + 10 + (q * 8 | 0), y * T + 11 + (h * 50 % 16 | 0), l >> 1, 1); } }
      workers = new Map(); homes.clear(); for (const c of G.cit) if (c.j) (workers.get(c.j) || workers.set(c.j, []).get(c.j)).push(c); { const hs = G.b.filter(b => b.t === 'haus' && !rohbau(b)); let i = 0; for (const b of hs) { homes.set(b.id, G.cit.slice(i, i + homeCap(b.l)).filter(c => nightV > .5 || !c.j)); i += homeCap(b.l); } }
      const m = mouse && !build ? world(...mouse) : null;
      for (const b of fremd.length && M === OM ? G.b.concat(fremd) : G.b) {
        if (!onMap(b)) continue; if (build && build.move === b) continue; const s = BUILD[b.t].s, x = b.x * T - 8, y = b.y * T - 64; if (!see(x, y - 60, s * T + 16, s * T + 130)) { roof.delete(b.id); continue; } const h = Sprites.house(b.t, b.l, S, b.v, b.ae);
        if (rohbau(b)) { roof.delete(b.id); add(BUILD[b.t].s * 16 + b.y * 16 - 3, dRoh, b, h); continue; }
        const l = b.x * 16, u = b.y * 16, z = s * 16, dx = Math.max(l - P.x, 0, P.x - l - z), dy = Math.max(u - P.y, 0, P.y - u - z), near = h.inn && (P.in === b || Math.abs(P.x - tuerX(b)) < 12 && P.y >= u + z - 4 && P.y < u + z + 14 || P.y < u && P.y > u - 34 && dx < 2 || m && m[0] > l && m[0] < l + z && m[1] > u && m[1] < u + z); let a = roof.get(b.id) || 0; a = near ? Math.min(1, a + dt * 5) : Math.max(0, a - dt * 4); roof.set(b.id, a); const e = a * a * (3 - 2 * a); if (h.inn && e > 0) dBoden(b, h, e);
        add(b.t === 'feld' || b.t === 'rampe' ? u + 1 : feuer(b) ? u + 37 : u + z - 3, dBuild, b, h, e);
      }
      for (const n of npcs) if (n.c && see(n.x * 2 - 14, n.y * 2 - 40, 28, 44)) add(n.y, dNpc, n);
    }
    if (Krieg.flecken().length) flecken();
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const n = oB(M, y * M.w + x); if (!n || (n.k === 'block' && !n.wall) || !nodeAt(x, y)) continue; const sh = n.shake > 0 ? (n.shake -= dt, Math.random() * 5 - 2 | 0) : 0;
      if ((M.tempel != null || M.verlies) && n.wall) { const wl = (a, c) => { const q = oB(M, c * M.w + a); return !!q && q.wall; }; add(y * 16 + 8, dImg, (M.verlies ? Verlies.mauer : Tempel.mauer.bind(0, M.tempel))((x * 7 + y * 13) % 4, !wl(x, y + 1) && y < M.h - 1, !wl(x, y - 1) && y > 0), x * T, y * T); } else if (n.wall || NODES[n.k].wall) { const wl = (a, c) => { const q = oB(M, c * M.w + a); return !!q && q.dead <= now() && (q.wall || NODES[q.k] && NODES[q.k].wall); }; add(y * 16 + 8, dImg, Sprites.wall(M.theme % 8, n.k === 'erz' ? n.res : null, (x * 7 + y * 13) % 4, !wl(x, y + 1), !wl(x, y - 1)), x * T + sh, y * T); if (n.res === 'uran' || n.res === 'exo' || n.res === 'diamant') light(x * T + 16, y * T + 16, 46, COOL, .7); }
      else if (n.k === 'baum') { const im = Sprites.tree(S === 3 && (n.v === 5 || n.v === 6) ? 0 : n.v || 0, (x * 7 + y * 13) % 8, S); add(y * 16 + 14, dTree, im, x + sh / 16, y); list[list.length - 1].al = fogged(x * T + 16, y * T + 26, 22, 66); }
      else { const im = Sprites.node(n.k === 'erzstein' ? 'E' + n.res : n.k, S, (x * 5 + y * 3) & 1); add(y * 16 + 14, dImg, im, x * T + 16 - (im.width >> 1) + sh, y * T + T - im.height + 2); if (n.k === 'rune') light(x * T + 16, y * T + 8, 58, COOL, .9, .14); else if (NODES[n.k].tier > 7) light(x * T + 16, y * T + 10, 48, COOL, .55); }
    }
    if (M.weit) Biome.liste(add, see, cx, tm, dt, light, nightV, X0, Y0, X1, Y1, low);
    if (M.zu && M.tor) { const im = Tempel.torbild(), q = M.tor[1]; add(q[1] * 16 + 15, dImg, im, q[0] * T + 16 - (im.width >> 1), q[1] * T + T - im.height); }
    if (M === OM) for (const p of M.putz || []) if (see(p[0] * T - 16, p[1] * T - 30, 64, 66)) add(p[1] * 16 + 13, dPutz, p);
    for (const d of M.deco || []) if (see(d.x * 2 - 150, d.y * 2 - 290, 300, 330)) add(d.y - 2, dDeco, d); for (const n of M.folk || []) if (see(n.x * 2 - 14, n.y * 2 - 40, 28, 44)) add(n.y, dFolk, n); if (M.lights && dkMap()) for (const l of M.lights) light(l.x * 2, l.y * 2, l.r, l.c || WARM, l.a || 1, .06);
    if (M === EARTH) gaeste();
    for (const f of M.f) { if (f.t === 'wander' || f.t === 'camp' && M === EARTH && !unruhig()) continue; if (Gate.label(f) || f.t === 'camp') { if (see(f.x * 2 - 100, f.y * 2 - 180, 200, 200)) { if (f.t === 'stor') add(f.y - 6, dGate, f); else add(f.y - (f.t === 'camp' ? 16 : 3), dSelf, f); } continue; } const open = f.open || G.opened[f.id], im = Sprites.feature(f.t === 'chest' && open ? 'chestopen' : f.k && Figures.FEATURE['rocket_' + f.k] ? 'rocket_' + f.k : f.t, S), x = f.x * 2 - (im.width >> 1), y = f.y * 2 - im.height + (f.t === 'cave' ? 6 : 2); if (!see(x, y, im.width, im.height)) continue; add(f.t === 'down' || f.t === 'up' ? f.y - 14 : f.y - 2, dFeat, im, x, y); if (f.t === 'chest' && !open) light(f.x * 2, f.y * 2 - 12, 56, WARM, .8, .1); if (f.t === 'down') light(f.x * 2, f.y * 2 - 14, 70, WARM, .6); if (f.t === 'gate') light(f.x * 2, f.y * 2 - 50, 170, COOL, .8, .15); }
    for (const m of M.mobs) if (see(m.x * 2 - 80, m.y * 2 - 90, 160, 170)) add(m.y, dMob, m); for (const a of Gate.mates()) add(a.y, dMate, a); Neben.listen(add, see, cx, tm); Sprache.listen(add, see, cx, tm); Verbund.listen(add, see, cx, tm); Familie.listen(add, see, cx, tm); Freizeit.listen(add, see, cx); Schutz.listen(add, see, cx, tm); Malstein.listen(add, see, cx); Stuben.listen(add, see, cx, tm, dt); Not.listen(add, see, cx, tm); Versorg.listen(add, see, cx, tm); Militaer.listen(add, see, cx, tm); Agenten.listen(add, see, cx, tm); Bauzeit.listen(add, see, cx, tm); Anfang.listen(add, see, cx); { const S_ = Krieg.schlacht(); if (S_) for (const u of S_.U) if (see(u.x * 2 - 40, u.y * 2 - 70, 80, 90)) add(u.y, dHeer, u); for (const f of Krieg.fremd.values()) for (const [x, y, tr, d, mv, i] of f.l) if (see(x * 2 - 40, y * 2 - 70, 80, 90)) add(y, dHeer, { x, y, tr, d, mv, fr: tm * 9, c: { id: i, n: '' } }); } add(P.y, dPlayer); const andere = Netz.hier(); for (const q of andere) if (see(q.x * 2 - 40, q.y * 2 - 60, 80, 90)) { add(q.y, dAndere, q); light(q.x * 2, q.y * 2 - 16, M.home ? 120 : 170, WARM, .9); }
    light(P.x * 2, P.y * 2 - 16, (M.home ? 135 : 195) * mult.l * (1 + Math.sin(t * 7) * .02), WARM, 1); if (!M.home) light(P.x * 2, P.y * 2 - 16, 330 * mult.l, [150, 92, 70], .5);
    list.sort((a, b) => a.y - b.y); for (const e of list) e.f(e.a, e.b, e.c, e.al == null ? 1 : e.al), e.al = null;
    if (P.target) { const x = P.target[0] * T, y = P.target[1] * T; cx.fillStyle = '#ffe9b0'; for (const [a, b, c, d] of [[0, 0, 9, 2], [0, 0, 2, 9], [23, 0, 9, 2], [30, 0, 2, 9], [0, 30, 9, 2], [0, 23, 2, 9], [23, 30, 9, 2], [30, 23, 2, 9]]) cx.fillRect(x + a, y + b, c, d); }
    if (M.shots) for (const s of M.shots) { const x = s.x * 2 | 0, y = s.y * 2 | 0; cx.fillStyle = s.c; for (let i = 0; i < 4; i++) cx.fillRect(x - s.vx * i * .012 | 0, y - s.vy * i * .012 | 0, 4 - (i >> 1), 4 - (i >> 1)); cx.fillStyle = '#fff3c0'; cx.fillRect(x + 1, y + 1, 2, 2); light(x, y, 40, s.own ? WARM : FIRE, .8, .2); }
    Tempel.oben(cx, tm, light, FIRE); Verlies.oben(cx, tm); Biome.oben(cx, tm, ox, oy, VW, VH, nightV, low);
    for (const p of parts) { cx.fillStyle = p.c; cx.fillRect(p.x * 2 | 0, p.y * 2 | 0, 3, 3); }
    if (M === EARTH && Opt.get('weather')) weather(w); lighting(w); Bauzeit.balken(cx, mouse && !build ? world(...mouse) : null, text); { const f = !build && nearFeature(); if (f && Gate.label(f)) mark(f); } if (M === EARTH) fireflies(); { const q = !build && (Not.zeiger() || Neben.zeiger() || Agenten.zeiger() || Tutor.target() || Anfang.ziel()); if (q) guide(q.x, q.y); }
    if (build) { const s = BUILD[build.t].s, ok = canPlace(build.t, build.x, build.y, build.move, build.T), h = Sprites.house(build.t, build.move ? build.move.l : 1, S, build.move ? build.move.v : 0, build.move ? build.move.ae : zeitMax()); cx.strokeStyle = 'rgba(255,233,176,.7)'; cx.lineWidth = 2; cx.setLineDash([8, 8]); cx.beginPath(); cx.arc(build.T.x * T + 16, build.T.y * T + 16, townR(build.T) * T + 16, 0, 7); cx.stroke(); cx.setLineDash([]); cx.globalAlpha = .82; cx.drawImage(h.out, build.x * T - 8, build.y * T - 64); cx.globalAlpha = 1; cx.fillStyle = ok ? 'rgba(170,200,60,.42)' : 'rgba(214,52,30,.5)'; cx.fillRect(build.x * T, build.y * T, s * T, s * T); }
    for (const q of andere) text(q.n, q.x * 2 | 0, (q.y * 2 | 0) - (q.ship ? 34 : 42), Netz.farbe(q.id), 8 * (SC < 2 ? 2 : 1));
    for (const s of texts) { cx.globalAlpha = Math.min(1, s.t * 2); text(s.s, s.x * 2 + (s.r ? 12 : 0) | 0, s.y * 2 | 0, s.c || '#fff0d0', 8 * (SC < 2 ? 2 : 1)); if (s.r) cx.drawImage(Sprites.icon(s.r), Math.round(s.x * 2 - 26), Math.round(s.y * 2 - 16)); cx.globalAlpha = 1; }
    if (joy && joy.on) { const q = dpr / SC; cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = .4; cx.strokeStyle = '#fff0d0'; cx.lineWidth = 2; cx.beginPath(); cx.arc(joy.x * q, joy.y * q, 45 * q, 0, 7); cx.stroke(); cx.fillStyle = '#fff0d0'; cx.beginPath(); cx.arc((joy.x + joy.dx * 45) * q, (joy.y + joy.dy * 45) * q, 17 * q, 0, 7); cx.fill(); cx.globalAlpha = 1; }
    if (black > 0) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = `rgba(18,8,8,${Math.min(1, black)})`; cx.fillRect(0, 0, VW, VH); black -= dt * 2.4; }
  }
  const dkMap = () => !M.home || nightV > .05 || M.amb && M.amb[1] < 180;
  function dFeat(im, x, y) { cx.drawImage(im, x, y); if (im.fires && im.fires.length) fires(im.fires, x, y); }
  resize();
  return { render, vorlauf, zoom, world, paths, resize, fade: () => { black = 1.15; roof.clear(); }, night: () => nightV, crowd: () => low ? 12 : mid ? 24 : 40, low: v => { if (v == null) return low; low = v; slowT = v ? 3 : -3; }, info: () => ({ low, SC, VW, VH, ox, oy, dpr, chunks: M.chunks.size, lights: ln, list: list.length }) };
})();
window.View = View;

/* ---------- Zwischenszenen ---------- */
const Scenes = (() => {
  const mix = (a, b, f) => { f = Math.max(0, Math.min(1, f)); const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f))})`; };
  const h = Sprites.hash, FL = ['#facc4e', '#e8902a', '#fff0a8', '#b83c18'];
  function draw(cx, W, H, text) {
    if (scene.film) return Films.draw(cx, W, H); const s = scene, t = s.t, VW = W >> 1, VH = H >> 1, mx = VW >> 1; cx.setTransform(2, 0, 0, 2, 0, 0); cx.imageSmoothingEnabled = false;
    const stars = (a, off = 0) => { for (let i = 0; i < 150; i++) { const x = h(i, 1) * VW, y = (h(i, 2) * VH + off * (1 + h(i, 3))) % VH; cx.fillStyle = `rgba(255,240,208,${a * (.3 + h(i, 4) * .7)})`; cx.fillRect(x, y, h(i, 5) > .9 ? 1.5 : .5, off > 40 ? 3 : h(i, 5) > .9 ? 1.5 : .5); } };
    const sky = (a, b) => { const g = cx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, a); g.addColorStop(1, b); cx.fillStyle = g; cx.fillRect(0, 0, VW, VH + 1); };
    if (s.k === 'launch') {
      const q = Math.max(0, t - 2), alt = q * q * 34, f = alt / 520; sky(mix('#5c4a6a', '#0d070a', f), mix('#f0a050', '#1a0f1c', f)); stars(Math.max(0, f - .3), alt);
      for (let i = 0; i < 11; i++) { const y = (h(i, 7) * VH * 2 - VH + alt * 1.2); if (y < VH && f < 1) { cx.fillStyle = 'rgba(255,224,184,.7)'; const x = h(i, 8) * VW; cx.fillRect(x, y, 36, 5); cx.fillRect(x + 7, y - 4, 20, 5); cx.fillStyle = 'rgba(214,120,90,.6)'; cx.fillRect(x + 3, y + 4, 30, 2); } }
      const gy = VH * .78 + alt; if (gy < VH + 60) { cx.fillStyle = '#4b5a18'; cx.fillRect(0, gy, VW, VH); cx.fillStyle = '#303c0c'; cx.fillRect(0, gy, VW, 2); const p = Sprites.house('rampe', 1).out; cx.drawImage(p, mx - p.width / 4, gy - p.height / 4 - 20, p.width / 2, p.height / 2); }
      if (t > 5.4) { const r = (t - 5.4) * 34, pl = { mond: Art.RAMP.moon, mars: Art.RAMP.mars, astro: Art.RAMP.astro }[s.d]; if (pl) for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y); cx.fillStyle = Art.css(pl[Math.max(1, Math.min(4, 3 - Math.round(y / r * 1.6)))]); cx.fillRect(mx - w, VH * .2 + y, w * 2, 1); } }
      const im = Sprites.feature(Figures.FEATURE['rocket_' + s.d] ? 'rocket_' + s.d : 'rocket'), ry = VH * .78 - im.height / 2 - 6 - Math.min(q * 14, VH * .3), sh = t > 1 && t < 4 ? Math.random() * 1.5 - .75 : 0; if (t > 1) for (let i = 0; i < 60; i++) { cx.fillStyle = FL[i % 4]; const l = Math.random() * 30; cx.fillRect(mx - 4 + Math.random() * 7 + (Math.random() - .5) * l * .2, ry + im.height / 2 - 4 + l, 2, 3); } cx.drawImage(im, mx - im.width / 4 + sh, ry, im.width / 2, im.height / 2);
      if (t < 2) text(String(Math.max(1, 3 - (t * 1.5 | 0))), mx, VH * .3, '#fff0d0', 24); if (t > 8) endScene();
    } else if (s.k === 'warp') {
      cx.fillStyle = '#0d070a'; cx.fillRect(0, 0, VW, VH); for (let i = 0; i < 260; i++) { const a = h(i, 1) * 6.283, r = ((h(i, 2) + t * .5) % 1) ** 2 * VW * .8; cx.fillStyle = ['#d4e8b8', '#429080', '#facc4e', '#fff0d0'][i % 4]; const l = .5 + r / 50; cx.fillRect(mx + Math.cos(a) * r, VH / 2 + Math.sin(a) * r, l * 2, l); } if (t > 4.4) { cx.fillStyle = `rgba(255,244,220,${Math.min(1, (t - 4.4) * 1.6)})`; cx.fillRect(0, 0, VW, VH); } if (t > 5.2) endScene();
    } else {
      sky('#140b1c', '#4b2434'); stars(.9); const on = Math.sin(t * 5) > -.2, sy = VH * .22 | 0; cx.fillStyle = on ? '#fffbe0' : '#6a5a70'; cx.fillRect(mx - 1, sy - 5, 2, 11); cx.fillRect(mx - 5, sy - 1, 11, 2); if (on) { cx.globalAlpha = .4; cx.drawImage(Sprites.glow(255, 226, 150), mx - 40, sy - 40, 80, 80); cx.globalAlpha = 1; }
      const gy = VH * .74 | 0; cx.fillStyle = '#1a2606'; cx.fillRect(0, gy, VW, VH); for (let i = 0; i < 26; i++) { const p = Sprites.tree(0, i % 8, 1), x = h(i, 21) * VW; if (Math.abs(x - mx) < 60) continue; cx.drawImage(p, x - 16, gy - 30 + h(i, 22) * 10, p.width / 2, p.height / 2); } cx.fillStyle = 'rgba(18,8,16,.62)'; cx.fillRect(0, gy - 32, VW, VH);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .55; cx.drawImage(Sprites.glow(255, 140, 50), mx - 90, gy - 66, 180, 170); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; const c = Sprites.house('zentrum', 1).out; cx.drawImage(c, mx - c.width / 4, gy - 44, c.width / 2, c.height / 2); const fl = Sprites.flame((t * 10 | 0) % 8, true); cx.drawImage(fl, mx - 7, gy - 8, 15, 22); cx.drawImage(Sprites.person(0, 2, 0, 2), mx - 40, gy + 2, 13, 18);
      const L = ['Irgendwo, auf einer jungen Welt …', 'Ein Feuer ist fast aus.', 'Und über ihm flackert ein Stern.', 'Immer im selben Takt.']; if (t > 1) text(tr(L[Math.min(3, (t - 1) / 3 | 0)]), mx, VH * .46, '#fff0d0'); if (t > 14) endScene();
    }
  }
  return { draw };
})();
