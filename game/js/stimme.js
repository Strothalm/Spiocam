'use strict';
/* Gesprochene Stimmen fuer die Frauen der Geschichte: fertige Aufnahmen aus stimmen/<Sprache>.bin, gemacht mit werkzeug/stimmen.py.
   Aufbau der Datei: 4 Byte Laenge, Verzeichnis als JSON { "Figur|Satz": [Anfang, Laenge] }, dann die Aufnahmen (Ogg Opus) hintereinander.
   Wer keine Aufnahme hat, behaelt sein leises Murmeln. */
const Stimme = (() => {
  const WER = { 'Ura': 1, 'Orla': 1, 'Kora': 1, 'Ada': 1, 'Dr. Yuna Sato': 1, 'Runa': 1, 'Sahira': 1, 'Sato-KI': 1, 'Hochfürstin Morvath': 1 };
  let bank = null, lang = '', an = false, bis = 0, nr = 0, quelle = null;
  async function lade() {
    const l = Opt.get('lang'); if (l === lang || !Opt.get('voice') || location.protocol === 'file:') return; lang = l; bank = null;
    try { const a = await fetch('stimmen/' + l + '.bin'); if (!a.ok) return; const b = await a.arrayBuffer(); if (lang !== l) return; const n = new DataView(b).getUint32(0, true); bank = { b, v: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o: 4 + n }; } catch (e) { bank = null; if (lang === l) lang = ''; }
  }
  const kann = (n, k) => !!(bank && bank.v[n + '|' + k] && Opt.get('voice') && Opt.get('spr') > 0 && Opt.get('vol') > 0 && !Opt.get('mute'));
  function stop() { nr++; if (quelle) { try { quelle.stop(); } catch (e) { /* schon zu Ende */ } quelle = null; } if (an) { an = false; Sound.duck(false); } }
  // Spielt den Satz k (deutscher Originaltext) der Figur n. Gibt true zurueck, wenn es dazu eine Aufnahme gibt.
  function sag(n, k) {
    stop(); if (!kann(n, k) || document.hidden) return false; const me = nr, [a, l] = bank.v[n + '|' + k]; an = true; bis = performance.now() + 4000; Sound.duck(true);
    Sound.sprich(bank.b.slice(bank.o + a, bank.o + a + l), () => me === nr).then(q => { if (!q) { if (me === nr) stop(); return; } quelle = q; bis = performance.now() + q.buffer.duration * 1000 + 400; q.onended = () => { if (me === nr) stop(); }; }, () => { if (me === nr) stop(); });
    return true;
  }
  const spricht = () => { if (an && performance.now() > bis) stop(); return an; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }); addEventListener('pagehide', stop); Opt.on(k => { if (/^(voice|spr|mute|lang)$/.test(k)) { stop(); lade(); } });
  return { sag, stop, spricht, kann, lade, da: () => !!bank, WER };
})();
