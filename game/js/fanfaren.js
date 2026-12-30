'use strict';
/* Fanfaren: kleine, selbst komponierte Stuecke fuer die grossen Momente. Jeder Anlass hat eigene Instrumente, eigene Lage und eigenen Rhythmus:
   truhe     Deckel knarrt, Streicher zittern sich hoch (Spannung, a = Laenge)       truheauf  Paukenschlag, helle Blaeser, Chor, Glitzer (a = 1: grosser Schatz)
   neu       Harfe und Glockenspiel, ganz ohne Trommeln                              held      Amboss, dann tiefe Hoerner
   era       je Zeitalter ein eigenes Stueck, siehe zeiten.js (a = Zeitalter)         sieg      Trompeten und Marschtrommel
   erledigt  huepfendes Xylofon                                                      hymne     ruhige, feierliche Blaeser
   Bekommt von Sound die Bausteine und gibt die Klaenge zurueck. Tonhoehen sind Halbtoene, 60 ist das mittlere C. */
const Fanfaren = ({ AC, ziel, rausch, leiser, wenig }) => {
  const hz = m => 440 * Math.pow(2, (m - 69) / 12); let B = null, spannung = null;
  // Eigene Buehne je Stueck: trocken und mit Hall. Die Musik tritt solange zurueck
  const buehne = (t, dauer, v = 1) => { const g = AC().createGain(); g.gain.value = v; for (const z of ziel()) g.connect(z); leiser(t, dauer); setTimeout(() => g.disconnect(), (dauer + 4) * 1000); return B = g; };
  // Huellkurve mit gehaltenem Ton: das macht aus einem Zupfen eine Fanfare
  const halt = (t, l, v, an, aus) => { const g = AC().createGain(), p = g.gain; an = Math.min(an, l * .5); p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + an); p.setValueAtTime(v, t + an); p.linearRampToValueAtTime(v * .78, t + l); p.exponentialRampToValueAtTime(.0005, t + l + aus); g.connect(B); return g; };
  const osz = (w, f, t, l, zu, verst = 0) => { const o = AC().createOscillator(); o.type = w; o.frequency.setValueAtTime(f, t); o.detune.value = verst; o.connect(zu); o.start(t); o.stop(t + l); return o; };
  const filter = (type, f, q, zu) => { const b = AC().createBiquadFilter(); b.type = type; b.frequency.automationRate = b.Q.automationRate = b.detune.automationRate = b.gain.automationRate = 'k-rate'; b.frequency.value = f; b.Q.value = q; b.connect(zu); return b; };
  function blech(m, t, l, v = .05, hell = 1) { const f = hz(m), g = halt(t, l, v, .025, l > .5 ? .5 : .09), k = filter('lowpass', 400, .9, g), p = k.frequency, z = Math.min(9500, 1100 + f * 3.4 * hell); p.setValueAtTime(f, t); p.linearRampToValueAtTime(z, t + .045); p.exponentialRampToValueAtTime(z * .62, t + .2 + l * .5); const os = (wenig() ? [0, 9] : [-8, 0, 9]).map(d => osz('sawtooth', f, t, l + .6, k, d)); if (l > .7) { const h = AC().createGain(); h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(11, t + l * .7); osz('sine', 5.4, t, l + .6, h); for (const o of os) h.connect(o.detune); } }
  function chor(m, t, l, v = .05) { const f = hz(m), g = halt(t, l, v, .16, .9), a = filter('bandpass', 760, 1.6, g), b = filter('bandpass', 1500, 2.4, g), c = filter('lowpass', 520, .5, g); for (const d of wenig() ? [6] : [-11, 10]) { const o = osz('sawtooth', f, t, l + 1, a, d); o.connect(b); o.connect(c); } }
  function streich(m, t, l, v, zittern) { const g = halt(t, l, v, zittern ? .04 : .12, .12), k = filter('lowpass', 2600, .6, g); osz('sawtooth', hz(m), t, l + .3, k, -6); osz('sawtooth', hz(m), t, l + .3, k, 7); if (zittern) { const h = AC().createGain(); h.gain.value = v * .55; osz('sine', 15, t, l + .3, h); h.connect(g.gain); } }
  function schlag(w, f, t, d, v, f2) { const g = AC().createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0005, t + d); g.connect(B); const o = osz(w, f, t, d + .05, g); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); }
  const glocke = (m, t, d = 1.4, v = .06) => { const f = hz(m); schlag('sine', f, t, d, v); schlag('sine', f * 2.76, t, d * .4, v * .4); if (f < 2600) schlag('sine', f * 5.4, t, d * .16, v * .22); };
  const harfe = (m, t, v = .07) => { schlag('triangle', hz(m), t, 1.1, v); schlag('sine', hz(m) * 2, t, .5, v * .35); }, xylo = (m, t, v = .13) => { schlag('sine', hz(m), t, .26, v); schlag('triangle', hz(m) * 3.93, t, .07, v * .4); };
  function rausche(t, l, v, type, f, f2, auf) { const s = AC().createBufferSource(), g = AC().createGain(); s.buffer = rausch(); s.loop = true; const k = filter(type, f, .7, g); k.frequency.setValueAtTime(f, t); if (f2) k.frequency.exponentialRampToValueAtTime(f2, t + l); if (auf) { g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(v, t + l); g.gain.linearRampToValueAtTime(0, t + l + .04); } else { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + l); } s.connect(k); g.connect(B); s.start(t, Math.random()); s.stop(t + l + .06); }
  const pauke = (t, v = .5, m = 36) => { schlag('sine', hz(m) * 1.5, t, .85, v, hz(m)); rausche(t, .09, v * .3, 'lowpass', 1200, 200); }, becken = (t, l = 2.2, v = .11) => { rausche(t, l, v, 'highpass', 5200); rausche(t, l * .35, v * .7, 'bandpass', 3300); }, trommel = (t, v = .13) => { rausche(t, .11, v, 'bandpass', 2100); schlag('triangle', 210, t, .07, v * .8, 150); };
  // Funkenregen aus kleinen Glocken, laeuft nach oben weg
  const glitzer = (t, toene, n, l, v = .03) => { for (let i = 0; i < n; i++) glocke(toene[i % toene.length] + 12 * Math.floor(i / toene.length), t + i / n * l, .5, v * (1 - i / n * .5)); };
  const akkord = (I, L, t, l, v, h) => L.forEach(m => I(m, t, l, v, h));

  // Verzerrer fuer die Gitarre
  let kurve = null; const zerre = zu => { const w = AC().createWaveShaper(); if (!kurve) { kurve = new Float32Array(512); for (let i = 0; i < 512; i++) kurve[i] = Math.tanh((i / 256 - 1) * 7); } w.curve = kurve; w.connect(zu); return w; };
  const zeiten = Zeiten({ wenig, welle: im => AC().createPeriodicWave(new Float32Array(im.length), im, { disableNormalization: true }), hz, halt, osz, filter, blech, chor, streich, schlag, glocke, harfe, xylo, rausche, pauke, becken, trommel, glitzer, akkord, zerre, raus: g => g.connect(B), gain: v => { const g = AC().createGain(); g.gain.value = v; return g; } });

  return {
    truhe(t, a = 1.4) {
      spannung = buehne(t, a + .4, 1); for (let i = 0; i < 6; i++) { const g = halt(t + i * .075, .05, .1, .008, .03), k = filter('bandpass', 620 + i * 90, 3, g), o = osz('sawtooth', 88 + i * 9, t + i * .075, .12, k); o.frequency.linearRampToValueAtTime(128 + i * 12, t + i * .075 + .08); }
      const n = Math.round((a - .35) / .13), s = (a - .35) / n; for (let i = 0; i < n; i++) { const x = t + .35 + i * s, m = 56 + i, v = .018 + i / n * .035; streich(m, x, s, v, 1); streich(m + 6, x, s, v * .8, 1); harfe(m + 12 + (i & 1 ? 6 : 0), x, .03 + i / n * .04); if (i > n / 3) harfe(m + 21, x + s / 2, .03 + i / n * .03); }
      for (let x = .5; x < a - .03; x += .055) pauke(t + x, .03 + (x / a) ** 3 * .2, 38); rausche(t + a * .4, a * .6, .16, 'highpass', 3000, 7000, 1);
    },
    truheauf(t, gross) {
      if (spannung) { spannung.gain.setTargetAtTime(0, t, .03); spannung = null; } buehne(t, gross ? 5 : 3.4, 1.15);
      // As – B – C: jeder Akkord eine Stufe heller, die Melodie springt jedes Mal hoeher
      const satz = (o, T, lang) => {
        [[0, [56, 60, 63, 68], [[72, 0], [75, .13], [80, .26]]], [.44, [58, 62, 65, 70], [[74, 0], [77, .13], [82, .26]]]].forEach(([d, L, M]) => { pauke(T + d, .3, L[0] - 20 + o); akkord(blech, L.map(m => m + o), T + d, .36, .04); chor(L[2] + 12 + o, T + d, .36, .08); for (const [m, e] of M) { blech(m + o, T + d + e, e > .2 ? .15 : .1, .1, 1.4); glocke(m + 12 + o, T + d + e, .7, .075); } });
        const E = T + .92; pauke(E, .36, 36 + o); pauke(E + .13, .16, 36 + o); becken(E, lang + 1, .15); akkord(blech, [48, 60, 64, 67].map(m => m + o), E, lang, .042); akkord(chor, [72, 76, 79].map(m => m + o), E, lang, .075); blech(79 + o, E, .2, .1, 1.4); blech(84 + o, E + .24, lang - .24, .1, 1.35); glocke(91 + o, E, 1, .08); glocke(96 + o, E + .24, 2.4, .11); glitzer(E + .4, [84, 88, 91, 95].map(m => m + o), 14, 1, .055);
      };
      pauke(t, .4, 32); becken(t, 1.4, .14); if (gross) { satz(-3, t, .5); satz(2, t + 1.5, 2.3); schlag('sine', 61, t + 2.42, 2.4, .14, 50); } else satz(0, t, 1.7);
    },
    neu(t) { buehne(t, 1.9, 1.7); [64, 66, 68, 71, 73, 76, 78, 80, 83, 85, 88].forEach((m, i) => harfe(m, t + i * .038, .035 + i * .004)); [[92, .46], [99, .62], [97, .78], [94, .94], [100, 1.12]].forEach(([m, d], i) => { glocke(m, t + d, i === 4 ? 2.2 : 1, .075); if (i === 4) glocke(m - 12, t + d, 2, .05); }); akkord(chor, [68, 71, 78], t + .4, 1.1, .022); },
    held(t) { buehne(t, 2.4, 1.1); for (const [d, v] of [[0, .11], [.24, .07]]) for (const f of [1180, 1760, 2930, 4350]) schlag('triangle', f * (d ? 1.06 : 1), t + d, f > 2000 ? .25 : .6, v * 900 / f); rausche(t, .06, .2, 'highpass', 3000); rausche(t + .24, .05, .13, 'highpass', 3000); [[50, .5, .22], [50, .75, .1], [57, .88, .4], [55, 1.32, .14], [57, 1.5, .14], [62, 1.68, 1.1]].forEach(([m, d, l]) => { blech(m, t + d, l, .07, .9); blech(m - 12, t + d, l, .05, .8); blech(m + 7, t + d, l, .028, .8); }); pauke(t + .5, .45, 38); pauke(t + .88, .4, 33); pauke(t + 1.5, .3, 38); pauke(t + 1.68, .55, 38); becken(t + 1.68, 1.2, .06); },
    // Verklungene Teile werden abgehaengt, sonst rechnet der Klang immer weiter an ihnen
    era(t, a = 0) { const [l, v, spiel] = zeiten[Math.max(0, Math.min(11, a | 0))]; const b = buehne(t, l, v); if (typeof spiel === 'function') return spiel(t); for (const [x, f, v = 1] of spiel) { const g = AC().createGain(); g.gain.value = v; g.connect(b); const los = () => { if (AC().currentTime > t + x + .2) return; const B0 = B; B = g; f(t + x); B = B0; }; x < 1 ? los() : setTimeout(los, (x - .9) * 1000); if (x < 18.5) setTimeout(() => g.disconnect(), (x + 3.6) * 1000); } },
    sieg(t) { buehne(t, 2.6, 1.1); const M = [[70, 0, .09], [70, .12, .09], [70, .24, .09], [74, .36, .2], [70, .6, .09], [74, .72, .2], [77, .96, .09], [77, 1.08, .09], [82, 1.2, 1]]; for (const [m, d, l] of M) { blech(m, t + d, l, .09, 1.6); blech(m - 5 - (m === 74 ? -1 : 0), t + d, l, .045, 1.2); trommel(t + d, d === 1.2 ? .2 : .12); } for (const d of [.36, .72, 1.2]) pauke(t + d, .28, 34); for (let i = 0; i < 6; i++) trommel(t + 1.32 + i * .06, .05 + i * .012); trommel(t + 1.7, .18); becken(t + 1.2, 1.8, .09); },
    erledigt(t) { buehne(t, 1, 1.5); [[79, 0], [83, .11], [86, .22], [83, .33], [91, .5], [90, .61], [91, .72]].forEach(([m, d]) => { xylo(m, t + d); xylo(m - 12, t + d, .07); }); for (const d of [.5, .72]) trommel(t + d, .09); glocke(98, t + .72, .9, .035); },
    hymne(t) { buehne(t, 4.2, 1.1); [[[50, 57, 62, 66], 69, 0, .6], [[55, 59, 62, 67], 71, .65, .6], [[52, 59, 64, 67], 74, 1.3, .3], [[57, 61, 64, 69], 73, 1.62, .3], [[50, 57, 66, 69], 74, 1.98, 1.8]].forEach(([L, m, d, l]) => { akkord(blech, L, t + d, l, .03, .7); blech(m, t + d, l, .055, .9); chor(m, t + d, l, .035); if (l > .4) pauke(t + d, .28, L[0] - 12); }); glocke(86, t + 1.98, 2.6, .06); glocke(81, t + 2.5, 2.2, .04); },
    good(t) { buehne(t, 0, 1); glocke(88, t, .35, .07); glocke(95, t + .075, .6, .08); },
    level(t) { buehne(t, 0, 1); [67, 72, 79].forEach((m, i) => xylo(m, t + i * .06, .1)); },
  };
};
