/* Musik und Natur, alles hier gerechnet, es wird keine Datei geladen. Eine kleine Pixelmelodie mit Wind, Wasser und Tieren, passend zur Tageszeit im Bild.
   Die Musik beginnt von selbst, sobald der Browser es erlaubt, sonst mit der ersten Beruehrung. Der Knopf oben rechts schaltet um und merkt sich das im Browser. */
{
  const knopf = document.querySelector('#ton'), kugel = document.querySelector('#orb'), merke = v => { try { if (v == null) return localStorage.getItem('ton'); localStorage.setItem('ton', v); } catch (e) { /* ohne Speicher gilt es bis zum Neuladen */ } };
  const stumm = location.hash === '#stumm'; if (stumm) { merke('0'); history.replaceState(null, '', location.pathname); }
  let an = merke() !== '0' && !stumm, C = null, raus, musik, natur, hall, echo, rausch, puls, naechster = 0, schritt = 0, uhr = 0, tier = 0, alt = 0, zeit = document.documentElement.dataset.zeit || 'tag', spielt = zeit;
  const hz = n => 440 * 2 ** ((n - 69) / 12), zufall = (a, b) => a + Math.random() * (b - a), eins = L => L[Math.random() * L.length | 0];
  /* s Laenge eines Achtels, b Bass je Takt, a Begleitung je Takt, m Melodie: acht Achtel je Takt, 0 ist Pause */
  const LIED = {
    tag: { s: .33, v: .05, b: [43, 40, 36, 38, 43, 47, 48, 38], a: [[59, 62, 67], [59, 64, 67], [60, 64, 67], [57, 62, 66], [59, 62, 67], [59, 62, 66], [60, 64, 67], [57, 62, 66]], m: [[74, 0, 71, 74, 79, 0, 0, 78], [76, 0, 74, 71, 67, 0, 0, 0], [72, 0, 76, 79, 76, 0, 74, 0], [69, 0, 0, 0, 74, 0, 0, 0], [74, 0, 71, 74, 79, 0, 81, 0], [83, 0, 78, 0, 74, 0, 0, 0], [76, 0, 79, 76, 72, 0, 74, 76], [74, 0, 0, 0, 0, 0, 0, 0]] },
    abend: { s: .4, v: .045, b: [40, 36, 43, 38, 45, 40, 36, 47], a: [[59, 64, 67], [60, 64, 67], [59, 62, 67], [57, 62, 66], [60, 64, 69], [59, 64, 67], [60, 64, 67], [59, 63, 66]], m: [[71, 0, 0, 76, 0, 0, 79, 0], [78, 0, 76, 0, 72, 0, 0, 0], [74, 0, 0, 71, 0, 0, 67, 0], [69, 0, 0, 0, 0, 0, 0, 0], [72, 0, 0, 76, 0, 0, 81, 0], [79, 0, 76, 0, 71, 0, 0, 0], [67, 0, 72, 0, 76, 0, 74, 0], [71, 0, 0, 0, 0, 0, 0, 0]] },
    nacht: { s: .5, v: .04, b: [38, 43, 47, 45, 38, 43, 40, 45], a: [[57, 62, 66], [59, 62, 67], [59, 62, 66], [57, 61, 64], [57, 62, 66], [59, 62, 67], [59, 64, 67], [57, 61, 64]], m: [[78, 0, 0, 0, 81, 0, 0, 0], [79, 0, 74, 0, 0, 0, 0, 0], [74, 0, 0, 0, 78, 0, 0, 0], [76, 0, 0, 0, 0, 0, 0, 0], [86, 0, 0, 0, 81, 0, 0, 0], [83, 0, 79, 0, 0, 0, 0, 0], [76, 0, 0, 79, 0, 0, 0, 0], [81, 0, 0, 0, 0, 0, 0, 0]] },
  };

  function ton(art, n, t, l, v, ziel, ein = .012) { const o = C.createOscillator(), g = C.createGain(); if (art === 'puls') o.setPeriodicWave(puls); else o.type = art; o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ein); g.gain.exponentialRampToValueAtTime(1e-4, t + l); o.connect(g); for (const z of ziel) g.connect(z); o.start(t); o.stop(t + l + .05); return o; }
  function spiele() {
    while (naechster < C.currentTime + .9) {
      const t = naechster, i = schritt % 8; if (!i) spielt = zeit; const L = LIED[spielt], T = schritt >> 3, k = T % 8, leer = T % 16 > 11; // vier von sechzehn Takten gehoeren der Natur
      if (i === 0) ton('triangle', L.b[k], t, L.s * 7, .13, [musik], .03); if (i === 4 && spielt === 'tag') ton('triangle', L.b[k] + 7, t, L.s * 3, .07, [musik], .03);
      if (i % 2 === 0 && (spielt !== 'nacht' || i % 4 === 0)) ton('sine', L.a[k][[0, 1, 2, 1][i / 2]], t, L.s * 4, .05, [musik, hall]);
      const m = L.m[k][i]; if (m && !leer && T > 1) { const o = ton(spielt === 'nacht' ? 'sine' : 'puls', m, t, spielt === 'nacht' ? 1.8 : L.s * 3.2, L.v * zufall(.85, 1.05), [musik, echo, hall]); if (spielt === 'nacht') ton('sine', m + 12, t, .9, L.v * .3, [hall]); else o.detune.value = zufall(-4, 4); }
      naechster += L.s; schritt++;
    }
    if (C.currentTime > tier) tier = C.currentTime + (zeit === 'nacht' ? zufall(1.6, 4) : zufall(3.5, 9)), ruf();
  }
  /* Wer ruft da? Tags Voegel, abends Froesche und Grillen, nachts Grillen und selten eine Eule */
  function ruf() {
    const t = C.currentTime + .1, p = C.createStereoPanner(), g = C.createGain(); p.pan.value = zufall(-.9, .9); g.connect(p); p.connect(natur); p.connect(hall); const o = C.createOscillator(); o.connect(g); g.gain.setValueAtTime(0, t); let e = t; const w = Math.random();
    if (zeit === 'tag' || zeit === 'abend' && w < .3) { const f = zufall(2300, 3400), n = 2 + Math.random() * 4 | 0, hoch = Math.random() < .5; for (let i = 0; i < n; i++) { o.frequency.setValueAtTime(f * (hoch ? .85 : 1.2), e); o.frequency.exponentialRampToValueAtTime(f * (hoch ? 1.18 : .82) * (1 + i * .03), e + .07); g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(.022, e + .02); g.gain.linearRampToValueAtTime(0, e + .09); e += zufall(.11, .19); } }
    else if (zeit === 'nacht' && w < .1) { o.frequency.value = 330; for (const [d, l] of [[0, .28], [.5, .16], [.74, .55]]) { g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.035, t + d + .06); g.gain.linearRampToValueAtTime(0, t + d + l); } e = t + 1.5; }
    else if (zeit === 'abend' && w < .55) { o.type = 'triangle'; for (let i = 0; i < 3; i++) { o.frequency.setValueAtTime(190, e); o.frequency.linearRampToValueAtTime(265, e + .11); g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(.03, e + .03); g.gain.linearRampToValueAtTime(0, e + .13); e += .3; } }
    else { o.frequency.value = zufall(3700, 4300); const n = 3 + Math.random() * 3 | 0; for (let i = 0; i < n * 3; i++) { g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(.008, e + .012); g.gain.linearRampToValueAtTime(0, e + .03); e += i % 3 === 2 ? .2 : .042; } }
    o.start(t); o.stop(e + .3);
  }
  function luft(f, q, v, tempo) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), l = C.createOscillator(), a = C.createGain(), a2 = C.createGain(); s.buffer = rausch; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; l.frequency.value = tempo; a.gain.value = v * .6; a2.gain.value = f * .35; l.connect(a).connect(g.gain); l.connect(a2).connect(b.frequency); s.connect(b).connect(g).connect(natur); s.start(); l.start(); }
  function baue() {
    C = new (self.AudioContext || self.webkitAudioContext)(); const s = C.sampleRate; rausch = C.createBuffer(1, s * 4, s); const R = rausch.getChannelData(0); for (let i = 0; i < R.length; i++) R[i] = Math.random() * 2 - 1; for (let i = 0; i < 4000; i++) { const u = i / 4000; R[i] = R[i] * u + R[R.length - 4000 + i] * (1 - u); }
    const im = new Float32Array(14); for (let i = 1; i < 14; i++) im[i] = Math.sin(i * Math.PI * .25) * 2 / (i * Math.PI) / (1 + i * .18); puls = C.createPeriodicWave(new Float32Array(14), im);
    raus = C.createGain(); raus.gain.value = 0; const k = C.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 4; raus.connect(k).connect(C.destination); musik = C.createBiquadFilter(); musik.type = 'lowpass'; musik.frequency.value = 3200; musik.connect(raus); natur = C.createGain(); natur.connect(raus);
    const n = s * 1.8 | 0, b = C.createBuffer(2, n, s); for (let c = 0; c < 2; c++) { const D = b.getChannelData(c); let w = 0; for (let i = 0; i < n; i++) { const u = i / n; w += (Math.random() * 2 - 1 - w) * (.6 - u * .4); D[i] = w * (1 - u) ** 3; } } hall = C.createConvolver(); hall.buffer = b; const h = C.createGain(); h.gain.value = .32; hall.connect(h).connect(raus);
    echo = C.createDelay(2); echo.delayTime.value = .5; const f = C.createGain(); f.gain.value = .26; echo.connect(f).connect(echo); f.connect(musik); luft(420, .5, .028, .07); luft(900, .7, .012, .19); tier = C.currentTime + 3;
  }
  const zeig = () => { const da = an && !!C && C.state === 'running'; knopf.classList.toggle('laut', da); knopf.setAttribute('aria-pressed', an); knopf.title = an ? 'Ton ausschalten' : 'Ton einschalten'; };
  async function start() { if (!an || document.hidden) return; if (!C) baue(); try { await C.resume(); } catch (e) { return; } if (C.state !== 'running') return; if (!an) return aus(); if (naechster < C.currentTime) naechster = C.currentTime + .15; clearInterval(uhr); uhr = setInterval(spiele, 250); spiele(); raus.gain.cancelScheduledValues(C.currentTime); raus.gain.setTargetAtTime(1.15, C.currentTime, .8); zeig(); }
  function aus() { clearInterval(uhr); if (C) { raus.gain.cancelScheduledValues(C.currentTime); raus.gain.setTargetAtTime(0, C.currentTime, .12); setTimeout(() => { if (!an || document.hidden) C.suspend(); }, 700); } zeig(); }
  knopf.hidden = !(self.AudioContext || self.webkitAudioContext); knopf.addEventListener('click', () => { an = !an || !C || C.state !== 'running'; merke(an ? '1' : '0'); an ? start() : aus(); });
  const laut = () => an && C && C.state === 'running', erst = e => { if (e.target.closest?.('#ton') || e.type === 'keydown' && /^(Tab|Shift|Control|Alt|Meta|Escape)/.test(e.key)) return; if (an && (!C || C.state !== 'running')) start(); }; for (const n of ['pointerup', 'pointerdown', 'keydown']) addEventListener(n, erst, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!C) return; document.hidden ? aus() : start(); }); addEventListener('zeit', e => { zeit = LIED[e.detail] ? e.detail : 'tag'; });

  /* Geraeusche: die Kugel klingt wie ein kleines Glockenspiel, die Knoepfe wie in einem alten Spiel */
  kugel.addEventListener('click', () => { if (!laut()) return; const t = C.currentTime, L = { tag: [67, 71, 74, 79, 83], abend: [64, 67, 71, 76, 79], nacht: [62, 66, 69, 74, 78] }[zeit]; L.forEach((n, i) => { ton('sine', n + 12, t + i * .075, 1.3, .07, [raus, hall]); ton('puls', n, t + i * .075, .25, .025, [raus]); }); });
  addEventListener('pointerover', e => { if (!laut() || e.pointerType !== 'mouse') return; const g = e.target.closest?.('nav a,#orb'), j = performance.now(); if (!g || g.contains(e.relatedTarget) || j - alt < 130) return; alt = j; ton('puls', 79, C.currentTime, .07, .03, [raus]); }, { passive: true });
  addEventListener('click', e => { if (!laut() || !e.target.closest?.('nav a,#ton')) return; const t = C.currentTime; ton('puls', 67, t, .08, .05, [raus]); ton('puls', 74, t + .06, .14, .05, [raus]); });
  zeig(); start();
}
