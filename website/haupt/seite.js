{
  const $ = s => document.querySelector(s), S = Flug.st;
  /* Steuern mit der Maus oder dem Finger; der Glanz auf dem Glas folgt mit */
  const setz = (x, y) => { S.zx = x; S.zy = y; };
  addEventListener('pointermove', e => {
    setz((e.clientX / innerWidth - .5) * 1.7, -(e.clientY / innerHeight - .5) * 1.7);
    const g = e.pointerType === 'mouse' && e.target.closest?.('.glas'); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--x', e.clientX - r.left + 'px'); g.style.setProperty('--y', e.clientY - r.top + 'px'); }
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => setz(0, 0)); for (const t of ['pointercancel', 'pointerup']) addEventListener(t, e => { if (e.pointerType !== 'mouse') setz(0, 0); });
  const ha = $('#halt'), knopf = () => { ha.textContent = S.an ? 'Flug anhalten' : 'Flug starten'; }; if (!Flug.gl) ha.style.visibility = 'hidden'; else { knopf(); ha.onclick = () => { Flug.stelle(!S.an); knopf(); }; }
  /* Links aus dem Panel. Texte kommen nur als Text auf die Seite, Adressen nur mit https. */
  fetch('/links.json').then(r => r.ok ? r.json() : []).then(L => {
    const l = $('#linkliste'); for (const q of Array.isArray(L) ? L : []) { const gut = /^https:\/\//.test(q.url || ''), e = document.createElement(gut ? 'a' : 'span'); e.className = 'glas'; if (gut) { e.href = q.url; e.rel = 'me noopener noreferrer'; e.target = '_blank'; } e.append(zeichen(q.art), String(q.name)); const li = document.createElement('li'); li.append(e); l.append(li); }
    if (l.children.length) { $('#folgen').hidden = false; l.querySelectorAll('.glas').forEach(e => Flug.dazu?.(e)); }
  }).catch(() => { });
}
