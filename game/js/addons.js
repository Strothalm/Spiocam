'use strict';
/* Erweiterungen (DLC). Jede liegt in addons/<name>/addon.js und ruft Addons.add({...}) auf. Anleitung: addons/LIESMICH.md */
const Addons = (() => {
  const all = [], on = []; let ready = null;
  const uniq = (T, k, v, w) => { if (T[k]) throw new Error(`${w} "${k}" gibt es schon`); T[k] = v; };
  const need = (o, ks, w) => { for (const k of ks) if (o[k] == null) throw new Error(`${w}: "${k}" fehlt`); };
  const api = {
    material(id, d) { need(d, ['n', 'r', 'e', 'c'], 'Material ' + id); if (RES[id]) throw new Error(`Material "${id}" gibt es schon`); raw(id, d.n, d.r, d.e, d.icon || 'gem', ...d.c); Nature.NODE['E' + id] = () => Nature.crystal(Nature.oreRamp(id), 3, d.c[1]); },
    welt(id, d) { need(d, ['n', 'b', 'lv', 'res', 'mobs', 'task', 'd', 'sieg'], 'Welt ' + id); if (!BIOM[d.b]) throw new Error(`Landschaft "${d.b}" gibt es nicht`); if (/^x|:|^a\d/.test(id)) throw new Error('Kennungen dürfen nicht mit x beginnen'); for (const r of d.res) if (!RES[r]) throw new Error(`Material "${r}" gibt es nicht`); for (const m of d.mobs) if (!MOBINFO[m]) throw new Error(`Gegner "${m}" gibt es nicht`); uniq(WELT, id, { kern: 0, ...d }, 'Welt'); },
    landschaft(id, d) { need(d, ['a', 'b', 'w', 'wl', 'n', 'v', 'amb'], 'Landschaft ' + id); uniq(BIOM, id, d, 'Landschaft'); },
    gebaeude(id, d) { need(d, ['line', 'u', 's', 'w', 'max', 'names', 'd'], 'Gebaeude ' + id); uniq(BUILD, id, d, 'Gebaeude'); if (d.einmalig) UNIQUE.add(id); if (d.bild) { const mk = Houses.make; Houses.make = (t, ...a) => t === id ? d.bild(...a) : mk(t, ...a); } },
    erfindung(d) { need(d, ['id', 'r', 'c', 'n', 'd'], 'Erfindung'); if (RTECH.some(t => t.id === d.id)) throw new Error(`Erfindung "${d.id}" gibt es schon`); RTECH.push(d); },
    sektor(d) { need(d, ['id', 'n', 'lv', 'pw', 'w', 'd'], 'Sektor'); if (SECTORS.some(t => t.id === d.id)) throw new Error(`Sektor "${d.id}" gibt es schon`); SECTORS.push(d); },
    geschichte(list) { for (const q of list) { need(q, ['age', 'w', 't', 'g', 'need', 'r'], 'Aufgabe'); GSTORY.push(q); } }, sprache: (id, name, d) => Lang.add(id, name, d), film: (id, f) => Films.add(id, f),
  };
  function add(a) { need(a, ['id', 'name', 'start'], 'Erweiterung'); if (all.some(x => x.id === a.id)) return; all.push(a); for (const k in a.texte || {}) Lang.add(k, null, a.texte[k]); if (window.MEHRSPIELER ? a.standardAus : (Opt.get('off') || []).includes(a.id) || a.standardAus && !(Opt.get('an') || []).includes(a.id)) return;   // gemeinsam gilt fuer alle dasselbe
     try { a.start(api); on.push(a.id); } catch (e) { a.fehler = e.message; console.error('Erweiterung ' + a.id, e); } }
  const list = () => (window.demiurge && window.demiurge.addons) || window.ADDON_LIST || [];
  function load() { return ready || (ready = Promise.all(list().map(src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { all.push({ id: src, name: src, fehler: 'Datei nicht gefunden' }); ok(); }; document.head.append(s); })))); }
  function toggle(id) { const a = all.find(a => a.id === id); if (!a) return; const isOn = on.includes(id); if (a.standardAus) { const l = new Set(Opt.get('an') || []); isOn ? l.delete(id) : l.add(id); Opt.set('an', [...l]); } else { const l = new Set(Opt.get('off') || []); isOn ? l.add(id) : l.delete(id); Opt.set('off', [...l]); } }
  const wants = a => window.MEHRSPIELER ? !a.standardAus : a.standardAus ? (Opt.get('an') || []).includes(a.id) : !(Opt.get('off') || []).includes(a.id);
  return { add, load, all: () => all, active: () => on.slice(), isOn: id => on.includes(id), wants, toggle };
})();
