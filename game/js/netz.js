'use strict';
/* Mehrspieler. Laeuft nur, wenn die Seite vom Spielserver kommt (server/, setzt window.MEHRSPIELER).
   Alle bauen an einem Reich. Jeder rechnet sein eigenes Spiel und schickt nur, was sich in G geaendert hat; der Server legt die
   Reihenfolge fest. Wirtschaft, Zeit und Zufallsereignisse rechnet immer nur einer, der Leiter. Tiere und Gegner fuehrt der, bei dem
   sie entstanden sind (m.ow leer); bei den anderen laufen sie als Abbild mit (m.ow = Kennung). */
const Netz = (() => {
  const an = !!window.MEHRSPIELER, leute = new Map(); let ws = null, id = 0, leiter = 0, base = null, srv = null, lauf = 0, unterwegs = new Map(), stand = '', grund = '', welt = null, eigen = null, weg = 0, spielt = false, getrennt = false, zu = false, schlange = [], ichT = 0, langsam = 0, wartK = '', zaehl = 0, passwort = '', auf = null, chat = [], adr = [], code = '', raum = false, gezeigt = false, lobby = [], meins = null, plan = null, viele = 8;
  const klon = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v)), ichLeiter = () => !an || leiter === id;
  let marke = ''; try { marke = localStorage.getItem('demiurge.ich') || ''; } catch (e) { /* ohne Speicher gilt sie bis zum Schliessen */ }
  if (an && marke.length < 16) { marke = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('demiurge.ich', marke); } catch (e) { /* siehe oben */ } }
  let spass = '', lpass = '', sfehlt = '', rinfo = null; try { passwort = sessionStorage.getItem('demiurge.pass') || ''; spass = sessionStorage.getItem('demiurge.spass') || ''; lpass = sessionStorage.getItem('demiurge.lpass') || ''; } catch (e) { /* dann fragt das Spiel eben noch mal */ }

  /* ---------- Was wie abgeglichen wird (Pfade mit / getrennt, #12 ist das Element mit der Kennung 12) ---------- */
  const EIGEN = new Set(['name', 'hair', 'px', 'py', 'tu', 'last', 'mute', 'lk', 'slot', 'play', 'addons', 'nid', 'quiet', 'lost', 'gt/sqN', 'gt/films', 'gt/told', 'sea/told', 'sea/warn', 'trag']);
  const KEYED = /^(ti|nf\/an|nf\/tot|b|cit|towns|req|nb\/l|gt\/sq|hr\/zug|vs\/w|vbd|ml\/(log|so|sm|gf|fs)|wd\/L|wd\/L\/#[^/]+\/p)$/, PLATZ = /^(sea\/d(\/\d)?|b\/#[^/]+\/ga)$/, PLUS = /^(res\/.+|st\/(rune|chest|kill|camp)|sea\/(d\/\d\/\d|ok)|gt\/(w\/[^/]+\/kill|rel\/.+|rndFree)|kg\/[^/]+\/[rn]|st\/kg|an\/f\/.+|st\/(fisch|nb|auto)|fz\/pl\/.+|nb\/z|nb\/l\/#[^/]+\/p|wd\/[jz]|reqs|sats|towns\/#[^/]+\/(lg\/.+|vr|sw))$/;
  const FLUECHTIG = /^wd\/L\/#[^/]+\/p\/#[^/]+\/(x|y|d|fr|mv)$/, LEITER = /^(towns\/#[^/]+\/(lg\/.+|vr|hu)|vs\/w\/#[^/]+\/ue\/da|ml\/dz\/[^/]+\/da|hr\/zug\/#[^/]+\/f|nf\/t|nf\/alt|citT|reqT|nb\/t|gt\/raidT|wd\/t|gt\/sq\/#[^/]+\/(p|trav)|cit\/#[^/]+\/xp)$/;
  const KT = /^kt\/[^/]+\/[^/]+$/, oder = (a, b) => { if (!a || a.length !== b.length) return b; let r = ''; for (let i = 0; i < b.length; i++) r += a[i] === '1' || b[i] === '1' ? '1' : '0'; return r; };
  const nicht = p => EIGEN.has(p) || p.length > 8 && p[0] === 'w' && FLUECHTIG.test(p) || (p === 'time' ? !ichLeiter() || !langsam : ichLeiter() && !langsam && LEITER.test(p));
  function diff(a, b, pf, o) {
    for (const k in b) {
      const p = pf + k, y = b[k], x = a[k]; if (y === undefined || y === x || nicht(p)) continue;
      if (typeof y !== 'object' || y === null) {
        if (typeof y === 'number' && PLUS.test(p)) { const d = y - (x || 0); if (Math.abs(d) > 1e-9) { o.push(['+', p, d]); a[k] = y; } } else if (KT.test(p) && x && x.length === y.length) { o.push(['|', p, y]); a[k] = y; } else if (y !== y || y === null && x === undefined) continue; else { o.push(['=', p, y]); a[k] = y; }
      } else if (KEYED.test(p) && Array.isArray(x)) {
        const alt = new Map(x.map(e => [e.id, e])); for (const e of y) { const v = alt.get(e.id), q = p + '/#' + e.id; if (v) { alt.delete(e.id); diff(v, e, q + '/', o); } else { const n = klon(e); o.push(['=', q, n]); x.push(klon(n)); } } if (alt.size) { for (const i of alt.keys()) o.push(['-', p + '/#' + i]); a[k] = x.filter(e => !alt.has(e.id)); }
      } else if (x === undefined || x === null || typeof x !== 'object' || Array.isArray(y) && !(PLATZ.test(p) && y.length >= x.length)) { const s = JSON.stringify(y); if (s !== JSON.stringify(x)) { o.push(['=', p, JSON.parse(s)]); a[k] = JSON.parse(s); } } else diff(x, y, p + '/', o);
    }
    if (!Array.isArray(b)) for (const k in a) if ((b[k] === undefined) && a[k] !== undefined && !nicht(pf + k)) { if (typeof a[k] === 'number' && PLUS.test(pf + k)) continue; o.push(['-', pf + k]); delete a[k]; }
  }
  const finde = (o, k) => Array.isArray(o) && k[0] === '#' ? o.find(e => String(e.id) === k.slice(1)) : o[k];
  function hol(o, p) { for (const k of p.split('/')) { if (o == null) return undefined; o = finde(o, k); } return o; }
  function setz(o, p, v, del) {   // aendert an Ort und Stelle, damit Verweise auf Haeuser und Buerger gueltig bleiben
    const t = p.split('/'), k = t.pop(); for (const s of t) { o = finde(o, s); if (o == null) return false; } if (typeof o !== 'object') return false;
    if (Array.isArray(o) && k[0] === '#') { const i = o.findIndex(e => String(e.id) === k.slice(1)); if (del) { if (i >= 0) o.splice(i, 1); } else if (i < 0) o.push(v); else { for (const q in o[i]) if (!(q in v)) delete o[i][q]; Object.assign(o[i], v); } } else if (del) delete o[k]; else o[k] = v; return true;
  }

  /* ---------- Senden ---------- */
  const los = m => { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; };
  function abgleich() {
    if (!spielt || getrennt || !base || ws.readyState !== 1 || unterwegs.size > 40) return; langsam = 0; if (++zaehl % 12 === 0) langsam = 1;
    const o = []; try { diff(base, G, '', o); } catch (e) { console.error('Abgleich', e); } if (!o.length) return; const m = { p: new Set(), d: new Map() }; for (const x of o) { m.p.add(x[1]); if (x[0] === '+') m.d.set(x[1], x[2]); } unterwegs.set(++lauf, m); los({ t: 'op', n: lauf, o });
  }
  /* ---------- Empfangen ---------- */
  let neu = new Set(), alteQ = 0;
  function uebernimm(m) {
    const mein = m.von === id, u = mein ? unterwegs.get(m.n) : null; if (mein) unterwegs.delete(m.n);
    for (const [p, v] of m.o) {
      const del = v === undefined;
      if (!del && typeof v === 'number' && PLUS.test(p)) { const alt = hol(srv, p) || 0; setz(srv, p, v); const k = v - alt - (u && u.d.get(p) || 0); if (Math.abs(k) > 1e-9) { setz(G, p, (hol(G, p) || 0) + k); setz(base, p, (hol(base, p) || 0) + k); if (!mein) neu.add(p); } continue; }
      setz(srv, p, klon(v), del); if (/^kt/.test(p) && !del) {   // entdecktes Land vereinen, nie ueberschreiben
        if (KT.test(p)) { const w = p.split('/')[1]; if (!G.kt[w]) G.kt[w] = {}; if (!base.kt) base.kt = {}; if (!base.kt[w]) base.kt[w] = {}; if (!mein) { setz(G, p, oder(hol(G, p), v)); setz(base, p, v); ktRev++; } continue; }
        if (!mein) { const W = p === 'kt' ? v : { [p.split('/')[1]]: v }; if (!base.kt) base.kt = {}; for (const w in W) { const g = G.kt[w] || (G.kt[w] = {}); for (const k in W[w]) g[k] = oder(g[k], W[w][k]); base.kt[w] = klon(W[w]); } ktRev++; } continue;
      } if (mein) continue;
      if (p === 'time') { base.time = v; if (Math.abs(G.time - v) > .6) G.time = v; continue; } if ([...unterwegs.values()].some(q => q.p.has(p))) continue;
      const g = hol(G, p), b = hol(base, p), lokal = !del && typeof v !== 'object' && g !== undefined && typeof g !== 'object' && g !== b; setz(base, p, klon(v), del); if (!lokal) setz(G, p, klon(v), del); neu.add(p);
    }
  }
  // Nach fremden Aenderungen: Karte, Werte und Geschichte nachziehen
  function nachher() {
    if (!neu.size || !spielt) return; const L = [...neu]; neu = new Set(); const hat = r => L.some(p => r.test(p)); window.WORKSHOP_STYLE = G.line.hand;
    if (hat(/^towns|^vbd|^kg(\/[^/]+\/st)?$|^b\/#[^/]+(\/(x|y|t|c|m))?$/)) { if (P.haus && !G.b.includes(P.haus)) stop(); rebuild(); if (build) { build.T = G.towns.find(t => t.id === build.T.id) || G.towns[0]; if (build.move && !G.b.includes(build.move)) { build = null; UI.buildBar(); } } if (hits(P.x, P.y)) unstick(); if (P.in && !G.b.includes(P.in)) P.in = null; }
    if (hat(/^(b|line|tech|gt\/(rooms|relics|rel)|sats|wd\/z)/)) recalc();
    if (ichLeiter() && hat(/^b\/#/)) doppelt();
    if (G.ml && G.ml.log && hat(/^ml\/log/)) G.ml.log.sort((x, y) => y.t - x.t || y.id - x.id);   // neueste Meldung oben, bei allen gleich
    for (const l in G.line) if (L.includes('line/' + l)) UI.toast(LINES[l].n + ': ' + LINES[l].st[Math.max(0, G.line[l])], LINES[l].i);
    if (L.includes('age')) { recalc(); rebuild(); Films.era(G.age); snd('era', G.age); } if (L.includes('q')) { for (let i = alteQ; i < G.q; i++) if (STORY[i]) UI.toast(tr('Geschafft: ') + UI.kit.fill(STORY[i].g).replace(/&quot;/g, '"').replace(/&amp;/g, '&'), 'star'); for (let i = alteQ + 1; i <= G.q; i++) if (STORY[i]) UI.story(i === G.q ? Anfang.jetzt() : STORY[i]); } else if (L.some(p => /^zw(\/|$)/.test(p) && G.zw && G.zw[p.slice(3)] === 2)) { const id = L.find(p => /^zw\//.test(p) && G.zw[p.slice(3)] === 2).slice(3); UI.toast(tr('Geschafft: ') + tr(Anfang.ZZ[id].g), 'star'); if (Anfang.jetzt()) UI.story(Anfang.jetzt()); } alteQ = G.q;
    if (L.includes('sea/i')) UI.season(G.sea.i & 3); if (hat(/^gt\//)) Gate.abgleich(); if (hat(/^wd\/L/)) Wander.abgleich(); if (L.includes('won') && G.won && !scene) { scene = { k: 'end', t: 0 }; UI.close(); }
  }

  // Haben zwei im selben Augenblick auf denselben Fleck gebaut, bleibt das aeltere Haus. Fuer das andere gibt es alles zurueck.
  function doppelt() {
    const da = new Map(), weg = new Set(); for (const b of G.b) for (let y = 0; y < BUILD[b.t].s; y++) for (let x = 0; x < BUILD[b.t].s; x++) { const k = (b.m || '') + ':' + (b.x + x) + ',' + (b.y + y), o = da.get(k); if (!o) da.set(k, b); else if (o !== b && !weg.has(o)) weg.add(b); }
    if (weg.size) { HOERT.dop(); ev({ a: 'dop' }); }
    for (const b of weg) if (rohbau(b)) Bauzeit.abbruch(b); else if (b.t !== 'zentrum') { const c = levelCost(b.t, b.l); demolish(b); for (const r in c) G.res[r] = (G.res[r] || 0) + c[r] - Math.floor(c[r] / 2); }
  }

  /* ---------- Karten: wer ist wo? ---------- */
  const karteVon = m => m === EARTH ? 'erde' : m.id === 'bunker' ? 'bunker' : m.tempel != null ? 'tempel.' + m.tempel : m.verlies ? 'verlies.' + m.verlies : m.sector ? 'raum.' + m.sector : m.depth ? `hoehle.${P.cave ? P.cave.id : 0}.${m.depth}` : m.welt ? m.id : 'ziel.' + m.kind;
  const ort = i => i === id ? M && M.nk : (leute.get(i) || {}).k, da = k => [...leute.values()].filter(q => q.k === k), hier = () => an && spielt && M ? da(M.nk).filter(q => q.id !== id && q.x != null) : [];
  const wirtVon = k => { const l = da(k); return l.length ? l.reduce((a, b) => a.e < b.e ? a : b).id : 0; }, wirt = () => !an || !!M && wirtVon(M.nk) === id, wartet = () => !!wartK;
  function betrete(m) { if (!an) return; m.nk = karteVon(m); m.mobs = m.mobs.filter(x => !x.ow); if (!spielt) return; wartK = m.nk; fernT = 0; los({ t: 'karte', k: m.nk }); }
  function leuteNeu(l, lt) {
    const alt = new Map(leute); leute.clear(); for (const q of l) leute.set(q.id, Object.assign(alt.get(q.id) || {}, q, { h: /^\d+$/.test(q.h) ? +q.h : q.h }, alt.has(q.id) && alt.get(q.id).k !== q.k ? { x: null } : {})); leiter = lt; if (!spielt || !M) return;
    const ich = leute.get(id); if (wartK && ich && ich.k === wartK) { wartK = ''; if (M !== EARTH && wirtVon(M.nk) !== id) M.mobs = []; }   // hier ist schon jemand: seine Gegner gelten
    for (const q of leute.values()) if (q.id !== id && q.k === M.nk && (!alt.has(q.id) || alt.get(q.id) && altK.get(q.id) !== q.k)) { if (wirtVon(M.nk) === id && M !== EARTH) ev({ a: 'stand', k: M.nk, n: knoten(), c: M.f.filter(f => f.open).map(f => [f.x, f.y]) }, { an: q.id }); posT = mobT = 0; allesT = 0; }
    altK.clear(); for (const q of leute.values()) altK.set(q.id, q.k); const w = wirtVon(M.nk); for (const m of M.mobs) if (m.ow && ort(m.ow) !== M.nk) m.ow = w === id ? 0 : w;
  }
  const altK = new Map(), knoten = () => { const o = [], t = Math.max(0, G.time); if (M.weit) { for (const [i, d] of M.weit.tote) if (d > t) o.push([i, Math.min(1e15, Math.round(d))]); } else for (let i = 0; i < M.o.length; i++) { const n = M.o[i]; if (n && n.dead > t) o.push([i, Math.min(1e15, Math.round(n.dead))]); } return o; };

  /* ---------- Bewegung, Tiere und Gegner ---------- */
  let posT = 0, fernT = 0, mobT = 0, allesT = 0; const r1 = v => Math.round(v * 10) / 10;
  const ev = (d, o = {}) => { if (an && spielt) los({ t: 'ev', d, ...o }); };
  function takt(dt) {   // jedes Bild
    if (!an || !spielt) return; if (neu.size) nachher(); const q = hier(); posT -= dt; mobT -= dt; allesT -= dt; fernT -= dt;
    for (const m of q) { const d = Math.hypot(m.zx - m.x, m.zy - m.y), s = d > 90 ? 1 : Math.min(1, dt * 11); m.x += (m.zx - m.x) * s; m.y += (m.zy - m.y) * s; m.moving = m.mv || d > 2; m.fr = m.moving ? (m.fr || 0) + dt * 9 : 0; m.swing = Math.max(0, (m.swing || 0) - dt); }
    const jetzt = performance.now(); if (q.length || M.mobs.some(m => m.ow)) M.mobs = M.mobs.filter(m => !m.ow || jetzt - m.ts < (M === EARTH ? 2500 : 6000));
    if (posT < 0 && q.length) { posT = .1; const d = lage(); if (mobT < 0 && !wartK) { mobT = .14; const alles = allesT < 0; if (alles) allesT = 2; const l = M.mobs.filter(m => !m.ow && (alles && M !== EARTH || q.some(p => Math.hypot(p.x - m.x, p.y - m.y) < 560))); if (l.length) d.m = l.slice(0, 160).map(mobAls); } los({ t: 'pos', k: M.nk, d }); }
    if (fernT < 0) { fernT = 1.5; los({ t: 'pos', d: lage() }); uebergabe(q); }
  }
  const lage = () => ({ k: M.nk, x: r1(P.x), y: r1(P.y), d: P.dir, mv: P.moving ? 1 : 0, s: P.swing > .06 ? 1 : 0, ...(M.ship ? { sh: M.ship, a: r1(P.a || 0) } : {}) });
  const mobAls = m => { if (!m.nr) m.nr = id + '.' + ++lauf; const o = [m.nr, m.k, r1(m.x), r1(m.y), Math.round(m.hp / m.max * 1000) / 1000, m.lv, (m.feind ? 1 : 0) | (m.boss ? 2 : 0) | (m.angry ? 4 : 0) | (m.raid ? 8 : 0) | (m.mini ? 16 : 0), Math.round(m.max * 100) / 100]; if (m.name || m.camp || m.wd || m.kg) o.push(m.name || 0, m.camp || 0, m.wd || 0, m.kg || 0); return o; };
  function posVon(q, d) {
    if (d.k !== q.k) return; if (q.x == null) { q.x = d.x; q.y = d.y; } q.zx = d.x; q.zy = d.y; q.dir = d.d; q.mv = d.mv; if (d.s && !(q.swing > 0)) q.swing = .34; q.ship = d.sh; q.a = d.a; if (M.nk !== d.k || !d.m || wartK) return; const t = performance.now(), L = new Map(M.mobs.filter(m => m.nr).map(m => [m.nr, m]));
    for (const e of d.m) { let m = L.get(e[0]); if (m && !m.ow) continue; if (!MOBINFO[e[1]]) continue; if (!m) { m = mkMob(e[1], e[2], e[3], e[5]); m.nr = e[0]; M.mobs.push(m); } m.ow = q.id; m.ts = t; m.zx = e[2]; m.zy = e[3]; m.max = e[7]; m.hp = e[4] * e[7]; const f = e[6]; if (f & 1) m.feind = 1; if (f & 2) m.boss = 1; m.angry = f & 4 ? 1 : 0; if (f & 8) m.raid = 1; if (f & 16) m.mini = 1; if (e[8]) m.name = e[8]; if (e[9]) m.camp = e[9]; if (e[10]) m.wd = e[10]; if (e[11]) m.kg = e[11]; }
  }
  // Gegner folgen dem, der naeher dran ist. Laeuft ihr Besitzer weg, bekommt sie der andere.
  function ziel(m) { let z = P, d = Math.hypot(P.x - m.x, P.y - m.y); if (an) for (const q of hier()) { const e = Math.hypot(q.x - m.x, q.y - m.y); if (e < d) { d = e; z = q; } } return z; }
  function uebergabe(q) { if (!M.home) return; for (const p of q) { const l = M.mobs.filter(m => !m.ow && m.feind && Math.hypot(m.x - P.x, m.y - P.y) > 380 && Math.hypot(m.x - p.x, m.y - p.y) < 300); if (l.length) { ev({ a: 'gib', m: l.map(mobAls) }, { an: p.id }); for (const m of l) { m.ow = p.id; m.ts = performance.now(); m.zx = m.x; m.zy = m.y; } } } }
  function geist(m, dt) {   // Abbild eines Gegners, den ein anderer fuehrt
    const I = MOBINFO[m.k], dx = m.zx - m.x, dy = m.zy - m.y, d = Math.hypot(dx, dy), s = d > 120 ? 1 : Math.min(1, dt * 9); m.hurt -= dt; m.fl = (m.fl || 0) - dt; m.an = (m.an || 0) + dt; m.vx = dx * 7; m.vy = dy * 7; if (Math.abs(dx) > 1) m.flip = dx < 0; m.x += dx * s; m.y += dy * s;
    if (I.dmg && Math.hypot(P.x - m.x, P.y - m.y) < (I.boss ? 26 : M.ship ? 16 : 13)) hurt(m);
  }
  const treffer = (m, d, vx = 0, vy = 0) => { m.hurt = .12; m.fl = .12; ev({ a: 'tr', nr: m.nr, d, vx: r1(vx), vy: r1(vy) }, { an: m.ow }); };
  const tot = m => { if (m.nr) ev({ a: 'tot', nr: m.nr }, { k: M.nk }); }, knotenWeg = (m, i, dead) => { if (an) ev({ a: 'kn', k: m.nk, i, d: Math.min(1e15, Math.round(dead)) }, m === EARTH ? {} : { k: m.nk }); }, truhe = f => ev({ a: 'ki', x: f.x, y: f.y }, { k: M.nk }), schuss = (x, y, a, sp, o) => { if (an && hier().length) ev({ a: 'sch', x: r1(x), y: r1(y), w: Math.round(a * 100) / 100, sp, c: o.c, f: o.own ? 0 : [o.m.k, o.m.lv] }, { k: M.nk }); };
  const HOERT = {
    bau: (d, q) => Bauzeit.hoer(d, q),
    film: (d, q) => { if (d.s) seher.set(q.id, { k: d.k, v: d.s === 2 }); else seher.delete(q.id); }, rede: d => UI.rede(d.k, d.i), torfilm: () => Films.play('erwachen'),
    dop: () => UI.toast('Zwei haben zugleich auf denselben Fleck gebaut. Das ältere Haus bleibt, das Material für das andere kommt zurück.', 'build'),
    tr: (d) => { const m = M.mobs.find(m => m.nr === d.nr && !m.ow); if (!m || !(d.d > 0)) return; m.hp -= d.d; m.hurt = m.boss || MOBINFO[m.k].boss ? 0 : .15; m.fl = .12; m.angry = 1; if (d.vx || d.vy) { m.vx = d.vx; m.vy = d.vy; } if (m.hp <= 0) killMob(m); },
    tot: (d) => { const m = M.mobs.find(m => m.nr === d.nr); if (!m) return; M.mobs.splice(M.mobs.indexOf(m), 1); Krieg.gegnerTot(m); burst(m.x, m.y, '#e8604c', 12); if (P.hunt === m && MOBINFO[m.k].boss) P.hunt = null; },
    gib: (d, q) => { if (!M.home) return; for (const e of d.m) { let m = M.mobs.find(m => m.nr === e[0]); if (!m) { posVon(q, { ...q, k: q.k, x: q.zx, y: q.zy, m: [e] }); m = M.mobs.find(m => m.nr === e[0]); } if (m) m.ow = 0; } },
    kn: (d) => { const m = d.k === 'erde' ? EARTH : M.nk === d.k ? M : null, n = m && oB(m, d.i); if (m) stirbt(m, d.i, d.d); if (n && n.k !== 'block') { n.dead = d.d; n.hp = 0; if (m === M) burst((d.i % m.w) * 16 + 8, (d.i / m.w | 0) * 16 + 8, RES[n.res] ? RES[n.res].c[1] : '#d9c39a', 6); } },
    ki: (d) => { const f = M.f.find(f => f.t === 'chest' && Math.abs(f.x - d.x) < 2 && Math.abs(f.y - d.y) < 2); if (f) f.open = true; },
    sch: (d) => { (M.shots || (M.shots = [])).push({ x: d.x, y: d.y, vx: Math.cos(d.w) * d.sp, vy: Math.sin(d.w) * d.sp, t: 1.6, geist: 1, own: d.f ? 0 : 1, d: 0, c: d.c, m: d.f && MOBINFO[d.f[0]] ? { k: d.f[0], lv: d.f[1] } : null }); if (Math.hypot(d.x - P.x, d.y - P.y) < 220) snd(d.f ? 'fire2' : 'fire'); },
    stand: (d) => { if (M.nk !== d.k) return; if (M.weit) M.weit.merke(d.n); else for (const [i, t] of d.n) if (M.o[i]) { M.o[i].dead = t; M.o[i].hp = 0; } for (const [x, y] of d.c) HOERT.ki({ x, y }); },
    mw: d => Schutz.hoer(d), tw: d => { if (wirt()) Tempel.welle(d.n | 0); }, raid: (d) => { const T = G.towns.find(t => t.id === d.T) || G.towns[0]; Gate.ueberfall(d.gate, T, d.n); }, tor: (d, q) => Gate.torFremd(d.d, q.id), torhebel: () => { if (Gate.fuehrt()) Gate.schildZu(); }, torruf: d => Gate.torRuf(+d.s || 0), sieg: () => { if (M.ship) Gate.heimflug(); }, kg: d => Koenig.gefallen(d.id, d.n | 0), heer: (d, q) => Krieg.fremdes(q.id, d.l || []), hran: d => { if (d.d) Krieg.kommt(d.d); }, mlmord: () => { if (!Militaer.attentat() && !scene) UI.toast('Etwas raschelt im Gebüsch. Dann ist es wieder still.', 'star'); }, mlfilm: d => { if (/^gr(sieg|fall)$/.test(d.f)) Militaer.film(d.f, d.d || {}); },
  };

  /* ---------- Verbindung ---------- */
  function verbinde() {
    if (!an) return; clearTimeout(auf); if (stand !== 'host') stand = 'verbinde'; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch (e) { return spaeter(); } const w = ws;
    w.onopen = () => w.send(JSON.stringify({ t: 'hallo', pass: passwort, spass, lpass, ich: marke })); w.onclose = () => { if (w === ws) spaeter(); }; w.onmessage = e => { if (w !== ws) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } const f = SAGT[m.t]; if (f) f(m); };
  }
  function spaeter() { if (zu) return; anhalt = 0; if (spielt) { getrennt = true; banner(); } else if (stand !== 'fragt') { stand = 'weg'; Menu.neu(); } auf = setTimeout(verbinde, 2000); }
  function banner() { let b = document.getElementById('netzweg'); if (!getrennt) return b && b.remove(); if (!b) { b = document.createElement('div'); b.id = 'netzweg'; b.innerHTML = '<div class="mbox"><div class="body"><p></p></div></div>'; UI.kit.root.append(b); } if (!b.querySelector('button') && window.demiurge && window.demiurge.heim) { const k = document.createElement('button'); k.textContent = tr('Zurück zum Einzelspieler'); k.onclick = () => window.demiurge.heim(); b.querySelector('.body').append(k); } b.querySelector('p').textContent = anhalt ? tr('Die Verbindung des Hosts ist weg. Das Spiel hält an und wartet noch {A} Sekunden.').replace('{A}', Math.max(0, Math.ceil((anhalt - performance.now()) / 1000))) : tr(grund || 'Verbindung verloren. Ich versuche es gleich wieder.'); }
  const GRUND = { lpasswort: '', lfalsch: 'Das Passwort stimmt nicht.', raus: 'Der Gastgeber hat dich aus diesem Spiel geworfen.', spasswort: '', sfalsch: 'Das Passwort stimmt nicht.', passwort: '', falsch: 'Das Passwort stimmt nicht.', warten: 'Zu viele falsche Versuche. Warte bitte zehn Minuten.', voll: 'Der Server ist voll.', host: 'Der Host ist gerade nicht in dieser Welt. Sobald er da ist, geht es los.', hostweg: 'Der Host hat das Spiel verlassen. Eure Welt ist gespeichert.', doppelt: 'Du spielst schon in einem anderen Fenster weiter.', welt: 'Mit diesem Spielstand kann der Server nichts anfangen.', kaputt: 'Dieses Spiel lässt sich gerade nicht öffnen.', kennung: 'Der Browser speichert nichts für diese Seite. Ohne das geht es nicht.' };
  let anhalt = 0, uhr = 0, ging = false;
  function heim() { ging = true; if (window.demiurge && window.demiurge.heim) return window.demiurge.heim(); try { sessionStorage.removeItem('demiurge.pass'); } catch (e) { /* egal */ } location.replace(location.pathname); }
  function gehe() { if (an && ws && !ging) { ging = true; zu = true; if (spielt) los({ t: 'ich', d: persoenlich() }); los({ t: 'tschuess' }); } }   // geht der Host, ist die Runde fuer alle zu
  const merkeS = () => { try { sessionStorage.setItem('demiurge.spass', spass); sessionStorage.setItem('demiurge.lpass', lpass); } catch (e) { /* egal */ } };
  // Kopfzeilen fuer /runde. Das Passwort geht als reines ASCII, damit Umlaute heil bleiben
  const kopf = () => ({ 'X-Demiurge': '1', 'X-Demiurge-Ich': marke, ...(spass ? { 'X-Demiurge-Passwort': JSON.stringify(spass).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) } : {}) });
  const SAGT = {
    ade: () => {}, runde: m => { rinfo = { art: m.art || '', name: m.name || '', raus: m.raus || null }; if (spielt) UI.netz(); else Menu.neu(); }, pause: m => { if (!spielt) return; anhalt = performance.now() + m.s * 1000; getrennt = true; banner(); clearInterval(uhr); uhr = setInterval(() => anhalt ? banner() : clearInterval(uhr), 1000); },
    weiter: () => { anhalt = 0; clearInterval(uhr); if (spielt) { getrennt = false; banner(); UI.toast('Der Host ist wieder da. Weiter geht es!', 'star'); } },
    nein: m => { raum = !!m.raum; sfehlt = /^s(passwort|falsch)$/.test(m.s) ? 's' : /^l(passwort|falsch)$/.test(m.s) ? 'l' : ''; if (sfehlt !== 's' && spass) merkeS(); grund = raum && m.s === 'falsch' ? 'Diesen Code gibt es nicht. Schau noch mal genau hin.' : GRUND[m.s] || ''; if (m.s === 'host') { zu = true; stand = 'host'; Menu.neu(); auf = setTimeout(() => { if (stand === 'host') { zu = false; verbinde(); } }, 5000); return; } if (m.s === 'hostweg') { zu = true; anhalt = 0; clearInterval(uhr); if (spielt) { getrennt = true; banner(); } else { stand = 'ende'; Menu.neu(); } setTimeout(heim, 5000); return; } if (m.s === 'voll' && !spielt) { stand = 'weg'; return Menu.neu(); } zu = true; if (sfehlt || m.s === 'passwort' || m.s === 'falsch' || m.s === 'warten') { stand = 'fragt'; if (spielt) { getrennt = true; banner(); } else Menu.neu(); } else { stand = 'ende'; if (spielt) { getrennt = true; banner(); } else Menu.neu(); } },
    will: m => { anhalt = 0; clearInterval(uhr); if (stand === 'host') stand = 'bereit'; id = m.id; welt = m.welt; if (m.ich) eigen = m.ich; weg = m.weg; if (m.adr) adr = m.adr; code = m.code || ''; raum = !!code; grund = ''; viele = m.max || viele; lobbyNeu(m.lobby); merkeS(); try { sessionStorage.setItem('demiurge.pass', passwort); } catch (e) { /* egal */ } leuteNeu(m.leute, m.leiter); stand = 'bereit'; if (spielt) { sichere(); getrennt = false; banner(); if (welt) lade(true); else { spielt = false; Menu.title(); } } else if (welt && m.start && meins) { eigen = { ...(eigen || {}), name: meins.n, hair: meins.h }; Menu.los(() => { lade(false, m.film); if (m.film) UI.auftakt(); }); } else if (started && welt) lade(); else { if (!welt && meins) bereit(meins.n, meins.h); Menu.neu(!!welt); } },
    los: () => { if (!plan) return; const w = plan; plan = null; Menu.los(() => { const [g, frisch] = w(); neueWelt(g, frisch); }); },
    angelegt: () => { srv = klon(base); mitspielen(); if (auftakt) { auftakt = false; UI.auftakt(); } }, op: m => { if (!spielt) { if (welt) for (const [p, v] of m.o) setz(welt, p, v, v === undefined); return; } if (srv) uebernimm(m); },
    leute: m => { const vor = [...leute.values()]; leuteNeu(m.l, m.leiter); lobbyNeu(m.lobby); if (spielt) for (const q of vor) if (!leute.has(q.id) && q.id !== id) zeile(0, tr('{N} ist gegangen').replace('{N}', q.n)); if (!spielt) Menu.neu(); },
    kommt: m => { if (spielt) { if (scene && scene.alle) film(scene.alle, scene.will ? 2 : 1); zeile(0, tr('{N} ist da').replace('{N}', m.n)); snd('good'); } }, chat: m => { zeile(m.n, m.s); snd('talk'); },
    pos: m => { const q = leute.get(m.von); if (q && spielt) { const k = q.k; if (m.d.k === k) posVon(q, m.d); } }, ev: m => { const q = leute.get(m.von), f = HOERT[m.d && m.d.a]; if (q && f && spielt && M) try { f(m.d, q); } catch (e) { console.error('Ereignis', m.d.a, e); } },
  };

  const schreib = c => /^[A-Z0-9]{6}$/.test(c) ? c.slice(0, 3) + '-' + c.slice(3) : c;

  /* ---------- Lobby: alle suchen ihre Figur aus, dann beginnt der Gastgeber ---------- */
  function lobbyNeu(l) { const vor = lobby.length; lobby = (l || []).map(q => ({ ...q, h: /^\d+$/.test(q.h) ? +q.h : q.h })); if (!spielt && vor && lobby.length > vor) snd('good'); }
  const gast = () => (lobby.find(q => q.g) || {}).id === id;
  function bereit(n, h) { meins = n == null ? null : { n, h }; los({ t: 'bereit', n: n || '', h: String(h || 0), v: !!meins }); }
  function beginne(w) { plan = w; los({ t: 'los' }); }   // w: () => [Spielstand, frisch]

  /* ---------- Filme gemeinsam: uebersprungen wird erst, wenn alle Zuschauer wollen ---------- */
  const seher = new Map();
  function film(k, s) { if (!an || !spielt) return; if (s) seher.set(id, { k, v: s === 2 }); else seher.delete(id); ev({ a: 'film', k, s }); }
  function zuschauer(k) { const l = [...seher].filter(([i, z]) => z.k === k && (i === id || leute.has(i))); return { n: Math.max(1, l.length), v: l.filter(([, z]) => z.v).length }; }

  /* ---------- Welt betreten ---------- */
  const persoenlich = () => ({ name: G.name, hair: G.hair, px: Math.round(M === EARTH ? P.x : G.px || 0), py: Math.round(M === EARTH ? P.y : G.py || 0), tu: G.tu, lk: G.lk, play: Math.round(G.play || 0), told: G.gt.told, films: G.gt.films, st: G.sea.told, trag: G.trag, wv: 1 });
  function sichere() { if (G && spielt) eigen = klon(persoenlich()); }
  function mische(w) { let e = eigen || {}; if (w.wv && !e.wv && e.px) e = { ...e, px: e.px + OFF * 16, py: e.py + OFF * 16 }; for (const k of ['tu', 'lk', 'px', 'py', 'play', 'quiet', 'lost', 'trag']) delete w[k]; if (e.trag && typeof e.trag === 'object') w.trag = e.trag; Object.assign(w, { name: e.name || 'Funke', hair: e.hair || 0, px: e.px || 0, py: e.py || 0, play: e.play || 0 }); if (e.tu) w.tu = e.tu; if (e.lk != null) w.lk = e.lk; w.nid = 5e5 + id * 1e5; w.req = (w.req || []).map((q, i) => q.id ? q : { ...q, id: i + 1 }); if (w.gt) { w.gt.told = e.told == null ? w.gt.q : e.told; w.gt.films = e.films || {}; w.gt.sqN = id * 1000; } if (w.sea) { w.sea.told = e.st || 0; delete w.sea.warn; } w.last = Date.now() - (leiter === id ? weg * 1000 : 0); return w; }
  function lade(wieder, film) {   // Welt vom Server oeffnen
    unterwegs.clear(); neu.clear(); M = null; srv = klon(welt); base = klon(welt); const g = mische(klon(welt)); welt = null; spielt = false; UI.begin(g, false); mitspielen(); if (!wieder && !film) UI.toast(tr('Willkommen in {S}').replace('{S}', G.town), 'home');
  }
  function mitspielen() { spielt = true; alteQ = G.q; stand = 'spielt'; M.nk = karteVon(M); wartK = M.nk; lahm_ = false; los({ t: 'da', n: G.name, h: String(G.hair), k: M.nk }); los({ t: 'ich', d: persoenlich() }); if (document.hidden) los({ t: 'sicht', v: false }); UI.netz(); if (code && !gezeigt) { gezeigt = true; zeile(0, tr('Code für deine Freunde') + ': ' + schreib(code)); } }
  let auftakt = false, lahm_ = false;
  function neueWelt(g, frisch) { auftakt = frisch; UI.begin(g, false); G.nid = Math.max(G.nid, 5e5 + id * 1e5); G.gt.sqN = Math.max(G.gt.sqN || 1, id * 1000); G.req.forEach((q, i) => { q.id = q.id || i + 1; }); base = klon(G); los({ t: 'neu', welt: base, v: !!frisch }); }
  function beitreten(n, h) { const erst = !(eigen && eigen.name); eigen = { ...(eigen || {}), name: n, hair: h }; lade(false, erst); if (erst) Films.play('intro', { allein: 1 }); }   // wer spaeter dazukommt, sieht den Vorspann fuer sich

  /* ---------- Gespraech und Mitspieler ---------- */
  function zeile(n, s) { chat.push([n, s]); if (chat.length > 60) chat.shift(); const l = UI.kit.$('#plog'); if (l) { l.innerHTML = verlauf(); l.scrollTop = 1e6; } const c = UI.kit.$('#chat'); if (!c) return; const d = document.createElement('p'); if (n) { const b = document.createElement('b'); b.textContent = n + ': '; d.append(b); } else d.className = 'dim'; d.translate = false; d.append(s); c.append(d); while (c.children.length > 6) c.firstChild.remove(); setTimeout(() => d.remove(), 14000); }
  const verlauf = () => chat.slice(-30).map(([n, s]) => n ? `<p translate="no"><b>${UI.kit.esc(n)}:</b> ${UI.kit.esc(s)}</p>` : `<p class="dim" translate="no">${UI.kit.esc(s)}</p>`).join('');
  const sag = s => { if (s) los({ t: 'chat', s }); };
  function wo(q) { const k = q.k || 'erde'; if (k === 'erde') { const T = q.x != null && G.towns.filter(t => t.m === 'erde').sort((a, b) => Math.hypot(a.x * 16 - q.x, a.y * 16 - q.y) - Math.hypot(b.x * 16 - q.x, b.y * 16 - q.y))[0]; return T && Math.hypot(T.x * 16 - q.x, T.y * 16 - q.y) < 500 ? T.n : tr('Unterwegs'); } if (k === 'bunker') return tr('Torbunker'); const [a, b, c] = k.split('.'); return a === 'verlies' ? tr((Verlies.ART[b.split('-')[0]] || {}).n || 'Unterwegs') : a === 'tempel' ? tr('Tempel') : a === 'hoehle' ? tr('Höhle') + ' ' + c : a === 'raum' ? tr((SECTORS.find(s => s.id === b) || {}).n || 'Weltraum') : a === 'ziel' ? tr(DEST[b] ? DEST[b].n : b) : tr(weltOf(k).n); }
  function zu_(i) {   // zu einem Mitspieler springen
    const q = leute.get(i); if (!q || q.x == null) return UI.toast('Gerade unterwegs. Versuch es gleich noch mal.'); UI.close(); const k = q.k, x = q.zx, y = q.zy + 6, [a, b, c] = k.split('.'); if (k === M.nk && !M.ship) { P.x = x; P.y = y; stop(); unstick(); cam.x = x; cam.y = y; View.fade(); return; } if (M.ship) return UI.toast('Erst musst du wieder landen.');
    if (k === 'erde') enter(EARTH, x, y); else if (k === 'bunker') { Gate.toBunker(); } else if (a === 'hoehle') { const f = hoehleVon(+b); if (!f) return; P.cave = f; toCave(+c); if (M.nk === k) { P.x = x; P.y = y; unstick(); } } else if (a === 'verlies' || a === 'tempel') return UI.toast('Dort musst du selbst durch den Eingang gehen.'); else if (a === 'raum') return UI.toast('Dorthin kommst du nur mit dem Schiff.'); else enter(a === 'ziel' ? genPlanet(G.seed, b) : Gate.mapOf(k), x, y);
  }
  if (an) {
    setInterval(abgleich, 350); setInterval(() => { if (spielt && !getrennt) los({ t: 'ich', d: persoenlich() }); }, 8000);
    addEventListener('pagehide', gehe);
    document.addEventListener('visibilitychange', () => { if (spielt) los({ t: 'sicht', v: !document.hidden }); });
    let vor = performance.now(); setInterval(() => { const t = performance.now(), el = Math.min(600, (t - vor) / 1000); vor = t; if (!spielt || getrennt || !document.hidden || leiter !== id) return; G.time += el; for (let r = el; r > 0; r -= 10) economy(Math.min(10, r)); Season.tick(el); Wander.tick(el); if (neu.size) nachher(); }, 1000);   // Fenster verdeckt und sonst niemand da: die Wirtschaft laeuft weiter
  }
  return {
    an, id: () => id, leiter: ichLeiter, verbinde, ich: () => { if (spielt) los({ t: 'ich', d: persoenlich() }); }, laeuft: () => spielt && !getrennt, takt, betrete, wartet, wirt, hier, ort, ziel, geist, treffer, tot, knotenWeg, truhe, schuss, ev, sag, wo, zu: zu_, leute, verlauf, adressen: () => adr.length ? adr : [location.origin], pass: () => passwort, code: () => schreib(code), raum: () => raum,
    stand: () => stand, grund: () => grund, frei: () => stand === 'bereit' && !welt, eigen: () => eigen, beitreten, bereit, beginne, gast, film, zuschauer, lobby: () => lobby, ichBereit: () => !!meins, viele: () => viele, passwort: (p, s, l) => { passwort = p; if (s != null) spass = s; lpass = l || ''; zu = false; verbinde(); }, spasswort: s => { if (sfehlt === 'l') lpass = s; else spass = s; zu = false; verbinde(); }, runde: () => rinfo, art: (a, n, p) => los({ t: 'art', s: a, n, pass: p || '' }), raus: i => los({ t: 'raus', an: i }), rein: (i, n) => los({ t: 'rein', an: i, s: n }), sfehlt: () => sfehlt, kopf, gehe, kraft: v => { if (spielt && v !== lahm_) { lahm_ = v; los({ t: 'lahm', v }); } }, nochmal: () => { zu = false; grund = ''; verbinde(); }, farbe: i => ['#ffd45c', '#8fe0d0', '#f7a08a', '#b9e06a', '#d8a8ff', '#ffb35c', '#9cc8ff', '#ff9cc0'][i % 8],
    test: () => ({ base, srv, G, unterwegs: unterwegs.size, leiter, id }),
  };
})();
window.Netz = Netz;
