'use strict';
/* Einstellungen (gelten fuer alle Spielstaende) und Klang mit eigener, laufend erzeugter Musik. */
const Opt = (() => {
  const DEF = { lang: 'de', vol: 70, mus: 45, sfx: 70, amb: 50, mute: 0, gfx: 'auto', fps: 0, weather: 1, ui: 100, raids: 1, shake: 1, films: 1, tut: 1, off: [] }, KEY_ = 'demiurge.opt'; let o = { ...DEF }; const cb = [];
  try { o = { ...o, ...JSON.parse(localStorage.getItem(KEY_) || '{}') }; } catch (e) { /* Standardwerte */ }
  if (!localStorageOk() || !localStorage.getItem(KEY_)) o.lang = /^de/i.test(navigator.language || 'de') ? 'de' : 'en';
  function localStorageOk() { try { localStorage.getItem(KEY_); return true; } catch (e) { return false; } }
  const get = k => o[k], set = (k, v) => { o[k] = v; try { localStorage.setItem(KEY_, JSON.stringify(o)); } catch (e) { /* ohne Speicher gilt es bis zum Schliessen */ } for (const f of cb) f(k, v); };
  return { get, set, on: f => cb.push(f), DEF };
})();

const Sound = (() => {
  let AC = null, master, mus, sfx, amb, verb, noiseB = null, next = 0, step = 0, mode = '', song = null, timer = 0, windG = null, last = {};
  const lv = k => Math.pow(Opt.get(k) / 100, 1.6);
  function levels() { if (!AC) return; const t = AC.currentTime; master.gain.setTargetAtTime(Opt.get('mute') || document.hidden ? 0 : lv('vol') * 1.3, t, .05); mus.gain.setTargetAtTime(lv('mus') * .9, t, .1); sfx.gain.setTargetAtTime(lv('sfx') * 1.5, t, .05); amb.gain.setTargetAtTime(lv('amb'), t, .1); }
  function wake() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return true; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return false;
    try { AC = new K(); } catch (e) { return false; } const G_ = v => { const g = AC.createGain(); g.gain.value = v; return g; }, comp = AC.createDynamicsCompressor(); master = G_(0); mus = G_(0); sfx = G_(0); amb = G_(0); comp.connect(AC.destination); master.connect(comp);
    noiseB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); { const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    verb = AC.createConvolver(); { const n = AC.sampleRate * 1.8 | 0, b = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); } verb.buffer = b; } const wet = G_(.32); mus.connect(master); mus.connect(verb); verb.connect(wet).connect(master); sfx.connect(master); amb.connect(master);
    { const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = noiseB; s.loop = true; f.type = 'lowpass'; f.frequency.value = 340; windG = G_(0); s.connect(f).connect(windG).connect(amb); s.start(); }
    levels(); next = AC.currentTime + .3; clearInterval(timer); timer = setInterval(sched, 180); return true;
  }
  /* Musik: Tonleiter, Tempo und Klangfarbe je nach Ort und Zeitalter. Aus zwei kurzen Motiven entsteht A A' B A. */
  const PENT = [0, 2, 4, 7, 9], MOLL = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], LYD = [0, 2, 4, 6, 7, 9, 11];
  const SONG = {
    era: e => ({ bpm: [66, 70, 76, 74, 80, 88, 84, 82, 78, 76, 72, 68][e], root: [50, 52, 50, 53, 50, 48, 52, 53, 55, 50, 52, 48][e], sc: [MOLL, PENT, DOR, LYD, DOR, PENT, PENT, LYD, LYD, DOR, LYD, LYD][e], w: ['triangle', 'triangle', 'triangle', 'triangle', 'square', 'square', 'triangle', 'sawtooth', 'triangle', 'sawtooth', 'triangle', 'triangle'][e], drum: e < 3 || e === 5, d: .5 }),
    titel: () => ({ bpm: 62, root: 50, sc: MOLL, w: 'triangle', d: .5, pad: 1 }), hoehle: () => ({ bpm: 54, root: 43, sc: MOLL, w: 'sine', d: .22, pad: 1 }), welt: () => ({ bpm: 70, root: 45, sc: LYD, w: 'triangle', d: .42, pad: 1 }), bunker: () => ({ bpm: 80, root: 45, sc: DOR, w: 'square', d: .3, pad: 1 }), raum: () => ({ bpm: 96, root: 43, sc: DOR, w: 'sawtooth', d: .55, drum: 1, pad: 1 }), kampf: () => ({ bpm: 118, root: 43, sc: MOLL, w: 'sawtooth', d: .7, drum: 1 }), film: () => ({ bpm: 58, root: 48, sc: LYD, w: 'triangle', d: .35, pad: 1 }),
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(out, f, t, d, w, v, a = .008, cut) { const o = AC.createOscillator(), g = AC.createGain(); o.type = w; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); if (cut) { const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), t + d); o.connect(l).connect(g); } else o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); return o; }
  function hiss(out, t, d, v, type, f, f2) { const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseB; l.type = type; l.frequency.setValueAtTime(f, t); if (f2) l.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(l).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); }
  function compose(m) { const [k, e] = m.split(':'), s = SONG[k](+e || 0), mot = () => { let n = 2 + Math.random() * 4 | 0; return Array.from({ length: 16 }, (_, i) => { n = Math.max(0, Math.min(s.sc.length * 2 - 1, n + (Math.random() * 5 | 0) - 2)); return Math.random() < s.d * (i % 4 === 0 ? 1.4 : i % 2 ? .55 : .95) ? n : null; }); }; const a = mot(), b = mot(); s.seq = [a, a.map((n, i) => i > 11 && n != null ? Math.max(0, n - 1) : n), b, a]; s.ch = [[0, 0, 3, 4], [0, 4, 3, 0], [0, 2, 3, 4]][Math.random() * 3 | 0]; s.t = 60 / s.bpm / 2; s.bars = 0; return s; }
  const deg = (s, n) => s.root + 12 * Math.floor(n / s.sc.length) + s.sc[n % s.sc.length];
  function sched() {
    if (!AC || AC.state !== 'running') return; if (Opt.get('mus') < 1 || Opt.get('mute') || document.hidden) { next = AC.currentTime + .1; return; } const lowp = window.View && View.info && View.low();
    if (!song || song.m !== mode || song.bars >= 16) { const was = song; song = compose(mode || 'titel'); song.m = mode; step = 0; next = Math.max(next, AC.currentTime + (was ? 1.4 : .1)); }
    if (next < AC.currentTime) next = AC.currentTime + .05;
    while (next < AC.currentTime + .5) {
      const s = song, i = step & 15, bar = (step >> 4) & 3, c = s.ch[(step >> 4) % 4], t = next + Math.random() * .012, n = s.seq[bar][i];
      if (n != null) tone(mus, hz(deg(s, n + (i % 4 ? 0 : c % 2)) + 12), t, s.t * 3.2, s.w, s.w === 'triangle' || s.w === 'sine' ? .075 : .026, .006, s.w === 'triangle' ? 0 : 1800);
      if (i === 0 || (i === 8 && !s.pad)) tone(mus, hz(deg(s, c) - 12), t, s.t * 7, 'triangle', .11, .02);
      if (i === 0 && (s.pad || (step >> 4) % 2) && !lowp) for (const q of [0, 2, 4]) { const o = tone(mus, hz(deg(s, c + q)), t, s.t * 17, 'triangle', .022, s.t * 5); o.detune.value = Math.random() * 14 - 7; }
      if (s.drum) { if (i % 8 === 0 || i === 6) { const o = tone(mus, 105, t, .22, 'sine', .15); o.frequency.exponentialRampToValueAtTime(45, t + .16); } if (i % 4 === 2) hiss(mus, t, .05, .02, 'highpass', 5000); }
      step++; if ((step & 15) === 0) s.bars++; next += s.t;
    }
  }
  const FX = {
    chop: t => { hiss(sfx, t, .07, .12, 'bandpass', 700, 300); tone(sfx, 170, t, .07, 'triangle', .1); }, mine: t => { tone(sfx, 1150 + Math.random() * 300, t, .06, 'square', .025); hiss(sfx, t, .06, .1, 'bandpass', 2400, 900); }, hit: t => { hiss(sfx, t, .09, .14, 'lowpass', 1500, 300); tone(sfx, 140, t, .08, 'sawtooth', .05); }, ouch: t => { const o = tone(sfx, 220, t, .2, 'sawtooth', .07); o.frequency.exponentialRampToValueAtTime(90, t + .18); },
    door: t => { tone(sfx, 200, t, .09, 'triangle', .1); tone(sfx, 150, t + .08, .12, 'triangle', .1); }, craft: t => { tone(sfx, 500, t, .06, 'triangle', .07); tone(sfx, 650, t + .06, .08, 'triangle', .07); }, build: t => [220, 330, 440].forEach((f, i) => { tone(sfx, f, t + i * .07, .1, 'triangle', .09); hiss(sfx, t + i * .07, .05, .07, 'bandpass', 900); }), good: t => [523, 659, 784].forEach((f, i) => tone(sfx, f, t + i * .08, .22, 'triangle', .08)), level: t => [392, 523, 659].forEach((f, i) => tone(sfx, f, t + i * .07, .2, 'triangle', .09)), era: t => [262, 392, 523, 659, 784].forEach((f, i) => { tone(sfx, f, t + i * .13, .9, 'triangle', .08); tone(sfx, f / 2, t + i * .13, .9, 'sine', .05); }),
    talk: t => tone(sfx, 250 + Math.random() * 70, t, .03, 'triangle', .022), click: t => tone(sfx, 420, t, .035, 'triangle', .05), fire: t => { const o = tone(sfx, 900, t, .13, 'square', .03); o.frequency.exponentialRampToValueAtTime(240, t + .12); }, fire2: t => { const o = tone(sfx, 420, t, .16, 'sawtooth', .022); o.frequency.exponentialRampToValueAtTime(130, t + .15); }, lamp: t => { hiss(sfx, t, .25, .06, 'bandpass', 500, 2200); tone(sfx, 196 * Math.pow(1.122, last.l = ((last.l || 0) + 1) % 6), t, .5, 'triangle', .08); }, gate: t => { const o = tone(sfx, 49, t, 3.4, 'sine', .2, .7); o.frequency.linearRampToValueAtTime(74, t + 1.4); [98, 147, 196, 294, 441].forEach((f, i) => tone(sfx, f, t + .25 + i * .11, 2.8, 'triangle', .06, .4)); hiss(sfx, t, 2.4, .12, 'lowpass', 200, 4200); hiss(sfx, t + .8, .9, .2, 'lowpass', 1200, 80); }, boom: t => { hiss(sfx, t, .9, .3, 'lowpass', 900, 60); const o = tone(sfx, 90, t, .8, 'sine', .25); o.frequency.exponentialRampToValueAtTime(28, t + .7); }, roar: t => hiss(sfx, t, 4, .16, 'lowpass', 240, 700),
  };
  function play(k) { if (Opt.get('mute') || !Opt.get('sfx') || !FX[k] || !wake()) return; const t = AC.currentTime; if (last[k] && t - last[k] < .045) return; last[k] = t; try { FX[k](t + .001); } catch (e) { /* Ton darf nie das Spiel stoeren */ } }
  let ambT = 0;
  function tick(dt) { // welche Musik passt gerade?
    if (!AC) return; const k = !started ? 'titel' : scene ? 'film' : M.ship ? 'raum' : M.mobs.some(m => m.feind && m.angry && Math.hypot(m.x - P.x, m.y - P.y) < 260) ? 'kampf' : M.depth ? 'hoehle' : M.id === 'bunker' ? 'bunker' : M === EARTH ? 'era:' + Math.max(0, G.age) : 'welt'; if (k === mode) last.w = 0; else if ((last.w = (last.w || 0) + dt) > (k === 'kampf' ? .5 : 2.5) || mode === '') { mode = k; last.w = 0; }
    if ((ambT -= dt) < 0 && G) { ambT = 1; const out = M && M.home, w = M === EARTH ? Season.weather() : { k: 0, a: 0 }; windG.gain.setTargetAtTime(out ? .035 + (w.k ? w.a * (w.k === 2 ? .3 : .13) : 0) : .02, AC.currentTime, 1.2); if (out && !w.k && View.night() < .3 && Math.random() < .2) for (let i = 0, f = 2200 + Math.random() * 1400; i < 3; i++) tone(amb, f * (1 + (i & 1) * .12), AC.currentTime + i * .11, .09, 'sine', .018); if (View.night() > .6 && out && Season.now() < 2) for (let i = 0; i < 4; i++) tone(amb, 4300, AC.currentTime + i * .06, .03, 'sine', .009); if (out && started && Math.hypot(P.x / 16 - town().x, P.y / 16 - town().y) < 8) for (let i = 0; i < 3; i++) hiss(amb, AC.currentTime + Math.random(), .03, .1, 'bandpass', 1500 + Math.random() * 2000); }
  }
  Opt.on(levels); document.addEventListener('visibilitychange', levels); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => wake(), { passive: true });
  return { play, tick, mode: () => mode, state: () => AC && AC.state };
})();
const snd = k => Sound.play(k);
