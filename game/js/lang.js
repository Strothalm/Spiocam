'use strict';
/* Sprachen. Alle Texte im Spiel sind deutsch geschrieben; andere Sprachen sind Woerterbuecher deutsch -> fremd.
   {0}, {1} ... stehen fuer wechselnde Teile (Namen, Zahlen), die selbst wieder uebersetzt werden.
   Die Oberflaeche wird nach dem Aufbau Text fuer Text uebersetzt, Zeichnungen rufen tr() auf. */
const Lang = (() => {
  const L = { de: { n: 'Deutsch', d: null } }, cache = new Map(), miss = new Set(); let P_ = null, cur = 'de', watch = false;
  const skip = /^[\s\d.,:;%+−\-–/×x‹›()|#]*$/;
  function add(id, name, dict) { const o = L[id] || (L[id] = { n: name, d: {} }); if (name) o.n = name; Object.assign(o.d, dict); if (id === cur) use(id); }
  function use(id) {
    cur = L[id] ? id : 'de'; cache.clear(); P_ = null; document.documentElement.lang = cur; const d = L[cur].d; if (!d) return;
    P_ = Object.keys(d).filter(k => k.includes('{0}')).map(k => { const o = []; return { re: new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, (_, i) => { o.push(+i); return '(.+?)'; }) + '$', 's'), o, to: d[k], n: k.replace(/\{\d\}/g, '').length }; }).sort((a, b) => b.n - a.n);
  }
  function tr(s) {
    const d = L[cur].d; if (!d || s == null) return s; s = String(s); if (skip.test(s)) return s; const v = d[s]; if (v !== undefined) return v; let c = cache.get(s); if (c !== undefined) return c;
    const t = s.trim(); if (t !== s) c = s.replace(t, () => tr(t)); else { for (const p of P_) { const m = p.re.exec(s); if (m) { c = p.to.replace(/\{(\d)\}/g, (_, i) => tr(m[p.o.indexOf(+i) + 1])); break; } } }
    if (c === undefined) { c = s; miss.add(s); } if (cache.size > 4000) cache.clear(); cache.set(s, c); return c;
  }
  const ATT = ['title', 'aria-label', 'placeholder', 'alt'];
  function node(n) {
    if (n.nodeType === 3) { const a = n.nodeValue; if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[translate=no]')) return; const b = tr(a); if (b !== a) n.nodeValue = b; return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'TEXTAREA' || n.getAttribute('translate') === 'no') return; for (const k of ATT) { const a = n.getAttribute(k); if (a) { const b = tr(a); if (b !== a) n.setAttribute(k, b); } } for (const c of [...n.childNodes]) node(c);
  }
  function observe(root) { if (watch) return; watch = true; new MutationObserver(l => { if (!L[cur].d) return; for (const m of l) { if (m.type === 'characterData') node(m.target); else m.addedNodes.forEach(node); } }).observe(root, { childList: true, subtree: true, characterData: true }); }
  Opt.on((k, v) => { if (k === 'lang') use(v); });
  return { add, use, tr, node, observe, miss, list: () => Object.keys(L).map(k => [k, L[k].n]), cur: () => cur };
})();
const tr = Lang.tr;
