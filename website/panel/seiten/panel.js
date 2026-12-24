{
  // Alles, was aus dem Bestand kommt, landet nur als Text auf der Seite (textContent, value), nie als HTML.
  const $ = s => document.querySelector(s), ARTEN = { discord: ['Discord', 'https://discord.gg/… (leer lassen, wenn nur dein Name da stehen soll)'], instagram: ['Instagram', 'https://instagram.com/…'], youtube: ['YouTube', 'https://youtube.com/@…'], tiktok: ['TikTok', 'https://tiktok.com/@…'], twitch: ['Twitch', 'https://twitch.tv/…'], github: ['GitHub', 'https://github.com/…'], x: ['X', 'https://x.com/…'], steam: ['Steam', 'https://steamcommunity.com/…'], reddit: ['Reddit', 'https://reddit.com/user/…'], bluesky: ['Bluesky', 'https://bsky.app/profile/…'], mastodon: ['Mastodon', 'https://…'], spotify: ['Spotify', 'https://open.spotify.com/…'], web: ['Andere Seite', 'https://…'] };
  let D = null, L = [], offen = false, uhr = 0, code = '';
  const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
  const sag = (t, schlecht) => { const s = $('#sagt'); s.textContent = t; s.className = schlecht ? 'schlecht' : ''; clearTimeout(uhr); uhr = setTimeout(() => s.textContent = '', schlecht ? 7000 : 3500); };
  async function frag(was, o = {}) {
    let a, j; try { a = await fetch('/admin/api/' + was, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Panel': '1' }, body: JSON.stringify(o), credentials: 'same-origin' }); j = await a.json(); } catch (e) { sag('Der Server antwortet nicht. Versuch es gleich noch einmal.', 1); return null; }
    if (a.ok) return j; if (a.status === 401 && was !== 'rein') { if (was !== 'alles') sag('Du bist nicht mehr angemeldet.', 1); offen = false; zeig('#rein'); return null; } sag(j.fehler || 'Das hat nicht geklappt.', 1); return null;
  }
  const zeig = q => { for (const s of ['#rein', '#neu', '#drin']) $(s).hidden = s !== q; }, zeit = t => new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  const schmutz = v => { offen = v; $('#sichern').disabled = !v; };
  const taste = (t, n, f, aus) => el('button', { type: 'button', textContent: t, ariaLabel: n, title: n, onclick: f, disabled: !!aus });
  function malLinks() {
    $('#links').replaceChildren(...L.map((l, i) => {
      const bild = el('span', {}, zeichen(l.art)), adr = el('input', { className: 'adr', value: l.url, type: 'url', maxLength: 300, placeholder: ARTEN[l.art][1], ariaLabel: 'Adresse', oninput() { l.url = this.value; schmutz(true); } });
      const art = el('select', { ariaLabel: 'Art', onchange() { l.art = this.value; bild.replaceChildren(zeichen(l.art)); adr.placeholder = ARTEN[l.art][1]; schmutz(true); } }, ...Object.entries(ARTEN).map(([k, v]) => el('option', { value: k, textContent: v[0], selected: k === l.art })));
      const zieh = d => () => { [L[i], L[i + d]] = [L[i + d], L[i]]; schmutz(true); malLinks(); };
      return el('li', {}, bild, el('div', { className: 'felder' }, art, el('input', { value: l.name, maxLength: 40, placeholder: 'Was da stehen soll', ariaLabel: 'Name', oninput() { l.name = this.value; schmutz(true); } }), adr),
        el('div', { className: 'tasten' }, taste('↑', 'Nach oben', zieh(-1), !i), taste('↓', 'Nach unten', zieh(1), i === L.length - 1), taste('✕', 'Entfernen', () => { L.splice(i, 1); schmutz(true); malLinks(); })));
    }));
  }
  function malLeute() {
    $('#leutebox').hidden = $('#logbox').hidden = !D.chef; if (!D.chef) return;
    $('#leute').replaceChildren(...D.leute.map(p => el('li', {}, el('span', {}, p.name + ' ', el('span', { textContent: p.chef ? 'Chef' : 'seit ' + zeit(p.seit) })), p.name === D.ich ? '' : el('button', { type: 'button', textContent: 'Entfernen', async onclick() { if (confirm(`${p.name} wirklich entfernen?`) && await frag('weg', { name: p.name })) { sag(p.name + ' ist raus.'); lade(); } } }))),
      ...D.einladungen.map(e => el('li', {}, el('span', {}, 'Offene Einladung ', el('span', { textContent: 'bis ' + zeit(e.bis) })), el('button', { type: 'button', textContent: 'Zurückziehen', async onclick() { if (await frag('zurueck', { id: e.id })) { $('#einladung').hidden = true; lade(); } } }))));
    $('#log').replaceChildren(...D.log.map(l => el('li', {}, `${l.wer} ${l.was}`, el('span', { textContent: zeit(l.zeit) }))));
  }
  async function lade() { const d = await frag('alles'); if (!d) return; D = d; $('#ich').textContent = $('#pw-name').value = d.ich; if (!offen) { L = d.links.map(l => ({ ...l })); schmutz(false); malLinks(); } malLeute(); zeig('#drin'); }
  const form = (q, f) => $(q).addEventListener('submit', async e => { e.preventDefault(); const k = $(q + ' button'); k.disabled = true; try { await f(); } finally { k.disabled = false; } });
  form('#rein', async () => { const d = await frag('rein', { name: $('#r-name').value.trim(), pass: $('#r-pass').value }); $('#r-pass').value = ''; if (d) lade(); });
  form('#neu', async () => { if ($('#n-pass').value !== $('#n-pass2').value) return sag('Die beiden Passwörter sind nicht gleich.', 1); if (await frag('einloesen', { code, name: $('#n-name').value.trim(), pass: $('#n-pass').value })) { code = ''; $('#neu').reset(); lade(); } });
  form('#pw', async () => { if (await frag('passwort', { alt: $('#p-alt').value, neu: $('#p-neu').value })) sag('Dein Passwort ist geändert. Andere Geräte sind abgemeldet.'); $('#pw').reset(); $('#pw-name').value = D.ich; });
  $('#raus').onclick = async () => { if (offen && !confirm('Du hast noch nicht gespeichert. Trotzdem abmelden?')) return; if (await frag('raus')) { offen = false; $('#einladung').hidden = true; $('#e-link').value = ''; zeig('#rein'); } };
  $('#dazu').onclick = () => { L.push({ art: 'discord', name: '', url: '' }); schmutz(true); malLinks(); $('#links li:last-child select').focus(); };
  $('#sichern').onclick = async () => { const d = await frag('links', { links: L, stand: D.stand }); if (d) { schmutz(false); sag('Gespeichert. Die Links sind jetzt auf deiner Seite.'); lade(); } };
  $('#einladen').onclick = async () => { const d = await frag('einladen'); if (d) { $('#e-link').value = `${location.origin}/admin/#einladung=${d.code}`; $('#einladung').hidden = false; lade(); } };
  $('#kopieren').onclick = async () => { const i = $('#e-link'); i.select(); try { await navigator.clipboard.writeText(i.value); sag('Kopiert.'); } catch (e) { sag('Der Link ist markiert, kopier ihn mit Strg+C.'); } };
  addEventListener('beforeunload', e => { if (offen) e.preventDefault(); });
  // Der Einmal-Code steht hinter dem #, geht also nie an den Server und verschwindet gleich aus der Adresszeile
  const los = () => { const m = /^#einladung=([\w-]{43})$/.exec(location.hash); if (!m) return false; code = m[1]; history.replaceState(null, '', '/admin/'); zeig('#neu'); $('#n-name').focus(); return true; };
  addEventListener('hashchange', los); if (!los()) lade();
}
