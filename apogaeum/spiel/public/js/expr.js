// Kleiner, sicherer Formelparser (kein eval). Deutsche Kommazahlen, Variablen, Funktionen.
const FN = {
  sqrt: Math.sqrt, wurzel: Math.sqrt, ln: Math.log, log: Math.log10, lg: Math.log10, exp: Math.exp, abs: Math.abs,
  sin: d => Math.sin(d * Math.PI / 180), cos: d => Math.cos(d * Math.PI / 180), tan: d => Math.tan(d * Math.PI / 180),
  cbrt: Math.cbrt, tanh: Math.tanh,
};
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9, '⁻': '-' };

function lex(src) {
  let s = src.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^(' + [...m].map(c => SUP[c]).join('') + ')')
    .replace(/[×·⋅]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/√/g, ' sqrt ').replace(/π/g, ' pi ').replace(/\*\*/g, '^');
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    let m = /^(\d+([.,]\d+)?|[.,]\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
    if (m) { out.push({ k: 'n', v: parseFloat(m[0].replace(',', '.')) }); i += m[0].length; continue; }
    m = /^[A-Za-zΔµμφωργ_äöüÄÖÜ][A-Za-z0-9Δµμφωργ_äöüÄÖÜ]*/.exec(s.slice(i));
    if (m) { out.push({ k: 'i', v: m[0] }); i += m[0].length; continue; }
    if ('+-*/^()'.includes(c)) { out.push({ k: c }); i++; continue; }
    throw new Error('Das Zeichen „' + c + '“ kenne ich nicht.');
  }
  return out;
}

export function evaluate(src, vars = {}) {
  if (src == null || !String(src).trim()) return { empty: true };
  if (String(src).length > 300) return { error: 'Die Formel ist zu lang.' };
  let toks, p = 0; const used = new Set();
  try {
    toks = lex(String(src));
    const peek = () => toks[p] && toks[p].k;
    const sum = () => { let a = prod(); for (;;) { const k = peek(); if (k === '+') { p++; a += prod(); } else if (k === '-') { p++; a -= prod(); } else return a; } };
    const prod = () => {
      let a = unary();
      for (;;) {
        const k = peek();
        if (k === '*') { p++; a *= unary(); } else if (k === '/') { p++; const b = unary(); if (b === 0) throw new Error('Durch null kann man nicht teilen.'); a /= b; }
        else if (k === 'n' || k === 'i' || k === '(') a *= power(); else return a;
      }
    };
    const unary = () => { const k = peek(); if (k === '-') { p++; return -unary(); } if (k === '+') { p++; return unary(); } return power(); };
    const power = () => { const a = atom(); if (peek() === '^') { p++; return Math.pow(a, unary()); } return a; };
    const atom = () => {
      const t = toks[p++]; if (!t) throw new Error('Da fehlt noch etwas am Ende.');
      if (t.k === 'n') return t.v;
      if (t.k === '(') { const v = sum(); if (peek() !== ')') throw new Error('Eine Klammer ist noch offen.'); p++; return v; }
      if (t.k === 'i') {
        if (Object.prototype.hasOwnProperty.call(vars, t.v)) {
          used.add(t.v); const v = vars[t.v];
          if (v == null || !isFinite(v)) throw new Error('„' + t.v + '“ ist noch nicht berechnet.'); return v;
        }
        const f = t.v.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(FN, f)) { const a = atom(); return FN[f](a); }
        if (f === 'pi') return Math.PI; if (t.v === 'e') return Math.E;
        throw new Error('„' + t.v + '“ kenne ich nicht.');
      }
      throw new Error('Hier passt „' + t.k + '“ nicht.');
    };
    const v = sum();
    if (p < toks.length) throw new Error('Eine Klammer ist zu viel.');
    if (!isFinite(v)) throw new Error('Das ergibt keine Zahl.');
    return { value: v, used: [...used] };
  } catch (e) { return { error: e.message }; }
}

export function fmt(v, sig = 5) {
  if (v == null || !isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e9 || a < 1e-3)) {
    const e = Math.floor(Math.log10(a)); return (v / 10 ** e).toLocaleString('de-DE', { maximumFractionDigits: 4 }) + ' · 10' + [...String(e)].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻').join('');
  }
  const d = a === 0 ? 0 : Math.max(0, Math.min(6, sig - 1 - Math.floor(Math.log10(a))));
  return v.toLocaleString('de-DE', { maximumFractionDigits: a >= 1e4 ? Math.min(d, 1) : d });
}
