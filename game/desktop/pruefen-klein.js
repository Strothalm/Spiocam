// Laeuft im Spiel, wenn DEMIURGE_PRUEFEN auf diese Datei zeigt. Beim ersten Start beginnt es ein Spiel, beim zweiten prueft es den Spielstand.
(async () => {
  const zz = m => new Promise(r => setTimeout(r, m)), voll = Slots.all().filter(Boolean); window.onerror = m => { _notiz('FEHLER ' + m); };
  _notiz(JSON.stringify({ ort: location.href, staende: voll.length, spielzeit: voll[0] && Math.round(voll[0].time), breite: innerWidth, hoehe: innerHeight, erweiterungen: Addons.all().map(a => a.name + (a.fehler || '')), schrift: document.fonts.size }));
  if (!voll.length) { [...document.querySelectorAll('button')].find(b => /Neues Spiel|New game/.test(b.textContent)).click(); await zz(400); UI.kit.A['m-go'](); await zz(6000); G.res.holz = 4321; }
  else { UI.kit.A['m-cont'](); await zz(1500); _notiz('Holz nach dem Laden ' + Math.floor(G.res.holz)); }
  let n = 0; const t = performance.now(); await new Promise(r => { const f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); _notiz('Bilder je Sekunde ' + Math.round(n / 3));
  if (voll.length) { const h = innerHeight; await _voll(); await zz(900); const v = innerHeight; await _voll(); await zz(900); _notiz(`Vollbild ${h} > ${v} > ${innerHeight}`); await _voll(); await zz(900); }
  _notiz('fertig');
})().catch(e => _notiz('FEHLER ' + e.stack));
