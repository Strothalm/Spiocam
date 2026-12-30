// Alle Missionen: Zahlen, Aufgaben, Musterlösungen und Flugsimulation.
import { G0, BODY, R_MOON, T_MOON, rng, rk4, kepler, elements, Rec } from './physics.js';
const { sqrt, log, exp, PI, cbrt } = Math;
const E = BODY.earth, M = BODY.moon, MA = BODY.mars;
export const ROLES = {
  engine: { name: 'Triebwerk', short: 'TW', color: '#ffb35c', desc: 'Schub, Brenndauer, Ausströmgeschwindigkeit' },
  tanks: { name: 'Tanks & Masse', short: 'TM', color: '#7fd1ff', desc: 'Treibstoff und Gewicht jeder Stufe' },
  path: { name: 'Flugbahn', short: 'FB', color: '#b9a4ff', desc: 'Geschwindigkeiten, Umlaufbahnen, Zeitpunkte' },
  landing: { name: 'Landung', short: 'LA', color: '#86e6b0', desc: 'Bremsmanöver und Aufsetzen' },
};
const RT = ['engine', 'tanks', 'path', 'landing'];
// Zahl für LaTeX
export const N = (v, d) => { if (v == null || !isFinite(v)) return '?'; const a = Math.abs(v); if (d == null) d = a >= 1e4 ? 0 : a >= 100 ? 1 : a >= 1 ? 3 : 4;
  if (a >= 1e9) { const e = Math.floor(Math.log10(a)); return N(v / 10 ** e, 3) + '\\cdot 10^{' + e + '}'; }
  return v.toLocaleString('de-DE', { maximumFractionDigits: d }).replace(/\./g, '\\,').replace(',', '{,}'); };
const num = v => v.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const ok = (title, text) => ({ ok: true, title, text }), bad = (title, text) => ({ ok: false, title, text });
const SUN_DAY = [0.55, 0.62, 0.56];

function noLift(rec, m, F, R = E.R) {
  for (let i = 0; i <= 80; i++) rec.add(i / 10, { y: R, T: F, m }); rec.run(0, 8, 8);
  rec.ev(0, 'Zündung'); rec.ev(3, 'Der Schub reicht nicht, die Rakete bleibt stehen', 'bad');
  rec.result = bad('Kein Abheben', 'Der Schub ist kleiner als die Gewichtskraft. Die Rakete brennt, aber sie steht.'); return rec;
}

export const MISSIONS = [
/* ───────────────────────── 1 ───────────────────────── */
{
  id: 's1', nr: 1, title: 'Erster Start', sub: 'Schub gegen Gewicht', level: 'Klasse 10', topics: 'Kräfte, Beschleunigung', body: 'earth', veh: 'mini',
  goal: p => `Bring die Testrakete mit genau ${num(p.a)} m/s² vom Boden.`,
  story: 'Eine kleine Testrakete steht auf der Rampe. Bevor jemand auf Start drückt, brauchst du eine Zahl: den Schub.',
  lesson: [
    ['Zwei Kräfte', 'Die Erde zieht die Rakete mit der Gewichtskraft nach unten. Das Triebwerk drückt mit dem Schub nach oben. Nur was davon übrig bleibt, beschleunigt die Rakete.', 'F_{\\text{res}} = F - F_G'],
    ['Newtons zweites Gesetz', 'Je schwerer die Rakete, desto mehr Kraft braucht dieselbe Beschleunigung.', 'F_{\\text{res}} = m\\cdot a'],
    ['Gleichmäßig schneller', 'Bei konstanter Beschleunigung wächst die Geschwindigkeit gleichmäßig mit der Zeit, die Höhe dagegen mit dem Quadrat der Zeit.', 'v = a\\cdot t \\qquad h = \\tfrac12\\,a\\,t^2'],
  ],
  simple: 'Vereinfacht: Die Masse bleibt konstant, Luftwiderstand gibt es nicht.',
  params: r => ({ m: r.r(800, 2400, 50), a: r.r(4, 12, 0.5), tb: r.r(8, 14, 1) }),
  given: p => [['m', 'm', p.m, 'kg', 'Masse der Rakete'], ['a', 'a', p.a, 'm/s²', 'gewünschte Beschleunigung'], ['tb', 't_b', p.tb, 's', 'Brenndauer'], ['g', 'g', 9.81, 'm/s²', 'Fallbeschleunigung']],
  tasks: [
    { id: 'FG', tex: 'F_G', unit: 'N', role: 'tanks', q: 'Wie groß ist die Gewichtskraft der Rakete?', hint: 'Jedes Kilogramm wird auf der Erde mit 9,81 N angezogen.', base: 'F_G = m\\cdot g', full: 'F_G = m\\cdot g', sol: v => v.m * v.g, steps: (v, x) => [`F_G = ${N(v.m)}\\cdot 9{,}81 = ${N(x)}\\ \\text{N}`] },
    { id: 'F', tex: 'F', unit: 'N', role: 'engine', q: 'Welchen Schub muss das Triebwerk liefern?', hint: 'Der Schub muss zuerst das Gewicht tragen und dann noch beschleunigen.', base: 'F - F_G = m\\cdot a', full: 'F = F_G + m\\cdot a', sol: v => v.FG + v.m * v.a, steps: (v, x) => ['F = F_G + m\\cdot a', `F = ${N(v.FG)} + ${N(v.m)}\\cdot ${N(v.a)} = ${N(x)}\\ \\text{N}`] },
    { id: 'v', tex: 'v', unit: 'm/s', role: 'path', q: 'Wie schnell ist die Rakete bei Brennschluss?', hint: 'Jede Sekunde kommen a Meter pro Sekunde dazu.', base: 'v = a\\cdot t', full: 'v = a\\cdot t_b', sol: v => v.a * v.tb, steps: (v, x) => [`v = ${N(v.a)}\\cdot ${N(v.tb)} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'h', tex: 'h', unit: 'm', role: 'landing', q: 'Wie hoch ist sie dann?', hint: 'Die Durchschnittsgeschwindigkeit ist halb so groß wie die Endgeschwindigkeit.', base: 'h = \\tfrac12\\,a\\,t^2', full: 'h = \\tfrac12\\cdot a\\cdot t_b^{\\,2}', sol: v => v.a * v.tb ** 2 / 2, steps: (v, x) => [`h = \\tfrac12\\cdot ${N(v.a)}\\cdot ${N(v.tb)}^2 = ${N(x)}\\ \\text{m}`] },
  ],
  sim(p, v) {
    const rec = new Rec(); rec.phase({ body: 'earth', veh: 'mini', site: 'cape', sun: SUN_DAY });
    const F = v.F, m = p.m, a = F / m - G0;
    if (a <= 0.02) return noLift(rec, m, Math.max(0, F));
    rec.ev(0, 'Zündung und Abheben', 'good');
    const burst = a > 30 ? 30 / a * 3 : Infinity;
    let t = 0, h = 0, w = 0, ch = 0, tApo = 0, hApo = 0, vb = 0, hb = 0; const dt = 0.02;
    while (t < 600) {
      const on = t < p.tb;
      rec.add(t, { y: E.R + h, vy: w, T: on ? F : 0, m, ch }, 0.08);
      if (t > burst) { rec.ev(t, 'Zu viel Belastung: Struktur bricht', 'bad'); rec.crash = t; rec.run(0, t, t); rec.result = bad('Rakete zerbrochen', `Mit ${num(a / G0)} g Beschleunigung war der Schub viel zu groß. Die Struktur hat das nicht ausgehalten.`); return rec; }
      if (on && t + dt >= p.tb) { vb = a * p.tb; hb = a * p.tb ** 2 / 2; rec.ev(p.tb, `Brennschluss bei ${num(vb)} m/s`); }
      const acc = on ? a : ch ? -G0 * (1 - (w / 9) ** 2) : -G0;
      h += w * dt + acc * dt * dt / 2; w += acc * dt; if (ch && w < -9) w = -9; t += dt;
      if (!on && w <= 0 && !ch) { ch = 0.01; tApo = t; hApo = h; rec.ev(t, `Gipfelpunkt ${num(h)} m, Fallschirm`, 'good'); }
      if (ch) ch = Math.min(1, ch + dt / 1.5);
      if (h <= 0) break;
    }
    rec.ev(t, 'Gelandet', 'good'); rec.run(0, p.tb, p.tb); rec.run(p.tb, tApo, Math.min(9, tApo - p.tb)); rec.run(tApo, t, Math.min(10, (t - tApo) / 5 + 3));
    const err = Math.abs(a - p.a) / p.a;
    rec.result = err < 0.03 ? ok('Punktgenauer Start', `Beschleunigung ${num(a)} m/s², Brennschluss in ${num(hb)} m Höhe.`)
      : bad('Geflogen, aber daneben', `Die Rakete beschleunigte mit ${num(a)} statt ${num(p.a)} m/s².`);
    return rec;
  },
},
/* ───────────────────────── 2 ───────────────────────── */
{
  id: 's2', nr: 2, title: 'Zielhöhe treffen', sub: 'Brennschluss und Schirm', level: 'Klasse 10', topics: 'Bewegungsgleichungen, quadratische Gleichungen', body: 'earth', veh: 'mini',
  goal: p => `Erreiche genau ${num(p.H)} m Gipfelhöhe und öffne den Fallschirm in ${num(p.hF)} m.`,
  story: 'Die Messsonde soll in einer bestimmten Höhe umkehren. Schaltest du zu früh ab, bleibt sie zu tief. Danach muss der Schirm im richtigen Moment aufgehen.',
  lesson: [
    ['Schwung nimmt sie mit', 'Nach dem Brennschluss steigt die Rakete weiter. Die Gravitation bremst sie, bis sie am Gipfelpunkt kurz stillsteht.', 'h_{\\text{Schwung}} = \\frac{v^2}{2g}'],
    ['Beide Teile zusammen', 'Während der Brenndauer steigt sie um ½at², danach um v²/2g mit v = a·t. Die Summe soll die Zielhöhe ergeben.', 'H = \\tfrac12 a\\,t_b^2 + \\frac{(a\\,t_b)^2}{2g}'],
    ['Quadratische Gleichung', 'Für den freien Flug gilt eine Parabel. Setzt du die Schirmhöhe ein, bekommst du zwei Zeiten: einmal beim Steigen, einmal beim Fallen. Du brauchst die spätere.', 'h_1 + v_1 t - \\tfrac12 g\\,t^2 = h_F'],
  ],
  simple: 'Vereinfacht: konstante Netto-Beschleunigung, kein Luftwiderstand bis zum Schirm.',
  params: r => ({ a: r.r(14, 30, 1), H: r.r(1000, 3000, 100), hF: r.r(300, 500, 50) }),
  given: p => [['a', 'a', p.a, 'm/s²', 'Netto-Beschleunigung im Brennflug'], ['H', 'H', p.H, 'm', 'gewünschte Gipfelhöhe'], ['hF', 'h_F', p.hF, 'm', 'Höhe zum Öffnen des Schirms'], ['g', 'g', 9.81, 'm/s²', 'Fallbeschleunigung']],
  tasks: [
    { id: 'tb', tex: 't_b', unit: 's', role: 'engine', q: 'Wie lange muss das Triebwerk brennen?', hint: 'Klammere t² aus. Dann steht nur noch ein Faktor davor, und du kannst die Wurzel ziehen.', base: 'H = \\tfrac12 a\\,t_b^2 + \\frac{(a\\,t_b)^2}{2g}', full: 't_b = \\sqrt{\\dfrac{2H}{a\\,\\left(1+\\frac{a}{g}\\right)}}', sol: v => sqrt(2 * v.H / (v.a * (1 + v.a / v.g))), steps: (v, x) => ['H = \\tfrac12 a\\,t_b^2\\left(1+\\tfrac{a}{g}\\right)', `t_b = \\sqrt{\\dfrac{2\\cdot ${N(v.H)}}{${N(v.a)}\\cdot(1+${N(v.a / v.g)})}} = ${N(x)}\\ \\text{s}`] },
    { id: 'v1', tex: 'v_1', unit: 'm/s', role: 'path', q: 'Wie schnell ist sie bei Brennschluss?', hint: 'Konstante Beschleunigung mal Zeit.', base: 'v = a\\cdot t', full: 'v_1 = a\\cdot t_b', sol: v => v.a * v.tb, steps: (v, x) => [`v_1 = ${N(v.a)}\\cdot ${N(v.tb)} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'h1', tex: 'h_1', unit: 'm', role: 'tanks', q: 'In welcher Höhe ist Brennschluss?', hint: 'Weg bei konstanter Beschleunigung aus dem Stand.', base: 'h = \\tfrac12 a\\,t^2', full: 'h_1 = \\tfrac12\\cdot a\\cdot t_b^{\\,2}', sol: v => v.a * v.tb ** 2 / 2, steps: (v, x) => [`h_1 = \\tfrac12\\cdot ${N(v.a)}\\cdot ${N(v.tb)}^2 = ${N(x)}\\ \\text{m}`] },
    { id: 'tF', tex: 't_F', unit: 's', role: 'landing', q: 'Wie viele Sekunden nach Brennschluss muss der Schirm öffnen?', hint: 'Bringe alles auf eine Seite und nimm die Lösungsformel. Die größere Lösung gehört zum Fallen.', base: 'h_1 + v_1 t_F - \\tfrac12 g\\,t_F^2 = h_F', full: 't_F = \\dfrac{v_1+\\sqrt{v_1^{\\,2}+2g\\,(h_1-h_F)}}{g}', sol: v => (v.v1 + sqrt(v.v1 ** 2 + 2 * v.g * (v.h1 - v.hF))) / v.g, steps: (v, x) => ['\\tfrac12 g\\,t_F^2 - v_1 t_F - (h_1-h_F) = 0', `t_F = \\dfrac{${N(v.v1)}+\\sqrt{${N(v.v1)}^2+2\\cdot 9{,}81\\cdot(${N(v.h1)}-${N(v.hF)})}}{9{,}81} = ${N(x)}\\ \\text{s}`] },
  ],
  sim(p, v) {
    const rec = new Rec(), m = 900; rec.phase({ body: 'earth', veh: 'mini', site: 'cape', sun: SUN_DAY });
    const F = m * (p.a + G0), tb = Math.max(0, Math.min(v.tb, 40)), tC = tb + Math.max(0, v.tF);
    let t = 0, h = 0, w = 0, ch = 0, apo = 0, tA = 0, hC = null, crash = false, vC = 0; const dt = 0.01;
    rec.ev(0, 'Zündung und Abheben', 'good'); rec.ev(tb, 'Brennschluss');
    const phys = (h0, w0, d, a) => [h0 + w0 * d + a * d * d / 2, w0 + a * d];
    while (t < 900) {
      rec.add(t, { y: E.R + h, vy: w, T: t < tb ? F : 0, m, ch }, 0.08);
      let d = dt; if (t < tb && t + d > tb) d = tb - t; 
      if (t < tb - 1e-9) [h, w] = phys(h, w, d, p.a);
      else if (!ch) [h, w] = phys(h, w, d, -G0);
      else { const a = -G0 + 9.81 * (w / 8) ** 2; w = Math.min(w + Math.min(a, 90) * d, -7.9); h += w * d; ch = Math.min(1, ch + d / 1.2); }
      t += Math.max(d, 1e-6);
      if (w <= 0 && !tA && t > tb) { tA = t; apo = h; rec.ev(t, `Gipfelpunkt ${num(h)} m`, Math.abs(h - p.H) / p.H < 0.025 ? 'good' : 'warn'); }
      if (!ch && t >= tC && t > tb) { ch = 0.02; hC = h; vC = w; if (w > 0) { rec.ev(t, 'Schirm reißt beim Steigen ab', 'bad'); w = Math.min(w, 5); } else rec.ev(t, `Fallschirm offen in ${num(h)} m`, 'good'); }
      if (h <= 0 && t > 0.1) { crash = w < -20; break; }
    }
    if (tb < 0.1) return noLift(rec, m, 0);
    if (crash) { rec.crash = t; rec.ev(t, `Aufprall mit ${num(-w)} m/s`, 'bad'); } else rec.ev(t, 'Weich gelandet', 'good');
    rec.run(0, tb, tb); rec.run(tb, tA, Math.min(10, tA - tb)); rec.run(tA, Math.min(tC, t), Math.min(12, Math.max(0.5, tC - tA))); if (tC < t) rec.run(Math.max(tC, tA), t, 9);
    const e1 = Math.abs(apo - p.H) / p.H, e2 = hC == null ? 9 : Math.abs(hC - p.hF) / p.hF;
    rec.result = crash ? bad('Schirm zu spät', 'Die Sonde schlug auf, bevor der Fallschirm sie bremsen konnte.')
      : vC > 0 ? bad('Schirm zu früh', 'Der Schirm öffnete noch beim Steigen. Du hast vermutlich die kleinere Lösung der quadratischen Gleichung erwischt.')
      : e1 > 0.025 ? bad('Zielhöhe verfehlt', `Der Gipfelpunkt lag bei ${num(apo)} m statt ${num(p.H)} m.`)
      : e2 > 0.2 ? bad('Schirmhöhe verfehlt', `Der Schirm öffnete in ${num(hC)} m statt ${num(p.hF)} m.`)
      : ok('Zielhöhe getroffen', `Gipfelpunkt ${num(apo)} m, Schirm in ${num(hC)} m.`);
    return rec;
  },
},
/* ───────────────────────── 3 ───────────────────────── */
{
  id: 's3', nr: 3, title: 'Mehrstufenrakete', sub: 'Die Raketengleichung', level: 'Oberstufe', topics: 'Logarithmus, Exponentialfunktion', body: 'earth', veh: 'two',
  goal: p => `Bring ${num(p.mN)} kg Nutzlast senkrecht auf ${num(p.vz)} m/s.`,
  story: 'Eine Rakete besteht fast nur aus Treibstoff. Wer oben ein Kilo spart, spart unten viele. Deshalb rechnest du von oben nach unten.',
  lesson: [
    ['Rückstoß', 'Die Rakete wirft Gas mit der Ausströmgeschwindigkeit vₑ nach hinten. Triebwerksbauer geben statt vₑ oft den spezifischen Impuls Isp in Sekunden an.', 'v_e = I_{sp}\\cdot g_0'],
    ['Ziolkowskis Raketengleichung', 'Der mögliche Geschwindigkeitszuwachs Δv hängt nur von vₑ und dem Verhältnis von voller zu leerer Masse ab. Weil die Rakete beim Brennen leichter wird, steht dort ein Logarithmus.', '\\Delta v = v_e\\cdot \\ln\\frac{m_{\\text{voll}}}{m_{\\text{leer}}}'],
    ['Umkehren mit e', 'Suchst du die Treibstoffmasse, musst du den Logarithmus loswerden. Das macht die e-Funktion.', '\\frac{m_{\\text{voll}}}{m_{\\text{leer}}} = e^{\\Delta v / v_e}'],
    ['Gravitationsverlust', 'Fliegt die Rakete senkrecht, zieht die Gravitation in jeder Sekunde 9,81 m/s ab. Dieses Δv musst du zusätzlich einplanen.', '\\Delta v_{\\text{Verlust}} = g\\cdot t'],
  ],
  simple: 'Vereinfacht: kein Luftwiderstand, in deiner Rechnung ist g konstant. Im Flug nimmt g mit der Höhe ab, deshalb wird die Rakete etwas schneller als berechnet.',
  params: r => ({ mN: r.r(500, 1500, 50), m2: r.r(400, 900, 50), m1: r.r(1800, 3500, 100), Isp2: r.r(330, 350, 5), ve1: r.r(2700, 2950, 50), dv2: r.r(3000, 3500, 100), vz: r.r(4100, 4700, 100), t1: r.r(100, 120, 5), t2: r.r(95, 115, 5) }),
  given: p => [['mN', 'm_N', p.mN, 'kg', 'Nutzlast'], ['m2', 'm_2', p.m2, 'kg', 'Leermasse Stufe 2'], ['m1', 'm_1', p.m1, 'kg', 'Leermasse Stufe 1'], ['Isp', 'I_{sp}', p.Isp2, 's', 'spezifischer Impuls Stufe 2'], ['ve1', 'v_{e1}', p.ve1, 'm/s', 'Ausströmgeschwindigkeit Stufe 1'], ['dv2', '\\Delta v_2', p.dv2, 'm/s', 'geplantes Δv der Stufe 2'], ['vz', 'v_Z', p.vz, 'm/s', 'Zielgeschwindigkeit'], ['t1', 't_1', p.t1, 's', 'Brenndauer Stufe 1'], ['t2', 't_2', p.t2, 's', 'Brenndauer Stufe 2'], ['g', 'g', 9.81, 'm/s²', 'Fallbeschleunigung']],
  tasks: [
    { id: 've2', tex: 'v_{e2}', unit: 'm/s', role: 'engine', q: 'Wie schnell strömt das Gas der zweiten Stufe aus?', hint: 'Spezifischer Impuls mal Fallbeschleunigung.', base: 'v_e = I_{sp}\\cdot g_0', full: 'v_{e2} = I_{sp}\\cdot g', sol: v => v.Isp * v.g, steps: (v, x) => [`v_{e2} = ${N(v.Isp)}\\cdot 9{,}81 = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'mp2', tex: 'm_{T2}', unit: 'kg', role: 'tanks', q: 'Wie viel Treibstoff braucht Stufe 2?', hint: 'Leer heißt hier: Nutzlast plus Leermasse der Stufe 2. Voll ist das plus Treibstoff.', base: '\\Delta v_2 = v_{e2}\\cdot\\ln\\frac{m_N+m_2+m_{T2}}{m_N+m_2}', full: 'm_{T2} = (m_N+m_2)\\cdot\\left(e^{\\Delta v_2/v_{e2}}-1\\right)', sol: v => (v.mN + v.m2) * (exp(v.dv2 / v.ve2) - 1), steps: (v, x) => [`e^{\\Delta v_2/v_{e2}} = e^{${N(v.dv2 / v.ve2)}} = ${N(exp(v.dv2 / v.ve2))}`, `m_{T2} = ${N(v.mN + v.m2)}\\cdot(${N(exp(v.dv2 / v.ve2))}-1) = ${N(x)}\\ \\text{kg}`] },
    { id: 'dv1', tex: '\\Delta v_1', unit: 'm/s', role: 'path', q: 'Wie viel Δv muss Stufe 1 liefern?', hint: 'Beide Stufen zusammen müssen Zielgeschwindigkeit und Gravitationsverlust aufbringen.', base: '\\Delta v_1+\\Delta v_2 = v_Z + g\\,(t_1+t_2)', full: '\\Delta v_1 = v_Z + g\\cdot(t_1+t_2) - \\Delta v_2', sol: v => v.vz + v.g * (v.t1 + v.t2) - v.dv2, steps: (v, x) => [`\\Delta v_1 = ${N(v.vz)} + 9{,}81\\cdot ${N(v.t1 + v.t2)} - ${N(v.dv2)} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'mp1', tex: 'm_{T1}', unit: 'kg', role: 'tanks', q: 'Wie viel Treibstoff braucht Stufe 1?', hint: 'Stufe 1 trägt alles, was darüber sitzt, auch den vollen Tank der Stufe 2.', base: '\\Delta v_1 = v_{e1}\\cdot\\ln\\frac{M+m_{T1}}{M},\\quad M=m_1+m_2+m_N+m_{T2}', full: 'm_{T1} = (m_1+m_2+m_N+m_{T2})\\cdot\\left(e^{\\Delta v_1/v_{e1}}-1\\right)', sol: v => (v.m1 + v.m2 + v.mN + v.mp2) * (exp(v.dv1 / v.ve1) - 1), steps: (v, x) => [`M = ${N(v.m1 + v.m2 + v.mN + v.mp2)}\\ \\text{kg}`, `m_{T1} = M\\cdot(e^{${N(v.dv1 / v.ve1)}}-1) = ${N(x)}\\ \\text{kg}`] },
  ],
  sim(p, v) {
    const rec = new Rec(); rec.phase({ body: 'earth', veh: 'two', site: 'cape', sun: SUN_DAY });
    const mp1 = Math.max(0, v.mp1), mp2 = Math.max(0, v.mp2), ve2 = p.Isp2 * G0, F1 = mp1 / p.t1 * p.ve1, F2 = mp2 / p.t2 * ve2;
    let m = p.mN + p.m2 + p.m1 + mp1 + mp2; if (F1 <= m * G0) return noLift(rec, m, F1);
    rec.ev(0, 'Zündung und Abheben', 'good');
    let s = [E.R, 0], t = 0; const dt = 0.05, T = p.t1 + p.t2; let sep = false, vb = 0, hb = 0, end = T + 40;
    for (let i = 0; i <= Math.round(end / dt); i++) {
      t = i * dt; const st = t < p.t1 - 1e-9 ? 0 : 1, on = t < T - 1e-9; if (st && !sep) { sep = true; m = p.mN + p.m2 + mp2; rec.ev(t, `Stufentrennung bei ${num(s[1])} m/s`); }
      if (!on && !vb) { vb = s[1]; hb = s[0] - E.R; rec.ev(t, `Brennschluss bei ${num(vb)} m/s`, 'good'); }
      const F = on ? (st ? F2 : F1) : 0, k = F / (st ? ve2 : p.ve1);
      rec.add(t, { y: s[0], vy: s[1], T: F, m, st }, 0.2);
      const m0 = m, t0 = t; s = rk4((tt, z) => [z[1], F / (m0 - k * (tt - t0)) - E.GM / z[0] ** 2], t, s, dt); m -= k * dt;
      if (s[0] < E.R) s = [E.R, 0];
    }
    rec.run(0, 14, 14); rec.run(14, p.t1 - 3, 14); rec.run(p.t1 - 3, p.t1 + 6, 9); rec.run(p.t1 + 6, T, 12); rec.run(T, end, 7);
    const d = (vb - p.vz) / p.vz;
    rec.result = d < -0.02 ? bad('Zu langsam', `Nur ${num(vb)} statt ${num(p.vz)} m/s bei Brennschluss. Es fehlte Treibstoff.`)
      : d > 0.05 ? bad('Zu schnell', `${num(vb)} m/s sind deutlich mehr als geplant. Die Rakete war unnötig schwer und teuer.`)
      : ok('Ziel erreicht', `${num(vb)} m/s in ${num(hb / 1000)} km Höhe. Der kleine Überschuss kommt daher, dass g mit der Höhe abnimmt.`);
    return rec;
  },
},
/* ───────────────────────── 4 ───────────────────────── */
{
  id: 's4', nr: 4, title: 'In die Umlaufbahn', sub: 'Fallen, ohne zu landen', level: 'Oberstufe', topics: 'Gravitation, Kreisbewegung', body: 'earth', veh: 'upper',
  goal: p => `Bring den Satelliten in ${num(p.h / 1000)} km Höhe auf eine Kreisbahn.`,
  story: 'Die Oberstufe ist am Gipfelpunkt angekommen, aber noch zu langsam. Ohne letzte Zündung stürzt sie zurück in die Atmosphäre.',
  lesson: [
    ['Newtons Gravitationsgesetz', 'Die Anziehung nimmt mit dem Quadrat des Abstands ab. Der Abstand zählt vom Erdmittelpunkt aus, nicht vom Boden.', 'F_G = \\frac{G\\,M\\,m}{r^2}'],
    ['Kreisbahn', 'Auf einer Kreisbahn liefert die Gravitation genau die Zentripetalkraft. Die Masse des Satelliten kürzt sich weg.', '\\frac{G\\,M\\,m}{r^2} = \\frac{m\\,v^2}{r}'],
    ['Brenndauer', 'Beim Brennen wird die Stufe leichter. Mit der Raketengleichung und dem Massenstrom F/vₑ bekommst du die genaue Dauer.', '\\Delta v = v_e\\,\\ln\\frac{m}{m-\\frac{F}{v_e}t}'],
  ],
  simple: 'GM der Erde: 3,986 · 10¹⁴ m³/s². Du kannst GM direkt als Variable verwenden.',
  params: r => { const h = r.r(200e3, 600e3, 10e3), vk = sqrt(E.GM / (E.R + h)), va = Math.round((vk - r.r(300, 700, 10)) / 10) * 10, m = r.r(4000, 12000, 500), ve = r.r(3100, 4400, 100); return { h, va, m, ve, F: Math.round(m * (vk - va) / r.r(35, 60, 5) / 1000) * 1000 }; },
  given: p => [['h', 'h', p.h, 'm', 'Bahnhöhe'], ['R', 'R', E.R, 'm', 'Erdradius'], ['GM', 'GM', E.GM, 'm³/s²', 'Gravitationsparameter der Erde'], ['va', 'v_A', p.va, 'm/s', 'Geschwindigkeit am Gipfelpunkt'], ['m', 'm', p.m, 'kg', 'Masse vor der Zündung'], ['ve', 'v_e', p.ve, 'm/s', 'Ausströmgeschwindigkeit'], ['F', 'F', p.F, 'N', 'Schub']],
  tasks: [
    { id: 'r', tex: 'r', unit: 'm', role: 'path', q: 'Wie groß ist der Bahnradius?', hint: 'Miss vom Erdmittelpunkt aus.', base: 'r = R + h', full: 'r = R + h', sol: v => v.R + v.h, steps: (v, x) => [`r = ${N(v.R)} + ${N(v.h)} = ${N(x)}\\ \\text{m}`] },
    { id: 'vK', tex: 'v_K', unit: 'm/s', role: 'path', q: 'Wie schnell muss der Satellit auf der Kreisbahn sein?', hint: 'Setze Gravitation und Zentripetalkraft gleich, kürze m und einmal r.', base: '\\frac{GM}{r^2} = \\frac{v_K^2}{r}', full: 'v_K = \\sqrt{\\dfrac{GM}{r}}', sol: v => sqrt(v.GM / v.r), steps: (v, x) => [`v_K = \\sqrt{\\dfrac{3{,}986\\cdot10^{14}}{${N(v.r)}}} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'dv', tex: '\\Delta v', unit: 'm/s', role: 'tanks', q: 'Wie viel Geschwindigkeit fehlt noch?', hint: 'Soll minus Ist.', base: '\\Delta v = v_K - v_A', full: '\\Delta v = v_K - v_A', sol: v => v.vK - v.va, steps: (v, x) => [`\\Delta v = ${N(v.vK)} - ${N(v.va)} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'tb', tex: 't_b', unit: 's', role: 'engine', q: 'Wie lange muss das Triebwerk brennen?', hint: 'Löse zuerst nach dem Massenverhältnis auf, dann nach t.', base: '\\Delta v = v_e\\,\\ln\\frac{m}{m-\\frac{F}{v_e}t_b}', full: 't_b = \\dfrac{m\\,v_e}{F}\\left(1-e^{-\\Delta v/v_e}\\right)', sol: v => v.m * v.ve / v.F * (1 - exp(-v.dv / v.ve)), steps: (v, x) => ['\\frac{F}{v_e}t_b = m\\left(1-e^{-\\Delta v/v_e}\\right)', `t_b = \\dfrac{${N(v.m)}\\cdot ${N(v.ve)}}{${N(v.F)}}\\cdot(1-e^{-${N(v.dv / v.ve)}}) = ${N(x)}\\ \\text{s}`] },
    { id: 'T', tex: 'T', unit: 's', role: 'landing', q: 'Wie lange dauert danach eine Umrundung?', hint: 'Umfang durch Geschwindigkeit.', base: 'v = \\frac{2\\pi r}{T}', full: 'T = \\dfrac{2\\pi\\cdot r}{v_K}', sol: v => 2 * PI * v.r / v.vK, steps: (v, x) => [`T = \\dfrac{2\\pi\\cdot ${N(v.r)}}{${N(v.vK)}} = ${N(x)}\\ \\text{s}\\approx ${N(x / 60, 1)}\\ \\text{min}`] },
  ],
  sim(p, v) {
    const rec = new Rec(); rec.phase({ body: 'earth', veh: 'upper', sun: [0.62, 0.5, 0.6] });
    const tb = Math.max(0, Math.min(v.tb, p.m * p.ve / p.F * 0.93)), f0 = kepler(E.GM), lead = 40;
    // vom Gipfelpunkt rückwärts zum Startzeitpunkt
    let s = [0, E.R + p.h, p.va, 0]; const back = lead + tb / 2; for (let i = 0, n = 200; i < n; i++) s = rk4(f0, 0, s, -back / n);
    let t = 0, m = p.m, dt = 0.25; const tEnd = lead + tb; let el, over = null, fin = 1e9;
    rec.ev(0, 'Antriebslos Richtung Gipfelpunkt'); rec.ev(lead, 'Zündung', 'good');
    while (t < fin) {
      const on = t >= lead - 1e-9 && t < tEnd - 1e-9, r = Math.hypot(s[0], s[1]);
      if (t >= tEnd - 1e-9 && !el) {
        el = elements(E.GM, s); rec.ev(t, 'Brennschluss');
        const P = el.e < 1 ? 2 * PI * sqrt(el.a ** 3 / E.GM) : 9000; fin = t + Math.min(P, 14000); 
      }
      const vr = (s[0] * s[2] + s[1] * s[3]) / r, vh = (s[2] * s[1] - s[3] * s[0]) / r, gam = Math.atan2(vr, vh) * 180 / PI;
      rec.add(t, { x: s[0], y: s[1], vx: s[2], vy: s[3], p: on || !el ? 0 : gam, T: on ? p.F : 0, m, st: 0 }, el ? 12 : 0.5);
      if (r - E.R < 75e3 && el) { over = 'reentry'; break; }
      dt = el ? 4 : 0.25; if (!el) { const nx = t < lead ? lead : tEnd; dt = Math.min(dt, nx - t); if (dt < 1e-6) { t = nx; continue; } }
      const F = on ? p.F : 0, k = F / p.ve, m0 = m, t0 = t;
      s = rk4((tt, z) => { const d = f0(tt, z), rr = Math.hypot(z[0], z[1]), a = F / (m0 - k * (tt - t0)); return [d[0], d[1], d[2] + a * z[1] / rr, d[3] - a * z[0] / rr]; }, t, s, dt); m -= k * dt; t += dt;
    }
    rec.run(0, lead, 6); rec.run(lead, tEnd, Math.min(18, Math.max(3, tb / 3))); rec.run(tEnd, t, 22);
    rec.stats = el; const pe = (el.rp - E.R) / 1000, ap = (el.ra - E.R) / 1000;
    if (over) { rec.ev(t, 'Wiedereintritt: Der Satellit verglüht', 'bad'); rec.burnup = t; rec.result = bad('Verglüht', `Der tiefste Bahnpunkt lag bei ${num(pe)} km. Die Stufe war zu langsam und fiel in die Atmosphäre.`); }
    else if (el.e < 0.012) { rec.ev(tEnd + 30, 'Kreisbahn erreicht', 'good'); rec.result = ok('Kreisbahn erreicht', `Bahnhöhe zwischen ${num(pe)} und ${num(ap)} km.`); }
    else rec.result = bad('Umlaufbahn, aber keine Kreisbahn', `Die Höhe schwankt zwischen ${num(pe)} und ${el.e < 1 ? num(ap) + ' km' : 'unendlich'}. Das ist eine Ellipse.`);
    return rec;
  },
},
/* ───────────────────────── 5 ───────────────────────── */
{
  id: 's5', nr: 5, title: 'Flug zum Mond', sub: 'Zielen auf etwas, das noch nicht da ist', level: 'Oberstufe +', topics: 'Ellipsen, Kepler, Energie', body: 'earth', veh: 'transfer',
  goal: () => 'Triff den Mond nach mehreren Tagen Flug und schwenke in eine Mondumlaufbahn ein.',
  story: 'Der Mond ist 384 400 km entfernt und bewegt sich. Du zielst auf den Punkt, an dem er in ein paar Tagen sein wird.',
  lesson: [
    ['Transferellipse', 'Der sparsame Weg ist eine halbe Ellipse: Ihr tiefster Punkt liegt auf der Parkbahn, ihr höchster an der Mondbahn. Die große Halbachse ist der Mittelwert beider Radien.', 'a = \\frac{r_1+r_2}{2}'],
    ['Vis-viva', 'Aus der Energieerhaltung folgt die Geschwindigkeit an jedem Punkt einer Umlaufbahn. Für a = r wird daraus die Kreisbahn.', 'v^2 = GM\\left(\\frac2r-\\frac1a\\right)'],
    ['Keplers drittes Gesetz', 'Es verknüpft Umlaufzeit und Halbachse. Du fliegst nur die halbe Ellipse.', 'T = 2\\pi\\sqrt{\\frac{a^3}{GM}}'],
    ['Vorhaltewinkel', 'Du fliegst um 180° herum. In dieser Zeit wandert der Mond ein Stück weiter. Um diesen Winkel muss er beim Start weniger als 180° voraus sein.', '\\varphi = 180^\\circ - 360^\\circ\\cdot\\frac{t}{T_M}'],
  ],
  simple: 'Vereinfacht: Mondbahn als Kreis in derselben Ebene. Im Flug wirken Erde und Mond gleichzeitig. Kleine Kurskorrekturen übernimmt der Bordcomputer.',
  params: r => ({ r1: E.R + r.r(180e3, 400e3, 10e3), vinf: r.r(800, 900, 10), hp: r.r(100e3, 200e3, 10e3) }),
  given: p => [['r1', 'r_1', p.r1, 'm', 'Radius der Parkbahn'], ['r2', 'r_2', R_MOON, 'm', 'Radius der Mondbahn'], ['GM', 'GM', E.GM, 'm³/s²', 'Gravitationsparameter der Erde'], ['TM', 'T_M', T_MOON, 's', 'Umlaufzeit des Mondes'], ['GMm', 'GM_M', M.GM, 'm³/s²', 'Gravitationsparameter des Mondes'], ['rp', 'r_p', M.R + p.hp, 'm', 'Radius der Mondumlaufbahn'], ['vinf', 'v_\\infty', p.vinf, 'm/s', 'Ankunftsgeschwindigkeit relativ zum Mond']],
  tasks: [
    { id: 'a', tex: 'a', unit: 'm', role: 'tanks', q: 'Wie groß ist die große Halbachse der Transferellipse?', hint: 'Die ganze Ellipse ist so lang wie beide Radien zusammen.', base: '2a = r_1 + r_2', full: 'a = \\dfrac{r_1+r_2}{2}', sol: v => (v.r1 + v.r2) / 2, steps: (v, x) => [`a = \\dfrac{${N(v.r1)}+${N(v.r2)}}{2} = ${N(x)}\\ \\text{m}`] },
    { id: 'dv1', tex: '\\Delta v_1', unit: 'm/s', role: 'engine', tolF: 0.4, q: 'Wie viel Δv braucht die Zündung Richtung Mond?', hint: 'Vis-viva bei r₁ minus Kreisbahngeschwindigkeit bei r₁. Runde hier erst am Schluss.', base: '\\Delta v_1 = \\sqrt{GM\\left(\\tfrac{2}{r_1}-\\tfrac1a\\right)} - v_{\\text{Kreis}}', full: '\\Delta v_1 = \\sqrt{GM\\left(\\dfrac{2}{r_1}-\\dfrac1a\\right)} - \\sqrt{\\dfrac{GM}{r_1}}', sol: v => sqrt(v.GM * (2 / v.r1 - 1 / v.a)) - sqrt(v.GM / v.r1), steps: (v, x) => [`v_{\\text{Ellipse}} = ${N(sqrt(v.GM * (2 / v.r1 - 1 / v.a)))}\\ \\tfrac{\\text{m}}{\\text{s}}`, `v_{\\text{Kreis}} = ${N(sqrt(v.GM / v.r1))}\\ \\tfrac{\\text{m}}{\\text{s}}`, `\\Delta v_1 = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'tT', tex: 't_T', unit: 's', role: 'path', q: 'Wie lange dauert der Flug?', hint: 'Halbe Umlaufzeit der Ellipse. Ein Tag hat 86 400 s.', base: 'T = 2\\pi\\sqrt{\\frac{a^3}{GM}}', full: 't_T = \\pi\\cdot\\sqrt{\\dfrac{a^3}{GM}}', sol: v => PI * sqrt(v.a ** 3 / v.GM), steps: (v, x) => [`t_T = \\pi\\sqrt{\\dfrac{(${N(v.a)})^3}{3{,}986\\cdot10^{14}}} = ${N(x)}\\ \\text{s}\\approx ${N(x / 86400, 2)}\\ \\text{Tage}`] },
    { id: 'phi', tex: '\\varphi', unit: '°', role: 'path', q: 'Um welchen Winkel muss der Mond beim Start vorausliegen?', hint: 'Wie viel Grad schafft der Mond in der Flugzeit?', base: '\\varphi + \\omega_M\\,t_T = 180^\\circ,\\quad \\omega_M=\\frac{360^\\circ}{T_M}', full: '\\varphi = 180 - 360\\cdot\\dfrac{t_T}{T_M}', sol: v => 180 - 360 * v.tT / v.TM, steps: (v, x) => [`\\varphi = 180^\\circ - 360^\\circ\\cdot ${N(v.tT / v.TM)} = ${N(x)}^\\circ`] },
    { id: 'dv2', tex: '\\Delta v_2', unit: 'm/s', role: 'landing', q: 'Wie stark musst du am Mond bremsen?', hint: 'Nahe am Mond bist du schneller als bei der Ankunft. Ziehe die Kreisbahngeschwindigkeit am Mond ab.', base: 'v_p^2 = v_\\infty^2+\\frac{2\\,GM_M}{r_p},\\quad v_{\\text{Kreis}}^2=\\frac{GM_M}{r_p}', full: '\\Delta v_2 = \\sqrt{v_\\infty^2+\\dfrac{2\\,GM_M}{r_p}}-\\sqrt{\\dfrac{GM_M}{r_p}}', sol: v => sqrt(v.vinf ** 2 + 2 * v.GMm / v.rp) - sqrt(v.GMm / v.rp), steps: (v, x) => [`v_p = ${N(sqrt(v.vinf ** 2 + 2 * v.GMm / v.rp))}\\ \\tfrac{\\text{m}}{\\text{s}}`, `\\Delta v_2 = ${N(sqrt(v.vinf ** 2 + 2 * v.GMm / v.rp))}-${N(sqrt(v.GMm / v.rp))} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
  ],
  sim(p, v) {
    const rec = new Rec(); const hit = transfer(rec, 0, p.r1, v.dv1, v.phi, 'transfer', 30000);
    if (!hit.ok) { rec.result = hit.res; return rec; }
    const c = capture(rec, hit.t, M.R + p.hp, p.vinf, v.dv2, 'transfer', 20000);
    rec.result = c.ok ? ok('In der Mondumlaufbahn', `Größte Annäherung ohne Korrektur: ${num(hit.min / 1e6)} Tausend km. Danach Mondbahn zwischen ${num(c.pe)} und ${num(c.ap)} km Höhe.`) : c.res;
    return rec;
  },
},
/* ───────────────────────── 6 ───────────────────────── */
{
  id: 's6', nr: 6, title: 'Mondlandung', sub: 'Eine Zündung, ein Versuch', level: 'Oberstufe +', topics: 'Ableitungen, Integrale', body: 'moon', veh: 'lander',
  goal: () => 'Zünde das Bremstriebwerk im letzten möglichen Moment und setze weich auf.',
  story: 'Auf dem Mond gibt es keine Luft, ein Fallschirm nützt nichts. Wer zu früh bremst, verschwendet Treibstoff. Wer zu spät bremst, landet einmal.',
  lesson: [
    ['Ableitung und Integral', 'Beschleunigung ist die Ableitung der Geschwindigkeit, Geschwindigkeit die Ableitung der Höhe. Rückwärts geht es mit dem Integral. So entstehen die Bewegungsgleichungen, die du seit Stufe 1 benutzt.', 'v(t)=\\int a\\,dt \\qquad h(t)=\\int v\\,dt'],
    ['Ohne Zeit rechnen', 'Schreibt man a = dv/dt = v·dv/dh und integriert über die Höhe, verschwindet die Zeit. Übrig bleibt ein Zusammenhang zwischen Geschwindigkeit und Weg.', '\\int v\\,dv = \\int a\\,dh \\;\\Rightarrow\\; v^2 - v_0^2 = 2\\,a\\,s'],
    ['Zwei Phasen, ein Treffpunkt', 'Erst fällt die Fähre und wird schneller, dann bremst sie auf null. An der Zündhöhe müssen beide Phasen dieselbe Geschwindigkeit haben.', 'v_0^2 + 2g\\,(h_0-h_Z) = 2\\,a\\,h_Z'],
  ],
  simple: 'Der Bordcomputer drosselt den Schub so, dass die Verzögerung konstant bleibt, und gleicht kleine Rechenfehler bis etwa 3 % aus. Eine kleine Treibstoffreserve ist an Bord.',
  params: r => { const m = r.r(6000, 14000, 500); return { m, h0: r.r(2000, 5000, 100), v0: r.r(30, 90, 5), F: Math.round(m * (1.62 + r.r(2, 4, 0.25)) / 100) * 100, ve: r.r(2900, 3100, 50) }; },
  given: p => [['m', 'm', p.m, 'kg', 'Masse der Landefähre'], ['F', 'F', p.F, 'N', 'Schub bei Zündung'], ['h0', 'h_0', p.h0, 'm', 'aktuelle Höhe'], ['v0', 'v_0', p.v0, 'm/s', 'Sinkgeschwindigkeit'], ['g', 'g', 1.62, 'm/s²', 'Fallbeschleunigung Mond'], ['ve', 'v_e', p.ve, 'm/s', 'Ausströmgeschwindigkeit']],
  tasks: [
    { id: 'a', tex: 'a', unit: 'm/s²', role: 'engine', q: 'Wie stark bremst die Fähre insgesamt?', hint: 'Der Mond zieht auch beim Bremsen weiter.', base: 'm\\,a = F - m\\,g', full: 'a = \\dfrac{F}{m} - g', sol: v => v.F / v.m - v.g, steps: (v, x) => [`a = \\dfrac{${N(v.F)}}{${N(v.m)}} - 1{,}62 = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}^2}`] },
    { id: 'hZ', tex: 'h_Z', unit: 'm', role: 'landing', q: 'In welcher Höhe musst du zünden?', hint: 'Bringe alle Terme mit der Zündhöhe auf eine Seite und klammere sie aus.', base: 'v_0^2 + 2g\\,(h_0-h_Z) = 2\\,a\\,h_Z', full: 'h_Z = \\dfrac{v_0^{\\,2}+2g\\,h_0}{2\\,(a+g)}', sol: v => (v.v0 ** 2 + 2 * v.g * v.h0) / (2 * (v.a + v.g)), steps: (v, x) => ['v_0^2+2g\\,h_0 = 2\\,(a+g)\\,h_Z', `h_Z = \\dfrac{${N(v.v0)}^2+2\\cdot1{,}62\\cdot ${N(v.h0)}}{2\\cdot ${N(v.a + v.g)}} = ${N(x)}\\ \\text{m}`] },
    { id: 'vZ', tex: 'v_Z', unit: 'm/s', role: 'path', q: 'Wie schnell sinkt die Fähre bei der Zündung?', hint: 'Von der Zündhöhe bis zum Boden muss sie genau auf null kommen.', base: 'v_Z^2 = 2\\,a\\,h_Z', full: 'v_Z = \\sqrt{2\\,a\\,h_Z}', sol: v => sqrt(2 * v.a * v.hZ), steps: (v, x) => [`v_Z = \\sqrt{2\\cdot ${N(v.a)}\\cdot ${N(v.hZ)}} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'tb', tex: 't_b', unit: 's', role: 'engine', q: 'Wie lange brennt das Triebwerk?', hint: 'Geschwindigkeit durch Verzögerung.', base: 'v_Z = a\\cdot t_b', full: 't_b = \\dfrac{v_Z}{a}', sol: v => v.vZ / v.a, steps: (v, x) => [`t_b = \\dfrac{${N(v.vZ)}}{${N(v.a)}} = ${N(x)}\\ \\text{s}`] },
    { id: 'mT', tex: 'm_T', unit: 'kg', role: 'tanks', q: 'Wie viel Treibstoff verbraucht die Landung?', hint: 'Der Schub trägt das Gewicht und bremst: Das gesamte Δv ist (a + g) mal Brenndauer.', base: '(a+g)\\,t_b = v_e\\cdot\\ln\\frac{m}{m-m_T}', full: 'm_T = m\\cdot\\left(1-e^{-(a+g)\\,t_b/v_e}\\right)', sol: v => v.m * (1 - exp(-(v.a + v.g) * v.tb / v.ve)), steps: (v, x) => [`\\Delta v = ${N(v.a + v.g)}\\cdot ${N(v.tb)} = ${N((v.a + v.g) * v.tb)}\\ \\tfrac{\\text{m}}{\\text{s}}`, `m_T = ${N(v.m)}\\cdot(1-e^{-${N((v.a + v.g) * v.tb / v.ve)}}) = ${N(x)}\\ \\text{kg}`] },
  ],
  sim(p, v) {
    const rec = new Rec(); const L = descent(rec, 0, { m: p.m, h0: p.h0, v0: p.v0, a: p.F / p.m - 1.62, ve: p.ve, hZ: v.hZ, tb: v.tb, fuel: v.mT });
    rec.result = L.res; return rec;
  },
},
/* ───────────────────────── 7 ───────────────────────── */
{
  id: 's7', nr: 7, title: 'Landung auf dem Mars', sub: 'Das optimale Gewicht', level: 'Studium', topics: 'Differentialgleichung, Extremwerte', body: 'mars', veh: 'mars',
  goal: () => 'Finde die beste Schirmgröße und bring den Rover sicher auf den Marsboden.',
  story: 'Die Marsluft ist dünn: zu dünn für eine Landung nur am Schirm, zu dick, um sie zu ignorieren. Ein großer Schirm ist schwer, ein kleiner kostet Treibstoff. Dazwischen liegt ein Optimum.',
  lesson: [
    ['Endgeschwindigkeit', 'Der Luftwiderstand wächst mit v². Irgendwann ist er so groß wie das Gewicht. Dann wird der Lander nicht mehr langsamer.', 'm\\,g = \\tfrac12\\,\\varrho\\,c_W\\,A\\,v_E^2'],
    ['Extremwertaufgabe', 'Die Zusatzmasse besteht aus Schirm (wächst mit A) und Bremstreibstoff (sinkt mit 1/√A). Am Minimum ist die Ableitung null.', 'M(A)=c\\,A+\\frac{B}{\\sqrt A},\\quad M\'(A)=0'],
    ['Differentialgleichung', 'Am Schirm gilt m·v′ = m·g − k·v². Über den Fallweg s geschrieben ist sie linear in v² und hat eine einfache Lösung: Der Überschuss klingt exponentiell ab.', 'v^2(s) = v_E^2+\\left(v_0^2-v_E^2\\right)e^{-2g\\,s/v_E^2}'],
  ],
  simple: 'Vereinfacht: konstante Luftdichte, senkrechter Fall, Bremstreibstoff näherungsweise m·v/vₑ. Der Bordcomputer darf den Schub um etwa 10 % nachregeln.',
  params: r => ({ m: r.r(700, 1500, 50), v0: r.r(350, 450, 10), c: r.r(0.14, 0.26, 0.02), ve: r.r(2100, 2300, 50), an: r.r(5, 9, 0.5), cw: r.r(0.55, 0.7, 0.05) }),
  given: p => [['m', 'm', p.m, 'kg', 'Masse des Landers'], ['g', 'g', 3.71, 'm/s²', 'Fallbeschleunigung Mars'], ['rho', '\\varrho', 0.02, 'kg/m³', 'Luftdichte'], ['cw', 'c_W', p.cw, '', 'Widerstandsbeiwert des Schirms'], ['c', 'c', p.c, 'kg/m²', 'Schirmmasse pro Fläche'], ['ve', 'v_e', p.ve, 'm/s', 'Ausströmgeschwindigkeit'], ['v0', 'v_0', p.v0, 'm/s', 'Geschwindigkeit beim Öffnen'], ['a', 'a', p.an, 'm/s²', 'Netto-Verzögerung der Bremstriebwerke']],
  tasks: [
    { id: 'B', tex: 'B', unit: 'kg·m', role: 'engine', q: 'Wie groß ist die Konstante B im Term B/√A für den Bremstreibstoff?', hint: 'Löse die Endgeschwindigkeit nach v auf, setze sie in m·v/vₑ ein und ziehe 1/√A heraus.', base: '\\frac{m\\,v_E}{v_e} = \\frac{B}{\\sqrt A},\\quad v_E=\\sqrt{\\frac{2\\,m\\,g}{\\varrho\\,c_W\\,A}}', full: 'B = \\dfrac{m}{v_e}\\sqrt{\\dfrac{2\\,m\\,g}{\\varrho\\,c_W}}', sol: v => v.m / v.ve * sqrt(2 * v.m * v.g / (v.rho * v.cw)), steps: (v, x) => [`B = \\dfrac{${N(v.m)}}{${N(v.ve)}}\\sqrt{\\dfrac{2\\cdot ${N(v.m)}\\cdot3{,}71}{0{,}02\\cdot ${N(v.cw)}}} = ${N(x)}`] },
    { id: 'A', tex: 'A', unit: 'm²', role: 'tanks', q: 'Welche Schirmfläche macht die Zusatzmasse minimal?', hint: 'Schreibe B/√A als B·A^(−1/2) und leite ab.', base: "M'(A) = c - \\tfrac12\\,B\\,A^{-3/2} = 0", full: 'A = \\left(\\dfrac{B}{2c}\\right)^{2/3}', sol: v => cbrt(v.B / (2 * v.c)) ** 2, steps: (v, x) => ["M'(A) = c-\\tfrac12 B A^{-3/2} = 0 \\;\\Rightarrow\\; A^{3/2}=\\tfrac{B}{2c}", `A = \\left(\\dfrac{${N(v.B)}}{2\\cdot ${N(v.c)}}\\right)^{2/3} = ${N(x)}\\ \\text{m}^2`] },
    { id: 'vE', tex: 'v_E', unit: 'm/s', role: 'path', q: 'Welche Endgeschwindigkeit stellt sich am Schirm ein?', hint: 'Gewicht gleich Luftwiderstand.', base: 'm\\,g = \\tfrac12\\,\\varrho\\,c_W\\,A\\,v_E^2', full: 'v_E = \\sqrt{\\dfrac{2\\,m\\,g}{\\varrho\\,c_W\\,A}}', sol: v => sqrt(2 * v.m * v.g / (v.rho * v.cw * v.A)), steps: (v, x) => [`v_E = \\sqrt{\\dfrac{2\\cdot ${N(v.m)}\\cdot3{,}71}{0{,}02\\cdot ${N(v.cw)}\\cdot ${N(v.A)}}} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 's', tex: 's', unit: 'm', role: 'path', q: 'Nach welchem Fallweg am Schirm ist der Lander auf 1,05 · v_E gebremst?', hint: 'Setze v = 1,05 · v_E in die Lösung der Differentialgleichung ein und löse mit ln nach s auf.', base: 'v^2(s) = v_E^2+\\left(v_0^2-v_E^2\\right)e^{-2g\\,s/v_E^2}', full: 's = \\dfrac{v_E^{\\,2}}{2g}\\cdot\\ln\\dfrac{v_0^{\\,2}-v_E^{\\,2}}{(1{,}05^2-1)\\,v_E^{\\,2}}', sol: v => v.vE ** 2 / (2 * v.g) * log((v.v0 ** 2 - v.vE ** 2) / ((1.05 ** 2 - 1) * v.vE ** 2)), steps: (v, x) => ['1{,}05^2-1 = 0{,}1025', `s = \\dfrac{${N(v.vE)}^2}{2\\cdot3{,}71}\\cdot\\ln\\dfrac{${N(v.v0)}^2-${N(v.vE)}^2}{0{,}1025\\cdot ${N(v.vE)}^2} = ${N(x)}\\ \\text{m}`] },
    { id: 'hZ', tex: 'h_Z', unit: 'm', role: 'landing', q: 'In welcher Höhe zünden die Bremstriebwerke?', hint: 'Bremse von 1,05 · v_E auf null.', base: '(1{,}05\\,v_E)^2 = 2\\,a\\,h_Z', full: 'h_Z = \\dfrac{(1{,}05\\cdot v_E)^2}{2\\,a}', sol: v => (1.05 * v.vE) ** 2 / (2 * v.a), steps: (v, x) => [`h_Z = \\dfrac{(1{,}05\\cdot ${N(v.vE)})^2}{2\\cdot ${N(v.a)}} = ${N(x)}\\ \\text{m}`] },
    { id: 'hO', tex: 'h_O', unit: 'm', role: 'landing', q: 'In welcher Höhe muss der Schirm öffnen?', hint: 'Fallweg am Schirm plus Bremsweg.', base: 'h_O = s + h_Z', full: 'h_O = s + h_Z', sol: v => v.s + v.hZ, steps: (v, x) => [`h_O = ${N(v.s)}+${N(v.hZ)} = ${N(x)}\\ \\text{m}`] },
  ],
  sim(p, v) {
    const rec = new Rec(); rec.phase({ body: 'mars', veh: 'mars', site: 'mars', sun: [0.6, 0.5, 0.45] });
    const g = 3.71, A = Math.max(0.01, v.A), k = 0.5 * 0.02 * p.cw * A, best = MISSIONS[6].tasks, V = solve(this, p, {});
    let h = Math.max(v.hO, 0) + 2200, w = -p.v0, t = 0, ch = 0, tO = null, tZ = null, st = 0, m = p.m, need = 0, res = null, lo = 0; const dt = 0.01;
    rec.ev(0, 'Sinkflug hinter dem Hitzeschild');
    while (t < 1500) {
      let a, T = 0;
      if (tO == null) { a = 0; if (h <= v.hO) { tO = t; rec.ev(t, 'Fallschirm offen', 'good'); } }
      if (tO != null && tZ == null) { ch = Math.min(1, ch + dt / 0.8); a = -g + k * w * w / p.m; if (t - tO > 3 && !st) { st = 1; rec.ev(t, 'Hitzeschild abgeworfen'); } if (h <= v.hZ) { tZ = t; ch = 0; st = 2; need = w * w / (2 * Math.max(h, 1)); lo = Math.max(p.an * 0.9, Math.min(p.an * 1.1, need)); rec.ev(t, `Zündung bei ${num(-w)} m/s`, 'good'); } }
      if (tZ != null) { const on = w < -0.6; const nd = h > 0.5 ? w * w / (2 * h) : lo; const ac = on ? Math.max(p.an * 0.88, Math.min(p.an * 1.1, nd)) : 0; a = on ? ac : (h < 3 ? 0 : -g); T = on || h < 3 ? m * (ac + g) : 0; m -= T / p.ve * dt; }
      rec.add(t, { y: MA.R + h, vy: w, T, m, st, ch }, 0.1);
      h += w * dt + a * dt * dt / 2; w += a * dt; t += dt; if (h <= 0) break;
    }
    const vt = -w; rec.run(0, tO ?? t, 5); if (tO != null) rec.run(tO, tZ ?? t, 18); if (tZ != null) rec.run(tZ, t, Math.min(16, t - tZ)); rec.add(t, { y: MA.R, vy: 0, T: 0, m, st, ch: 0 }, 0, true); rec.add(t + 6, { y: MA.R, m, st }, 0, true); rec.run(t, t + 6, 6);
    const Mz = x => p.c * x + V.B / sqrt(x), extra = Mz(A) - Mz(V.A);
    if (vt > 5) { rec.crash = t; rec.ev(t, `Aufprall mit ${num(vt)} m/s`, 'bad'); rec.result = bad('Zerschellt', tZ == null ? 'Die Bremstriebwerke haben nie gezündet.' : `Aufprall mit ${num(vt)} m/s. ${need > p.an * 1.1 ? 'Der Lander war bei der Zündung zu schnell oder zu tief.' : 'Der Lander war zu früh langsam und fiel den Rest.'}`); }
    else if (extra > 0.02 * Mz(V.A)) { rec.ev(t, 'Gelandet', 'warn'); rec.result = bad('Gelandet, aber zu schwer', `Mit ${num(A)} m² schleppst du ${num(extra)} kg mehr mit als nötig. Das Minimum liegt woanders.`); }
    else { rec.ev(t, `Aufgesetzt mit ${num(vt)} m/s`, 'good'); rec.result = ok('Der Rover steht', `Schirm und Treibstoff wiegen zusammen nur ${num(Mz(A))} kg. Leichter geht es nicht.`); }
    return rec;
  },
},
/* ───────────────────────── Großprojekt ───────────────────────── */
{
  id: 'base', nr: 8, title: 'Mission Mondbasis', sub: 'Vom Startplatz bis auf den Mond', level: 'Großprojekt', topics: 'Alles zusammen', body: 'earth', veh: 'big', big: true,
  goal: p => `Bring ${num(p.mF)} kg Ausrüstung von der Erde auf die Mondoberfläche.`,
  story: 'Eine komplette Mondmission. Geplant wird rückwärts: Was landen soll, bestimmt die Fähre, die Fähre bestimmt die Transferstufe, und die bestimmt die ganze Rakete. Ändert oben jemand eine Zahl, stimmt unten nichts mehr.',
  lesson: [
    ['Von hinten rechnen', 'Jede Stufe trägt alles, was nach ihr noch gebraucht wird. Deshalb beginnt die Planung mit der Landung.', 'm_{\\text{voll}} = m_{\\text{leer}}\\cdot e^{\\Delta v/v_e}'],
    ['Formeln statt Zahlen', 'Schreib in die Felder Formeln mit den Größen der anderen, zum Beispiel mL + mTL. Dann rechnet dein Feld automatisch neu, wenn sich dort etwas ändert.', 'M_F = m_L + m_{TL}'],
  ],
  simple: 'Der Aufstieg folgt einem festen Profil mit pauschalen Verlusten. Danach wird die Bahn von Erde und Mond Schritt für Schritt simuliert.',
  params: r => ({ mF: r.r(1000, 3000, 250), mLd: r.r(2000, 3000, 100), veL: r.r(3000, 3100, 50), dvL: r.r(1950, 2050, 10), h0: r.r(2500, 4000, 100), v0: r.r(50, 80, 5), aL: r.r(2, 3, 0.25), h: r.r(180e3, 300e3, 10e3), vinf: r.r(800, 900, 10), m3: r.r(3000, 4000, 100), ve3: r.r(4350, 4450, 10), m2: r.r(9000, 12000, 500), ve2: r.r(4150, 4300, 50), m1: r.r(38000, 48000, 1000), ve1: r.r(2900, 3050, 50), dv1: r.r(3800, 4100, 50), loss: r.r(1500, 1700, 50), tw: r.r(1.25, 1.45, 0.05) }),
  given: p => [
    ['mL', 'm_L', p.mF + p.mLd, 'kg', 'gelandete Masse (Fähre leer + Fracht)', 'landing'], ['veL', 'v_{eL}', p.veL, 'm/s', 'Ausströmgeschwindigkeit der Fähre', 'landing'], ['dvL', '\\Delta v_L', p.dvL, 'm/s', 'Δv für den Abstieg', 'landing'], ['h0', 'h_0', p.h0, 'm', 'Höhe vor dem Endanflug', 'landing'], ['v0', 'v_0', p.v0, 'm/s', 'Sinkgeschwindigkeit dort', 'landing'], ['aL', 'a_L', p.aL, 'm/s²', 'Netto-Verzögerung der Fähre', 'landing'], ['gM', 'g_M', 1.62, 'm/s²', 'Fallbeschleunigung Mond', 'landing'],
    ['r1', 'r_1', E.R + p.h, 'm', 'Radius der Parkbahn', 'path'], ['r2', 'r_2', R_MOON, 'm', 'Radius der Mondbahn', 'path'], ['GM', 'GM', E.GM, 'm³/s²', 'Erde', 'path'], ['TM', 'T_M', T_MOON, 's', 'Umlaufzeit des Mondes', 'path'], ['GMm', 'GM_M', M.GM, 'm³/s²', 'Mond', 'path'], ['rp', 'r_p', M.R + 100e3, 'm', 'Radius der Mondumlaufbahn', 'path'], ['vinf', 'v_\\infty', p.vinf, 'm/s', 'Ankunftsgeschwindigkeit am Mond', 'path'],
    ['m3', 'm_3', p.m3, 'kg', 'Leermasse Transferstufe', 'tanks'], ['ve3', 'v_{e3}', p.ve3, 'm/s', 'Transferstufe', 'tanks'], ['m2', 'm_2', p.m2, 'kg', 'Leermasse Stufe 2', 'tanks'], ['ve2', 'v_{e2}', p.ve2, 'm/s', 'Stufe 2', 'tanks'], ['m1', 'm_1', p.m1, 'kg', 'Leermasse Stufe 1', 'tanks'], ['ve1', 'v_{e1}', p.ve1, 'm/s', 'Stufe 1', 'tanks'],
    ['dv1', '\\Delta v_1', p.dv1, 'm/s', 'Δv der Stufe 1', 'engine'], ['dvV', '\\Delta v_V', p.loss, 'm/s', 'Verluste beim Aufstieg', 'engine'], ['w', 'w', p.tw, '', 'gewünschtes Verhältnis Schub zu Gewicht', 'engine'], ['g', 'g', 9.81, 'm/s²', 'Fallbeschleunigung Erde', 'engine']],
  tasks: [
    { id: 'mTL', tex: 'm_{TL}', unit: 'kg', role: 'landing', q: 'Wie viel Treibstoff braucht die Landefähre?', hint: 'Raketengleichung, leer ist die gelandete Masse.', base: '\\Delta v_L = v_{eL}\\ln\\frac{m_L+m_{TL}}{m_L}', full: 'm_{TL} = m_L\\left(e^{\\Delta v_L/v_{eL}}-1\\right)', sol: v => v.mL * (exp(v.dvL / v.veL) - 1), steps: (v, x) => [`m_{TL} = ${N(v.mL)}\\cdot(e^{${N(v.dvL / v.veL)}}-1) = ${N(x)}\\ \\text{kg}`] },
    { id: 'hZ', tex: 'h_Z', unit: 'm', role: 'landing', q: 'In welcher Höhe zündet die Fähre zum Endanflug?', hint: 'Wie in der Mondlandung: Fallen und Bremsen treffen sich.', base: 'v_0^2+2g_M(h_0-h_Z) = 2\\,a_L\\,h_Z', full: 'h_Z = \\dfrac{v_0^{\\,2}+2\\,g_M\\,h_0}{2\\,(a_L+g_M)}', sol: v => (v.v0 ** 2 + 2 * v.gM * v.h0) / (2 * (v.aL + v.gM)), steps: (v, x) => [`h_Z = \\dfrac{${N(v.v0)}^2+2\\cdot1{,}62\\cdot ${N(v.h0)}}{2\\cdot ${N(v.aL + v.gM)}} = ${N(x)}\\ \\text{m}`] },
    { id: 'vK', tex: 'v_K', unit: 'm/s', role: 'path', q: 'Wie schnell ist die Rakete auf der Parkbahn?', hint: 'Kreisbahngeschwindigkeit bei r₁.', base: '\\frac{GM}{r_1^2}=\\frac{v_K^2}{r_1}', full: 'v_K = \\sqrt{\\dfrac{GM}{r_1}}', sol: v => sqrt(v.GM / v.r1), steps: (v, x) => [`v_K = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'dvT', tex: '\\Delta v_T', unit: 'm/s', role: 'path', tolF: 0.4, q: 'Wie viel Δv kostet die Zündung zum Mond?', hint: 'Vis-viva mit a = (r₁+r₂)/2, minus v_K.', base: 'v^2 = GM\\left(\\frac{2}{r_1}-\\frac{2}{r_1+r_2}\\right)', full: '\\Delta v_T = \\sqrt{GM\\left(\\dfrac{2}{r_1}-\\dfrac{2}{r_1+r_2}\\right)}-v_K', sol: v => sqrt(v.GM * (2 / v.r1 - 2 / (v.r1 + v.r2))) - v.vK, steps: (v, x) => [`\\Delta v_T = ${N(sqrt(v.GM * (2 / v.r1 - 2 / (v.r1 + v.r2))))}-${N(v.vK)} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'phi', tex: '\\varphi', unit: '°', role: 'path', q: 'Um welchen Winkel muss der Mond vorausliegen?', hint: 'Erst die Flugzeit als halbe Umlaufzeit, dann den Weg des Mondes.', base: 't=\\pi\\sqrt{\\frac{a^3}{GM}},\\quad \\varphi+360^\\circ\\frac{t}{T_M}=180^\\circ', full: '\\varphi = 180-\\dfrac{360\\,\\pi}{T_M}\\sqrt{\\dfrac{\\left(\\frac{r_1+r_2}{2}\\right)^3}{GM}}', sol: v => 180 - 360 * PI * sqrt(((v.r1 + v.r2) / 2) ** 3 / v.GM) / v.TM, steps: (v, x) => [`t = ${N(PI * sqrt(((v.r1 + v.r2) / 2) ** 3 / v.GM))}\\ \\text{s}`, `\\varphi = ${N(x)}^\\circ`] },
    { id: 'dvB', tex: '\\Delta v_B', unit: 'm/s', role: 'path', q: 'Wie viel Δv kostet das Einbremsen am Mond?', hint: 'Geschwindigkeit am mondnächsten Punkt minus Kreisbahngeschwindigkeit dort.', base: 'v_p^2=v_\\infty^2+\\frac{2GM_M}{r_p}', full: '\\Delta v_B = \\sqrt{v_\\infty^2+\\dfrac{2GM_M}{r_p}}-\\sqrt{\\dfrac{GM_M}{r_p}}', sol: v => sqrt(v.vinf ** 2 + 2 * v.GMm / v.rp) - sqrt(v.GMm / v.rp), steps: (v, x) => [`\\Delta v_B = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'mT3', tex: 'm_{T3}', unit: 'kg', role: 'tanks', q: 'Wie viel Treibstoff braucht die Transferstufe?', hint: 'Sie macht beide Manöver und trägt die volle Fähre.', base: '\\Delta v_T+\\Delta v_B = v_{e3}\\ln\\frac{M_3+m_{T3}}{M_3},\\quad M_3 = m_3+m_L+m_{TL}', full: 'm_{T3} = (m_3+m_L+m_{TL})\\left(e^{(\\Delta v_T+\\Delta v_B)/v_{e3}}-1\\right)', sol: v => (v.m3 + v.mL + v.mTL) * (exp((v.dvT + v.dvB) / v.ve3) - 1), steps: (v, x) => [`M_3 = ${N(v.m3 + v.mL + v.mTL)}\\ \\text{kg}`, `m_{T3} = ${N(x)}\\ \\text{kg}`] },
    { id: 'dv2', tex: '\\Delta v_2', unit: 'm/s', role: 'engine', q: 'Wie viel Δv muss Stufe 2 liefern?', hint: 'Parkbahn plus Verluste minus das, was Stufe 1 schafft.', base: '\\Delta v_1+\\Delta v_2 = v_K+\\Delta v_V', full: '\\Delta v_2 = v_K+\\Delta v_V-\\Delta v_1', sol: v => v.vK + v.dvV - v.dv1, steps: (v, x) => [`\\Delta v_2 = ${N(v.vK)}+${N(v.dvV)}-${N(v.dv1)} = ${N(x)}\\ \\tfrac{\\text{m}}{\\text{s}}`] },
    { id: 'mT2', tex: 'm_{T2}', unit: 'kg', role: 'tanks', q: 'Wie viel Treibstoff braucht Stufe 2?', hint: 'Sie trägt die volle Transferstufe mit Fähre.', base: '\\Delta v_2 = v_{e2}\\ln\\frac{M_2+m_{T2}}{M_2},\\quad M_2=m_2+m_3+m_{T3}+m_L+m_{TL}', full: 'm_{T2} = (m_2+m_3+m_{T3}+m_L+m_{TL})\\left(e^{\\Delta v_2/v_{e2}}-1\\right)', sol: v => (v.m2 + v.m3 + v.mT3 + v.mL + v.mTL) * (exp(v.dv2 / v.ve2) - 1), steps: (v, x) => [`M_2 = ${N(v.m2 + v.m3 + v.mT3 + v.mL + v.mTL)}\\ \\text{kg}`, `m_{T2} = ${N(x)}\\ \\text{kg}`] },
    { id: 'mT1', tex: 'm_{T1}', unit: 'kg', role: 'tanks', q: 'Wie viel Treibstoff braucht Stufe 1?', hint: 'Alles darüber plus die eigene Leermasse.', base: '\\Delta v_1 = v_{e1}\\ln\\frac{M_1+m_{T1}}{M_1},\\quad M_1=m_1+M_2+m_{T2}', full: 'm_{T1} = (m_1+m_2+m_{T2}+m_3+m_{T3}+m_L+m_{TL})\\left(e^{\\Delta v_1/v_{e1}}-1\\right)', sol: v => (v.m1 + v.m2 + v.mT2 + v.m3 + v.mT3 + v.mL + v.mTL) * (exp(v.dv1 / v.ve1) - 1), steps: (v, x) => [`M_1 = ${N(v.m1 + v.m2 + v.mT2 + v.m3 + v.mT3 + v.mL + v.mTL)}\\ \\text{kg}`, `m_{T1} = ${N(x)}\\ \\text{kg}`] },
    { id: 'F1', tex: 'F_1', unit: 'N', role: 'engine', q: 'Welchen Schub braucht Stufe 1 beim Start?', hint: 'Startgewicht der ganzen Rakete mal w.', base: 'w = \\frac{F_1}{m_{\\text{Start}}\\cdot g}', full: 'F_1 = w\\cdot g\\cdot(m_1+m_{T1}+m_2+m_{T2}+m_3+m_{T3}+m_L+m_{TL})', sol: v => v.w * v.g * (v.m1 + v.mT1 + v.m2 + v.mT2 + v.m3 + v.mT3 + v.mL + v.mTL), steps: (v, x) => [`m_{\\text{Start}} = ${N(v.m1 + v.mT1 + v.m2 + v.mT2 + v.m3 + v.mT3 + v.mL + v.mTL)}\\ \\text{kg}`, `F_1 = ${N(x)}\\ \\text{N}`] },
    { id: 'tb1', tex: 't_1', unit: 's', role: 'engine', q: 'Wie lange brennt Stufe 1?', hint: 'Treibstoff durch Massenstrom. Der Massenstrom ist F/vₑ.', base: 'F_1 = v_{e1}\\cdot\\frac{m_{T1}}{t_1}', full: 't_1 = \\dfrac{m_{T1}\\cdot v_{e1}}{F_1}', sol: v => v.mT1 * v.ve1 / v.F1, steps: (v, x) => [`t_1 = \\dfrac{${N(v.mT1)}\\cdot ${N(v.ve1)}}{${N(v.F1)}} = ${N(x)}\\ \\text{s}`] },
  ],
  sim(p, v) {
    const rec = new Rec(), mL = p.mF + p.mLd, top = mL + v.mTL, M3 = p.m3 + v.mT3 + top, M2 = p.m2 + v.mT2 + M3, m0 = p.m1 + v.mT1 + M2;
    rec.phase({ body: 'earth', veh: 'big', site: 'cape', sun: SUN_DAY });
    if (v.F1 <= m0 * G0 * 1.001) return noLift(rec, m0, Math.max(0, v.F1));
    const md = v.F1 / p.ve1, t1 = Math.min(Math.max(1, v.tb1), v.mT1 / md), r1 = E.R + p.h;
    const d1 = p.ve1 * log(m0 / (m0 - md * t1)), d2 = p.ve2 * log((M2) / (M2 - v.mT2)), vK = sqrt(E.GM / r1);
    const F2 = M2 * 9.0, t2 = v.mT2 * p.ve2 / F2, T = t1 + t2, vEnd = d1 + d2 - p.loss, short = vK - vEnd;
    const vel = t => (t < t1 ? p.ve1 * log(m0 / (m0 - md * t)) : d1 + p.ve2 * log(M2 / (M2 - F2 / p.ve2 * Math.min(t2, t - t1)))) - p.loss * (1 - (1 - Math.min(1, t / T)) ** 2.4);
    // Nickprofil so wählen, dass die Zielhöhe erreicht wird
    const climb = k => { let h = 0; const n = 600, d = T / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) / n; h += Math.max(0, vel(s * T)) * Math.sin(PI / 2 * (1 - s) ** k) * d; } return h; };
    let a = 0.2, b = 40; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; climb(c) > p.h ? a = c : b = c; } const k = (a + b) / 2;
    let th = 0, h = 0, t = 0; const dt = 0.1; rec.ev(0, 'Zündung und Abheben', 'good'); let sep = false;
    while (t < T) {
      const s = t / T, g = PI / 2 * (1 - s) ** k, V = Math.max(0, vel(t)), st = t < t1 ? 0 : 1; if (st && !sep) { sep = true; rec.ev(t, 'Stufentrennung 1'); }
      const r = E.R + h, sn = Math.sin(th), cs = Math.cos(th), vh = V * Math.cos(g), vr = V * Math.sin(g);
      rec.add(t, { x: r * sn, y: r * cs, vx: vh * cs + vr * sn, vy: -vh * sn + vr * cs, p: g * 180 / PI, T: st ? F2 : v.F1, m: st ? M2 - F2 / p.ve2 * (t - t1) : m0 - md * t, st }, 0.3);
      h += vr * dt; th += vh / r * dt; t += dt;
    }
    rec.run(0, 14, 14); rec.run(14, t1 - 3, 12); rec.run(t1 - 3, t1 + 7, 10); rec.run(t1 + 7, T, 14);
    if (short > 0.02 * vK) { // ballistisch zurück
      let s = [r1 * Math.sin(th), r1 * Math.cos(th), Math.max(100, vEnd) * Math.cos(th), -Math.max(100, vEnd) * Math.sin(th)]; const t0 = t; rec.ev(t, 'Treibstoff leer: zu langsam für die Umlaufbahn', 'bad');
      while (t < t0 + 6000 && Math.hypot(s[0], s[1]) > E.R + 75e3) { rec.add(t, { x: s[0], y: s[1], vx: s[2], vy: s[3], p: 0, m: M3, st: 2 }, 4); s = rk4(kepler(E.GM), t, s, 2); t += 2; }
      rec.run(t0, t, 12); rec.burnup = t; rec.ev(t, 'Wiedereintritt', 'bad');
      rec.result = bad('Umlaufbahn verpasst', `Es fehlten ${num(short)} m/s. Prüft Tanks, Schub und Brenndauer der ersten beiden Stufen.`); return rec;
    }
    rec.ev(t, 'Parkbahn erreicht', 'good');
    const can = p.ve3 * log(M3 / (p.m3 + top)), want = v.dvT + v.dvB, dT = Math.min(v.dvT, can * 1.01), dB = Math.max(0, Math.min(v.dvB, can * 1.01 - dT));
    const hit = transfer(rec, t + 1, r1, dT, v.phi, 'transfer', 0, th, M3); if (!hit.ok) { rec.result = hit.res; return rec; }
    const c = capture(rec, hit.t, M.R + 100e3, p.vinf, dB, 'transfer', 1500, M3 * exp(-dT / p.ve3)); if (!c.ok) { rec.result = want > can * 1.01 ? bad('Tank zu früh leer', 'Die Transferstufe hatte nicht genug Treibstoff zum Einbremsen und flog am Mond vorbei.') : c.res; return rec; }
    const needL = mL * (exp(p.dvL / p.veL) - 1); 
    const reserve = v.mTL / needL; const L = descent(rec, c.t + 1, { m: mL * 1.12, h0: p.h0, v0: p.v0, a: p.aL, ve: p.veL, hZ: v.hZ, tb: 1e9, fuel: reserve < 0.98 ? mL * 0.02 : mL });
    rec.result = L.ok ? ok('Die Fracht steht auf dem Mond', `${num(p.mF)} kg Ausrüstung sind angekommen. Startmasse der Rakete: ${num(m0 / 1000)} t. Das sind ${num(m0 / p.mF)} kg Rakete pro Kilo Fracht.`) : L.res;
    if (L.ok && short < -0.06 * vK) rec.result = bad('Angekommen, aber viel zu schwer', `Die Rakete war ${num(-short)} m/s schneller als nötig. So viel Reserve kostet Hunderte Tonnen Treibstoff.`);
    return rec;
  },
},
];

/* Flug Erde → Mond mit beiden Anziehungskräften */
function transfer(rec, t0, r1, dv, phi, veh, coast, th0 = 0, m = 30000) {
  rec.phase({ body: 'earth', veh, sun: [0.7, 0.35, 0.62], sun2: [0.62, -0.62, 0.5], ts: [t0 + 2500, t0 + 7000], other: 'moon' });
  const om = 2 * PI / T_MOON, vk = sqrt(E.GM / r1), w = vk / r1, tc = 60; let t = t0;
  const thB = th0 + w * tc, moon = tt => { const a = thB + phi * PI / 180 + om * (tt - t0 - tc); return [R_MOON * Math.sin(a), R_MOON * Math.cos(a)]; };
  for (let i = 0; i <= 60; i++) { const a = th0 + w * i, mo = moon(t0 + i); rec.add(t0 + i, { x: r1 * Math.sin(a), y: r1 * Math.cos(a), vx: vk * Math.cos(a), vy: -vk * Math.sin(a), p: 0, T: i > 50 ? m * 12 : 0, m, mx: mo[0], my: mo[1] }, 0, true); }
  rec.ev(t0 + 50, 'Zündung Richtung Mond', 'good'); t = t0 + tc; rec.run(t0, t, 12);
  const V = vk + dv; let s = [r1 * Math.sin(thB), r1 * Math.cos(thB), V * Math.cos(thB), -V * Math.sin(thB)], min = Infinity, tMin = t, n = 0;
  const f = (tt, z) => { const r = Math.hypot(z[0], z[1]), k = -E.GM / r ** 3, mo = moon(tt), dx = mo[0] - z[0], dy = mo[1] - z[1], d = Math.hypot(dx, dy), q = M.GM / d ** 3; return [z[2], z[3], k * z[0] + q * dx, k * z[1] + q * dy]; };
  const SOI = 25e6, tMax = t + 9 * 86400; let over = null; rec.ev(t + 60, 'Brennschluss, antriebslos zum Mond');
  while (t < tMax) {
    const r = Math.hypot(s[0], s[1]), mo = moon(t), d = Math.hypot(mo[0] - s[0], mo[1] - s[1]); if (d < min) { min = d; tMin = t; }
    rec.add(t, { x: s[0], y: s[1], vx: s[2], vy: s[3], p: Math.atan2(s[0] * s[2] + s[1] * s[3], s[1] * s[2] - s[0] * s[3]) * 180 / PI, m: m * 0.5, mx: mo[0], my: mo[1] }, Math.min(1500, 10 + r / 60000));
    if (d < SOI && t > t0 + 86400) { over = 'soi'; break; }
    if (r < E.R + 80e3 && t > t0 + 3000) { over = 'earth'; break; }
    if (r > 9e8) { over = 'lost'; break; }
    const dt = Math.min(0.01 * sqrt(r ** 3 / E.GM), 0.02 * sqrt(d ** 3 / M.GM), 600); s = rk4(f, t, s, dt); t += dt;
  }
  rec.run(t0 + tc, t0 + tc + 5000, 7); rec.run(t0 + tc + 5000, t, 17); rec.near = min;
  if (over === 'soi') { rec.ev(t, 'Der Mond ist nah: Kurskorrektur', 'good'); return { ok: true, t: t + 1, min }; }
  if (over === 'earth') rec.ev(t, 'Zurück zur Erde gefallen', 'bad'); else rec.ev(tMin, `Mond um ${num(min / 1e6)} Tausend km verfehlt`, 'bad');
  const txt = `Die kleinste Entfernung zum Mond war ${num(min / 1e6)} Tausend km. `;
  return { ok: false, res: bad('Am Mond vorbei', txt + (over === 'earth' && Math.max(...rec.samples.map(q => q.ph === rec.phases.length - 1 ? Math.hypot(q.x, q.y) : 0)) < 3.2e8 ? 'Das Δv war zu klein, die Ellipse reichte nicht bis zur Mondbahn.' : 'Entweder war das Δv ungenau oder der Mond war zum falschen Zeitpunkt dort.')) };
}
/* Einschwenken in die Mondumlaufbahn */
function capture(rec, t0, rp, vinf, dv, veh, after, m = 20000) {
  rec.phase({ body: 'moon', veh, sun: [-0.45, 0.62, 0.6], other: 'earth' });
  const vp = sqrt(vinf ** 2 + 2 * M.GM / rp), ac = 9, tb = Math.max(0, dv) / ac, f = kepler(M.GM), far = [-R_MOON * 0.55, R_MOON * 0.8];
  let s = [0, rp, vp, 0], t = 0; while (Math.hypot(s[0], s[1]) < 9e6) { s = rk4(f, 0, s, -5); t -= 5; }
  let T = t0; const tP = t0 - t, tS = tP - tb / 2, tE = tP + tb / 2; let el = null, fin = 1e99, over = null;
  rec.ev(t0, 'Anflug auf den Mond');
  rec.ev(tS, 'Bremszündung', 'good');
  while (T < fin) {
    const on = T >= tS - 1e-9 && T < tE - 1e-9, r = Math.hypot(s[0], s[1]);
    if (T >= tE - 1e-9 && !el) { el = elements(M.GM, s); rec.ev(T, 'Brennschluss'); fin = T + (el.e < 1 ? Math.min(after, 2 * PI * sqrt(el.a ** 3 / M.GM) * 1.02) : 9000); }
    const gam = Math.atan2(s[0] * s[2] + s[1] * s[3], s[1] * s[2] - s[0] * s[3]) * 180 / PI;
    rec.add(T, { x: s[0], y: s[1], vx: s[2], vy: s[3], p: gam + 180, T: on ? m * ac : 0, m, mx: far[0], my: far[1] }, el ? 10 : on ? 1 : 8);
    if (r < M.R + 500) { over = 'crash'; break; }
    const nx = T < tS ? tS : T < tE ? tE : Infinity, dt = Math.min(on ? 0.5 : 5, nx - T); if (dt < 1e-6) { T = nx; continue; }
    const A = on ? ac : 0; s = rk4((tt, z) => { const d = f(tt, z), w = Math.hypot(z[2], z[3]); return [d[0], d[1], d[2] - A * z[2] / w, d[3] - A * z[3] / w]; }, T, s, dt); T += dt;
  }
  rec.run(t0, tS, 8); rec.run(tS, tE, Math.min(12, 2 + tb / 10)); rec.run(tE, T, 14);
  const pe = (el ? el.rp - M.R : 0) / 1000, ap = (el ? el.ra - M.R : 0) / 1000;
  if (over) { rec.crash = T; rec.ev(T, 'Einschlag auf dem Mond', 'bad'); return { ok: false, res: bad('Auf den Mond gestürzt', 'Du hast zu stark gebremst. Die Bahn führte in die Oberfläche.') }; }
  if (el.e >= 1) { rec.ev(T, 'Am Mond vorbeigeflogen', 'bad'); return { ok: false, res: bad('Vorbeigeflogen', 'Du hast zu wenig gebremst. Der Mond konnte die Rakete nicht festhalten.') }; }
  if (el.e > 0.08 || pe < 15) return { ok: false, res: bad('Unsaubere Mondbahn', `Die Höhe schwankt zwischen ${num(pe)} und ${num(ap)} km. Rechne das Bremsmanöver noch einmal nach.`) };
  rec.ev(T - 1, 'Mondumlaufbahn stabil', 'good'); return { ok: true, t: T, pe, ap, el };
}
/* Senkrechter Endanflug auf dem Mond */
function descent(rec, t0, c) {
  rec.phase({ body: 'moon', veh: 'lander', site: 'moon', sun: [0.62, 0.36, 0.55], other: 'earth' });
  const g = 1.62, dt = 0.01, far = [-R_MOON * 0.62, R_MOON * 0.34]; let t = 0, h = c.h0, w = -c.v0, m = c.m, fuel = Math.max(0, c.fuel) * 1.03, tZ = null, off = false, why = '', T = 0, need = 0, stop = null;
  rec.ev(t0, 'Freier Fall über der Mondoberfläche');
  while (t < 900) {
    let a = -g; T = 0;
    if (tZ == null && h <= c.hZ) { tZ = t; need = w * w / (2 * Math.max(h, 1)); rec.ev(t0 + t, `Zündung in ${num(h)} m bei ${num(-w)} m/s`, 'good'); }
    if (tZ != null && !off) {
      const nd = h > 0.3 ? w * w / (2 * h) : c.a, ac = Math.max(c.a * 0.97, Math.min(c.a * 1.03, nd));
      if (fuel <= 0) { off = true; why = 'fuel'; stop = h; rec.ev(t0 + t, 'Tank leer', 'bad'); }
      else if (t - tZ > c.tb * 1.03 + 0.5) { off = true; why = 'time'; stop = h; rec.ev(t0 + t, 'Triebwerk schaltet ab', 'warn'); }
      else if (w > -0.8) { if (h < 1.5) { a = 0; w = -0.8; T = m * g; } else { off = true; why = 'high'; stop = h; rec.ev(t0 + t, `Stillstand in ${num(h)} m, Triebwerk aus`, 'warn'); } }
      else { a = ac; T = m * (ac + g); }
      const k = T / c.ve * dt; fuel -= k; m -= k;
    }
    rec.add(t0 + t, { y: M.R + h, vy: w, T, m, mx: far[0], my: far[1] }, 0.1);
    h += w * dt + a * dt * dt / 2; w += a * dt; t += dt; if (h <= 0) break;
  }
  const v = -w, T1 = t0 + t; rec.add(T1, { y: M.R, m, mx: far[0], my: far[1] }, 0, true); rec.add(T1 + 7, { y: M.R, m, mx: far[0], my: far[1] }, 0, true);
  if (tZ != null) { rec.run(t0, t0 + tZ, Math.min(14, 4 + tZ / 4)); rec.run(t0 + tZ, T1, Math.min(32, t - tZ)); } else rec.run(t0, T1, 14); rec.run(T1, T1 + 7, 6);
  if (v <= 4) { rec.ev(T1, `Aufgesetzt mit ${num(v)} m/s`, 'good'); return { ok: true, t: T1, res: ok('Weiche Landung', `Aufgesetzt mit ${num(v)} m/s, Resttreibstoff ${num(Math.max(0, fuel))} kg.`) }; }
  rec.crash = T1; rec.ev(T1, `Aufprall mit ${num(v)} m/s`, 'bad');
  const txt = tZ == null ? 'Das Triebwerk hat nie gezündet.' : why === 'fuel' ? 'Der Treibstoff ging vor dem Aufsetzen aus.' : why === 'time' ? 'Das Triebwerk schaltete zu früh ab.' : why === 'high' ? `Die Fähre stand schon in ${num(stop)} m Höhe still und fiel den Rest. Du hast zu früh gezündet.` : 'Du hast zu spät gezündet. Der Bremsweg war länger als die Höhe.';
  return { ok: false, res: bad('Bruchlandung', `Aufprall mit ${num(v)} m/s. ${txt}`) };
}

/* ───────── Hilfen ───────── */
export const mission = id => MISSIONS.find(m => m.id === id);
export const TOL = [0, 0.02, 0.015, 0.01];
export function makeParams(ms, seed) { return ms.params(rng(seed)); }
export function givens(ms, p) { const o = {}; for (const g of ms.given(p)) o[g[0]] = g[2]; return o; }
// Musterlösung. ans: bereits eingegebene Werte (Folgefehler werden so fair behandelt)
export function solve(ms, p, ans) { const v = givens(ms, p), out = {}; for (const t of ms.tasks) { const x = t.sol(v); out[t.id] = x; v[t.id] = ans && ans[t.id] != null && isFinite(ans[t.id]) ? ans[t.id] : x; } return out; }
export function vars(ms, p, ans) { return Object.assign(givens(ms, p), ans); }
export function grade(ms, p, ans, rank) {
  const ref = solve(ms, p, ans);
  return ms.tasks.map(t => { const x = ans[t.id], s = ref[t.id], err = Math.abs(x - s) / Math.abs(s || 1); return { id: t.id, val: x, ref: s, err, ok: err <= TOL[rank] * (t.tolF || 1) }; });
}
export function simulate(ms, p, ans) { const rec = ms.sim(p, ans); rec.events.sort((a, b) => a.t - b.t); return rec; }
