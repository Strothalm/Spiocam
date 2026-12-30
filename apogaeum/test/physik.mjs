import { evaluate } from '../spiel/public/js/expr.js';
import { G0, BODY, rk4, kepler, elements, ascent } from '../spiel/public/js/physics.js';
import { MISSIONS, makeParams, solve, simulate, grade, givens } from '../spiel/public/js/missions.js';
let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FEHLER', m); } };
const near = (a, b, r, m) => ok(Math.abs(a - b) <= Math.abs(b) * r, `${m}: ${a} statt ${b}`);
// Parser
const V = { m: 2, g: 9.81, FG: 5 };
for (const [s, x] of [['2+3*4', 14], ['-2^2', -4], ['2^3^2', 512], ['9,81*2', 19.62], ['2m g', 39.24], ['wurzel(16)', 4], ['√16+1', 5], ['3·10⁴', 3e4], ['(2+3)(4)', 20], ['e^(1)', Math.E], ['2e3', 2000], ['sin(30)', .5], ['10^-2', .01], ['8/2/2', 2], ['ln(e)', 1], ['FG²', 25]]) near(evaluate(s, V).value, x, 1e-12, s);
for (const s of ['2+', '(2', '2)', 'x', 'constructor', '1/0', 'alert(1)', '__proto__', '2$']) ok(evaluate(s, V).error, 'soll Fehler geben: ' + s);
// Bekannte Werte
near(Math.sqrt(BODY.earth.GM / (BODY.earth.R + 400e3)), 7672, .001, 'ISS-Bahngeschwindigkeit');
near(BODY.earth.GM / BODY.earth.R ** 2, 9.82, .002, 'g Erde'); near(BODY.moon.GM / BODY.moon.R ** 2, 1.62, .005, 'g Mond'); near(BODY.mars.GM / BODY.mars.R ** 2, 3.72, .005, 'g Mars');
{ const r = 6771e3, v = Math.sqrt(3.986e14 / r), T = 2 * Math.PI * r / v; near(T / 60, 92.4, .005, 'Umlaufzeit 400 km'); let s = [0, r, v * 1.1, 0]; const e0 = elements(3.986e14, s); for (let i = 0; i < 5000; i++) s = rk4(kepler(3.986e14), 0, s, 5); const e1 = elements(3.986e14, s); near(e1.E, e0.E, 1e-8, 'Energieerhaltung'); near(e1.h, e0.h, 1e-8, 'Drehimpulserhaltung'); }
{ const ms = MISSIONS[4], p = { r1: 6371e3 + 185e3, vinf: 830, hp: 110e3 }, a = solve(ms, p); console.log('Mondtransfer', a); near(a.dv1, 3130, .01, 'TLI rund 3,13 km/s'); near(a.tT / 86400, 4.98, .01, 'Hohmann rund 5 Tage'); near(a.phi, 114, .02, 'Vorhaltewinkel'); near(a.dv2, 820, .04, 'LOI'); }
// Kontrolle s7: DGL gegen numerische Lösung
{ const ms = MISSIONS[6]; for (let sd = 1; sd < 30; sd++) { const p = makeParams(ms, sd), a = solve(ms, p), k = .01 * p.cw * a.A; let s = 0, v = p.v0; while (s < a.s) { const h = .0005, q = v + h / 2 * (3.71 - k * v * v / p.m); s += q * h; v += h * (3.71 - k * q * q / p.m); } near(v, 1.05 * a.vE, .002, 's7 DGL'); const Mz = x => p.c * x + a.B / Math.sqrt(x); ok(Mz(a.A) < Mz(a.A * 1.02) && Mz(a.A) < Mz(a.A * .98), 's7 Minimum'); } }
// Jede Mission: richtige (auf 4 Stellen gerundete) Werte gelingen, falsche nicht
for (const ms of MISSIONS) {
  let fail = 0, big = 0, ms0 = Date.now(); const N = ms.id === 'base' ? 60 : 150;
  for (let sd = 1; sd <= N; sd++) {
    const p = makeParams(ms, sd * 7919), g = givens(ms, p), a = {}; const v = { ...g };
    for (const t of ms.tasks) { a[t.id] = +t.sol(v).toPrecision(t.tolF ? 5 : 4); v[t.id] = a[t.id]; }
    const r = simulate(ms, p, a); big = Math.max(big, r.samples.length);
    if (!r.result.ok) { fail++; if (fail < 4) console.log(' ', ms.id, sd, r.result, p, a); }
    if (!grade(ms, p, a, 3).every(x => x.ok)) { fail++; if (fail < 4) console.log('  Bewertung', ms.id, grade(ms, p, a, 3).filter(x => !x.ok)); }
    ok(r.samples.every(s => isFinite(s.x + s.y + s.vx + s.vy + s.p + s.T + s.m)), ms.id + ' NaN');
    ok(r.samples.every((s, i) => !i || s.t >= r.samples[i - 1].t), ms.id + ' Zeitfolge'); ok(r.pace.every((q, i) => q[2] > 0 && (!i || Math.abs(q[0] - r.pace[i - 1][1]) < 2)), ms.id + ' Tempo ' + JSON.stringify(r.pace));
  }
  ok(!fail, `${ms.id}: ${fail}/${N} Musterlösungen scheitern`);
  const p = makeParams(ms, 5), ref = solve(ms, p); const line = [];
  for (const t of ms.tasks) for (const k of [0.8, 1.25]) { const a = { ...ref, [t.id]: ref[t.id] * k }; const r = simulate(ms, p, a); line.push(t.id + '×' + k + '→' + (r.result.ok ? 'ok' : r.result.title)); }
  for (const x of [0, -5, 1e12]) { const a = {}; for (const t of ms.tasks) a[t.id] = x; const r = simulate(ms, p, a); ok(r.result && r.samples.length < 60000 && r.samples.every(s => isFinite(s.y)), ms.id + ' Extremwert ' + x); }
  console.log(ms.id, 'Samples', big, 'Dauer', simulate(ms, p, ref).pace.reduce((q, z) => q + z[2], 0).toFixed(0) + 's', (Date.now() - ms0) + 'ms\n  ', line.join(' | '));
}
const LAB = { body: 'earth', payload: 5000, r: 1.8, alt: 200, kick: 6, kickV: 60, stages: [{ dry: 22000, prop: 400000, F: 7.6e6, isp: 295 }, { dry: 4000, prop: 100000, F: 9.5e5, isp: 345 }] };
for (const kick of [1, 3, 5, 7, 9, 12]) { const r = ascent({ ...LAB, kick }); console.log('Labor', kick, r.result.title, Object.fromEntries(Object.entries(r.stats).map(([k, v]) => [k, +v.toPrecision(4)])), r.samples.length); }
console.log(ascent({ body: 'moon', payload: 500, r: 1.5, alt: 60, kick: 25, kickV: 20, stages: [{ dry: 2200, prop: 5000, F: 30000, isp: 311 }] }).result.title, ascent({ body: 'mars', payload: 500, r: 1.2, alt: 200, kick: 8, kickV: 60, stages: [{ dry: 3000, prop: 25000, F: 220000, isp: 350 }] }).result.title);
console.log(`${n} Prüfungen, ${f} Fehler`); process.exit(f ? 1 : 0);
