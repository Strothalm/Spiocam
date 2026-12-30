'use strict';
/* Vier Jahreszeiten. Ein Tag dauert 8 Minuten, eine Jahreszeit 2 Tage. Jede hat eine Gefahr, auf die man sich vorbereitet.
   Vorraete werden als Anteil (0..1) gespeichert, damit ein neues Zeitalter sie nicht entwertet. */
const Season = (() => {
  const DAY = 480, LEN = DAY * 2;
  const INFO = [
    { n: 'Frühling', risk: 'Tauwasser', i: 'plant', d: 'Der Schnee schmilzt, Bäche treten über die Ufer. Ohne Dämme laufen Gruben, Steinbrüche und Holzlager voll.', hit: 'Holz, Stein und Bergbau', max: .35, hint: 'Alles blüht.',
      need: [{ n: 'Dämme', r: ['stein', 'ziegel', 'beton', 'legierung'], m: 2.2 }, { n: 'Gräben und Rinnen', r: ['holz', 'lehm', 'bretter', 'stahl', 'alu'], m: 2 }] },
    { n: 'Sommer', risk: 'Dürre', i: 'sand', d: 'Die Sonne brennt, der Boden reißt auf. Ohne Wasserspeicher vertrocknen Felder und Weiden.', hit: 'Felder und Weiden', max: .5, hint: 'Lange, warme Tage.',
      need: [{ n: 'Wasserspeicher', r: ['holz', 'lehm', 'ziegel', 'beton', 'alu'], m: 2.4 }, { n: 'Sonnenschutz', r: ['fasern', 'stoff', 'kunststoff', 'solar'], m: 1.8 }] },
    { n: 'Herbst', risk: 'Stürme', i: 'holz', d: 'Zeit der Ernte: Felder tragen 30 % mehr. Doch die Stürme reißen an allem, was nicht fest ist.', hit: 'alle Betriebe', max: .25, hint: 'Erntezeit: Felder und Büsche tragen mehr.',
      need: [{ n: 'Feste Dächer', r: ['fasern', 'bretter', 'ziegel', 'stahl', 'legierung'], m: 2.2 }, { n: 'Sturmwände', r: ['holz', 'stein', 'kalk', 'beton', 'titan'], m: 2 }] },
    { n: 'Winter', risk: 'Kälte', i: 'eis', d: 'Schnee und Frost. Felder tragen nur die Hälfte, Büsche kaum etwas. Wer friert, wird krank und arbeitet langsamer.', hit: 'alle Bürger', max: .4, hint: 'Felder ruhen. Haltet das Feuer am Brennen.',
      need: [{ n: 'Brennstoff', r: ['holz', 'kohle', 'oel', 'uran', 'he3', 'deut'], m: 3 }, { n: 'Warme Kleidung', r: ['fell', 'stoff', 'leder', 'kunststoff', 'nano'], m: 2.2 }, { n: 'Wintervorrat', r: ['nahrung'], m: 3 }] },
  ];
  const pos = () => (G.time + G.sea.off) / LEN, abs = () => Math.floor(pos()), now = () => abs() & 3, frac = () => pos() % 1, next = () => (now() + 1) & 3;
  function init() { if (!G.sea) { const Y = LEN * 4; G.sea = { off: Math.round((Y - G.time % Y) % Y), i: null, d: [[], [], [], []], auto: true, ok: 0, free: true, told: 0 }; } if (G.sea.i == null) G.sea.i = abs(); }
  const pickRes = q => { let r = q.r[0]; for (const x of q.r) if (RES[x].e <= Math.max(0, G.age) && (G.seen[x] || x === q.r[0])) r = x; return r; };
  const needs = s => INFO[s].need.map((q, i) => { const r = pickRes(q), full = amount(r, q.m * Math.sqrt(timeFactor(G.age)) * 1.3, G.age), f = Math.min(1, G.sea.d[s][i] || 0); return { n: q.n, r, full, f, rest: f >= .999 ? 0 : Math.max(1, Math.ceil(full * (1 - f))) }; });
  const prep = s => G.sea.free && s === (G.sea.i & 3) ? 1 : INFO[s].need.reduce((a, q, i) => a + Math.min(1, G.sea.d[s][i] || 0), 0) / INFO[s].need.length;
  // Wirkung auf einen Betrieb
  function factor(b) {
    if (!G.sea || b.m) return 1; const s = now(), miss = 1 - prep(s), t = b.t, hit = s === 0 ? ['mine', 'bruch', 'holz', 'pumpe'].includes(t) : s === 1 ? t === 'feld' || t === 'jagd' : true;
    return (hit ? 1 - INFO[s].max * miss : 1) * (t === 'feld' ? s === 2 ? 1.3 : s === 3 && buildStyle(t, b.l) < 6 ? .5 : 1 : 1);
  }
  const note = b => { const s = now(), f = factor(b); return Math.abs(f - 1) < .005 ? '' : `${INFO[s].n}: ${f > 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)} %`; };
  const pick = r => !G.sea || M !== EARTH ? 1 : r === 'nahrung' ? [1, 1, 1.5, .5][now()] : r === 'fasern' ? [1.2, 1, 1, .6][now()] : 1;
  function deposit(s, i, share, still) { const q = needs(s)[i]; if (!q.rest) return; const n = D.free ? q.rest : Math.min(Math.floor(have(q.r)), Math.ceil(q.rest * share)); if (n < 1) return; if (!D.free) G.res[q.r] -= n; G.sea.d[s][i] = n >= q.rest ? 1 : Math.min(1, q.f + n / q.full); if (!still) snd(prep(s) >= .999 ? 'good' : 'craft'); }
  function tell(k, w, t, g) { G.sea.told |= k; UI.story({ w: G.age < 2 ? 'Ura' : w, x: G.age, t, g }); }
  function tick(dt) {
    const a = abs(), S = G.sea, L = Netz.leiter(); if (a !== S.i && L) roll(a);
    if (L && S.auto && G.cit.length > 1) for (const s of [now(), next()]) needs(s).forEach((q, i) => { if (q.f >= .6 || (S.free && s === now())) return; const n = Math.min(q.full * dt / 700, have(q.r) - reserve(q.r) * 1.5); if (n > 0) { G.res[q.r] -= n; S.d[s][i] = Math.min(.6, q.f + n / q.full); } });
    if (UI.modal() || scene) return;
    if (!(S.told & 1) && G.cit.length && (frac() > .3 || a > 0)) tell(1, 'Bero', ['Das Jahr hat vier Gesichter, {N}. Tauwasser im Frühling, Dürre im Sommer, Stürme im Herbst. Und dann der Winter.', 'Wir müssen uns auf jedes davon vorbereiten. Oben siehst du die Jahreszeit und wie gut wir für die nächste gewappnet sind.', 'Die Leute legen von selbst etwas zurück, aber nur gut die Hälfte. Den Rest musst du beisteuern.'], 'Öffne „Jahr“ und bereite dich auf den Sommer vor');
    else if (!(S.told & 2) && now() === 2) tell(2, 'Bero', ['Riechst du das? So riecht die Luft, bevor der Schnee kommt.', 'Im Winter wächst fast nichts. Wer dann kein Brennholz, keine warmen Felle und keine Vorräte hat, wird krank.', 'Noch ist Zeit. Fülle den Wintervorrat, {N}.'], 'Fülle den Wintervorrat, bevor der Winter kommt');
    if (frac() > .7 && S.warn !== a) { S.warn = a; const n = next(), p = prep(n); if (p < .999) UI.toast(`Bald kommt ${INFO[n].n === 'Frühling' ? 'das Tauwasser im Frühling' : INFO[n].n === 'Sommer' ? 'die Dürre im Sommer' : INFO[n].n === 'Herbst' ? 'der stürmische Herbst' : 'der Winter'}. Vorbereitet zu ${Math.floor(p * 100)} %.`, INFO[n].i); }
  }
  function roll(a) {
    const S = G.sea, L = [], sag = (...x) => L.push(x), s = S.i & 3; if (!S.free && a > S.i) {
      if (prep(s) >= .999) { S.ok++; const n = amount('wissen', 5 * Math.sqrt(timeFactor(G.age)), G.age); gain('wissen', n, true); sag(`${INFO[s].risk} gut überstanden! +${fmt(n)} Wissen`, 'star'); }
      else if (prep(s) < .5) sag(`${INFO[s].risk}: Das war hart. Nächstes Jahr besser vorbereiten.`, INFO[s].i);
    }
    S.d[s] = []; S.i = a; S.free = false; UI.season(a & 3); for (const x of L) UI.toast(...x);
  }
  // Wetter: jede Spielminute neu gewuerfelt. k: 0 klar, 1 Regen, 2 Sturm, 3 Schnee
  function weather() { const m = Math.floor(G.time / 60), h = strHash('w' + m + (G.seed & 4095)) % 1000 / 1000, s = now(), f = (G.time % 60) / 60, e = Math.min(1, Math.min(f, 1 - f) * 8), k = [h < .3 ? 1 : 0, h < .08 ? 1 : 0, h < .3 ? 2 : h < .42 ? 1 : 0, h < .65 ? 3 : 0][s]; return { k, a: k ? e : 0 }; }
  const skip = () => { G.sea.off += Math.ceil((1 - frac()) * LEN); };
  return { INFO, DAY, LEN, init, now, next, frac, needs, prep, factor, note, pick, deposit, tick, weather, skip, sick: () => now() === 3 && prep(3) < .7 };
})();
