{
  const $ = s => document.querySelector(s);
  /* Der Glanz auf dem Glas folgt der Maus */
  addEventListener('pointermove', e => {
    const g = e.pointerType === 'mouse' && e.target.closest?.('.glas'); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--x', e.clientX - r.left + 'px'); g.style.setProperty('--y', e.clientY - r.top + 'px'); }
  }, { passive: true });
  /* Verschwindet das Logo oben aus dem Bild, zeichnet es sich beim Hochscrollen jedes Mal neu */
  const kopf = $('header'), sieh = () => { const r = $('h1').getBoundingClientRect(); if (r.top < -r.height * .3) { kopf.classList.add('aus'); kopf.classList.remove('sofort'); } else if (r.top > -r.height * .1) kopf.classList.remove('aus'); };
  addEventListener('scroll', sieh, { passive: true }); sieh();
  /* Bild und Karten kommen beim ersten Mal sanft herein, danach bleibt alles stehen */
  const einmal = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { einmal.unobserve(e.target); e.target.classList.add('da'); } }); for (const e of document.querySelectorAll('.schau,.karte')) einmal.observe(e);
  /* Links aus dem Panel. Texte kommen nur als Text auf die Seite, Adressen nur mit https. */
  fetch('/links.json').then(r => r.ok ? r.json() : []).then(L => {
    const l = $('#linkliste'); for (const q of Array.isArray(L) ? L : []) { const gut = /^https:\/\//.test(q.url || ''), e = document.createElement(gut ? 'a' : 'span'); e.className = 'glas'; if (gut) { e.href = q.url; e.rel = 'me noopener noreferrer'; e.target = '_blank'; } e.append(zeichen(q.art), String(q.name)); const li = document.createElement('li'); li.append(e); l.append(li); }
    if (l.children.length) $('#folgen').hidden = false;
  }).catch(() => { });
  /* Liegt die Seite unter einer eigenen Adresse, geht es unten zurueck zur Auswahl */
  const alle = $('#alle'); if (location.host !== new URL(alle.href).host) alle.hidden = false;
}
