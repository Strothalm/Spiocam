'use strict';
/* Menüs ruhig erneuern: Nur was sich wirklich geändert hat, wird angefasst. Wer stattdessen alles neu einsetzt,
   lässt jedes Bild neu laden, und das sieht man als Blinken. */
const Flicken = (() => {
  const form = document.createElement('template'), TEXTE = /^(title|aria-label|placeholder|alt)$/;
  // Der deutsche Text hinter einer Übersetzung (siehe lang.js)
  const text = n => n._out != null && n.nodeValue === n._out ? n._de : n.nodeValue;
  const attr = (n, k) => { const a = n.getAttribute(k); return n._o && n._o[k] === a && a != null ? n._d[k] : a; };
  // Woran man denselben Eintrag wiedererkennt, auch wenn er in der Liste verrutscht ist
  function name(n) {
    if (n.nodeType !== 1) return '#' + n.nodeType; const d = n.dataset; let s = n.tagName + '|' + n.id;
    if (d.a) s += '|' + d.a + '|' + d.v; else if (n.tagName === 'IMG') s += '|' + n.getAttribute('src'); else if (d.ico) s += '|' + d.ico; else if (!n.id) { const b = n.getElementsByTagName('img'); if (b.length && b.length < 4) s += '|' + b[0].getAttribute('src'); }
    return s;
  }
  function gleich(o, n, neu) {
    if (o.nodeType !== 1) { if (text(o) !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    let t = false; for (const { name: k, value: v } of [...n.attributes]) if (attr(o, k) !== v) { o.setAttribute(k, v); if (TEXTE.test(k)) t = true; if (k === 'value' && o.tagName === 'INPUT') o.value = v; }
    for (const { name: k } of [...o.attributes]) if (!n.hasAttribute(k)) o.removeAttribute(k);
    if (neu && o.tagName === 'INPUT' && n.hasAttribute('value') && o.value !== n.getAttribute('value')) o.value = n.getAttribute('value');
    if (o.tagName !== 'CANVAS' && o.tagName !== 'TEXTAREA') kinder(o, n, neu);
    if (o.tagName === 'SELECT') { const i = [...n.options].findIndex(x => x.hasAttribute('selected')); if (i >= 0 && o.selectedIndex !== i) o.selectedIndex = i; }
    if (t) Lang.node(o);
  }
  function kinder(o, n, neu) {
    const L = [...n.childNodes], N = L.map(name), rest = new Map(); N.forEach(k => rest.set(k, (rest.get(k) || 0) + 1));
    const fest = x => { while (x && x._fest) x = x.nextSibling; return x; }; let a = fest(o.firstChild);
    L.forEach((x, i) => {
      const k = N[i]; rest.set(k, rest.get(k) - 1);
      while (a && name(a) !== k && !(rest.get(name(a)) > 0)) { const w = a; a = fest(a.nextSibling); w.remove(); }   // wird nicht mehr gebraucht
      if (!a || name(a) !== k) { let q = a && a.nextSibling; while (q && (q._fest || name(q) !== k)) q = q.nextSibling; o.insertBefore(q || x, a || null); if (!q) return; gleich(q, x, neu); return; }
      const w = a; a = fest(a.nextSibling); gleich(w, x, neu);
    });
    while (a) { const w = a; a = fest(a.nextSibling); w.remove(); }
  }
  /* e zeigt danach genau h. neu: auch Eingabefelder auf den Wert aus h setzen */
  return (e, h, neu) => { if (!e.firstChild) { e.innerHTML = h; return; } form.innerHTML = h; kinder(e, form.content, neu); form.innerHTML = ''; };
})();
