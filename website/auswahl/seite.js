{
  /* Antippen: Die Bahn fuellt den Bildschirm, dann geht es auf die Seite der Person */
  const nav = document.querySelector('nav'), ruhig = matchMedia('(prefers-reduced-motion:reduce)');
  const zurueck = () => { nav.classList.remove('los'); nav.querySelector('.wahl')?.classList.remove('wahl'); };
  nav.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || ruhig.matches || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); if (nav.classList.contains('los')) return; a.classList.add('wahl'); nav.classList.add('los'); setTimeout(() => { location.href = a.href; }, 1250);
  });
  addEventListener('pageshow', e => { if (e.persisted) zurueck(); });
}
