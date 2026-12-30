// Physik-Kern: Konstanten, Integratoren, Bahnelemente. Läuft im Browser und in Node (Tests).
export const G0 = 9.81;
export const BODY = {
  earth: { name: 'Erde', R: 6371e3, GM: 3.986e14, g: 9.81, rho0: 1.225, Hs: 8000 },
  moon: { name: 'Mond', R: 1737.4e3, GM: 4.9028e12, g: 1.62, rho0: 0, Hs: 1 },
  mars: { name: 'Mars', R: 3389.5e3, GM: 4.2828e13, g: 3.71, rho0: 0.020, Hs: 11100 },
};
export const R_MOON = 3.844e8, T_MOON = 2.3606e6;

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (lo, hi, step) => { const n = Math.round((hi - lo) / step); return +(lo + Math.floor(f() * (n + 1)) * step).toFixed(6); };
  return f;
}

// Ein RK4-Schritt für Zustand s = [..], Ableitung f(t, s)
export function rk4(f, t, s, h) {
  const n = s.length, k1 = f(t, s), a = new Array(n);
  for (let i = 0; i < n; i++) a[i] = s[i] + h / 2 * k1[i]; const k2 = f(t + h / 2, a.slice());
  for (let i = 0; i < n; i++) a[i] = s[i] + h / 2 * k2[i]; const k3 = f(t + h / 2, a.slice());
  for (let i = 0; i < n; i++) a[i] = s[i] + h * k3[i]; const k4 = f(t + h, a.slice());
  return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

export const kepler = GM => (t, s) => { const r = Math.hypot(s[0], s[1]), k = -GM / (r * r * r); return [s[2], s[3], k * s[0], k * s[1]]; };

export function elements(GM, s) {
  const [x, y, vx, vy] = s, r = Math.hypot(x, y), v2 = vx * vx + vy * vy, E = v2 / 2 - GM / r, h = x * vy - y * vx;
  const e = Math.sqrt(Math.max(0, 1 + 2 * E * h * h / (GM * GM))), p = h * h / GM;
  return { E, h, e, rp: p / (1 + e), ra: e < 1 ? p / (1 - e) : Infinity, a: -GM / (2 * E) };
}

export class Rec { // Flugschreiber
  constructor() { this.samples = []; this.events = []; this.phases = []; this.pace = []; this.last = -1e99; }
  phase(o) { this.phases.push(o); this.last = -1e99; return this.phases.length - 1; }
  add(t, o, every = 0, force) {
    if (!force && t - this.last < every) return; this.last = t;
    this.samples.push(Object.assign({ t, x: 0, y: 0, vx: 0, vy: 0, p: 90, T: 0, m: 0, st: 0, ch: 0, ph: this.phases.length - 1 }, o));
  }
  ev(t, text, type = 'info') { this.events.push({ t, text, type }); }
  run(t0, t1, dur) { if (t1 > t0) this.pace.push([t0, t1, dur]); }
}

// Aufstieg mit Luftwiderstand und Schwerkraftwende (freies Labor)
export function ascent(cfg) {
  const B = BODY[cfg.body], rec = new Rec();
  rec.phase({ body: cfg.body, veh: 'lab', site: cfg.body === 'earth' ? 'cape' : cfg.body, sun: [0.55, 0.62, 0.56], cfg });
  let st = 0, m = cfg.payload + cfg.stages.reduce((a, s) => a + s.dry + s.prop, 0), prop = cfg.stages.map(s => s.prop);
  let s = [0, B.R, 0, 0], t = 0, kicked = false, maxQ = 0, maxG = 0, mode = 'burn', dt = 0.05, sepT = -99, loss = 0, ideal = 0, dragLoss = 0;
  const S0 = cfg.stages[0]; const twr = S0.F / (m * B.g);
  if (twr <= 1) {
    for (let i = 0; i <= 80; i++) rec.add(i / 10, { y: B.R, T: S0.F, m }); rec.run(0, 8, 8);
    rec.ev(0, 'Zündung'); rec.ev(3, 'Der Schub ist kleiner als das Gewicht', 'bad');
    return Object.assign(rec, { result: { ok: false, title: 'Kein Abheben', text: 'Das Schub-Gewichts-Verhältnis ist kleiner als 1. Mehr Schub oder weniger Masse hilft.' }, stats: { twr } });
  }
  rec.ev(0, 'Zündung und Abheben', 'good');
  const goal = B.R + cfg.alt * 1000; let circ = false, apoSeen = false, over = null, hmax = 0;
  const thrustOn = () => mode === 'burn' && st < cfg.stages.length && prop[st] > 0;
  let endT = 1e9, paceMark = 0;
  while (t < 20000) {
    const r = Math.hypot(s[0], s[1]), h = r - B.R, ux = s[0] / r, uy = s[1] / r, hx = uy, hy = -ux;
    const v = Math.hypot(s[2], s[3]), vr = s[2] * ux + s[3] * uy, vh = s[2] * hx + s[3] * hy;
    hmax = Math.max(hmax, h);
    if (h < -1 && t > 1) { over = 'crash'; break; }
    let el = null; if (h > (B.rho0 ? 40e3 : 3e3)) el = elements(B.GM, s);
    // Steuerung: senkrecht, Kick, dann der Bahn folgen
    let gam = v > 1 ? Math.atan2(vr, vh) * 180 / Math.PI : 90, pitch;
    if (!kicked && v < cfg.kickV) pitch = 90; else {
      if (!kicked) { kicked = true; rec.ev(t, 'Schwerkraftwende beginnt'); }
      pitch = Math.min(90 - cfg.kick * Math.min(1, (v - cfg.kickV) / 25), v > cfg.kickV + 60 ? gam : 90);
      if (el && mode === 'burn' && !circ && gam < 12 && h < goal - B.R) pitch = Math.max(pitch, Math.min(35, 25 * (1 - h / (goal - B.R)) + 4));
    }
    if (mode === 'burn' && el && el.ra >= goal && !circ) { mode = 'coast'; rec.ev(t, 'Triebwerk aus: Gipfelpunkt erreicht die Zielhöhe', 'good'); rec.run(paceMark, t, Math.min(45, 12 + t / 14)); paceMark = t; }
    if (mode === 'coast' && !circ) {
      pitch = gam;
      if (el) {
        const vA = el.h !== 0 ? Math.abs(el.h) / el.ra : 0, need = Math.sqrt(B.GM / el.ra) - vA, F = st < cfg.stages.length ? cfg.stages[st].F : 0;
        const tb = F ? m * need / F : 0, toA = vr / (B.GM / r / r - vh * vh / r);
        if (F && prop[st] > 0 && (toA < tb / 2 || vr <= 0) && need > 1) { mode = 'burn'; circ = true; rec.ev(t, 'Zündung am Gipfelpunkt: Kreisbahn', 'info'); rec.run(paceMark, t, 7); paceMark = t; }
      }
    }
    if (circ && mode === 'burn') { pitch = Math.max(-25, Math.min(25, -vr * 0.12)); if (el && (el.rp - B.R > (goal - B.R) * 0.93 || (v > Math.sqrt(B.GM / r)))) { mode = 'orbit'; rec.ev(t, 'Umlaufbahn erreicht', 'good'); rec.run(paceMark, t, 10); paceMark = t; endT = t + 2 * Math.PI * Math.sqrt(Math.pow(r, 3) / B.GM) * 0.6; } }
    if (mode === 'orbit') pitch = gam;
    const on = thrustOn(), S = cfg.stages[st], F = on ? S.F : 0, ve = S ? S.isp * G0 : 1;
    const rho = B.rho0 * Math.exp(-Math.max(0, h) / B.Hs), q = 0.5 * rho * v * v; maxQ = Math.max(maxQ, q);
    const pr = pitch * Math.PI / 180, dx = Math.cos(pr) * hx + Math.sin(pr) * ux, dy = Math.cos(pr) * hy + Math.sin(pr) * uy;
    const A = Math.PI * cfg.r * cfg.r, D = q * 0.35 * A;
    maxG = Math.max(maxG, F / m / G0);
    rec.add(t, { x: s[0], y: s[1], vx: s[2], vy: s[3], p: pitch, T: F, m, st, q }, mode === 'orbit' ? 20 : mode === 'coast' ? 1 : 0.25);
    dt = mode === 'orbit' ? 4 : mode === 'coast' && h > 80e3 ? 0.5 : 0.05;
    if (on) { const need = F / ve * dt; if (need > prop[st]) dt = Math.max(1e-4, prop[st] / (F / ve)); }
    s = rk4((_, z) => {
      const rr = Math.hypot(z[0], z[1]), k = -B.GM / rr ** 3, w = Math.hypot(z[2], z[3]) || 1;
      return [z[2], z[3], k * z[0] + F / m * dx - D / m * z[2] / w, k * z[1] + F / m * dy - D / m * z[3] / w];
    }, t, s, dt);
    if (on) { const dm = Math.min(prop[st], F / ve * dt); ideal += F / m * dt; loss += B.GM / r / r * Math.sin(Math.max(0, gam) * Math.PI / 180) * dt; dragLoss += D / m * dt; prop[st] -= dm; m -= dm; }
    t += dt;
    if (mode === 'burn' && st < cfg.stages.length && prop[st] <= 1e-6) {
      if (st + 1 < cfg.stages.length) { m -= cfg.stages[st].dry; st++; sepT = t; rec.ev(t, 'Stufentrennung ' + st, 'info'); }
      else { mode = 'empty'; rec.ev(t, 'Treibstoff verbraucht', 'warn'); rec.run(paceMark, t, circ ? 8 : Math.min(45, 12 + t / 14)); paceMark = t; }
    }
    if (mode === 'empty') { const e2 = elements(B.GM, s); if (e2.e >= 1) { over = 'escape'; if (t > paceMark + 1500) break; } else if (e2.rp > B.R + (B.rho0 ? 120e3 : 8e3)) { mode = 'orbit'; endT = t + 4000; } }
    if (mode === 'orbit' && t > endT) { over = 'orbit'; break; }
    if (s.some(z => !isFinite(z))) { over = 'crash'; break; }
  }
  const el = elements(B.GM, s); rec.run(paceMark, t, over === 'orbit' ? 14 : 12);
  const stats = { twr, maxQ, maxG, ideal, loss, dragLoss, apo: Math.min(el.ra - B.R, 1e10), peri: el.rp - B.R, hmax, e: el.e };
  let result;
  if (over === 'orbit') result = { ok: true, title: 'Umlaufbahn erreicht', text: 'Deine Rakete kreist um ' + (cfg.body === 'earth' ? 'die Erde' : 'den ' + B.name) + '.' };
  else if (over === 'escape') result = { ok: true, title: 'Fluchtgeschwindigkeit', text: 'Deine Rakete war so schnell, dass sie nicht mehr zurückkommt.' };
  else { rec.ev(t, 'Aufprall', 'bad'); rec.crash = t; result = { ok: false, title: 'Zurück am Boden', text: 'Für eine Umlaufbahn hat es nicht gereicht. Schau dir an, wie viel Δv die Gravitation gekostet hat, und probiere mehr Treibstoff oder einen anderen Kickwinkel.' }; }
  return Object.assign(rec, { result, stats });
}
