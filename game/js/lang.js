'use strict';
/* Sprachen. Alle Texte im Spiel sind deutsch geschrieben; andere Sprachen sind Woerterbuecher deutsch -> fremd.
   {0}, {1} ... stehen fuer wechselnde Teile (Namen, Zahlen), die selbst wieder uebersetzt werden.
   Die Oberflaeche wird nach dem Aufbau Text fuer Text uebersetzt, Zeichnungen rufen tr() auf. */
const Lang = (() => {
  const L = { de: { n: 'Deutsch', d: null } }, cache = new Map(), miss = new Set(), done = new Set(); let P_ = null, cur = 'de', watch = false;
  const skip = /^[\s\d.,:;%+−\-–/×x‹›()|#]*$/;
  function add(id, name, dict) { const o = L[id] || (L[id] = { n: name, d: {} }); if (name) o.n = name; Object.assign(o.d, dict); if (id === cur) use(id); }
  function use(id) {
    cur = L[id] ? id : 'de'; cache.clear(); done.clear(); P_ = null; document.documentElement.lang = cur; const d = L[cur].d; if (!d) return; for (const k in d) if (d[d[k]] === undefined) done.add(d[k]);
    P_ = Object.keys(d).filter(k => k.includes('{0}')).map(k => { const o = []; return { re: new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, (_, i) => { o.push(+i); return '(.+?)'; }) + '$', 's'), o, to: d[k], n: k.replace(/\{\d\}/g, '').length }; }).sort((a, b) => b.n - a.n);
  }
  /* Allgemeine Regeln: "12 Holz", "3 Holz/min", Aufzaehlungen mit Komma und "und" */
  function parts(s) {
    let m = /^([+−-]?\d[\d.,]*[kMBT]?(?: (?:Mio|Mrd|Bio|M|B|T)(?= ))?)( ?%)? ?(.+)$/.exec(s); if (m && m[3] !== s) { const r = has(m[3]); if (r !== undefined) return tr(m[1]) + (m[2] ? '%' : '') + ' ' + r; }
    m = /^(.+)\/min$/.exec(s); if (m) { const r = has(m[1]); if (r !== undefined) return r + '/min'; }
    if (/, | und /.test(s)) { const l = s.split(/(, | und )/), o = l.map((x, i) => i & 1 ? (x === ', ' ? x : ' ' + tr('und') + ' ') : has(x)); if (o.every(x => x !== undefined)) return o.join(''); }
    m = /^([+−-]?\d[\d.,]*) (Mio|Mrd|Bio)$/.exec(s); if (m) return m[1] + ' ' + tr(m[2]); return undefined;
  }
  function has(x) { if (skip.test(x)) return x; const n = miss.has(x), r = tr(x); if (miss.has(x)) { if (!n) miss.delete(x); return done.has(x) || L[cur].d[x] === x ? x : undefined; } return r; }
  function tr(s) {
    const d = L[cur].d; if (!d || s == null) return s; s = String(s); if (skip.test(s)) return s; const v = d[s]; if (v !== undefined) return v; if (done.has(s)) return s; let c = cache.get(s); if (c !== undefined) return c;
    const t = s.trim(); if (t !== s) c = s.replace(t, () => tr(t)); else { for (const p of P_) { const m = p.re.exec(s); if (m) { c = p.to.replace(/\{(\d)\}/g, (_, i) => tr(m[p.o.indexOf(+i) + 1])); break; } } }
    if (c === undefined) c = parts(s); if (c === undefined) { c = s; miss.add(s); } else if (c !== s) { if (done.size > 9000) done.clear(); done.add(c); } if (cache.size > 4000) cache.clear(); cache.set(s, c); return c;
  }
  const ATT = ['title', 'aria-label', 'placeholder', 'alt'];
  function node(n) {
    if (n.nodeType === 3) { const a = n.nodeValue; if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[translate=no]')) return; if (a === n._out) return; const b = tr(a); if (b !== a) { n._de = a; n._out = b; n.nodeValue = b; } return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'TEXTAREA' || n.getAttribute('translate') === 'no') return; for (const k of ATT) { const a = n.getAttribute(k); if (a && a !== (n._o || {})[k]) { const b = tr(a); if (b !== a) { (n._o || (n._o = {}))[k] = b; (n._d || (n._d = {}))[k] = a; n.setAttribute(k, b); } } } for (const c of [...n.childNodes]) node(c);
  }
  /* Beim Sprachwechsel zuerst zurueck zum deutschen Text, dann neu uebersetzen */
  function back(n) { if (n.nodeType === 3) { if (n._out && n.nodeValue === n._out) n.nodeValue = n._de; n._out = null; return; } if (n.nodeType !== 1) return; if (n._o) { for (const k in n._o) if (n.getAttribute(k) === n._o[k]) n.setAttribute(k, n._d[k]); n._o = null; } for (const c of [...n.childNodes]) back(c); }
  function observe(root) { if (watch) return; watch = root; new MutationObserver(l => { if (!L[cur].d) return; for (const m of l) { if (m.type === 'characterData') node(m.target); else m.addedNodes.forEach(node); } }).observe(root, { childList: true, subtree: true, characterData: true }); if (L[cur].d) node(root); }
  Opt.on((k, v) => { if (k === 'lang') { if (watch) back(watch); use(v); if (watch && L[cur].d) node(watch); } });
  return { add, use, tr, node, observe, miss, list: () => Object.keys(L).map(k => [k, L[k].n]), cur: () => cur };
})();
const tr = Lang.tr;
