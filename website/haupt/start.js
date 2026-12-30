/* Vor dem ersten Bild: Logo verstecken, bis die Rakete gestartet ist. Klemmt etwas, erscheint es nach sechs Sekunden trotzdem. */
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { document.documentElement.classList.add('start'); setTimeout(() => document.documentElement.classList.remove('start'), 6000); }
