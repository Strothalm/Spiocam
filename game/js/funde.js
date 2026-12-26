'use strict';
/* Kurze Fundszenen: Truhe geht auf, neues Material, neues Werkzeug. Nur wer es findet, sieht sie; ueberspringen geht mit einem Tipp.
   Fund.zeige({ bild: 'r:kupfer' | 'g:tool:3' | 'b:haus', n Name, d Text, lied, truhe: { r: Menge }, gross grosser Schatz, i Knopf ins Nachschlagefenster }) stellt sie in eine Reihe. */
const Fund = (() => {
  const { W, H, Buf, Q, once, schrift, funken } = Spiel, reihe = []; let warte = 0;
  const gross = (b, k) => { const c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(b, 0, 0, c.width, c.height); return c; };
  const bildVon = b => once('fund' + b + G.age, () => { const [a, k, t] = b.split(':'); if (a === 'v') return gross(Verlies.kleinBild(k), 2); if (a === 'a') return k.startsWith('rute') ? Angeln.ganz(+k.slice(4)) : Angeln.fischBild(k); if (a === 'g') return Spiel.BILD.kopf(k, +t); if (a === 'b') return Sprites.house(k, 1, 0, 0).out; return gross(Sprites.icon(k), 3); });
  const truheBild = auf => once('truhe' + auf, () => {
    const b = new Buf(190, 170); b.shadow(95, 158, 78, 9); b.tex(14, 82, 162, 72, Q.wood, (x, y) => .78 - y * .005 - (y % 18 < 2 ? .28 : 0) - x * .0016 + (Art.hash(x >> 3, y / 18 | 0, 2) - .5) * .1); for (const x of [14, 60, 118, 164]) b.tex(x, 80, 12, 76, Q.gold, (a, c) => .9 - a * .05 - (c % 24 < 3 ? .3 : 0));
    if (!auf) { b.tex(10, 34, 170, 50, Q.wood, (x, y) => { const r = 22 - y; if (y < 22 && Math.abs(x - 85) > 85 - r * r * .06) return null; return .95 - y * .009 - (y % 14 < 2 ? .22 : 0); }); for (const x of [14, 60, 118, 164]) b.tex(x, 38, 12, 46, Q.gold, (a, c) => .95 - a * .05); b.tex(10, 78, 170, 9, Q.gold, (x, y) => .9 - y * .06).tex(82, 70, 26, 32, Q.gold, (x, y) => .95 - y * .015).rect(92, 82, 6, 10, Q.dark[0]); }
    else { b.tex(16, 38, 158, 40, Q.dwood, (x, y) => .55 - y * .008 - (y % 11 < 2 ? .2 : 0)); for (const x of [14, 60, 118, 164]) b.tex(x, 38, 12, 40, Q.gold, (a, c) => .55 - a * .03); b.tex(10, 31, 170, 8, Q.gold, () => .85).tex(18, 76, 154, 14, Q.gold, (x, y) => 1 - y * .02).tex(10, 84, 170, 7, Q.gold, (x, y) => .85 - y * .06); }
    return b.outline(.4).canvas();
  });
  const strahlen = (c, x, y, t, a) => { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); for (let i = 0; i < 14; i++) { c.globalAlpha = a * (.1 + (i & 1) * .07); c.fillStyle = i & 1 ? '#ffd45c' : '#ff9a3c'; c.beginPath(); const q = i / 14 * 6.283 + t * .22; c.moveTo(0, 0); c.lineTo(Math.cos(q - .1) * 420, Math.sin(q - .1) * 420); c.lineTo(Math.cos(q + .1) * 420, Math.sin(q + .1) * 420); c.fill(); } const g = c.createRadialGradient(0, 0, 4, 0, 0, 130); g.addColorStop(0, `rgba(255,236,170,${.75 * a})`); g.addColorStop(1, 'rgba(255,160,50,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-140, -140, 280, 280); c.restore(); };
  Spiel.ARTEN.fund = o => {
    let t = 0, ton = 0, ab = o.truhe ? (o.gross ? 2.2 : 1.7) : .15; const L = o.L, dauer = ab + (o.truhe ? o.gross ? 5 : 3.6 : 2.7) + (L.length - 1) * .5; let zu = false;
    return { hint: '', nach: 0, upd(dt, m) { t += dt; if (!ton && t > (o.truhe ? .05 : 0)) { ton = 1; snd(o.truhe ? 'truhe' : o.lied || 'neu', ab - .3); } if (o.truhe && ton < 2 && t > ab - .25) { ton = 2; snd('truheauf', o.gross); } if (t > ab && !zu) { zu = true; if (this.spaet) this.hint = this.spaet; funken(240, 120, '#ffd45c', 50, 200); funken(240, 120, '#fff0a8', 24, 130); } if (m.p) { if (t < ab - .25) t = ab - .25; else if (t > ab + .35) this.fertig = true; } if (t > dauer) this.fertig = true; }, mal(c) {
      const g = c.createRadialGradient(240, 130, 20, 240, 150, 330); g.addColorStop(0, '#6e3415'); g.addColorStop(.55, '#2c120c'); g.addColorStop(1, '#0d0406'); c.fillStyle = g; c.fillRect(0, 0, W, H); const k = Math.max(0, Math.min(1, (t - ab) / .5)), e = 1 - (1 - k) ** 3;
      if (o.truhe) { const auf = t > ab - .25, v = Math.min(1, t / (ab - .25)), wackel = !auf && t > .35 ? Math.sin(t * 46) * (1 + v * v * 5) : 0, b = truheBild(auf), y = 128 + e * 62; if (auf) strahlen(c, 240, y - 6, t, Math.min(1, (t - ab + .25) * 4)); else if (v > .3) strahlen(c, 240, y + 16, t, (v - .3) * .8); c.drawImage(b, 240 - 95 + wackel | 0, y - 62 | 0); const bl = 1 - (t - ab + .25) / .35; if (auf && bl > 0) { c.globalAlpha = bl * .8; c.fillStyle = '#fff3c4'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
      else { strahlen(c, 240, 118, t, Math.min(1, t * 2)); const im = Sprites.person(Math.max(0, G.age), 0, 0, G.hair, false, false); c.drawImage(im, 240 - im.width * 2, 300 - im.height * 4 + 40, im.width * 4, im.height * 4); }
      if (k > 0) { const n = L.length, d = Math.min(120, 380 / n); L.forEach((q, i) => { const r = Math.max(0, Math.min(1, (t - ab - i * .16) / .45)), h = 1 - (1 - r) ** 3; if (!r) return; const b = bildVon(q.bild), s = Math.min(1, (n > 1 ? 78 : 118) / Math.max(b.width, b.height)) * (.3 + h * .7), x = 240 + (i - (n - 1) / 2) * d, y = (o.truhe ? 170 - h * 82 : 170 - h * 66) + Math.sin(t * 2.6 + i) * 3; c.imageSmoothingEnabled = false; c.drawImage(b, x - b.width * s / 2 | 0, y - b.height * s / 2 | 0, b.width * s | 0, b.height * s | 0); if (q.m) schrift(c, '+' + q.m, x, y + 52, 24, '#ffd45c'); }); }
    } };
  };
  function spiel() {
    const o = reihe.shift(); let L = o.truhe ? Object.keys(o.truhe).slice(0, 4).map(r => ({ bild: 'r:' + r, m: fmt(o.truhe[r]) })) : [{ bild: o.bild }], N = [o]; if (!o.truhe) while (reihe.length && !reihe[0].truhe && reihe[0].bild[0] === 'r' && o.bild[0] === 'r' && N.length < 4) { N.push(reihe.shift()); L.push({ bild: N[N.length - 1].bild }); }
    Spiel.los({ titel: '', voll: 1, zu: 'Weiter', phasen: [{ k: 'fund', truhe: o.truhe, gross: o.gross, lied: o.lied, L }], fertig: o.danach, weg: o.danach });
    if (Spiel.an()) { const e = Spiel.el(), h = N.length > 1 ? N.map(q => tr(q.n)).join(', ') : tr(o.n); e.querySelector('.spn').textContent = ''; e.querySelector('h2').textContent = o.kopf ? tr(o.kopf) : ''; Spiel.phase()[o.truhe ? 'spaet' : 'hint'] = h + (N.length === 1 && o.d ? ' – ' + tr(o.d) : ''); }
  }
  const zeige = o => { if (Spiel.auto || G.quiet) return o.danach && o.danach(); if (!Opt.get('films') && !o.truhe) { UI.toast((o.kopf ? tr(o.kopf) + ': ' : '') + tr(o.n), o.bild[0] === 'r' ? o.bild.slice(2) : 'star'); return o.danach && o.danach(); } if (reihe.length < 12) reihe.push(o); };
  // Was man von selbst sieht: erst wenn nichts anderes laeuft und kein Gegner in der Naehe ist
  function tick(dt) { if (!reihe.length || scene || UI.modal() || build) { warte = 0; return; } if (!reihe[0].truhe && M.mobs.some(m => m.feind && Math.hypot(m.x - P.x, m.y - P.y) < 200)) return; if ((warte += dt) > (reihe[0].truhe || reihe[0].bild[0] === 'g' ? 0 : .5)) { warte = 0; spiel(); } }
  // Neues Material: wozu es gut ist, steht dabei
  const material = r => zeige({ bild: 'r:' + r, kopf: 'Neues Material', n: RES[r].n, d: RES[r].d || Lexikon.kurz && Lexikon.kurz(r) || '', lied: 'neu' });
  return { zeige, tick, material, leer: () => { reihe.length = 0; }, offen: () => reihe.length };
})();
window.Fund = Fund;
