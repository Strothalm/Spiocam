/* Musik und Geraeusche, alles hier gerechnet, es wird keine Datei geladen. Klavier und Streicher, ruhig und ernst. Dieselbe Datei liegt auf der Auswahlseite:
   Dort mischt sich je nach Haelfte eine Pixelstimme fuer TheOrb dazu. Das Stueck laeuft nach der Uhr, darum geht es beim Wechsel zu Strothalm an derselben Stelle weiter.
   Die Musik beginnt von selbst, sobald der Browser es erlaubt, sonst mit der ersten Beruehrung. Der Knopf oben rechts schaltet um und merkt sich das im Browser. */
{
  const knopf = document.querySelector('#ton'), orb = document.querySelector('#orb-seite'), merke = v => { try { if (v == null) return localStorage.getItem('ton'); localStorage.setItem('ton', v); } catch (e) { /* ohne Speicher gilt es bis zum Neuladen */ } };
  const stumm = location.hash === '#stumm'; if (stumm) { merke('0'); history.replaceState(null, '', location.pathname); }
  let an = merke() !== '0' && !stumm, C = null, raus, musik, ernst, pixel, hall, echo, puls, rausch, naechster = 0, schritt = 0, uhr = 0, alt = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12), zufall = (a, b) => a + Math.random() * (b - a), S = .41;   // S ist eine Achtel
  /* Acht Takte: [Bass, Klavierlauf, Streicher] */
  const TAKT = [[38, [50, 57, 62, 65, 69, 65, 62, 57], [50, 57, 62, 65]], [34, [46, 58, 62, 65, 70, 65, 62, 58], [53, 58, 62, 65]], [41, [53, 57, 60, 65, 69, 65, 60, 57], [53, 57, 60, 65]], [36, [48, 55, 60, 64, 67, 64, 60, 55], [52, 55, 60, 64]], [31, [43, 55, 58, 62, 67, 62, 58, 55], [50, 55, 58, 62]], [41, [53, 57, 62, 65, 69, 65, 62, 57], [53, 57, 62, 65]], [34, [46, 53, 58, 62, 69, 62, 58, 53], [53, 58, 62, 69]], [33, [45, 52, 57, 62, 64, 61, 57, 52], [52, 57, 61, 64]]];
  const A = [[74, 0, 0, 0, 0, 0, 76, 77], [77, 0, 0, 0, 74, 0, 0, 0], [72, 0, 0, 0, 0, 0, 69, 72], [76, 0, 0, 0, 72, 0, 0, 0], [70, 0, 0, 0, 0, 0, 74, 70], [69, 0, 0, 0, 0, 0, 0, 0], [74, 0, 0, 0, 77, 0, 76, 74], [76, 0, 0, 0, 73, 0, 0, 0]];
  const B = [[81, 0, 0, 0, 0, 0, 79, 77], [77, 0, 0, 0, 0, 0, 76, 74], [77, 0, 0, 0, 72, 0, 0, 0], [79, 0, 0, 0, 76, 0, 0, 0], [82, 0, 0, 0, 0, 0, 81, 79], [81, 0, 0, 0, 77, 0, 0, 0], [77, 0, 0, 0, 76, 0, 74, 0], [74, 0, 0, 0, 73, 0, 0, 0]];
  /* Vier Teile zu acht Takten: nur Lauf, Melodie, volle Streicher, dann fast still */
  const TEIL = [{ l: 1, s: .55 }, { l: 1, m: A, s: .8 }, { l: 1, m: B, s: 1.25, o: 1 }, { l: 0, m: A, s: .7 }], LANG = 256;

  /* Klavier: jeder dritte Ton wird einmal gerechnet, die anderen werden daraus gestimmt */
  const klang = {}; function saite(n) {
    if (klang[n]) return klang[n]; const R = 24000, f = hz(n), len = Math.min(5.2, 2.4 + 260 / f) * R | 0, b = C.createBuffer(1, len, R), D = b.getChannelData(0);
    for (let k = 1; k < 15; k++) { const fk = f * k * Math.sqrt(1 + .00038 * k * k); if (fk > 9000) break; const v = Math.exp(-(k - 1) * .42 - fk / 5200) * (k === 7 ? .4 : 1), r = (.38 + f / 760) * (1 + k * .3); for (const [d, a] of [[.99975, .6], [1.0002, .4]]) { const w = 2 * Math.PI * fk * d / R, c = 2 * Math.cos(w); let x = 0, y = -Math.sin(w), e = 0; for (let i = 0; i < len; i++) { const z = c * x - y; y = x; x = z; const t = i / R; if (!(i & 31)) e = v * a * (.72 * Math.exp(-r * 2.1 * t) + .28 * Math.exp(-r * .55 * t)); D[i] += x * e; } } }
    let h = 0, m = 0; for (let i = 0; i < len; i++) { const t = i / R; if (t < .05) { h += (Math.random() * 2 - 1 - h) * .12; D[i] += h * .5 * Math.exp(-t * 90); } D[i] *= Math.min(1, t / .004) * Math.min(1, (len - i) / 2400); m = Math.max(m, Math.abs(D[i])); } for (let i = 0; i < len; i++) D[i] /= m; return klang[n] = b;
  }
  function klavier(n, t, v, l, ziel = ernst) { const g0 = Math.round(n / 3) * 3, s = C.createBufferSource(), g = C.createGain(), p = C.createStereoPanner(), q = C.createBiquadFilter(); s.buffer = saite(g0); s.playbackRate.value = 2 ** ((n - g0) / 12); q.type = 'lowpass'; q.frequency.value = 900 + v * 9000; p.pan.value = (n - 62) / 60; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + l, .28); s.connect(q).connect(g).connect(p).connect(ziel); s.start(t); s.stop(t + l + 1.8); }
  function streicher(n, t, l, v) { const g = C.createGain(), q = C.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = .4; q.frequency.setValueAtTime(420, t); q.frequency.linearRampToValueAtTime(1150, t + l * .55); q.frequency.linearRampToValueAtTime(480, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + l * .42); g.gain.setTargetAtTime(0, t + l * .8, .55); q.connect(g).connect(ernst); for (const [d, p] of [[-6, -.6], [6, .6]]) { const o = C.createOscillator(), a = C.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d + zufall(-1.5, 1.5); a.pan.value = p; o.connect(a).connect(q); o.start(t); o.stop(t + l + 1.4); } }
  function bass(n, t, l, v) { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .25); g.gain.setTargetAtTime(0, t + l * .75, .5); o.connect(g).connect(musik); o.start(t); o.stop(t + l + 2); }
  function pieps(n, t, l, v) { const o = C.createOscillator(), g = C.createGain(); o.setPeriodicWave(puls); o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(1e-4, t + l); o.connect(g).connect(pixel); o.start(t); o.stop(t + l + .05); }

  function spiele() {
    if (orb) { const p = Math.max(0, Math.min(1, self.WELT?.grenze ?? .5)); ernst.gain.setTargetAtTime(.35 + .65 * p, C.currentTime, .4); pixel.gain.setTargetAtTime(1.15 * (1 - p) ** 1.4, C.currentTime, .4); }
    while (naechster < C.currentTime + 1.1) {
      const t = naechster, i = schritt % 8, k = (schritt >> 3) % 8, T = TEIL[(schritt >> 6) % 4], [G, L, F] = TAKT[k], zart = zufall(-.012, .012), wo = t + Math.max(0, zart);
      if (!i) { bass(G + (G < 34 ? 12 : 0), t, S * 8, .06 + (T.o ? .025 : 0)); klavier(G, wo, .2, S * 7.5); if (T.o) klavier(G + 12, wo, .13, S * 7.5); for (const n of F) streicher(n, t, S * 8.6, .027 * T.s); if (T.o) streicher(F[3] + 12, t, S * 8.6, .012); if (!T.l) for (const n of F.slice(1)) klavier(n, wo + .02 * (n - 50) / 8, .1, S * 7); }
      if (T.l && i) klavier(L[i], wo, [.17, .08, .1, .11, .14, .1, .09, .075][i] * (T.o ? 1.2 : 1), S * 3.4);
      const m = T.m && T.m[k][i]; if (m) klavier(m, wo, T.o ? .36 : .29, S * (i ? 3 : 5.5)); if (orb) { if (T.l || !(i % 2)) pieps(L[i] + 12, t, S * 1.6, .035); if (m) pieps(m + (T.o ? 0 : 12), t, S * 3, .05); }
      naechster += S; schritt = (schritt + 1) % LANG;
    }
  }
  function baue() {
    C = new (self.AudioContext || self.webkitAudioContext)(); const s = C.sampleRate; rausch = C.createBuffer(1, s, s); const R = rausch.getChannelData(0); for (let i = 0; i < R.length; i++) R[i] = Math.random() * 2 - 1;
    raus = C.createGain(); raus.gain.value = 0; const k = C.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 3; raus.connect(k).connect(C.destination); musik = C.createGain(); musik.connect(raus);
    const n = s * 2.4 | 0, b = C.createBuffer(2, n, s); for (let c = 0; c < 2; c++) { const D = b.getChannelData(c); let w = 0; for (let i = 0; i < n; i++) { const u = i / n; w += (Math.random() * 2 - 1 - w) * (.62 - u * .5); D[i] = w * (1 - u) ** 2.8; } } hall = C.createConvolver(); hall.buffer = b; const h = C.createGain(); h.gain.value = .5; hall.connect(h).connect(raus); ernst = C.createGain(); ernst.connect(musik); ernst.connect(hall);
    if (orb) { const q = C.createBiquadFilter(), I = new Float32Array(16), f = C.createGain(); for (let i = 1; i < 16; i++) I[i] = Math.sin(i * Math.PI / 4) / i; puls = C.createPeriodicWave(I, new Float32Array(16)); q.type = 'lowpass'; q.frequency.value = 2900; pixel = C.createGain(); pixel.gain.value = 0; pixel.connect(q).connect(raus); echo = C.createDelay(1); echo.delayTime.value = S * .75; f.gain.value = .28; q.connect(echo).connect(f).connect(echo); f.connect(raus); }
    C.onstatechange = los;
  }
  const laut = () => an && !!C && C.state === 'running', zeig = () => { knopf.classList.toggle('laut', laut()); knopf.classList.toggle('zu', !laut()); knopf.setAttribute('aria-pressed', an); knopf.title = an ? 'Ton ausschalten' : 'Ton einschalten'; if (orb) for (const a of document.querySelectorAll('nav a')) a.hash = an ? '' : 'stumm'; };
  function los() { zeig(); if (!laut() || document.hidden || uhr) return; const jetzt = Date.now() / 1000 / S, w = Math.ceil(jetzt + .4) - jetzt; if (naechster < C.currentTime) { schritt = Math.ceil(jetzt + .4) % LANG; naechster = C.currentTime + w * S; } uhr = setInterval(spiele, 250); spiele(); raus.gain.cancelScheduledValues(C.currentTime); raus.gain.setTargetAtTime(.78, C.currentTime, .9); }
  function start() { if (!an || document.hidden) return zeig(); if (!C) baue(); if (C.state !== 'running') C.resume().then(los, () => { }); los(); }
  function aus() { clearInterval(uhr); uhr = 0; if (C) { raus.gain.cancelScheduledValues(C.currentTime); raus.gain.setTargetAtTime(0, C.currentTime, .12); setTimeout(() => { if (!an || document.hidden) C.suspend(); }, 700); } zeig(); }
  knopf.hidden = !(self.AudioContext || self.webkitAudioContext); knopf.addEventListener('click', () => { an = !laut(); merke(an ? '1' : '0'); an ? start() : aus(); });
  const erst = e => { if (e.target.closest?.('#ton') || e.type === 'keydown' && /^(Tab|Shift|Control|Alt|Meta|Escape)/.test(e.key)) return; if (an && !laut()) start(); }; for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, erst, { passive: true });
  document.addEventListener('visibilitychange', () => { document.hidden ? C && aus() : start(); });

  /* Geraeusche: beim Darueberfahren ein kurzer trockener Tipp, beim Klick ein tiefer Ton, dazu ein leiser Luftzug, wenn sich das Logo neu zeichnet */
  const zisch = (t, l, v, von, bis, q = .8) => { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = rausch; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + l * .35); g.gain.linearRampToValueAtTime(0, t + l); s.connect(f).connect(g); g.connect(raus); s.start(t); s.stop(t + l + .1); };
  if (!orb) addEventListener('pointerover', e => { if (!laut() || e.pointerType !== 'mouse') return; const g = e.target.closest?.('.glas:not(.schau),footer a'), j = performance.now(); if (!g || g.contains(e.relatedTarget) || j - alt < 160) return; alt = j; zisch(C.currentTime, .03, .035, 1500, 900, 2); }, { passive: true });
  addEventListener('click', e => { if (!laut() || !e.target.closest?.('a,button')) return; const t = C.currentTime, o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(58, t + .16); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + .3); o.connect(g).connect(raus); o.start(t); o.stop(t + .35); if (orb && !e.target.closest('button')) zisch(t, 1.1, .05, 240, 1900, 1); });
  const kopf = document.querySelector('header'); let weg = false; if (kopf) new MutationObserver(() => { const w = kopf.classList.contains('aus'); if (weg && !w && laut()) zisch(C.currentTime, 1.5, .03, 240, 1700, 1.1); weg = w; }).observe(kopf, { attributes: true, attributeFilter: ['class'] });
  start();
}
