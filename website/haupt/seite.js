{
  const $ = s => document.querySelector(s);
  /* Der Glanz auf dem Glas folgt der Maus */
  addEventListener('pointermove', e => {
    const g = e.pointerType === 'mouse' && e.target.closest?.('.glas'); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--x', e.clientX - r.left + 'px'); g.style.setProperty('--y', e.clientY - r.top + 'px'); }
  }, { passive: true });
  /* Wer wieder nach oben scrollt, sieht das Logo noch einmal entstehen */
  const kopf = $('header'); new IntersectionObserver(([e]) => { const r = e.intersectionRatio; if (r < .25) kopf.classList.add('aus'); else if (r > .55) kopf.classList.remove('aus'); }, { threshold: [0, .25, .55, 1] }).observe($('.logo'));
  /* Links aus dem Panel. Texte kommen nur als Text auf die Seite, Adressen nur mit https. */
  fetch('/links.json').then(r => r.ok ? r.json() : []).then(L => {
    const l = $('#linkliste'); for (const q of Array.isArray(L) ? L : []) { const gut = /^https:\/\//.test(q.url || ''), e = document.createElement(gut ? 'a' : 'span'); e.className = 'glas'; if (gut) { e.href = q.url; e.rel = 'me noopener noreferrer'; e.target = '_blank'; } e.append(zeichen(q.art), String(q.name)); const li = document.createElement('li'); li.append(e); l.append(li); }
    if (l.children.length) $('#folgen').hidden = false;
  }).catch(() => { });
}
