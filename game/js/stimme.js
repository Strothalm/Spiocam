'use strict';
/* Gesprochene Stimmen fuer die Frauen der Geschichte. Es spricht die Stimme, die auf dem Rechner installiert ist (Windows bringt deutsche mit).
   Normale Dorfbewohner und alle anderen behalten ihr leises Murmeln. h Tonhoehe, t Tempo, l Lautstaerke, v bevorzugte Stimme (0, 1, 2 ...). */
const Stimme = (() => {
  const WER = { 'Ura': { h: .72, t: .84, v: 0 }, 'Orla': { h: 1.12, t: 1, v: 1 }, 'Kora': { h: .96, t: .95, v: 0 }, 'Ada': { h: 1.05, t: 1.12, v: 0 }, 'Dr. Yuna Sato': { h: 1.18, t: 1.03, v: 1 }, 'Runa': { h: .88, t: .98, v: 1 }, 'Sahira': { h: .84, t: .92, v: 0 }, 'Sato-KI': { h: 1.3, t: .96, v: 1 }, 'Hochfürstin Morvath': { h: .55, t: .82, v: 0 } };
  const S = window.speechSynthesis, FRAU = /hedda|katja|seraphina|amala|elke|gisela|klarissa|louisa|maja|tanja|ingrid|leni|jana|petra|anna|helena|vicki|marlene|zira|hazel|susan|jenny|aria|eva|linda|heera|catherine|libby|sonia|samantha|victoria|karen|moira|tessa|fiona|serena|natasha|clara|emma|ava|michelle|female|weiblich|frau|google deutsch|google us english/i, MANN = /stefan|conrad|killian|kasper|christoph|bernd|ralf|florian|markus|hans|yannick|viktor|david|mark|george|james|guy|ryan|eric|christopher|roger|steffan|brian|andrew|daniel|fred|alex|male|männlich/i;
  let list = [], halt = [], an = false, seit = 0, nr = 0, bad = 0;
  const load = () => { try { list = S ? S.getVoices() : []; } catch (e) { list = []; } }; load(); if (S && S.addEventListener) S.addEventListener('voiceschanged', load);
  const passt = v => v.lang.slice(0, 2).toLowerCase() === (Opt.get('lang') === 'de' ? 'de' : 'en');
  const frau = v => FRAU.test(v.name) && !/(^|\W)male/i.test(v.name) || !MANN.test(v.name) && !FRAU.test(v.name) ? FRAU.test(v.name) ? 2 : 1 : 0;
  // Nur Stimmen, die auf dem Rechner selbst laufen; Internet-Stimmen nur, wenn man sie in den Einstellungen auswaehlt.
  const stimmen = () => { if (!list.length) load(); return list.filter(passt).sort((a, b) => frau(b) - frau(a) || (b.localService ? 1 : 0) - (a.localService ? 1 : 0)); };
  function waehle(w) { const L = stimmen(), k = Opt.get('vname'), q = k && L.find(v => v.name === k); if (q) return q; const o = L.filter(v => v.localService !== false), b = o.length ? frau(o[0]) : 0, g = o.filter(v => frau(v) === b); return g.length ? g[w.v % g.length] : null; }
  const kann = n => !!(S && WER[n] && Opt.get('voice') && Opt.get('spr') > 0 && Opt.get('vol') > 0 && !Opt.get('mute') && bad < 3 && waehle(WER[n]));
  const sauber = s => s.replace(/<[^>]*>/g, '').replace(/[„“”"»«]/g, '').replace(/\s*…\s*/g, '... ').replace(/&amp;/g, 'und').replace(/\{.\}/g, '').trim();
  function stop() { nr++; halt = []; if (an) { an = false; Sound.duck(false); } if (S && (S.speaking || S.pending)) try { S.cancel(); } catch (e) { /* egal */ } }
  // Spricht den fertigen Text (schon uebersetzt). Gibt true zurueck, wenn wirklich eine Stimme spricht.
  function sag(n, text) {
    stop(); if (!kann(n) || document.hidden) return false; const w = WER[n], v = waehle(w), L = sauber(text).match(/[^.!?]+[.!?]*\s*/g) || []; const T = []; for (const s of L) { if (T.length && (T[T.length - 1] + s).length < 150) T[T.length - 1] += s; else if (/[\p{L}\d]/u.test(s)) T.push(s); } if (!T.length) return false; const me = nr;
    const ton = Math.max(.1, Math.min(2, w.h * (frau(v) ? 1 : 1.5)));   // gibt es nur eine Maennerstimme, spricht sie hoeher
    T.forEach((s, i) => { const u = new SpeechSynthesisUtterance(s.trim()); u.voice = v; u.lang = v.lang; u.pitch = ton; u.rate = w.t; u.volume = Math.min(1, Opt.get('spr') / 100 * Math.min(1, Opt.get('vol') / 70)); const ende = () => { if (me !== nr) return; if (i === T.length - 1) { an = false; Sound.duck(false); } }; u.onstart = () => { if (me === nr) bad = 0; }; u.onend = ende; u.onerror = e => { if (me === nr && e.error !== 'interrupted' && e.error !== 'canceled') { bad++; an = false; Sound.duck(false); } }; halt.push(u); });
    an = true; seit = performance.now(); Sound.duck(true); try { for (const u of halt) S.speak(u); } catch (e) { bad++; stop(); return false; } return true;
  }
  // Manche Rechner melden das Ende nicht: nach langer Zeit gilt es als vorbei
  const spricht = () => { if (an && performance.now() - seit > 45000) stop(); return an; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }); addEventListener('pagehide', stop); Opt.on(k => { if (/^(voice|spr|vname|mute|lang)$/.test(k)) { bad = 0; stop(); } });
  return { sag, stop, spricht, kann, stimmen, WER };
})();
