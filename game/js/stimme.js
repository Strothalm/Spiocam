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
  /* Aeltere Macs (vor macOS 15.4) lesen Opus nicht aus Ogg, wohl aber aus Apples CAF. Der Ton bleibt dabei unveraendert, nur die Verpackung wechselt. */
  function alsCaf(b) {
    const u = new Uint8Array(b), d = new DataView(b), P = []; let teil = [], ende = 0;
    for (let o = 0; o + 27 <= u.length && d.getUint32(o) === 0x4f676753;) { const n = u[o + 26]; let q = o + 27 + n; const g = d.getUint32(o + 6, true); if (g !== 0xffffffff) ende = g; for (let i = 0; i < n; i++) { const l = u[o + 27 + i]; teil.push(u.subarray(q, q + l)); q += l; if (l < 255) { const x = new Uint8Array(teil.reduce((a, t) => a + t.length, 0)); let k = 0; for (const t of teil) { x.set(t, k); k += t.length; } P.push(x); teil = []; } } o = q; }
    const kopf = P.shift(); P.shift(); if (!kopf || !P.length) throw Error('keine Opus-Aufnahme'); const vor = kopf[10] | kopf[11] << 8, c = P[0][0] >> 3, je = c < 12 ? [480, 960, 1920, 2880][c & 3] : c < 16 ? [480, 960][c & 1] : 120 << (c & 3), bilder = je * [1, 2, 2, P[0][1] & 63][P[0][0] & 3];
    const gr = []; for (const x of P) { const n = x.length; if (n > 16383) gr.push(n >> 14 | 128); if (n > 127) gr.push(n >> 7 & 127 | 128); gr.push(n & 127); }
    const menge = P.reduce((a, x) => a + x.length, 0), aus = new Uint8Array(8 + 44 + 24 + 36 + gr.length + 16 + menge), v = new DataView(aus.buffer); let o = 0;
    const wort = t => { for (const z of t) aus[o++] = z.charCodeAt(0); }, u32 = x => { v.setUint32(o, x); o += 4; }, i64 = x => { v.setBigInt64(o, BigInt(x)); o += 8; }, block = (t, l) => { wort(t); i64(l); };
    wort('caff'); u32(0x10000); block('desc', 32); v.setFloat64(o, 48000); o += 8; wort('opus'); u32(0); u32(0); u32(bilder); u32(kopf[9]); u32(0); block('chan', 12); u32(kopf[9] === 2 ? 0x650002 : 0x640001); u32(0); u32(0);
    const alle = P.length * bilder, gut = Math.min(Math.max(1, ende - vor), alle - vor); block('pakt', 24 + gr.length); i64(P.length); i64(gut); u32(vor); u32(alle - vor - gut); aus.set(gr, o); o += gr.length; block('data', 4 + menge); u32(0); for (const x of P) { aus.set(x, o); o += x.length; } return aus.buffer;
  }
  return { sag, stop, spricht, kann, lade, alsCaf, da: () => !!bank, WER };
})();
