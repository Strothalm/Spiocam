{
  const $ = s => document.querySelector(s), Z = ['Steinzeit', 'Jungsteinzeit', 'Bronzezeit', 'Antike', 'Mittelalter', 'Industriezeitalter', 'Moderne', 'Raumfahrtzeitalter', 'Planetare Zivilisation', 'Interplanetares Zeitalter', 'Stellare Zivilisation', 'Galaktisches Zeitalter'];
  const z = $('#z'), w = $('#welt'), klein = innerWidth * devicePixelRatio < 900, ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches; let will = 0, uhr = 0;
  const bild = i => `bilder/z${i}${klein ? 'k' : ''}.webp`;
  async function zeig(i) {
    will = i; $('#zn').textContent = Z[i]; z.setAttribute('aria-valuetext', Z[i]); const b = new Image(); b.alt = ''; b.src = bild(i); try { await b.decode(); } catch (e) { return; }
    if (will !== i) return; b.className = 'neu'; w.append(b); while (w.children.length > 2) w.firstChild.remove();
  }
  z.value = 0; const halt = () => { clearInterval(uhr); uhr = 0; };
  z.addEventListener('input', () => { halt(); zeig(+z.value); }); z.addEventListener('pointerdown', halt); z.addEventListener('focus', halt);
  // Einmal von selbst durch alle Zeiten, dann bleibt es stehen
  if (!ruhig) uhr = setInterval(() => { if (document.hidden || scrollY > innerHeight) return; const i = +z.value + 1; if (i > 11) return halt(); z.value = i; zeig(i); }, 2600);
  // Den passenden Download nach vorn holen
  const u = navigator.userAgent, os = /Windows/.test(u) ? 'win' : /Macintosh/.test(u) && navigator.maxTouchPoints < 2 ? 'mac' : '';
  if (os) { $('#' + os).classList.add('deins'); const l = $(`#${os} a.k`), h = $('#haupt'); h.href = l.href; h.download = ''; h.textContent = l.textContent; }
}
