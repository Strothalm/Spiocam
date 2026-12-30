// Bahnkarte und Höhenverlauf (2D)
import { BODY, R_MOON } from './physics.js';
const COL = { earth: ['#2d6fb8', '#0d2748'], moon: ['#a9a9a6', '#47474a'], mars: ['#c56f45', '#4d2316'] };
export function drawMap(cv, rec, s, t) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, ph = rec.phases[s.ph], B = BODY[ph.body], S = rec.samples, k = W / 520; g.fillStyle = '#080c14'; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
  const orbit = !ph.site || ((ph.veh === 'lab' || ph.veh === 'big') && Math.hypot(s.x, s.y) - B.R > 60e3);
  if (!orbit) { // Höhe über Zeit
    const P = S.filter(q => q.ph === s.ph), t0 = P[0].t, t1 = P[P.length - 1].t, h = q => Math.hypot(q.x, q.y) - B.R, v = q => Math.hypot(q.vx, q.vy), hm = Math.max(1, ...P.map(h)) * 1.12, vm = Math.max(1, ...P.map(v)) * 1.12, X = q => 14 * k + (q.t - t0) / (t1 - t0) * (W - 28 * k), Yh = q => H - 16 * k - h(q) / hm * (H - 34 * k), Yv = q => H - 16 * k - v(q) / vm * (H - 34 * k);
    g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; for (let i = 1; i < 5; i++) { const y = H * i / 5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (const [Y, c] of [[Yv, '#7fd1ff'], [Yh, '#ff9a4d']]) { for (const past of [0, 1]) { g.globalAlpha = past ? 1 : .22; g.strokeStyle = c; g.lineWidth = 3 * k; g.beginPath(); let on = 0; for (const q of P) { if (past && q.t > t) break; g[on++ ? 'lineTo' : 'moveTo'](X(q), Y(q)); } g.stroke(); } g.globalAlpha = 1; }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X({ t }), Yh(s), 5 * k, 0, 7); g.fill(); g.font = `${15 * k}px B612`; g.fillStyle = '#ff9a4d'; g.fillText('Höhe', 14 * k, 22 * k); g.fillStyle = '#7fd1ff'; g.fillText('Tempo', 66 * k, 22 * k); return 'Höhe und Tempo';
  }
  const P = S.filter(q => q.ph === s.ph), far = ph.other && ph.body === 'earth', r = Math.hypot(s.x, s.y); let ext = Math.max(...P.filter(q => q.t <= t + (far ? 1e9 : 0)).map(q => Math.hypot(q.x, q.y)), r); ext = far ? Math.max(R_MOON * 1.12, Math.min(ext, 9e8)) : Math.max(B.R * 1.25, Math.min(ext * 1.15, B.R * 6));
  const sc = Math.min(W, H) / 2 / ext * .96, X = x => W / 2 + x * sc, Y = y => H / 2 - y * sc, R = Math.max(3 * k, B.R * sc);
  const G = g.createRadialGradient(W / 2 + R * .4, H / 2 - R * .45, 0, W / 2, H / 2, R); G.addColorStop(0, COL[ph.body][0]); G.addColorStop(1, COL[ph.body][1]); g.fillStyle = G; g.beginPath(); g.arc(W / 2, H / 2, R, 0, 7); g.fill(); if (ph.body === 'earth') { g.strokeStyle = 'rgba(120,190,255,.5)'; g.lineWidth = 2 * k; g.stroke(); }
  if (far) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.setLineDash([4 * k, 6 * k]); g.lineWidth = 1.4 * k; g.beginPath(); g.arc(W / 2, H / 2, R_MOON * sc, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#c9c9c4'; g.beginPath(); g.arc(X(s.mx), Y(s.my), 7 * k, 0, 7); g.fill(); g.font = `${14 * k}px B612`; g.fillText('Mond', X(s.mx) + 11 * k, Y(s.my) + 5 * k); }
  for (const past of [0, 1]) { g.globalAlpha = past ? 1 : .25; g.strokeStyle = '#ff9a4d'; g.lineWidth = 2.6 * k; g.beginPath(); let on = 0; for (const q of P) { if (past && q.t > t) break; g[on++ ? 'lineTo' : 'moveTo'](X(q.x), Y(q.y)); } if (past) g.lineTo(X(s.x), Y(s.y)); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(s.x), Y(s.y), 5 * k, 0, 7); g.fill(); return far ? 'Weg zum Mond' : 'Umlaufbahn';
}
