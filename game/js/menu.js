'use strict';
/* Startbildschirm, Spielstaende, Figuren-Editor, Einstellungen. Danach startet das Programm (boot). */
const Menu = (() => {
  const { root, $, esc, btn, VIEWS, A, enc } = UI.kit; let page = 'haupt', slot = 1, look = null, form = { n: '', t: '' }, del = 0, dir = 0, note = '', walkT = 0, askF = null, titleOn = false;
  const start = () => $('#start'), sw = (k, v, t) => btn('o-set', k + ':' + v, t, { c: Opt.get(k) === v ? 'on' : '', on: Opt.get(k) === v });
  const DEFLOOK = '1-0-2-0-3-0-0-0-0-0-0-0';
  /* ---------- Editor ---------- */
  // Freischaltung: Figurenteile kommen mit der Geschichte dazu (Figures.LOCK)
  const lockOf = (i, n) => Figures.LOCK[i] && Figures.LOCK[i][n];
  function open_(i, n) {
    const k = lockOf(i, n); if (k == null || DEV) return true; if (!started || !G) return false; if (typeof k === 'number') return G.age >= k;
    const [a, b] = k.split(':'), T = G.gt || {}; return a === 'tor' ? T.ring >= 2 : a === 'bunker' ? G.b.some(x => x.t === 'bunker') : a === 'welt' ? Object.values(T.w || {}).some(w => w.free) : a === 'frei' ? !!(T.w && T.w[b] && T.w[b].free) : a === 'bund' ? ((T.rel || {})[b] || 0) >= RELV[3] : false;
  }
  function hint(k) {   // noch nichts von den Toren verraten, solange sie nicht gefunden sind
    if (typeof k === 'number') return started && k <= G.age + 2 ? tr('ab ') + tr(ERAS[k].n) : 'kommt viel später'; if (!started || !G.gt || G.gt.ring < 2) return 'kommt später in der Geschichte';
    const [a, b] = k.split(':'); return a === 'bund' ? tr('Bündnis mit ') + tr(RACES[b].n) : a === 'frei' ? tr('befreie ') + tr(WELT[b].n) : a === 'bunker' ? 'baue den Torbunker' : 'befreie eine fremde Welt';
  }
  const counts = () => { let a = 0, n = 0; for (const i in Figures.LOCK) for (const k in Figures.LOCK[i]) { n++; if (open_(+i, +k)) a++; } return [a, n]; };
  function editor(l, era) {
    const v = Figures.parse(l), [a, n] = counts(); return `<div class="edit"><div class="prev"><img src="${Sprites.portraitUrl(era, l, 0)}" alt=""><canvas id="walk" width="52" height="40"></canvas><div class="row">${btn('e-turn', '', 'Drehen')}${btn('e-rnd', '', 'Zufall', { c: 'go' })}</div></div><div><p class="dim">${a < n ? (started ? `${a} von ${n} besonderen Teilen freigeschaltet` : 'Mit der Geschichte kommen viele weitere Teile dazu.') : 'Alle besonderen Teile sind freigeschaltet.'}</p><div class="parts">${Figures.PARTS.map(([nm, o], i) => { const nx = o.findIndex((_, k) => !open_(i, k)); return `<div class="part"><span>${nm}</span>${btn('e-part', i + ':-1', '‹', { c: 'sm' })}<b>${o[v[i]]}</b>${btn('e-part', i + ':1', '›', { c: 'sm' })}${nx > 0 && started ? `<small>${esc(tr(o[nx]))} (${esc(tr(hint(lockOf(i, nx))))})</small>` : ''}</div>`; }).join('')}</div></div></div>`;
  }
  /* Meldung, sobald neue Teile offen sind */
  function news() { if (!started || !G || DEV) return; const [a] = counts(); if (G.lk == null) { G.lk = a; return; } if (a > G.lk) { UI.toast(a - G.lk === 1 ? 'Neues Teil für deine Figur: Menü, Aussehen' : `${a - G.lk} neue Teile für deine Figur: Menü, Aussehen`, 'star'); G.lk = a; } }
  const edit = f => { const l = f(Figures.parse(look)); look = l; if (started) { G.hair = look; } };
  function walk(t) { const c = root.querySelector('#walk'); if (!c || !look) return; if (t - walkT < 110) return; walkT = t; const x = c.getContext('2d'), era = started ? Math.max(0, G.age) : 0; x.clearRect(0, 0, 52, 40); x.imageSmoothingEnabled = false; const f = (t / 160 | 0) % 4; x.drawImage(Sprites.person(era, dir, f, look), 0, 2); x.drawImage(Sprites.person(Math.max(era, 6), dir, 0, look), 26, 2); }
  VIEWS.figur = () => { look = Figures.parse(G.hair).join('-'); return ['Aussehen', editor(look, Math.max(0, G.age))]; };

  /* ---------- Einstellungen ---------- */
  function stimmen() {
    const L = Stimme.stimmen(), k = Opt.get('vname'); return `<div class="og"><span>Gesprochene Stimmen</span><div class="pick">${sw('voice', 1, 'An')}${sw('voice', 0, 'Aus')}${L.length && Opt.get('voice') ? btn('o-probe', '', 'Probehören') : ''}</div><p class="dim">${L.length ? 'Ura, Orla und die anderen Frauen der Geschichte sprechen laut. Dorfbewohner nicht.' : 'Auf diesem Gerät ist keine passende Stimme installiert. In Windows: Einstellungen, Zeit und Sprache, Sprache, dort Stimmen hinzufügen.'}</p>${L.length > 1 && Opt.get('voice') ? `<select data-voice aria-label="${esc(tr('Stimme'))}" translate="no"><option value="">${esc(tr('Automatisch'))}</option>${L.map(v => `<option value="${esc(v.name)}"${v.name === k ? ' selected' : ''}>${esc(v.name)}${v.localService === false ? ' (' + esc(tr('Internet')) + ')' : ''}</option>`).join('')}</select>` : ''}</div>`;
  }
  function opts() {
    const sl = (k, n) => `<label class="sl"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${Opt.get(k)}" data-o="${k}"><output>${Opt.get(k)} %</output></label>`, grp = (n, x, d) => `<div class="og"><span>${n}</span><div class="pick">${x}</div>${d ? `<p class="dim">${d}</p>` : ''}</div>`, ad = Addons.all();
    return `<div class="sec"><h3>Sprache</h3><div class="pick">${Lang.list().map(([k, n]) => `<span translate="no">${sw('lang', k, n)}</span>`).join('')}</div></div>
      <div class="sec"><h3>Ton</h3>${sl('vol', 'Gesamt')}${sl('mus', 'Musik')}${sl('sfx', 'Effekte')}${sl('amb', 'Umgebung')}${sl('spr', 'Stimmen')}<div class="pick">${sw('mute', 0, 'Ton an')}${sw('mute', 1, 'Stumm')}</div>${stimmen()}</div>
      <div class="sec"><h3>Grafik</h3>${grp('Qualität', sw('gfx', 'auto', 'Automatisch') + sw('gfx', 'hoch', 'Hoch') + sw('gfx', 'mittel', 'Mittel') + sw('gfx', 'niedrig', 'Niedrig'), 'Automatisch schaltet auf schwachen Rechnern von selbst herunter.')}${grp('Bilder pro Sekunde', sw('fps', 0, 'Ohne Grenze') + sw('fps', 60, '60') + sw('fps', 30, '30'))}${grp('Wetter', sw('weather', 1, 'An') + sw('weather', 0, 'Aus'))}${grp('Größe der Oberfläche', sw('ui', 80, 'Klein') + sw('ui', 100, 'Normal') + sw('ui', 120, 'Groß') + sw('ui', 140, 'Sehr groß'))}${grp('Bildausschnitt', btn('o-zoom', -1, 'Weiter weg') + btn('o-zoom', 1, 'Näher heran') + btn('o-full', '', 'Vollbild'))}</div>
      <div class="sec"><h3>Spiel</h3>${grp('Überfälle', sw('raids', 1, 'An') + sw('raids', 0, 'Aus'), 'Aus heißt: Räuber und Aschegarde greifen deine Städte nie an.')}${grp('Filme', sw('films', 1, 'An') + sw('films', 0, 'Aus'))}${grp('Tipps', sw('tut', 1, 'An') + sw('tut', 0, 'Aus'), 'Kleine Anleitungen, wenn etwas Neues kommt. Unter „?“ findest du sie immer.')}</div>
      <div class="sec"><h3>Erweiterungen</h3>${ad.length ? ad.map(a => `<div class="card"><div class="row wrap"><div class="grow"><b>${esc(tr(a.name))}</b>${a.d ? `<p>${esc(tr(a.d))}</p>` : ''}${a.fehler ? `<p class="no">${esc(tr(a.fehler))}</p>` : ''}</div>${a.start ? btn('o-add', a.id, Addons.wants(a) ? 'An' : 'Aus', { c: Addons.wants(a) ? 'go' : '', on: Addons.wants(a) }) : ''}</div>${a.start && Addons.wants(a) !== Addons.isOn(a.id) && !a.fehler ? `<p class="no">Gilt nach einem Neustart.</p>${btn('o-reload', '', 'Jetzt neu starten')}` : ''}</div>`).join('') : '<p class="dim">Keine Erweiterungen gefunden.</p>'}</div>`;
  }
  VIEWS.opt = () => ['Einstellungen', opts()];

  /* ---------- Startbildschirm ---------- */
  const when = t => { const m = (Date.now() - t) / 60000; return m < 2 ? 'gerade eben' : m < 90 ? `vor ${m | 0} Min.` : m < 2880 ? `vor ${m / 60 | 0} Std.` : `vor ${m / 1440 | 0} Tagen`; };
  const hours = s => { const h = (s || 0) / 3600 | 0, m = (s || 0) / 60 % 60 | 0; return h ? `${h} Std. ${m} Min.` : `${m} Min.`; };
  const PAGES = {
    haupt() { const c = Slots.get(Slots.cur()) || Slots.all().filter(Boolean).sort((a, b) => b.last - a.last)[0], any = Slots.all().some(Boolean); return `<h1 translate="no">${GAME_TITLE}</h1><p>${DEV ? 'Entwickler-Version' : 'Vom Lagerfeuer bis zur Galaxis'}</p><nav>${c ? btn('m-cont', '', `<span>Weiterspielen</span><small translate="no">${esc(c.town)}, ${esc(tr(ERAS[Math.max(0, c.age)].n))}</small>`, { c: 'go' }) : ''}${btn('m-new', '', 'Neues Spiel', { c: c ? '' : 'go' })}${any ? btn('m-page', 'laden', 'Spielstände') : btn('m-page', 'code', 'Spielcode laden')}${btn('m-page', 'opt', 'Einstellungen')}<div class="pick" translate="no">${Lang.list().map(([k, n]) => sw('lang', k, n)).join('')}</div>${window.demiurge && window.demiurge.quit ? btn('m-quit', '', 'Beenden') : ''}</nav>`; },
    laden() { return box('Spielstände', `<div class="slots">${Slots.all().map((s, i) => { const n = i + 1; return s ? `<div class="card"><div class="row"><img class="port" src="${Sprites.portraitUrl(Math.max(0, s.age), s.hair, 0)}" alt=""><div class="grow"><b translate="no">${esc(s.town)}</b><p translate="no">${esc(s.name)}</p><p>${ERAS[Math.max(0, s.age)].n}</p><p class="dim">${s.cit.length} Bürger</p><p class="dim">${hours(s.play)} ${tr('gespielt')}, ${tr(when(s.last))}</p></div></div><div class="row wrap">${btn('m-load', n, 'Spielen', { c: 'go' })}${btn('m-del', n, del === n ? 'Wirklich löschen?' : 'Löschen', { c: del === n ? 'red' : '' })}</div></div>` : `<div class="card empty"><p class="dim">Platz ${n} ist frei</p>${btn('m-new', n, 'Neues Spiel')}</div>`; }).join('')}</div>${btn('m-page', 'code', 'Spielcode laden')}`); },
    code() { return box('Spielcode laden', `<p>Füge hier den Code ein, den du im Menü eines anderen Spielstands erzeugt hast.</p><textarea id="icode" rows="5" aria-label="Spielcode"></textarea>${note ? `<p class="no">${note}</p>` : ''}${btn('m-import', '', 'Laden', { c: 'go' })}`); },
    neu() { return box('Neues Spiel', `<div class="two"><label>Wie heißt du?<input id="nm" maxlength="16" autocomplete="off" value="${esc(form.n)}" placeholder="Dein Name"></label><label>Wie heißt deine Siedlung?<input id="tn" maxlength="18" autocomplete="off" value="${esc(form.t)}" placeholder="Zum Beispiel Funkental"></label></div>${editor(look, 0)}${btn('m-go', '', 'Los geht’s', { c: 'go big' })}`); },
    opt() { return box('Einstellungen', opts()); },
  };
  const box = (t, h) => `<div class="mbox"><header><h2>${t}</h2>${btn('m-back', '', 'Zurück')}</header><div class="body">${h}</div></div>`;
  function draw() { if (started) return UI.kit.draw(); const s = start(), b = s.querySelector('.body'), y = b ? b.scrollTop : 0, k = page; keep(); s.hidden = false; s.className = page === 'haupt' ? 'home' : 'sub'; s.innerHTML = PAGES[page](); const n = s.querySelector('.body'); if (n && s.dataset.p === k) n.scrollTop = y; s.dataset.p = k; }
  const keep = () => { const a = root.querySelector('#nm'), b = root.querySelector('#tn'); if (a) { form.n = a.value; form.t = b.value; } };
  const go = p => { page = p; del = 0; note = ''; draw(); };
  function back() { if (page !== 'haupt') go('haupt'); }
  const play = (n, s, fresh) => { Slots.use(n); titleOn = false; try { UI.begin(s, fresh); } catch (e) { console.error(e); started = false; title(); UI.toast('Dieser Spielstand lässt sich nicht öffnen.'); } };
  function fail() { UI.toast('Dieser Spielstand lässt sich nicht öffnen.'); }
  Object.assign(A, {
    'm-cont': () => { const c = Slots.get(Slots.cur()); if (c) return play(Slots.cur(), c); const l = Slots.all().map((s, i) => [s, i + 1]).filter(x => x[0]).sort((a, b) => b[0].last - a[0].last)[0]; if (l) play(l[1], l[0]); }, 'm-page': go, 'm-back': back, 'm-quit': () => window.demiurge.quit(),
    'm-new': v => { slot = +v || Slots.all().findIndex(s => !s) + 1; if (!slot) { go('laden'); return UI.toast('Alle Plätze sind belegt. Lösche zuerst einen Spielstand.'); } look = look || DEFLOOK; go('neu'); }, 'm-load': v => { const s = Slots.get(+v); s ? play(+v, s) : fail(); }, 'm-del': v => { if (del !== +v) del = +v; else { Slots.del(+v); del = 0; } draw(); },
    'm-go': () => { keep(); const s = newGame(form.n.trim() || 'Funke', form.t.trim() || 'Funkental', look); form = { n: '', t: '' }; play(slot, s, true); },
    'm-import': () => { try { const s = Slots.ok(JSON.parse(decodeURIComponent(escape(atob($('#icode').value.trim()))))); if (!s) throw 0; const n = Slots.all().findIndex(s => !s) + 1; if (!n) { note = 'Alle Plätze sind belegt. Lösche zuerst einen Spielstand.'; return draw(); } Slots.put(n, s); go('laden'); UI.toast('Spielstand geladen'); } catch (e) { note = 'Dieser Code ist ungültig.'; draw(); } },
    'e-part': v => { const [i, d] = v.split(':').map(Number); edit(l => { const n = Figures.PARTS[i][1].length; let k = l[i]; do k = (k + d + n) % n; while (!open_(i, k) && k !== l[i]); l[i] = k; return l.join('-'); }); draw(); }, 'e-rnd': () => { edit(() => Figures.randomLook(Math.random, 0, open_)); draw(); }, 'e-turn': () => { dir = [2, 3, 1, 0][dir]; },
    'o-probe': () => Stimme.sag('Orla', tr('Ich bin Orla, Uras Enkelin. Schön, dass du da bist.')), 'o-set': v => { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); Opt.set(k, typeof Opt.DEF[k] === 'number' ? +x : x); redo(); }, 'o-zoom': v => { View.zoom(+v); }, 'o-full': () => { if (document.fullscreenElement) document.exitFullscreen(); else { const p = document.documentElement.requestFullscreen; if (p) Promise.resolve(p.call(document.documentElement)).catch(() => UI.toast('Vollbild geht hier leider nicht.')); else UI.toast('Vollbild geht hier leider nicht.'); } }, 'o-add': v => { Addons.toggle(v); redo(); }, 'o-reload': () => { save(); location.reload(); },
  });
  const redo = () => { if (started) { UI.kit.fresh = 1; UI.redraw(); } else draw(); };
  root.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.o; if (!k) return; Opt.set(k, +e.target.value); e.target.nextElementSibling.textContent = e.target.value + ' %'; }); root.addEventListener('change', e => { if (e.target.dataset && 'voice' in e.target.dataset) { Opt.set('vname', e.target.value); A['o-probe'](); } if (e.target.dataset && e.target.dataset.o) { snd('good'); e.target.blur(); } });
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { if (e.target.id === 'aski') A['ask-ok'](); else if (/^(nm|tn)$/.test(e.target.id)) A['m-go'](); } });

  /* Kleine Eingabefrage */
  function ask(q, val, max, f) { askF = f; const d = document.createElement('div'); d.id = 'ask'; d.innerHTML = `<div class="mbox"><div class="body"><label>${q}<input id="aski" maxlength="${max}" autocomplete="off" value="${esc(val)}"></label><div class="row wrap">${btn('ask-ok', '', 'Fertig', { c: 'go' })}${btn('ask-no', '', 'Abbrechen')}</div></div></div>`; root.append(d); $('#aski').select(); }
  const askEnd = v => { const f = askF; askF = null; const e = $('#ask'); e && e.remove(); if (v && f) f(v); }; A['ask-ok'] = () => { const v = $('#aski').value.trim(); if (v) askEnd(v); }; A['ask-no'] = () => askEnd();

  /* ---------- Hintergrundwelt ---------- */
  let bgSea = 0;
  function world_() {
    G = newGame('', '', 0); G.seed = 4242; G.hair = DEFLOOK; EARTH = genEarth(4242); EARTH.id = 'erde'; EARTH.home = true; M = OM = EARTH; Gate.init(); G.b.push({ id: 2, t: 'haus', x: CX - 7, y: CY - 4, l: 1 }, { id: 3, t: 'haus', x: CX + 4, y: CY - 4, l: 6 }, { id: 4, t: 'wissen', x: CX + 4, y: CY + 2, l: 1 }, { id: 5, t: 'jagd', x: CX - 7, y: CY + 2, l: 1 }, { id: 6, t: 'haus', x: CX - 2, y: CY - 8, l: 12 }, { id: 7, t: 'werk', x: CX + 9, y: CY - 3, l: 3 }, { id: 8, t: 'feld', x: CX + 9, y: CY + 3, l: 2 }, { id: 9, t: 'wache', x: CX - 11, y: CY - 3, l: 1 }); for (let i = 0; i < 9; i++) G.cit.push({ id: 20 + i * 3, n: 'x' + i, h: 0, j: null, xp: 0 }); G.time = 246; Season.init(); npcs = []; rebuild(); P.x = CX * 16 + 8; P.y = (CY + 3) * 16; P.hp = 100; P.moving = false; P.dir = 0; cam.x = P.x - (innerWidth > 900 ? 105 : 0); cam.y = P.y - (innerWidth > 900 ? 14 : -40);
  }
  function title() {
    if (started) { save(); started = false; } scene = null; Films.clear(); UI.close(); UI.sceneOn(); UI.buildBar(); world_(); page = 'haupt'; draw(); if (!titleOn) { titleOn = true; let n = 0, last = 0; const f = t => { if (started || !titleOn) { titleOn = false; return; } requestAnimationFrame(f); walk(t); Sound.tick(Math.min(.1, (t - last) / 1000)); if (n++ & 1) { walkers(.033); View.render(t / 1000, .03); } last = t; }; requestAnimationFrame(f); }
  }
  setInterval(() => { if (started) walk(performance.now()); }, 120);
  const size = () => { const z = Math.min(Opt.get('ui') / 100, Math.max(.8, Math.min(innerWidth / 360, innerHeight / 340))); document.documentElement.style.setProperty('--z', z); document.documentElement.style.setProperty('--vw', innerWidth / z / 100 + 'px'); document.documentElement.style.setProperty('--vh', innerHeight / z / 100 + 'px'); root.classList.toggle('w1', innerWidth / z <= 1100); root.classList.toggle('w2', innerWidth / z <= 760); root.classList.toggle('h1', innerHeight / z <= 480); }; Opt.on(k => { if (k === 'ui') size(); }); addEventListener('resize', size); size();
  return { news, title, back, ask, asking: () => !!askF, page: go, world: world_ };
})();

/* ---------- Programmstart ---------- */
async function boot(data) {
  await Addons.load(); Slots.init(); Lang.use(Opt.get('lang')); Lang.observe(UI.kit.root); if (data && data.G) { const live = Slots.get(Slots.cur()); if (!live || data.G.last > live.last) Slots.put(Slots.cur(), data.G); }
  try { await Promise.race([Promise.all(['20px Jersey20', '20px Jersey15', '40px Jacquard', '8px Silkscreen'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* Ersatzschrift */ }
  Menu.title(); const b = document.getElementById('boot'); if (b) { b.classList.add('off'); setTimeout(() => b.remove(), 500); } if (window.demiurge && window.demiurge.ready) window.demiurge.ready();
}
addEventListener('load', () => { requestAnimationFrame(loop); const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => { save(); return started ? { G } : {}; }); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data); });
