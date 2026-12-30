'use strict';
/* Verbindungen: Zwei Gebaeude, die gut zusammenpassen, arbeiten schneller, sobald eine Strasse sie verbindet. Zwei Staedte bekommen eine Handelsstrasse.
   G.vbd = [{ id, a, b, k Preis, w Eckpunkte einer Handelsstrasse }]. Strassen in der Stadt werden bei jedem Umbau neu gesucht und haengen nur von Karte und Haeusern ab. */
const Verbund = (() => {
  const AB = 1, HOECH = .4, NAHR = ['rauch', 'muehle', 'speicher', 'markt'], STROM = ['kraftwerk', 'fusion'], era = () => Math.max(0, G.age), L = () => G.vbd || (G.vbd = []);
  const haus = id => G.b.find(b => b.id === id), offen = () => G.age >= AB, viele = b => b.t === 'zentrum' ? 8 : 4, stadt = b => b.c || 0, von = b => L().filter(l => l.a === b.id || l.b === b.id), hat = (a, b) => L().find(l => l.a === a.id && l.b === b.id || l.a === b.id && l.b === a.id);
  // Was bringt diese Verbindung? [Vorteil fuer a, Vorteil fuer b, Satz]
  function eins(a, b) {
    const p = isProd(a.t) && a.p, q = isProd(b.t) && b.p; if (!p) return null;
    if (q && RECIPES[q] && RECIPES[q][p]) return [.08, .15, 'Lieferkette: Der Rohstoff kommt ohne Umweg an.'];
    if (p === 'nahrung' && NAHR.includes(b.t)) return [.12, 0, 'Nichts verdirbt mehr auf dem Weg.'];
    if (STROM.includes(b.t)) return [.12, 0, 'Direkter Strom für die Maschinen.'];
    if (p === 'wissen' && (b.t === 'schule' || b.t === 'lesehaus')) return [.12, 0, 'Lehrer und Forscher tauschen sich aus.'];
    if ((p === 'stoff' || p === 'fasern' || p === 'leder') && b.t === 'weber') return [.1, 0, 'Die Weberei nimmt alles sofort ab.'];
    if ((p === 'bronze' || p === 'eisen' || p === 'stahl') && (b.t === 'waffen' || b.t === 'kaserne')) return [.1, 0, 'Das Heer bestellt laufend neues Metall.'];
    if (b.t === 'markt' || b.t === 'speicher') return [.08, 0, 'Ware wird sofort gelagert oder verkauft.'];
    if (b.t === 'haus') return [.05, 0, 'Kurzer Weg zur Arbeit.']; if (b.t === 'zentrum') return [.04, 0, 'Kurzer Weg zum Dorfplatz.'];
    return null;
  }
  function nutzen(a, b) {
    if (a.t === 'zentrum' && b.t === 'zentrum') return stadt(a) !== stadt(b) ? { a: 0, b: 0, s: 'Handelsstraße: Transporte brauchen viel weniger Zeit.', h: 1, w: 1 } : null;
    const x = eins(a, b), y = eins(b, a); if (!x && !y) return { a: 0, b: 0, s: 'Nur eine Straße. Einen Vorteil bringt sie nicht.', w: 0 };
    const o = { a: (x ? x[0] : 0) + (y ? y[1] : 0), b: (y ? y[0] : 0) + (x ? x[1] : 0), s: x && (!y || x[0] + x[1] >= y[0] + y[1]) ? x[2] : y[2] }; o.w = o.a + o.b; return o;
  }
  // null = geht, sonst der Grund
  function warum(a, b) {
    if (!a || !b || a === b) return 'Wähle zwei verschiedene Gebäude.'; if (hat(a, b)) return 'Die beiden sind schon verbunden.'; if (!offen()) return 'Das geht erst ab der Jungsteinzeit.';
    if (stadt(a) !== stadt(b)) { if (a.t !== 'zentrum' || b.t !== 'zentrum') return 'Zwei Städte verbindest du über ihre Zentren.'; if ((a.m || 'erde') !== (b.m || 'erde')) return 'Zwischen zwei Welten gibt es keine Straße.'; }
    for (const q of [a, b]) if (von(q).length >= viele(q)) return tr('{G} hat schon genug Verbindungen.').replace('{G}', tr(buildName(q.t, q.l, q.ae))); return null;
  }
  const weit = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y), preis = (a, b) => disc(matCost(era(), stadt(a) === stadt(b) ? .02 + weit(a, b) * .0025 : .3 + Math.min(1, weit(a, b) * .002), 'weg' + era(), 2));
  function verbinde(a, b, still) {
    const w = warum(a, b); if (w) { if (!still) UI.toast(w); return false; } const c = preis(a, b); if (!pay(c)) { if (!still) UI.toast('Dafür fehlt noch Material.'); return false; }
    const l = { id: G.nid++, a: a.id, b: b.id, k: c }; if (stadt(a) !== stadt(b)) l.w = suche(a, b); L().push(l); wann = -9; if (!still) { rebuild(); snd('build'); UI.toast(l.w && !l.w.length ? 'Über Land geht es hier nicht. Die Waren fahren mit dem Schiff.' : l.w ? 'Die Handelsstraße ist fertig!' : 'Verbunden! Die Straße ist schon gebaut.', 'home'); save(); } return true;
  }
  function trenne(id) { const l = L().find(l => l.id === id); if (!l) return; L().splice(L().indexOf(l), 1); wann = -9; for (const r in l.k) if (RES[r]) gain(r, Math.floor(l.k[r] / 2), true); rebuild(); snd('tap'); save(); }
  // Alles, was sich lohnt: das Beste zuerst, bis jedes Haus genug Verbindungen hat oder das Material ausgeht
  function vorschlag(T) { const B = G.b.filter(b => stadt(b) === T.id), o = []; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const n = nutzen(B[i], B[j]); if (n && n.w >= .08 && !hat(B[i], B[j])) o.push([n.w - weit(B[i], B[j]) * .001, B[i], B[j]]); } return o.sort((x, y) => y[0] - x[0] || x[1].id - y[1].id || x[2].id - y[2].id); }
  function allein(T) {
    let n = 0, arm = 0; const summe = b => von(b).reduce((s, l) => { const h = [haus(l.a), haus(l.b)], q = h[0] && h[1] && nutzen(...h); return s + (q ? l.a === b.id ? q.a : q.b : 0); }, 0), voll = b => von(b).length >= viele(b) - 1 || isProd(b.t) && summe(b) >= HOECH - .02;
    if (offen()) for (const [, a, b] of vorschlag(T)) { if (voll(a) && isProd(a.t) || voll(b) && isProd(b.t) || von(a).length >= viele(a) || von(b).length >= viele(b)) continue; if (verbinde(a, b, true)) n++; else if (!can(preis(a, b))) { arm = 1; break; } }
    if (n) { rebuild(); snd('build'); save(); } UI.toast(n ? tr(arm ? '{N} neue Straßen gebaut. Für mehr fehlt noch Material.' : '{N} neue Straßen gebaut!').replace('{N}', n) : arm ? 'Dafür fehlt noch Material.' : 'Hier ist schon alles gut verbunden.', 'home');
  }

  /* ---------- Vorteil je Gebaeude, hoechstens einmal je Sekunde neu gerechnet ---------- */
  let werte = new Map(), wann = -9, fuer = null;
  function plus(b) {
    if (!G.vbd || !G.vbd.length) return 0; if (fuer !== G || Math.abs(G.time - wann) > 1) { fuer = G; wann = G.time; werte = new Map(); const H = new Map(G.b.map(b => [b.id, b])); for (const l of G.vbd) { const a = H.get(l.a), c = H.get(l.b), n = a && c && imDienst(a) && imDienst(c) && nutzen(a, c); if (n) { werte.set(l.a, (werte.get(l.a) || 0) + n.a); werte.set(l.b, (werte.get(l.b) || 0) + n.b); } } }
    return Math.min(HOECH, werte.get(b.id) || 0);
  }
  const faktor = b => 1 + plus(b), handel = T => T && T.id && L().some(l => l.w && [l.a, l.b].some(i => { const b = haus(i); return b && stadt(b) === T.id; }));

  /* ---------- Strassen ---------- */
  const platz = b => { const T = G.towns.find(t => t.id === stadt(b)); return T ? (T.y + 3) * OM.w + T.x : vorTuer(b); }, boden = k => !SOLID.has(gB(OM, k)) && !(oB(OM, k) && oB(OM, k).k === 'block'), feld = k => { const b = occ.get(k); return (!b || feuer(b) && !sperrt(b, k % OM.w, k / OM.w | 0)) && boden(k); };
  // Startkachel: vor der Tuer. Ist dort kein Platz (bei Feldern kommt das vor), irgendeine freie Kachel am Rand, am liebsten mit Weg
  function tuer(b) { if (b.t === 'zentrum') return platz(b); const v = vorTuer(b); if (feld(v)) return v; const s = BUILD[b.t].s, W = OM.w, R = []; for (let i = 0; i < s; i++) R.push((b.y + s) * W + b.x + i, (b.y + i) * W + b.x - 1, (b.y + i) * W + b.x + s, (b.y - 1) * W + b.x + i); return R.find(k => pathTiles.has(k) && feld(k)) || R.find(feld) || v; }
  // Handelsstrasse zwischen zwei Staedten auf derselben Karte: Eckpunkte, leer = kein Landweg
  function suche(a, b) { const m = Gate.mapOf(a.m || 'erde'); if (!m || m !== OM) return []; const P_ = Wege.strasse(OM, platz(a), platz(b), feld, k => !!oB(OM, k), pathTiles, { max: 90000, r: 1e9 }); return P_ ? ecken(P_) : []; }
  const ecken = P_ => P_.filter((k, i) => !i || i === P_.length - 1 || P_[i + 1] - k !== k - P_[i - 1]);
  const strecke = E => { const o = []; for (let i = 0; i + 1 < E.length; i++) { const d = E[i + 1] - E[i], s = Math.abs(d) >= OM.w ? Math.sign(d) * OM.w : Math.sign(d); for (let k = E[i]; k !== E[i + 1]; k += s) o.push(k); } if (E.length) o.push(E[E.length - 1]); return o; };
  // Wird nach dem normalen Wegenetz aufgerufen. Traegt Kacheln in pathTiles ein und merkt sich Hauptstrassen (breiter) und den Verlauf je Verbindung
  let alt = { s: '' };
  function strassen() {
    OM.haupt = pathTiles.haupt = new Map(); OM.vw = new Map(); if (!G.vbd || !G.vbd.length) return; if (Netz.leiter()) { const da = new Set(G.b.map(b => b.id)); for (const l of G.vbd.slice()) if (!da.has(l.a) || !da.has(l.b)) G.vbd.splice(G.vbd.indexOf(l), 1); }
    const s = G.seed + (OM.id || 'erde') + G.age + G.vbd.map(l => l.id).join() + '|' + G.b.map(b => b.id + ',' + b.x + ',' + b.y).join(), W = OM.w; if (alt.s !== s || alt.m !== OM) {
      const E = []; for (const l of G.vbd) {
        const a = haus(l.a), b = haus(l.b); if (!a || !b || !onMap(a) || !onMap(b)) continue; let P_ = null; if (l.w) { if (l.w.length) { P_ = strecke(l.w); if (P_.some((k, i) => i > 3 && i < P_.length - 4 && occ.has(k) && !feld(k)) && Netz.leiter()) { l.w = suche(a, b); P_ = strecke(l.w); } } }
        else { const T = G.towns.find(t => t.id === stadt(a)); if (T) P_ = Wege.strasse(OM, tuer(a), tuer(b), feld, k => !!oB(OM, k), pathTiles, { max: 9000, r: townR(T) + 5, x: T.x, y: T.y }); }
        if (P_ && P_.length) { E.push([l.id, P_]); for (const k of P_) if (feld(k)) pathTiles.add(k); }
      } alt = { s, m: OM, E };
    }
    for (const [id, P_] of alt.E) { OM.vw.set(id, P_); for (const k of P_) if (feld(k)) { pathTiles.add(k); OM.haupt.set(k, 1); } }
  }

  /* ---------- Traeger auf den Strassen ---------- */
  let cx = null, tm = 0; const lage = (P_, f) => { const n = P_.length - 1, i = Math.min(n, Math.floor(f * n)), j = Math.min(n, i + 1), r = f * n - i, W = OM.w, X = k => (k % W) * 16 + 8, Y = k => (k / W | 0) * 16 + 10; return { x: X(P_[i]) + (X(P_[j]) - X(P_[i])) * r, y: Y(P_[i]) + (Y(P_[j]) - Y(P_[i])) * r, dx: X(P_[j]) - X(P_[i]), dy: Y(P_[j]) - Y(P_[i]) }; };
  function mal(o) {
    const { x, y, dx, dy, id, r, last } = o, d = dx > 0 ? 2 : dx < 0 ? 3 : dy < 0 ? 1 : 0, im = Sprites.person(era(), d, (tm * 6 + id | 0) % 4, lookOf({ id: id * 5 + 3, n: '' })), X = Math.round(x * 2), Y = Math.round(y * 2); cx.drawImage(Sprites.shadow(11, 4), X - 11, Y - 2); cx.drawImage(im, X - (im.width >> 1), Y - im.height + 4);
    if (last) { const c = RES[r].c; cx.fillStyle = '#1c0d0a'; cx.fillRect(X - 9, Y - 32, 18, 12); cx.fillStyle = c[0]; cx.fillRect(X - 7, Y - 30, 14, 8); cx.fillStyle = c[1]; cx.fillRect(X - 7, Y - 30, 14, 2); }
  }
  function listen(add, see, c, t) {
    if (!G.vbd || !G.vbd.length || M !== OM || !OM.vw) return; cx = c; tm = t; for (const l of G.vbd) { if (l.w) continue; const P_ = OM.vw.get(l.id); if (!P_ || P_.length < 3) continue; const a = haus(l.a), b = haus(l.b); if (!a || !b) continue;
      const z = P_.length * 2 * .42 + 5, f = (G.time + l.id * 3.7) % z / z * 2, hin = f < 1, q = Math.min(1, Math.max(0, (hin ? f : 2 - f) * 1.1 - .05)); if (q <= 0 || q >= 1) continue; const s = hin ? a : b, r = isProd(s.t) && s.p, p = lage(P_, q); if (!hin) { p.dx = -p.dx; p.dy = -p.dy; } if (see(p.x * 2 - 30, p.y * 2 - 70, 60, 80)) add(p.y, mal, { ...p, id: l.id, r, last: r && RES[r] }); }
  }
  // Ein Wagen zwischen zwei Staedten faehrt auf der Handelsstrasse
  function wagen(T, f) { if (!OM || !OM.vw || !G.vbd) return null; for (const l of G.vbd) if (l.w && l.w.length) { const a = haus(l.a), b = haus(l.b), P_ = OM.vw.get(l.id); if (!a || !b || !P_) continue; if (stadt(a) === T.id && !stadt(b)) return lage(P_, f); if (stadt(b) === T.id && !stadt(a)) { const p = lage(P_, 1 - f); p.dx = -p.dx; return p; } } return null; }

  /* ---------- Fenster eines Gebaeudes ---------- */
  const { btn, ic, A } = UI.kit, pc = x => '+' + Math.round(x * 100) + ' %';
  function karte(b) {
    if (!offen()) return ''; const V = von(b), p = plus(b), moeglich = isProd(b.t) || b.t === 'zentrum' && G.towns.length > 1; if (!V.length && !moeglich) return '';
    return `<div class="card"><div class="row wrap"><h3 class="grow">Verbindungen: ${V.length} von ${viele(b)}</h3>${btn('vbauf', b.id, 'Auf der Karte verbinden')}</div>${p ? `<p class="ok">${pc(p)} ${tr('durch gute Straßen')}</p>` : isProd(b.t) ? '<p class="dim">Verbinde diesen Betrieb mit Gebäuden, die gut zu ihm passen. Dann schafft er mehr.</p>' : ''}</div>`;
  }
  Object.assign(A, { vbauf: v => { const b = haus(+v); if (b) Karte.verbinden(b); }, vbopen: () => Karte.verbinden(), vbja: v => { const [a, b] = v.split(':').map(i => haus(+i)); if (a && b) verbinde(a, b); }, vbweg: v => trenne(+v), vballein: v => { const T = G.towns.find(t => t.id === +v); if (T) allein(T); } });
  return { offen, L, von, hat, haus, viele, nutzen, warum, preis, verbinde, trenne, vorschlag, allein, plus, faktor, handel, strassen, listen, wagen, karte, pc };
})();
window.Verbund = Verbund;
