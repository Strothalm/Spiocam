/* Musik und Geraeusche, alles hier gerechnet, es wird keine Datei geladen. Ruhige Klangflaechen und einzelne Toene wie die Punkte auf der Wand.
   Browser erlauben Ton erst nach einem Klick, darum beginnt alles leise mit der ersten Beruehrung. Der Knopf oben rechts schaltet um und merkt sich das im Browser. */
{
  const knopf = document.querySelector('#ton'), merke = v => { try { if (v == null) return localStorage.getItem('ton'); localStorage.setItem('ton', v); } catch (e) { /* ohne Speicher gilt es bis zum Neuladen */ } };
  let an = merke() !== '0', C = null, raus, musik, hall, echo, takt = 0, naechster = 0, schritt = 0, akk = 0, uhr = 0, alt = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12), zufall = (a, b) => a + Math.random() * (b - a), eins = L => L[Math.random() * L.length | 0];
  /* [Grundton, Flaeche, einzelne Toene darueber] */
  const AKKORDE = [[38, [57, 60, 64, 65], [74, 76, 77, 81, 84]], [34, [57, 62, 65, 69], [74, 77, 81, 82]], [41, [55, 60, 64, 69], [72, 76, 79, 81]], [36, [55, 62, 64, 67], [74, 76, 79, 84]], [38, [57, 60, 64, 65], [74, 77, 81, 88]], [43, [58, 62, 65, 69], [74, 77, 81, 86]], [34, [57, 60, 62, 65], [72, 77, 81, 84]], [45, [55, 60, 62, 64], [74, 76, 79, 81]]];

  function stimme(art, f, t, l, v, ein, ziel, lp) { // ein Ton: weich hinein, weich hinaus
    const o = C.createOscillator(), g = C.createGain(); o.type = art; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ein); g.gain.setTargetAtTime(0, t + Math.max(ein, l * .55), l * .16); let e = o; if (lp) { const q = C.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(lp * .5, t); q.frequency.linearRampToValueAtTime(lp, t + l * .5); q.frequency.linearRampToValueAtTime(lp * .45, t + l); o.connect(q); e = q; } e.connect(g); for (const z of ziel) g.connect(z); o.start(t); o.stop(t + l * 1.5 + 1); return o;
  }
  let rausch; const zisch = (t, l, v, von, bis, art = 'bandpass', q = .8) => { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = rausch; f.type = art; f.Q.value = q; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + l * .35); g.gain.linearRampToValueAtTime(0, t + l); s.connect(f).connect(g); g.connect(raus); g.connect(hall); s.start(t, Math.random()); s.stop(t + l + .1); };
  function punkt(n, t, v) { const p = C.createStereoPanner(); p.pan.value = zufall(-.7, .7); p.connect(musik); p.connect(hall); p.connect(echo); for (const [k, a] of [[1, 1], [2, .28], [3.01, .07]]) { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + 2.6 / k); o.connect(g).connect(p); o.start(t); o.stop(t + 2.7); } }

  function spiele() { // ein Schritt ist eine halbe Sekunde, ein Akkord dauert neun Sekunden
    while (naechster < C.currentTime + 1.2) {
      const t = naechster, i = schritt % 18, [G, F, P] = AKKORDE[akk]; if (i === 0) { stimme('sine', hz(G), t, 9.6, .075, 2.2, [musik]); stimme('sine', hz(G + 12), t, 9.6, .05, 2.6, [musik, hall]); F.forEach((n, k) => { for (const d of [-4, 5]) stimme('triangle', hz(n), t + k * .16, 10, .042, 3, [musik, hall], 1300).detune.value = d; }); }
      if (i % 2 ? Math.random() < .1 : Math.random() < .34) punkt(eins(P), t + zufall(0, .02), zufall(.03, .062)); if (akk > 3 && i % 6 === 0) { const o = stimme('sine', 62, t, .5, .07, .012, [musik]); o.frequency.exponentialRampToValueAtTime(40, t + .16); }
      naechster += .5; if (++schritt % 18 === 0) akk = (akk + 1) % AKKORDE.length;
    }
  }
  function baue() {
    C = new (self.AudioContext || self.webkitAudioContext)(); const s = C.sampleRate; rausch = C.createBuffer(1, s * 2, s); const R = rausch.getChannelData(0); for (let i = 0; i < R.length; i++) R[i] = Math.random() * 2 - 1;
    raus = C.createGain(); raus.gain.value = 0; const k = C.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 4; raus.connect(k).connect(C.destination); musik = C.createGain(); musik.connect(raus);
    const n = s * 3.4 | 0, b = C.createBuffer(2, n, s); for (let c = 0; c < 2; c++) { const D = b.getChannelData(c); let w = 0; for (let i = 0; i < n; i++) { const u = i / n; w += (Math.random() * 2 - 1 - w) * (.75 - u * .6); D[i] = w * (1 - u) ** 3; } } hall = C.createConvolver(); hall.buffer = b; const h = C.createGain(); h.gain.value = .55; hall.connect(h).connect(raus);
    echo = C.createDelay(2); echo.delayTime.value = .75; const f = C.createGain(), q = C.createBiquadFilter(); f.gain.value = .36; q.type = 'lowpass'; q.frequency.value = 1700; echo.connect(q).connect(f).connect(echo); f.connect(musik); f.connect(hall);
  }
  const zeig = () => { const da = an && !!C && C.state === 'running'; knopf.classList.toggle('laut', da); knopf.setAttribute('aria-pressed', an); knopf.title = an ? 'Ton ausschalten' : 'Ton einschalten'; };
  async function start() { if (!an || document.hidden) return; if (!C) baue(); try { await C.resume(); } catch (e) { return; } if (C.state !== 'running') return; if (!an) return aus(); if (naechster < C.currentTime) naechster = C.currentTime + .15; clearInterval(uhr); uhr = setInterval(spiele, 300); spiele(); raus.gain.cancelScheduledValues(C.currentTime); raus.gain.setTargetAtTime(.62, C.currentTime, 1.1); zeig(); }
  function aus() { clearInterval(uhr); if (C) { raus.gain.cancelScheduledValues(C.currentTime); raus.gain.setTargetAtTime(0, C.currentTime, .12); setTimeout(() => { if (!an || document.hidden) C.suspend(); }, 700); } zeig(); }
  knopf.hidden = !(self.AudioContext || self.webkitAudioContext); knopf.addEventListener('click', () => { an = !an || !C || C.state !== 'running'; merke(an ? '1' : '0'); an ? start() : aus(); });
  const erst = e => { if (e.target.closest?.('#ton') || e.type === 'keydown' && /^(Tab|Shift|Control|Alt|Meta|Escape)/.test(e.key)) return; if (an && (!C || C.state !== 'running')) start(); }; for (const n of ['pointerup', 'keydown']) addEventListener(n, erst, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!C) return; document.hidden ? aus() : start(); });

  /* Geraeusche: ein Quader klickt leise beim Darueberfahren, ein Klick klingt tief, das Logo zieht vorbei */
  const laut = () => an && C && C.state === 'running', hoerbar = '.glas:not(.schau),footer a';
  addEventListener('pointerover', e => { if (!laut() || e.pointerType !== 'mouse') return; const g = e.target.closest?.(hoerbar), j = performance.now(); if (!g || g.contains(e.relatedTarget) || j - alt < 130) return; alt = j; const t = C.currentTime; zisch(t, .035, .05, 2600, 1300, 'bandpass', 3); zisch(t + .05, .03, .03, 1800, 1000, 'bandpass', 3); }, { passive: true });
  addEventListener('click', e => { if (!laut() || !e.target.closest?.('a,button')) return; const t = C.currentTime, o = stimme('sine', 150, t, .28, .16, .006, [raus]); o.frequency.exponentialRampToValueAtTime(62, t + .14); zisch(t, .05, .05, 1500, 500, 'bandpass', 2); });
  const kopf = document.querySelector('header'); let weg = false; new MutationObserver(() => { const w = kopf.classList.contains('aus'); if (weg && !w && laut()) { const t = C.currentTime; zisch(t, 1.5, .045, 260, 2400, 'bandpass', 1.1); punkt(62, t + .05, .03); punkt(69, t + .95, .035); punkt(74, t + 1.4, .04); } weg = w; }).observe(kopf, { attributes: true, attributeFilter: ['class'] });
  zeig();
}
