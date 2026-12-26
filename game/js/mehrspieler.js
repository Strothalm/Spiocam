'use strict';
/* Mehrspieler im Startbildschirm: Serverliste (der globale Server und eigene), danach Spiele auf dem gewaehlten Server.
   Laeuft nur im Programm (window.demiurge.server). Eigene Server und Namen stehen nur auf diesem Rechner. */
/* Was der Gastgeber einer laufenden Runde darf: oeffentlich oder privat stellen, jemanden hinauswerfen. Fuer die Lobby und das Fenster Mitspieler */
const Gastgeber = (() => {
  const { esc, btn, A } = UI.kit; let frage = 0;
  const ich = () => Netz.an && !!Netz.code() && Netz.gast(), name = () => (Netz.runde() || {}).name || '';
  Object.assign(A, {
    'g-art': v => { if (v === 'o') return Netz.art('o', name()); Menu.ask('Passwort für dieses Spiel', '', 40, p => { Netz.art('p', name(), p); UI.toast('Das Spiel ist jetzt privat.'); }); return true; },
    'g-name': () => { const r = Netz.runde(); Menu.ask('Wie soll das Spiel heißen?', name(), 30, n => Netz.art(r.art, n)); return true; },
    'g-raus': v => { if (frage !== +v) { frage = +v; setTimeout(() => { if (frage === +v) { frage = 0; zeig(); } }, 5000); } else { frage = 0; Netz.raus(+v); } zeig(); },
    'g-rein': v => { const i = +v, l = Netz.runde().raus || []; if (l[i] != null) Netz.rein(i, l[i]); },
  });
  const zeig = () => { if (started) UI.redraw(); else Menu.neu(); };
  const raus = q => ich() && q.id !== Netz.id() ? btn('g-raus', q.id, frage === q.id ? 'Wirklich?' : 'Rauswerfen', { c: frage === q.id ? 'red' : '' }) : '';
  function karte() {
    const r = Netz.runde(); if (!Netz.an || !Netz.code() || !r) return ''; const T = { o: 'Öffentlich: Das Spiel steht in der Liste, jeder kann mitspielen und mitbauen.', p: 'Privat: Das Spiel steht in der Liste, hinein kommt man nur mit dem Passwort.', '': 'Das Spiel steht in keiner Liste. Hinein kommt, wer den Code hat.' };
    return `<div class="sec"><h3>Wer darf mitspielen?</h3>${ich() ? `<div class="pick">${btn('g-art', 'o', 'Öffentlich', { c: r.art === 'o' ? 'on' : '', on: r.art === 'o' })}${btn('g-art', 'p', 'Privat', { c: r.art === 'p' ? 'on' : '', on: r.art === 'p' })}</div>` : ''}<p class="dim">${T[r.art] || T['']}</p>${ich() && r.art ? `<div class="row wrap"><p class="grow">Name in der Liste: <b translate="no">${esc(r.name || '–')}</b></p>${btn('g-name', '', 'Umbenennen')}${r.art === 'p' ? btn('g-art', 'p', 'Neues Passwort') : ''}</div>` : ''}${ich() && (r.raus || []).length ? `<p>Rausgeworfen:</p><div class="row wrap">${r.raus.map((n, i) => btn('g-rein', i, `<span translate="no">${esc(n)}</span> <span>wieder zulassen</span>`)).join('')}</div>` : ''}</div>`;
  }
  return { karte, raus };
})();

const Mehrspieler = ({ $, esc, btn, A, seite, draw, go, ask, wann }) => {
  const D = () => window.demiurge || {}, GLOBAL = 'global', st = new Map(), CODE = c => /^[A-Z0-9]{6}$/.test(c) ? c.slice(0, 3) + '-' + c.slice(3) : c;
  let wahl = GLOBAL, f = {}, note = '', wart = '', weg = '', uhr = 0, wirt = null, neuName = '', neuArt = 'p', neuPass = '', offen = null;
  // Wer schon mal einen eigenen Server eingetragen hatte, findet ihn in der Liste wieder
  { const a = Opt.get('server'); if (a) { Opt.set('srv', [...Opt.get('srv'), { id: 's' + Date.now(), n: a.replace(/^https?:\/\//, ''), a, u: '', p: '', r: [] }]); Opt.set('server', ''); } }
  const eigene = () => Opt.get('srv'), alle = () => [...(D().global ? [{ id: GLOBAL, n: 'Globaler Server' }] : []), ...eigene()], finde = i => alle().find(s => s.id === i);
  const aendere = (i, d) => Opt.set('srv', eigene().map(s => s.id === i ? { ...s, ...d } : s));
  const spiele = i => ((i === GLOBAL ? Opt.get('runden') : (finde(i) || {}).r) || []).map(x => typeof x === 'string' ? { c: x, n: '', z: 0 } : x);
  const lege = (i, l) => { l = l.slice(0, 30); if (i === GLOBAL) Opt.set('runden', l); else aendere(i, { r: l }); };
  function merke(i, c, n, lp) { const l = spiele(i), a = l.find(x => x.c === c) || { c, n: '' }; lege(i, [{ ...a, n: n || a.n, lp: lp || a.lp, z: Date.now() }, ...l.filter(x => x.c !== c)]); }

  /* Adresse, wie Leute sie eintippen, in die Adressen uebersetzen, die zu pruefen sind */
  function adressen(t) {
    t = t.trim(); const mit = /^https?:\/\//i.test(t); if (!t || !mit && /^[a-z]+:\/\//i.test(t)) return null;
    try { const u = new URL(mit ? t : 'http://' + t); if (!/^([a-z0-9._-]+|\[[0-9a-f:.]+\])$/i.test(u.hostname) || u.username) return null; if (mit) return [u.origin]; const h = u.hostname; if (/:\d+\/?$/.test(t)) { const p = t.match(/:(\d+)\/?$/)[1]; return [`http://${h}:${p}`, `https://${h}:${p}`]; } return /^[\d.]+$|^\[|^localhost$/.test(h) ? [`http://${h}:7777`] : [`https://${h}`, `http://${h}:7777`]; } catch (e) { return null; }
  }
  const pruefe = s => D().server(s.id, s.id === GLOBAL ? [] : s.u ? [s.u] : adressen(s.a) || [], s.p || '', seite() === 'runde');
  function runde_() { for (const s of seite() === 'runde' ? [finde(wahl)].filter(Boolean) : alle()) { const x = st.get(s.id); if (!x || x.fehler !== 'sfalsch') pruefe(s); } }   // mit falschem Passwort nicht weiter anklopfen
  function takt() { clearInterval(uhr); uhr = setInterval(() => { if (started || !/^(server|runde)$/.test(seite())) return clearInterval(uhr); if (!document.hidden) runde_(); }, 8000); runde_(); }
  function server(i, x) { const s = finde(i); if (!s) return; if (!x.da && s.u && i !== GLOBAL) aendere(i, { u: '' }); else if (x.da && i !== GLOBAL && s.u !== x.url) aendere(i, { u: x.url }); if (seite() === 'runde' && x.da && !x.fehler) { x.gefragt = 1; if (!x.liste) x.liste = (st.get(i) || {}).liste; } st.set(i, x); if (!started && (seite() === 'server' || seite() === 'runde' && i === wahl)) draw(); }

  const kopf = (t, zurueck, rechts = '') => `<header class="mpk">${btn(zurueck === 'haupt' ? 'm-back' : 'm-page', zurueck, 'Zurück')}<h2>${t}</h2><div>${rechts}</div></header>`;
  const lage = x => !x ? ['', 'Ich schaue nach …'] : !x.da ? ['aus', 'Nicht erreichbar'] : x.fehler === 'spasswort' ? ['halb', 'Braucht ein Passwort'] : x.fehler === 'sfalsch' ? ['halb', 'Das Passwort stimmt nicht'] : x.fehler === 'warten' ? ['halb', 'Zu viele falsche Versuche. Warte bitte zehn Minuten.'] : ['an', x.alt ? 'Erreichbar' : [x.ms + ' ms', tr(x.lobbys === 1 ? '1 Lobby' : '{N} Lobbys').replace('{N}', x.lobbys), tr('{N} online').replace('{N}', x.online)].join(' · ')];
  const PAGES = {
    server() {
      return kopf('Server wählen', 'haupt', btn('s-neu', '', 'Server hinzufügen')) + `<div class="body mp">${alle().map(s => { const x = st.get(s.id), [k, t] = lage(x), g = s.id === GLOBAL; return `<div class="mpz"><i class="licht ${k}"></i><div class="grow"><b${g ? '' : ' translate="no"'}>${g ? s.n : esc(s.n)}</b><p>${g ? tr('Für alle') : `<span translate="no">${esc(s.a)}</span>`} · <span translate="no">${esc(tr(t))}</span></p></div>${g ? '' : btn('s-edit', s.id, 'Bearbeiten')}${btn('s-los', s.id, 'Verbinden', { c: 'go', dis: !x || !x.da })}</div>`; }).join('')}
        <p class="mpt">Eigene Server stehen nur bei dir in der Liste. Haben sie ein Passwort, kommt nur hinein, wem du es gibst.</p><div class="mpu">${btn('m-page', 'wirt', 'Diesen Rechner zum Server machen')}</div></div>`;
    },
    sneu() {
      const alt = f.id; return kopf(alt ? 'Server bearbeiten' : 'Server hinzufügen', 'server') + `<div class="body mp schmal"><div class="mpk1"><label>Adresse<small>Zum Beispiel spiel.meinserver.de oder 203.0.113.5:7777</small><input id="sa" maxlength="200" autocomplete="off" spellcheck="false" value="${esc(f.a || '')}"></label><label>Name<small>Nur für deine Liste</small><input id="sn" maxlength="30" autocomplete="off" value="${esc(f.n || '')}" placeholder="Unser Server"></label><label>Server-Passwort<small>Leer lassen, wenn der Server keins hat</small><input id="sp" type="password" maxlength="80" autocomplete="off" value="${esc(f.p || '')}"></label>${note ? `<p class="no">${note}</p>` : ''}<div class="mpr">${alt ? btn('s-weg', alt, weg === alt ? 'Wirklich entfernen?' : 'Entfernen', { c: weg === alt ? 'red' : '' }) : ''}<span class="grow"></span>${btn('m-page', 'server', 'Abbrechen')}${btn('s-ok', '', 'Fertig', { c: 'go' })}</div></div></div>`;
    },
    runde() {
      const s = finde(wahl) || { n: 'Mehrspieler' }, l = spiele(wahl), g = wahl === GLOBAL, x = st.get(wahl) || {}, L = x.liste, priv = neuArt === 'p';
      return kopf(g ? s.n : `<span translate="no">${esc(s.n)}</span>`, 'server') + `<div class="body mp"><div class="mp2"><div class="mpk1"><h3>Neues Spiel</h3><div class="pick">${btn('r-art', 'o', 'Öffentlich', { c: priv ? '' : 'on', on: !priv })}${btn('r-art', 'p', 'Privat', { c: priv ? 'on' : '', on: priv })}</div><p>${priv ? 'Mitspielen kann nur, wer das Passwort kennt.' : 'Jeder auf diesem Server kann mitspielen und mitbauen.'}</p><label>Name<small>So steht das Spiel in der Liste</small><input id="rname" maxlength="30" autocomplete="off" value="${esc(neuName)}"></label>${priv ? `<label>Passwort<small>Denk dir ein neues aus, das du sonst nirgends benutzt</small><input id="rpw" maxlength="40" autocomplete="off" spellcheck="false" value="${esc(neuPass)}"></label>` : ''}${btn('r-neu', '', wart === 'neu' ? 'Ich lege das Spiel an …' : 'Spiel erstellen', { c: 'go', dis: !!wart })}</div>
        <div class="mpk1"><h3>Mit Code mitspielen</h3><p>${g ? 'Dein Freund muss auch auf dem globalen Server sein.' : 'Dein Freund muss auf demselben Server sein.'}</p><label>Code von deinem Freund<input id="rcode" class="rcode" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC-123"></label>${btn('r-bei', '', wart === 'bei' ? 'Ich suche das Spiel …' : 'Beitreten', { c: 'go', dis: !!wart })}</div></div>${note ? `<p class="mpn">${note}</p>` : ''}
        <h3 class="mph">Offene Lobbys</h3>${!L ? `<p class="mpt">${x.da === false ? 'Der Server antwortet gerade nicht. Ich versuche es weiter.' : x.gefragt ? 'Dieser Server zeigt keine Lobbys.' : 'Ich schaue nach …'}</p>` : L.length ? L.map(q => { const voll = q.z >= q.m; return `<div class="mpz"><i class="licht ${q.p ? 'halb' : 'an'}"></i><div class="grow"><b translate="no">${esc(q.n || (q.g ? tr('Spiel von {N}').replace('{N}', q.g) : CODE(q.c)))}</b><p><span>${q.p ? 'Privat' : 'Öffentlich'}</span> · <span translate="no">${esc(tr('{A} von {B} Spielern').replace('{A}', q.z).replace('{B}', q.m))}${q.g ? ' · ' + esc(tr('Gastgeber: {N}').replace('{N}', q.g)) : ''}</span></p></div>${btn('r-lob', q.c, voll ? 'Voll' : 'Beitreten', { c: 'go', dis: !!wart || voll })}</div>`; }).join('') : '<p class="mpt">Gerade ist keine Lobby offen. Erstelle doch eine!</p>'}
        <h3 class="mph">Zuletzt gespielt</h3>${l.length ? l.map(x => `<div class="mpz"><div class="grow"><b translate="no">${esc(x.n || CODE(x.c))}</b><p>${x.n ? `<span translate="no">${esc(CODE(x.c))}</span>` : 'Noch ohne Namen'}${x.z ? ` · <span translate="no">${esc(tr(wann(x.z)))}</span>` : ''}${x.lp ? ` · <span>Passwort:</span> <span translate="no">${esc(x.lp)}</span>` : ''}</p></div>${btn('r-name', x.c, x.n ? 'Umbenennen' : 'Name geben')}${btn('r-weg', x.c, weg === x.c ? 'Wirklich? Merk dir den Code!' : 'Entfernen', { c: weg === x.c ? 'red' : '' })}${btn('r-alt', x.c, 'Spielen', { c: 'go', dis: !!wart })}</div>`).join('') : '<p class="mpt">Hier stehen bald deine gemeinsamen Spiele.</p>'}</div>`;
    },
    wirt() {
      const w = wirt; return kopf('Dieser Rechner als Server', 'server') + `<div class="body mp schmal"><div class="mpk1">${w && w.pass ? `<p>Dein Server läuft, solange dieses Programm offen ist.</p><p>Adresse für Freunde im selben Netz:</p>${(w.adr.length ? w.adr : ['http://localhost:' + w.port]).map(a => `<p><b translate="no" class="adr">${esc(a)}</b></p>`).join('')}<p>Passwort: <b translate="no" class="adr">${esc(w.pass)}</b></p><p>Deine Freunde tragen beides unter „Server hinzufügen“ ein.</p><p class="leise">Fragt Windows nach der Firewall, erlaube private Netzwerke. Sonst finden dich die anderen nicht.</p>${btn('m-wirt', '', 'Selbst mitspielen', { c: 'go' })}` : `<p>Dieses Programm wird selbst zum Server. Freunde im gleichen WLAN spielen direkt mit. Für Mitspieler aus dem Internet gibt es das eigene Programm Demiurge-Server. Es läuft am besten auf einem Rechner, der immer an ist.</p>${w ? `<p class="no">${esc(tr(w.fehler))}</p>` : ''}${btn('m-host', '', 'Server starten', { c: 'go' })}`}</div></div>`;
    },
  };
  const RF = { falsch: 'Diesen Code gibt es auf diesem Server nicht. Schau noch mal genau hin.', warten: 'Zu viele Versuche. Warte bitte zehn Minuten.', voll: 'Der Server nimmt gerade keine neuen Spiele an.', weg: 'Der Server antwortet gerade nicht. Versuch es gleich noch mal.', lpasswort: 'Denk dir zuerst ein Passwort aus.', spasswort: 'Dieser Server braucht ein Passwort. Trag es unter „Bearbeiten“ ein.', sfalsch: 'Das Server-Passwort stimmt nicht mehr. Ändere es unter „Bearbeiten“.' };
  const lies = () => { for (const [k, i] of [['a', '#sa'], ['n', '#sn'], ['p', '#sp']]) { const e = $(i); if (e) f[k] = e.value; } const r = $('#rname'), p = $('#rpw'); if (r) neuName = r.value; if (p) neuPass = p.value; };
  // d: { n: Name fuer die Liste, lp: Passwort des Spiels, alt: schon mal mitgespielt }
  function frag(c, d = {}) {
    lies(); const s = finde(wahl); if (!s || wart) return; const x = st.get(wahl) || {}, n = neuName.trim(), lp = neuPass.trim(); note = '';
    if (!c && neuArt === 'p' && !lp) { note = 'Denk dir zuerst ein Passwort aus.'; draw(); const e = $('#rpw'); if (e) e.focus(); return; }
    wart = c ? 'bei' : 'neu'; offen = c ? { id: wahl, p: s.p || '', c, ...d } : { id: wahl, p: s.p || '', n, lp: neuArt === 'p' ? lp : '', alt: 1 }; draw(); D().runde(c, wahl === GLOBAL ? '' : s.u || x.url || '', offen.p, c ? null : { art: neuArt, name: n, pass: offen.lp });
  }
  // Antwort auf erstellen oder beitreten: { code, url, privat } oder { fehler }
  function runde(r) {
    const o = offen; wart = ''; offen = null; if (!o) return; if (!r || !r.code) { note = RF[r && r.fehler] || RF.weg; if (seite() === 'runde') draw(); return; }
    const los = lp => { merke(o.id, r.code, o.n, lp); const h = [r.code, o.p, lp || ''].map(encodeURIComponent); while (!h[h.length - 1]) h.pop(); location.href = r.url + '#' + h.join('&'); };
    if (!r.privat || o.lp || o.alt) return los(o.lp); if (seite() !== 'runde') return; draw(); ask('Dieses Spiel ist privat. Passwort des Spiels', '', 40, los);
  }
  function bearbeite(i, n = '') { const s = finde(i); f = { id: s.id, a: s.a, n: s.n, p: s.p }; go('sneu'); note = n; draw(); }
  Object.assign(A, {
    's-neu': () => { f = {}; go('sneu'); const e = $('#sa'); if (e) e.focus(); }, 's-edit': v => bearbeite(v),
    's-ok': () => { lies(); const a = (f.a || '').trim().replace(/\/+$/, ''); if (!adressen(a)) { note = 'Diese Adresse verstehe ich nicht.'; return draw(); } const d = { n: (f.n || '').trim() || a.replace(/^https?:\/\//i, ''), a, p: (f.p || '').trim(), u: '' }; let i = f.id; if (i) aendere(i, d); else { if (eigene().length >= 30) { note = 'Deine Liste ist voll. Entferne zuerst einen Server.'; return draw(); } i = 's' + Date.now(); Opt.set('srv', [...eigene(), { id: i, ...d, r: [] }]); } st.delete(i); go('server'); },
    's-weg': v => { lies(); if (weg !== v) { weg = v; return draw(); } Opt.set('srv', eigene().filter(s => s.id !== v)); st.delete(v); go('server'); },
    's-los': v => { const s = finde(v), x = st.get(v); if (!s || !x || !x.da) return; if (/^s(passwort|falsch)$/.test(x.fehler)) return bearbeite(v, x.fehler === 'sfalsch' ? 'Das Passwort stimmt nicht.' : 'Dieser Server braucht ein Passwort.'); if (x.fehler) return; if (x.alt || x.art === 'welt') { location.href = x.url + '/' + (s.p && !x.alt ? '#' + encodeURIComponent(s.p) : ''); return; } wahl = v; go('runde'); },
    'r-art': v => { lies(); neuArt = v; note = ''; draw(); }, 'r-neu': () => frag(''), 'r-alt': v => frag(v, { alt: 1, lp: (spiele(wahl).find(x => x.c === v) || {}).lp }), 'r-lob': v => { const a = spiele(wahl).find(x => x.c === v), q = ((st.get(wahl) || {}).liste || []).find(q => q.c === v) || {}; frag(v, { n: a && a.n ? '' : q.n, lp: a && a.lp, alt: a ? 1 : 0 }); }, 'r-bei': () => { const c = $('#rcode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) frag(c); else { note = 'Tipp zuerst den Code ein.'; draw(); } },
    'r-name': v => { const i = wahl, x = spiele(i).find(x => x.c === v); if (x) ask('Wie soll das Spiel heißen?', x.n, 30, n => { lege(i, spiele(i).map(x => x.c === v ? { ...x, n } : x)); draw(); }); },
    'r-weg': v => { lies(); if (weg !== v) weg = v; else { weg = ''; lege(wahl, spiele(wahl).filter(x => x.c !== v)); } draw(); },
    'm-host': async () => { let w; try { w = JSON.parse(await D().netz()); } catch (e) { w = { fehler: 'Der Server ließ sich nicht starten.' }; } wirt = w; if (seite() === 'wirt') draw(); }, 'm-wirt': () => { location.href = `http://localhost:${wirt.port}/#${encodeURIComponent(wirt.pass)}`; },
  });
  const betrete = p => { note = ''; weg = ''; if (p === 'server') { wart = ''; offen = null; } if (p === 'runde') { neuName = neuPass = ''; neuArt = 'p'; } if (p === 'server') takt(); else if (p === 'runde') setTimeout(takt); };
  return { PAGES, server, runde, betrete, merkeFeld: lies, test: { adressen, spiele, st } };
};
