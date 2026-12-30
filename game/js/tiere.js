'use strict';
/* Haustiere und der eigene Roboter. Sie wohnen im Tierhaus, und wer mag, nimmt eins mit: Dann laeuft es hinterher.
   G.ti = [{ id, k Art, f Farbe, n Name, w Name dessen, dem es folgt }]. Wo ein Tier gerade steht, rechnet jeder Rechner fuer sich. */
const Tiere = (() => {
  const { Buf, RAMP: Q } = Art, memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); }, era = () => Math.max(0, G.age);
  // Art: Name, ab Zeitalter, Farben, wie schnell es Dinge findet
  const A = {
    hund: { n: 'Hund', e: 1, f: [Q.log, Q.dwood, Q.snow, Q.dark], d: 'Findet beim Laufen Sachen und bringt sie dir.' }, katze: { n: 'Katze', e: 1, f: [Q.fallO, Q.slate, Q.snow, Q.dark], d: 'Kommt mit, wenn sie Lust hat. Sie hat fast immer Lust.' },
    huhn: { n: 'Huhn', e: 1, f: [Q.snow, Q.log, Q.fallR], d: 'Schnell, laut und völlig ohne Plan.' }, ziege: { n: 'Ziege', e: 2, f: [Q.snow, Q.hide, Q.dark], d: 'Frisst alles. Wirklich alles. Halte Papier fern.' },
    fuchs: { n: 'Fuchs', e: 3, f: [Q.fallO, Q.snow], d: 'Halb wild. Er hat dich ausgesucht, nicht umgekehrt.' }, papagei: { n: 'Papagei', e: 4, f: [Q.red, Q.teal, Q.blue], d: 'Fliegt neben dir her und erzählt alles weiter.' },
    robo: { n: 'Roboter', e: 7, f: [Q.white], d: 'Selbst gebaut. Piept, wenn er sich freut.' },
  };
  const NAMEN = ['Krümel', 'Funki', 'Mops', 'Wuschel', 'Pfote', 'Socke', 'Muffin', 'Bruno', 'Lotte', 'Pepper', 'Nuss', 'Flocke', 'Momo', 'Rübe', 'Keks', 'Tiger'];
  /* ---------- Bilder: schauen nach rechts, zwei Schritte ---------- */
  function bild(k, f = 0, fr = 0, po) {
    if (k === 'hund') return hund(f, po || (fr ? 'lauf' : 'steh'), fr);
    if (k === 'robo') return robo(Stuben.vt().ro, fr); fr = fr % 4; return once(k + f + fr, () => {
      const b = new Buf(44, 40), R = A[k].f[f] || A[k].f[0], s = [0, 2, 0, -2][fr], u = fr & 1, bein = (x, y, h, r = R) => b.rect(x, y, 3, h, r[1]).rect(x, y, 1, h, r[2]);
      if (k === 'papagei') { const h = u ? -9 : 7; b.ball(20, 20, 8, 7, R).ball(28, 15, 6, 6, R).tex(32, 14, 5, 5, Q.gold, (x, y) => x > 5 - y ? null : .8).rect(29, 13, 2, 2, Q.dark[0]).set(29, 13, Q.white[5]); for (let i = 0; i < 9; i++) b.line(18 - i, 19, 13 - i * 1.4, 19 + h * (1 - i / 14), [R[4], Q.gold[4], Q.blue[3]][i % 3], 2); b.line(13, 23, 3, 30, R[2], 3).line(13, 24, 5, 33, Q.blue[3], 2); return b.outline(.4).canvas(); }
      if (k === 'huhn') { bein(18 + s, 31, 6, Q.gold); bein(23 - s, 31, 6, Q.gold); b.ball(20, 25, 10, 8, R).ball(10, 21, 5, 6, R).ball(29, 17 - u, 5, 6, R).rect(33, 17 - u, 4, 2, Q.gold[4]).rect(30, 15 - u, 2, 2, Q.dark[0]).ball(29, 10 - u, 3, 2, Q.red).rect(32, 20 - u, 2, 3, Q.red[3]); return b.outline(.4).canvas(); }
      const gr = k === 'ziege' ? 2 : 0, y = 24 - gr, kz = k === 'katze', fu = k === 'fuchs'; bein(12 + s, y + 5, 9 + gr); bein(16 - s, y + 5, 9 + gr); bein(25 + s, y + 5, 9 + gr); bein(29 - s, y + 5, 9 + gr);
      b.ball(21, y + 1, 12, kz ? 5.4 : 6.6, R, { hi: .9 }); if (R !== Q.snow && k !== 'ziege') b.ball(27, y + 4, 5, 3, fu ? Q.snow : R, { hi: 1 });
      if (kz) { for (let i = 0; i < 12; i++) b.rect(9 - Math.sin(i * .28) * 4, y - i, 3, 2, R[3]); } else if (fu) b.ball(7, y + 2 + u, 7, 4, R).ball(2, y + 3 + u, 3, 2.4, Q.snow); else b.rect(8, y - 3, 3, 4, R[3]);
      const hx = 34, hy = y - 7 - (u ? 1 : 0); b.ball(hx, hy, 6, 5.6, R).ball(hx + 5, hy + 2, 3.4, 2.8, fu || kz ? Q.snow : R).rect(hx + 7, hy + 1, 2, 2, Q.dark[0]).rect(hx + 1, hy - 1, 2, 2, Q.dark[0]).set(hx + 1, hy - 1, Q.white[5]);
      if (k === 'ziege') { b.line(hx - 2, hy - 5, hx - 7, hy - 11, Q.straw[4], 2).line(hx + 1, hy - 5, hx - 3, hy - 12, Q.straw[3], 2).rect(hx + 5, hy + 5, 2, 4, R[4]); } else for (const o of [-4, 2]) b.tex(hx + o - 1, hy - 10, 6, 7, R, (x, q) => Math.abs(x - 2.5) > q * .5 ? null : q > 3 && x > 1 && x < 4 ? .95 : .6);
      if (k !== 'ziege' && !fu) b.rect(hx - 4, hy + 5, 6, 2, Q.red[3]); return b.outline(.4).canvas();
    });
  }
  /* Hunde koennen mehr: rennen, wedeln, sitzen, sich kratzen, schnuppern, graben, bellen, schlafen. Bilder je Haltung, Fuesse immer auf Zeile 37. */
  const HB = { lauf: 6, steh: 8, sitz: 8, kratz: 4, schnupper: 4, grab: 4, bell: 4, schlaf: 4 };
  function hund(f, po, fr = 0) {
    fr = fr % HB[po]; return once('h' + f + po + fr, () => {
      const b = new Buf(44, 40), R = A.hund.f[f] || A.hund.f[0], w = [0, 3, 6, 3][fr & 3], o = fr & 1;
      const bein = (x, y, x2, y2, fern) => b.line(x, y, x2, y2, R[fern ? 1 : 2], 3).rect(x2, y2, 4, 2, R[fern ? 1 : 3]);
      const kopf = (x, y, { ohr = 0, zu = 0, maul = 0, zunge = 0 } = {}) => {
        b.ball(x, y, 6, 5.6, R).ball(x + 5, y + 2, 3.6, 2.8, R).rect(x + 7, y + 1, 2, 2, Q.dark[0]);
        if (maul) b.rect(x + 4, y + 4, 4, 2, Q.dark[0]).rect(x + 4, y + 6, 3, 1, R[2]); if (zunge) b.rect(x + 4, y + 4, 2, 2 + zunge, Q.red[4]);
        if (zu) b.rect(x, y, 4, 1, Q.dark[0]); else b.rect(x + 1, y - 1, 2, 2, Q.dark[0]).set(x + 1, y - 1, Q.white[5]);
        b.ball(x - 4 - (ohr ? 1 : 0), y - ohr, 2.6 + (ohr ? 1 : 0), 5 - ohr, R, { hi: .5 }).rect(x - 4, y + 5, 6, 2, Q.red[3]).set(x - 1, y + 7, Q.gold[5]);
      };
      if (po === 'lauf') {
        const p = fr / 6 * Math.PI * 2, y = 24 - Math.round(1 + Math.sin(p)), fuss = (x, d, fern) => bein(x, y + 5, Math.round(x + Math.sin(p + d) * 6), Math.round(36 - Math.max(0, Math.cos(p + d)) * 4), fern);
        fuss(14, 2.6, 1); fuss(29, 0, 1); b.line(10, y - 2, 3, y - 6 + (fr % 3) * 2, R[3], 3).ball(21, y + 1, 12, 6.4, R, { hi: .9 }); fuss(11, 3.1); fuss(26, .5); kopf(34, y - 7, { ohr: [0, 1, 2, 2, 1, 0][fr], zunge: 1 + (fr > 2) });
      } else if (po === 'steh' || po === 'bell' || po === 'schnupper') {
        const y = 24, tief = po === 'schnupper'; bein(16, y + 5, 15, 36, 1); bein(29, y + 5, 28, 36, 1); b.line(10, y - 2, 6 - (w >> 1), y - 9 + w, R[3], 3).ball(21, y + 1, 12, 6.6, R, { hi: .9 }); bein(12, y + 5, 11, 36); bein(25, y + 5, 25, 36);
        if (tief) { b.ball(31, y + 3, 4, 5, R); kopf(34 + o, y + 6 + (fr === 2 ? 1 : 0)); } else if (po === 'bell') { b.ball(31, y - 4, 4, 5, R); kopf(33, y - 9 - o, { maul: o, ohr: o }); if (o) b.line(41, y - 13, 43, y - 15, Q.white[5]).line(42, y - 9, 43, y - 9, Q.white[5]).line(41, y - 5, 43, y - 3, Q.white[5]); } else kopf(34, y - 7, { zu: fr === 7, zunge: fr < 5 ? 1 : 0 });
      } else if (po === 'sitz' || po === 'kratz') {
        const k = po === 'kratz', y = k ? 16 + o : 14 + (fr > 5 ? 1 : 0), x = k ? 26 : 28;
        b.line(10, 35, 4 - (w >> 2), 35 - w, R[3], 3); bein(27, 28, 28, 36, 1); b.ball(16, 31, 8, 6.6, R, { hi: .8 }).ball(21, 26, 7, 9.5, R, { hi: .9 }).ball(25, 24, 5, 7, R); bein(23, 28, 24, 36);
        kopf(x, y, k ? { zu: 1 } : { zunge: fr < 6 ? 1 + o : 0 }); if (k) { const fx = [19, 21, 22, 20][fr], fy = [17, 20, 22, 19][fr]; b.line(14, 31, 11, 25, R[0], 5).line(11, 25, fx - 1, fy - 1, R[0], 5).line(15, 32, 12, 26, R[4], 3).line(12, 26, fx, fy, R[4], 3).rect(fx, fy, 4, 3, R[5] || R[4]); } else b.rect(13, 35, 9, 3, R[3]);
      } else if (po === 'grab') {
        bein(15, 27, 14, 36, 1); bein(11, 27, 10, 36); b.line(9, 20, 4 - (w >> 2), 13 + w, R[3], 3).ball(15, 24, 7.6, 6.6, R, { hi: .9 }).ball(23, 28, 8, 5.6, R, { hi: .9 }); bein(26, 31, 31 + (o ? 4 : 0), 36 - (o ? 3 : 0), 1); bein(24, 31, 31 + (o ? 0 : 4), 36 - (o ? 0 : 3)); kopf(32, 27 + o, { ohr: o });
        b.ell(35, 38, 7, 1.4, Q.log[1]); for (let i = 0; i < 9; i++) { const u = ((fr / 4 + i / 9) % 1); const vorn = i % 3 === 0; b.rect(Math.round(vorn ? 36 + u * 6 : 9 - u * 9), Math.round(35 - Math.sin(u * Math.PI) * (6 + i % 4 * 3)), 2, 2, Q.log[2 + i % 3]); }
      } else {
        const g = fr === 1 || fr === 2 ? .8 : 0; b.ball(19, 32 - g * .5, 13, 6 + g, R, { hi: .85 }).ball(11, 33, 6, 5, R, { hi: .8 }).line(6, 34, 13, 37, R[3], 3).rect(25, 36, 11, 2, R[3]); kopf(32, 31, { zu: 1 });
      } return b.outline(.4).canvas();
    });
  }
  // Was ein Hund tut, der ru Sekunden wartet: erst wedeln, dann allerlei, irgendwann schlaeft er ein
  const WAS = ['sitz', 'schnupper', 'sitz', 'kratz', 'steh', 'grab', 'sitz', 'bell', 'schnupper'], haltung = (ru, s) => { if (ru < 1.6) return 'steh'; if (ru > 30) return 'schlaf'; const k = (ru - 1.6) / 4 | 0; if (!k) return 'sitz'; const w = WAS[Art.hash(s, k, 11) * WAS.length | 0]; return w === 'bell' && (ru - 1.6) % 4 > 1.6 ? 'steh' : w; };
  const TAKT = { lauf: 12, steh: 7, sitz: 5, kratz: 12, schnupper: 5, grab: 10, bell: 5, schlaf: 1.6 }, Z_ = () => once('zz', () => { const b = new Buf(9, 9); b.rect(1, 1, 7, 2, Q.white[5]).line(6, 2, 1, 6, Q.white[4], 2).rect(1, 6, 7, 2, Q.white[5]); return b.outline(.3).canvas(); });
  // Roboter: Kopf - Rumpf - Beine - Farbe
  const TEIL = [['Kugelkopf', 'Bildschirm', 'Glasglocke', 'Eimer'], ['Tonne', 'Kasten', 'Kugel', 'Herz'], ['Räder', 'Beine', 'Kette', 'Schwebering'], ['Weiß', 'Gold', 'Rot', 'Türkis', 'Violett', 'Blau']], RF = [Q.white, Q.gold, Q.red, Q.teal, Q.purple, Q.blue];
  const teile = s => { const t = String(s || '0-0-0-0').split('-').map(Number); return TEIL.map((T, i) => t[i] >= 0 && t[i] < T.length ? t[i] : 0); };
  function robo(s, fr = 0) {
    const t = teile(s); fr = fr % 4; return once('ro' + t + fr, () => {
      const b = new Buf(40, 50), R = RF[t[3]], u = fr & 1, y = 34 - u, m = 20;
      if (t[2] === 0) for (const x of [12, 28]) b.ball(x, 42, 5, 5, Q.dark).ball(x, 42, 2, 2, Q.metal); else if (t[2] === 1) for (const [x, d] of [[14, u], [23, 1 - u]]) b.rect(x, 34, 4, 10 - d * 2, Q.metal[3]).rect(x - 1, 43 - d * 2, 7, 3, Q.dark[3]); else if (t[2] === 2) b.tex(8, 37, 25, 10, Q.dark, (a, q) => a < 1 || a > 23 || q < 1 || q > 8 ? .9 : (a + fr) % 4 === 0 ? .2 : .55); else { b.ell(m, 43, 12, 3, Q.teal[5]).ell(m, 41, 13, 3, Q.metal[3]); }
      if (t[1] === 0) b.tex(m - 9, y - 14, 18, 16, R, (a, q) => .9 - a * .035 - (q === 4 || q === 11 ? .25 : 0)); else if (t[1] === 1) b.tex(m - 11, y - 13, 22, 15, R, (a, q) => a < 2 || q < 2 ? .95 : .7 - a * .018).rect(m - 5, y - 9, 10, 6, Q.dark[1]).rect(m - 4, y - 8, 3, 4, Q.teal[5]).rect(m + 1, y - 8, 3, 4, Q.gold[5]); else if (t[1] === 2) b.ball(m, y - 6, 11, 9, R); else b.ball(m - 5, y - 9, 6, 6, R).ball(m + 5, y - 9, 6, 6, R).tex(m - 10, y - 8, 21, 11, R, (a, q) => Math.abs(a - 10) > 10 - q * .9 ? null : .75 - a * .02);
      for (const s of [-1, 1]) b.line(m + s * 11, y - 9, m + s * 14, y - 3 + (s > 0 ? u : 1 - u) * 3, Q.metal[4], 3).ball(m + s * 14 + 1, y - 1, 2.6, 2.6, R);
      const k = y - 22; if (t[0] === 0) b.ball(m, k, 9, 8, R).rect(m - 5, k - 2, 11, 5, Q.dark[1]).rect(m - 3, k - 1, 3, 3, Q.teal[5]).rect(m + 2, k - 1, 3, 3, Q.teal[5]); else if (t[0] === 1) b.tex(m - 10, k - 8, 21, 15, R, () => .8).rect(m - 8, k - 6, 17, 11, Q.dark[1]).rect(m - 5, k - 3, 2, 3, Q.teal[5]).rect(m + 4, k - 3, 2, 3, Q.teal[5]).rect(m - 3, k + 1, 7, 1, Q.teal[5]); else if (t[0] === 2) b.ball(m, k, 9, 9, Q.blue).ball(m, k + 2, 4, 4, Q.gold).rect(m - 9, k + 5, 19, 3, R[4]); else b.tex(m - 8, k - 8, 17, 15, R, (a, q) => Math.abs(a - 8) > 8.5 - q * .22 ? null : .9 - a * .03).rect(m - 5, k - 2, 4, 4, Q.gold[5]).rect(m + 2, k - 2, 4, 4, Q.gold[5]);
      b.rect(m, k - 14, 1, 6, Q.metal[4]).ball(m, k - 15, 2, 2, u ? Q.red : Q.gold); return b.outline(.4).canvas();
    });
  }

  /* ---------- Holen, umbenennen, mitnehmen ---------- */
  const L = () => G.ti = G.ti || [], MAX = 8, meins = () => (G.ti || []).find(t => t.w === G.name);
  function hol(k) { if (L().length >= MAX || !A[k]) return; const frei = NAMEN.filter(n => !L().some(t => t.n === n)), n = frei[Math.random() * frei.length | 0] || A[k].n; G.ti = L().concat([{ id: Math.random() * 1e9 | 0, k, f: Math.random() * A[k].f.length | 0, n, w: '' }]); snd('good'); UI.toast(tr('{N} wohnt jetzt hier.').replace('{N}', n), 'nahrung'); save(); }
  function mit(id) { const t = L().find(t => t.id === id); if (!t) return; const an = t.w === G.name; G.ti = L().map(q => q.id === id ? { ...q, w: an ? '' : G.name } : q.w === G.name ? { ...q, w: '' } : q); snd('good'); if (!an) UI.toast(tr('{N} kommt mit dir.').replace('{N}', t.n), 'star'); save(); }
  UI.kit.VIEWS.tiere = () => {
    const { btn, esc } = UI.kit, url = (k, f) => once('u' + k + f + (k === 'robo' ? teile(Stuben.vt().ro) : ''), () => bild(k, f, 0).toDataURL()), l = L(), img = (k, f) => `<img src="${url(k, f)}" alt="" style="width:88px;height:${k === 'robo' ? 110 : 80}px;image-rendering:pixelated">`;
    return ['Tierhaus', `<p>Tiere kosten nichts und bleiben für immer. Eins davon kann dich begleiten. Unterwegs findet es manchmal etwas.</p><div class="sec"><h3>${tr('Deine Tiere: {A} von {B}').replace('{A}', l.length).replace('{B}', MAX)}</h3><div class="grid">${l.map(t => `<div class="card"><div class="row">${img(t.k, t.f)}<div class="grow"><b translate="no">${esc(t.n)}</b><br><span class="dim">${A[t.k].n}</span>${t.w && t.w !== G.name ? `<br><span class="dim">${tr('Unterwegs mit {N}').replace('{N}', esc(t.w))}</span>` : ''}</div></div><label>Name<input id="tn${t.id}" data-tier="${t.id}" maxlength="14" autocomplete="off" value="${esc(t.n)}"></label>${btn('timit', t.id, t.w === G.name ? 'Bleib hier' : 'Komm mit', { c: t.w === G.name ? 'on' : 'go', on: t.w === G.name })}</div>`).join('') || '<p class="dim">Hier ist es noch ganz still.</p>'}</div></div>${l.length < MAX ? `<div class="sec"><h3>Ein Tier aufnehmen</h3><div class="grid">${Object.keys(A).filter(k => k !== 'robo').map(k => A[k].e > era() ? `<div class="card lock"><h3>${A[k].n}</h3><p class="dim">${tr('Ab: {Z}').replace('{Z}', tr(ERAS[A[k].e].n))}</p></div>` : `<div class="card"><div class="row">${img(k, 0)}<h3 class="grow">${A[k].n}</h3></div><p>${A[k].d}</p>${btn('tihol', k, 'Aufnehmen', { c: 'go' })}</div>`).join('')}</div></div>` : '<p class="dim">Mehr als acht Tiere passen nicht hinein.</p>'}`];
  };
  Object.assign(UI.kit.A, { tihol: k => { hol(k); }, timit: i => { mit(+i); } });
  addEventListener('change', e => { const i = e.target && e.target.dataset && +e.target.dataset.tier; if (!i) return; const n = e.target.value.trim().slice(0, 14); if (n) { G.ti = L().map(t => t.id === i ? { ...t, n } : t); save(); } });

  /* ---------- Hinterherlaufen: das Tier folgt der Spur, darum geht es nie durch Waende ---------- */
  const lauf = new Map(); let fund = 0;
  // Leere Listen gleich anlegen: Sonst schickt zu zweit jeder seine ganze Liste, und eine geht verloren
  function init() { G.ti = G.ti || []; Stuben.vt(); for (const b of G.b) if (b.t === 'garten' && !b.ga) b.ga = [0, 0, 0, 0]; }
  // Hunde schlagen an, wenn jemand Boeses in der Naehe ist. Zu hoeren ist nur der eigene, und nicht zu oft.
  function wache(l, t, dt) {
    if ((l.wt = (l.wt || 0) - dt) <= 0) { l.wt = .4; l.boe = (M.mobs || []).some(m => (m.angry || m.feind) && Math.hypot(m.x - l.x, m.y - l.y) < 150); } const eilt = l.mv || l.ru < .25 && l.fr > 0; if (eilt && !l.mv) l.fr += dt * 9; l.po = eilt ? 'lauf' : l.boe ? 'bell' : l.fre > 0 ? 'steh' : haltung(l.ru, l.rs);
    l.ws = (l.ws || 0) - dt; if (l.po === 'bell' && l.ws <= 0 && t.w === G.name) { l.ws = l.boe ? 2.4 : 25; snd('wuff'); }
  }
  function tick(dt) {
    if (!G || !G.ti || !G.ti.length) { lauf.clear(); return; } const da = new Set(), geht = !M.ship;
    for (const t of G.ti) if (t.w) { let q = null; if (t.w === G.name) q = P; else if (Netz.an) for (const z of Netz.leute.values()) if (z.n === t.w && z.id !== Netz.id() && z.k === M.nk && z.x != null) q = z; if (!q || !geht) continue; da.add(t.id); let l = lauf.get(t.id); if (!l || l.M !== M || Math.hypot(l.x - q.x, l.y - q.y) > 170) { l = { M, x: q.x - 12, y: q.y + 3, s: [], fr: 0, d: 1, mv: 0, z: 0 }; if (fest(l.x, l.y)) { l.x = q.x; l.y = q.y; } lauf.set(t.id, l); }
      const e = l.s[l.s.length - 1]; if (!e || Math.hypot(e[0] - q.x, e[1] - q.y) > 5) { l.s.push([q.x, q.y]); if (l.s.length > 60) l.s.shift(); } const d = Math.hypot(q.x - l.x, q.y - l.y); if (d > 24 || l.mv && d > 17) { while (l.s.length > 1 && Math.hypot(l.s[0][0] - l.x, l.s[0][1] - l.y) < 4) l.s.shift(); const z = l.s[0], a = z[0] - l.x, b = z[1] - l.y, w = Math.hypot(a, b) || 1, v = Math.min(w, dt * (66 + Math.max(0, d - 24) * 3)); l.x += a / w * v; l.y += b / w * v; if (Math.abs(a) > .6) l.d = Math.sign(a); l.mv = 1; l.ru = 0; l.fr += dt * 9; } else { if (l.mv || !l.rs) { l.s = [[q.x, q.y]]; l.rs = (l.rs || t.id % 97) + 1; l.ru = 0; } l.mv = 0; l.z += dt; l.ru += dt; } if (l.fre > 0) l.fre -= dt; if (t.k === 'hund') wache(l, t, dt); }
    for (const i of lauf.keys()) if (!da.has(i)) lauf.delete(i);
    const t = meins(); if (t && P.moving && geht && lauf.has(t.id) && (fund += dt) > 200) { fund = 0; const e = era(), K = Object.keys(MATS[e]).filter(r => G.seen[r] && r !== 'wissen'), r = K[Math.random() * K.length | 0]; if (r) { const n = amount(r, .9 * Math.sqrt(timeFactor(e)), e); gain(r, n, true); snd('muenze'); lauf.get(t.id).fre = 1.6; UI.toast(tr('{N} hat etwas gefunden!').replace('{N}', t.n) + ` +${fmt(n)} ${tr(RES[r].n)}`, r); } }
  }
  let cx = null; const mal = q => {
    const hu_ = q.t.k === 'hund', po = hu_ ? q.po || (q.mv ? 'lauf' : 'steh') : '', im = hu_ ? hund(q.t.f, po, (po === 'lauf' ? q.fr * 1.35 : q.z * TAKT[po]) | 0) : bild(q.t.k, q.t.f, q.mv ? q.fr | 0 : q.t.k === 'papagei' ? q.z * 5 | 0 : 0), x = Math.round(q.x * 2), y = Math.round(q.y * 2), fl = q.t.k === 'papagei' ? 22 + Math.sin(q.z * 3 + q.fr) * 3 | 0 : 0, hu = q.fre > 0 ? Math.abs(Math.sin(q.fre * 9)) * 9 | 0 : !hu_ && !q.mv && Math.sin(q.z * 5) > .93 ? 2 : 0;
    cx.globalAlpha = q.a == null ? 1 : q.a; cx.drawImage(Sprites.shadow(8, 3), x - 8, y - 3); if (q.d < 0) { cx.save(); cx.translate(x, 0); cx.scale(-1, 1); cx.drawImage(im, -(im.width >> 1), y - im.height + 3 - fl - hu); cx.restore(); } else cx.drawImage(im, x - (im.width >> 1), y - im.height + 3 - fl - hu);
    if (po === 'schlaf') for (const o of [0, .5]) { const u = (q.z * .35 + o) % 1; cx.globalAlpha = (q.a == null ? 1 : q.a) * Math.sin(u * Math.PI); cx.drawImage(Z_(), x + q.d * 12 - 4 + Math.round(Math.sin(u * 6) * 3), y - 18 - Math.round(u * 20)); } cx.globalAlpha = 1;
  };
  function listen(add, see, c) { cx = c; if (!G.ti) return; for (const t of G.ti) { const l = lauf.get(t.id); if (l && l.M === M && see(l.x * 2 - 40, l.y * 2 - 60, 80, 70)) add(l.y - .3, mal, { ...l, t }); } }
  // Tiere, die zu Hause sind: tapsen im Raum herum. Haengt nur an der Spielzeit.
  function daheim(add, c, X, Y, B, t0, a) { cx = c; (G.ti || []).filter(t => !t.w).forEach((t, i) => { const pos = k => [B[0] + Art.hash(t.id, k, 3) * B[2], B[1] + Art.hash(t.id, k, 7) * B[3]], u = (t0 + i * 3.1) / 6, k = Math.floor(u), f = Math.min(1, (u - k) * 2.4), p = pos(k), q = pos(k + 1), x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f; add(y, () => mal({ t, x: (X + x) / 2, y: (Y + y) / 2, mv: f < 1, po: t.k !== 'hund' ? '' : f < 1 ? 'lauf' : ['sitz', 'schlaf', 'kratz', 'schnupper', 'steh', 'sitz'][Art.hash(t.id, k, 13) * 6 | 0], fr: t0 * 8, d: q[0] < p[0] ? -1 : 1, z: t0 + i, a })); }); }
  return { A, TEIL, hund, HB, haltung, RF, teile, bild, robo, hol, mit, meins, init, tick, listen, daheim, lauf };
})();
window.Tiere = Tiere;
