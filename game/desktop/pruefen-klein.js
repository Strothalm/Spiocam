// Laeuft im Spiel, wenn DEMIURGE_PRUEFEN auf diese Datei zeigt. Beim ersten Start beginnt es ein Spiel, beim zweiten prueft es den Spielstand.
(async () => {
  const zz = m => new Promise(r => setTimeout(r, m)); window.onerror = m => { _notiz('FEHLER ' + m); };
  // Beim ersten Start geht es danach auf den eigenen Server und wieder zurueck
  if (window.MEHRSPIELER) { for (let i = 0; i < 80 && Netz.stand() !== 'bereit'; i++) await zz(100); UI.kit.A['n-figur'](); await zz(300); UI.kit.A['m-go'](); for (let i = 0; i < 80 && !Netz.laeuft(); i++) await zz(100); await zz(2500); _notiz(`Mehrspieler ${Netz.laeuft() ? 'laeuft' : 'FEHLER ' + Netz.stand()} ${location.origin} Spieler ${Netz.leute.size} Leiter ${Netz.leiter()}`); return window.demiurge.heim(); }
  if (localStorage.getItem('probe') === '1') { localStorage.setItem('probe', '2'); _notiz('wieder daheim'); return _notiz('fertig'); }
  const voll = Slots.all().filter(Boolean);
  _notiz(JSON.stringify({ ort: location.href, staende: voll.length, spielzeit: voll[0] && Math.round(voll[0].time), breite: innerWidth, hoehe: innerHeight, erweiterungen: Addons.all().map(a => a.name + (a.fehler || '')), schrift: document.fonts.size }));
  if (!voll.length) { [...document.querySelectorAll('button')].find(b => /Neues Spiel|New game/.test(b.textContent)).click(); await zz(400); UI.kit.A['m-go'](); await zz(6000); G.res.holz = 4321; }
  else { UI.kit.A['m-cont'](); await zz(1500); _notiz('Holz nach dem Laden ' + Math.floor(G.res.holz)); }
  let n = 0; const t = performance.now(); await new Promise(r => { const f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); _notiz('Bilder je Sekunde ' + Math.round(n / 3));
  if (voll.length) { const h = innerHeight; await _voll(); await zz(900); const v = innerHeight; await _voll(); await zz(900); _notiz(`Vollbild ${h} > ${v} > ${innerHeight}`); await _voll(); await zz(900); }
  if (!voll.length) {
    save(); let weg = 0; const alt = Menu.unerreichbar; Menu.unerreichbar = () => { weg = 1; }; window.demiurge.besuch('http://127.0.0.1:9/'); for (let i = 0; i < 80 && !weg; i++) await zz(100); Menu.unerreichbar = alt; _notiz('Falsche Adresse ' + (weg ? 'gemeldet' : 'FEHLER nicht gemeldet'));
    const w = JSON.parse(await window.demiurge.netz()); if (!w.port) return _notiz('FEHLER ' + JSON.stringify(w)); _notiz(`Server Port ${w.port} Adressen ${w.adr.length} fremder Aufruf ${await _netz('x')}`); localStorage.setItem('probe', '1'); return window.demiurge.besuch(`http://localhost:${w.port}/#${w.pass}`);
  }
  _notiz('fertig');
})().catch(e => _notiz('FEHLER ' + e.stack));
