// Laeuft im Spiel, wenn DEMIURGE_PRUEFEN auf diese Datei zeigt. Beim ersten Start beginnt es ein Spiel, beim zweiten prueft es den Spielstand.
(async () => {
  const zz = m => new Promise(r => setTimeout(r, m)); window.onerror = m => { _notiz('FEHLER ' + m); };
  // Beim ersten Start geht es danach auf den eigenen Server und wieder zurueck
  if (window.MEHRSPIELER) { for (let i = 0; i < 80 && Netz.stand() !== 'bereit'; i++) await zz(100); const alt = !Netz.frei(); UI.kit.A['n-figur'](); await zz(300); UI.kit.A['m-go'](); await zz(400); if (Netz.frei()) UI.kit.A['l-los'](); for (let i = 0; i < 80 && !Netz.laeuft(); i++) await zz(100); await zz(2500); _notiz(`Mehrspieler ${Netz.laeuft() ? 'laeuft' : 'FEHLER ' + Netz.stand()} ${location.origin} Spieler ${Netz.leute.size} Leiter ${Netz.leiter()} Stimmen ${Stimme.da() ? 'da' : 'FEHLER'}${Netz.code() ? ` mit Code (${Netz.code().length} Zeichen), Welt ${alt ? 'wiedergefunden' : 'neu'}` : ''}`); return window.demiurge.heim(); }
  // Danach mit Code: falscher Code, Spiel erstellen, verlassen und ueber den gemerkten Code zurueck
  const probe = localStorage.getItem('probe'), A = UI.kit.A;
  const bis = async (f, n = 120) => { for (let i = 0; i < n; i++) { const x = f(); if (x) return x; await zz(100); } return null; }, zeile = t => [...document.querySelectorAll('.mpz')].find(e => e.textContent.includes(t));
  const waehle = async t => { A['m-page']('server'); const e = await bis(() => { const z = zeile(t); return z && z.querySelector('.licht.an') && z; }); if (!e) { _notiz('FEHLER nicht erreichbar: ' + t); return false; } _notiz('Serverliste: ' + e.innerText.replace(/\s+/g, ' ')); e.querySelector('[data-a="s-los"]').click(); return true; };
  const trage = (a, n, p) => { A['m-page']('server'); A['s-neu'](); for (const [i, v] of [['#sa', a], ['#sn', n], ['#sp', p]]) document.querySelector(i).value = v; A['s-ok'](); };
  if (probe === '1') { localStorage.setItem('probe', '2'); _notiz('wieder daheim'); if (!await waehle(/^de/.test(Opt.get('lang')) ? 'Globaler Server' : 'Global server')) return; document.querySelector('#rcode').value = 'ZZZZZZ'; A['r-bei'](); _notiz('Falscher Code ' + (await bis(() => /gibt es auf diesem|doesn.t exist/.test(document.querySelector('#start').textContent)) ? 'gemeldet' : 'FEHLER nicht gemeldet')); document.querySelector('#rname').value = 'Unser Spiel'; document.querySelector('#rpw').value = 'geheim ü'; return A['r-neu'](); }
  if (probe === '2') { localStorage.setItem('probe', '3'); const c = Opt.get('runden'); if (c.length !== 1 || c[0].n !== 'Unser Spiel' || c[0].lp !== 'geheim ü') return _notiz('FEHLER kein Code gemerkt'); if (!await waehle(/^de/.test(Opt.get('lang')) ? 'Globaler Server' : 'Global server')) return; return A['r-alt'](c[0].c); }
  if (probe === '3') { localStorage.setItem('probe', '4'); return _notiz('fertig'); }
  const voll = Slots.all().filter(Boolean);
  _notiz(JSON.stringify({ ort: location.href, staende: voll.length, spielzeit: voll[0] && Math.round(voll[0].time), breite: innerWidth, hoehe: innerHeight, erweiterungen: Addons.all().map(a => a.name + (a.fehler || '')), schrift: document.fonts.size, stimmen: Stimme.da() }));
  if (!voll.length) { [...document.querySelectorAll('button')].find(b => /Neues Spiel|New game/.test(b.textContent)).click(); await zz(400); UI.kit.A['m-go'](); await zz(6000); G.res.holz = 4321; }
  else { UI.kit.A['m-cont'](); await zz(1500); _notiz('Holz nach dem Laden ' + Math.floor(G.res.holz)); }
  let n = 0; const t = performance.now(); await new Promise(r => { const f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); _notiz('Bilder je Sekunde ' + Math.round(n / 3));
  if (voll.length) { const h = innerHeight; await _voll(); await zz(900); const v = innerHeight; await _voll(); await zz(900); _notiz(`Vollbild ${h} > ${v} > ${innerHeight}`); await _voll(); await zz(900); }
  if (!voll.length) {
    save(); Menu.title(); trage('127.0.0.1:9', 'Gibt es nicht', ''); _notiz('Falsche Adresse ' + (await bis(() => { const z = zeile('Gibt es nicht'); return z && z.querySelector('.licht.aus'); }) ? 'gemeldet' : 'FEHLER nicht gemeldet'));
    const w = JSON.parse(await window.demiurge.netz()); if (!w.port) return _notiz('FEHLER ' + JSON.stringify(w)); _notiz(`Server Port ${w.port} Adressen ${w.adr.length} fremder Aufruf ${await _netz('x')}`); localStorage.setItem('probe', '1'); trage('localhost:' + w.port, 'Dieser Rechner', w.pass); await waehle('Dieser Rechner'); return;
  }
  _notiz('fertig');
})().catch(e => _notiz('FEHLER ' + e.stack));
