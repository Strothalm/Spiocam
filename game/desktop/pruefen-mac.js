// Laeuft auf dem Mac vor pruefen-klein.js: beendet das Spiel am Ende ueber das Menue-Beenden und prueft, was nur WebKit betrifft.
{ const n0 = window._notiz; window._notiz = s => { const r = n0(s); if (s === 'fertig') setTimeout(() => n0('beendet sich').then(() => _ende()), 5000); return r; }; }
if (location.protocol === 'demiurge:' && !localStorage.getItem('macprobe')) (async () => {
  localStorage.setItem('macprobe', '1'); for (let i = 0; i < 60 && !Stimme.da(); i++) await new Promise(r => setTimeout(r, 100));
  const b = await (await fetch('stimmen/de.bin')).arrayBuffer(), k = new DataView(b).getUint32(0, true), [a, l] = Object.values(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k))))[0], q = b.slice(4 + k + a, 4 + k + a + l), AC = new AudioContext();
  const lies = async (n, d) => { try { const x = await AC.decodeAudioData(d); let m = 0; for (const y of x.getChannelData(0)) m = Math.max(m, Math.abs(y)); return `${n} ${x.duration.toFixed(2)} s Spitze ${m.toFixed(2)}`; } catch (e) { return `${n} geht nicht`; } };
  const o = await lies('Ogg', q.slice(0)), c = await lies('CAF', Stimme.alsCaf(q)); _notiz(`Stimmen: ${o}, ${c}, Ton ${AC.state}`); if (/geht nicht/.test(c)) _notiz('FEHLER CAF');
  await navigator.clipboard.writeText('Code ABC123 ä'); _notiz('Zwischenablage gefuellt, Sprache ' + navigator.language + ' ' + navigator.userAgent.replace(/^.*?\(/, '('));
})().catch(e => _notiz('FEHLER ' + e));
