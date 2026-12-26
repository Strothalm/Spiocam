'use strict';
/* Fremde Staedte auf der Heimatwelt, jede mit eigenem Herrscher. Man kann sie im Kampf stuerzen oder das Volk fuer sich gewinnen.
   G.kg[id] = { x, y Mittelpunkt, b Haeuser [Art, x, y, Spielart], st 0 Frieden, 1 Kampf, 2 gestuerzt, r Rueckhalt 0..100, n Geschenke, s gesehen, t letzter Augenzeuge, kk Herrscher steht im Feld }
   Der erste Koenig der Heimat (KOENIGE) steht in G.kg. Sonst regiert in jedem Feld aus 5 x 5 Gebieten hoechstens einer, auf jeder Welt: Kennung "~rx_ry" oder "welt~rx_ry".
   Diese ergeben sich ganz aus Seed und Lage; in G.kg kommen sie erst, wenn man dort etwas veraendert (ohne b).
   Haeuser der sechs stehen in G.kg, damit im Mehrspieler alle dieselbe Stadt sehen. Nach dem Sieg wird daraus eine ganz normale Stadt in G.towns. */
Object.assign(MOBINFO, {
  soldat: { hp: 1.4, sp: 34, dmg: 1, n: 'Stadtwache', man: 1 }, schuetz: { hp: .9, sp: 30, dmg: .8, rng: 115, n: 'Bogenschütze', man: 1 },
  koenig: { hp: 13, sp: 27, dmg: 1.35, boss: 1, brut: 'soldat', n: 'König', man: 1 }, koenigin: { hp: 11, sp: 30, dmg: 1.2, rng: 140, boss: 1, brut: 'schuetz', n: 'Königin', man: 1 },
});
// e = Zeitalter, ab dem sich die Stadt wehren kann wie du; w = Zahl der Wachen, h = Haeuser, fa = Banner
const KOENIGE = {
  k1: { n: 'Rauhfels', w: 'König Bertold', k: 'koenig', e: 1, fern: [120, 200], wa: 5, h: 5, fa: 1, l: '1-10-6-2-0-3-9-0-7-0-2-0', d: 'Er zählt jeden Abend seine Vorräte. Und jeden Morgen noch einmal.', sagt: 'Drei Scheunen voll, und niemand darf hinein. Sicher ist sicher.', fall: ['Meine Scheunen … Ihr macht sie auf? Einfach so? Für alle?', 'Und trotzdem ist morgen noch etwas da. Das verstehe ich nicht.', 'Was wird jetzt aus mir?'] },
};
// Diese fuenf sitzen in den Feldern rund um die Heimat, siehe wuerfle
const NACHBARN = {
  k2: { n: 'Silberau', w: 'Königin Ragna', k: 'koenigin', e: 2, wa: 7, h: 6, fa: 4, l: '0-3-7-0-2-5-9-2-6-0-0-0', d: 'Sie hat noch nie einen Zweikampf verloren und auch noch nie jemanden um Rat gefragt.', sagt: 'Wer hier regieren will, muss an mir vorbei. Bisher wollte niemand.', fall: ['Du bist an mir vorbei. Das hat noch niemand geschafft.', 'Sie jubeln. Für mich haben sie immer nur geklatscht.', 'Also gut. Sag mir, wohin ich gehen soll.'] },
  k3: { n: 'Dornhafen', w: 'König Odilo', k: 'koenig', e: 3, wa: 9, h: 7, fa: 0, l: '4-5-0-3-0-2-9-3-2-0-0-0', d: 'Bei ihm kostet alles Zoll: die Brücke, der Brunnen und seit Neuestem das Pfeifen.', sagt: 'Willkommen! Das macht dann zwei Münzen fürs Reden.', fall: ['Keine Zölle mehr? Auch nicht aufs Pfeifen?', 'Hörst du das? Die ganze Stadt pfeift. Schief, aber alle zusammen.', 'Verlange bitte nichts dafür, dass ich frage: Was wird aus mir?'] },
  k4: { n: 'Hochwacht', w: 'König Falk', k: 'koenig', e: 5, wa: 11, h: 8, fa: 3, l: '2-0-7-5-5-8-9-7-1-1-2-0', d: 'Seine Türme sehen jeden Feind schon zwei Tage vorher. Freunde sehen sie leider nicht.', sagt: 'Meine Türme haben dich längst gesehen. Die Frage ist, ob ich dich auch gesehen haben will.', fall: ['Zwanzig Jahre lang habe ich in die Ferne geschaut.', 'Und die ganze Zeit stand der Hunger unten vor meiner Tür.', 'Du hast ihn gesehen. Entscheide, was mit mir geschieht.'] },
  k5: { n: 'Salzfurt', w: 'Königin Ilva', k: 'koenigin', e: 6, wa: 12, h: 8, fa: 2, l: '3-3-4-0-4-5-9-5-6-0-0-0', d: 'Sie verspricht jedem alles. Seit elf Jahren. Bekommen hat noch niemand etwas.', sagt: 'Morgen wird alles besser. Das sage ich seit Jahren, und bisher war es immer erst heute.', fall: ['Jetzt ist also morgen.', 'Ich hatte mir so viel vorgenommen. Es stand sogar schon auf einer Liste.', 'Die Liste ist lang. Soll ich helfen, oder soll ich gehen?'] },
  k6: { n: 'Kaltenstein', w: 'König Harm', k: 'koenig', e: 8, wa: 14, h: 8, fa: 5, l: '0-10-7-7-1-8-9-0-3-2-1-0', d: 'Seine Krone ist aus Eis. Er friert ständig und gibt es nicht zu.', sagt: 'Mir ist nicht kalt. Das Zittern ist Absicht.', fall: ['Gut. Ich gebe es zu. Mir war die ganze Zeit kalt.', 'Bei euch brennt ja überall Feuer. Einfach so, für jeden.', 'Dürfte ich mich kurz dazusetzen, bevor du entscheidest?'] },
};
/* Koenigreiche weit draussen: Namen und Eigenheiten werden aus der Lage gewuerfelt */
const REICHE = {
  a: ['Eichen', 'Nebel', 'Silber', 'Raben', 'Gold', 'Wolfs', 'Birken', 'Sturm', 'Morgen', 'Abend', 'Stein', 'Falken', 'Hirsch', 'Mond', 'Sonnen', 'Schilf', 'Kupfer', 'Winter', 'Weiden', 'Donner', 'Bern', 'Lichten', 'Rosen', 'Moor', 'Tannen', 'Kranich', 'Ahorn', 'Funken', 'Quell', 'Dorn'],
  b: ['furt', 'heim', 'au', 'stein', 'hall', 'brück', 'tal', 'berg', 'hafen', 'feld', 'burg', 'grund', 'ried', 'wacht', 'born', 'mark', 'horst', 'steg', 'warte', 'see'],
  m: ['Alrik', 'Berengar', 'Dietmar', 'Egbert', 'Friedwin', 'Gernot', 'Hartwig', 'Isenbart', 'Konrad', 'Leuthold', 'Markwart', 'Notker', 'Ortwin', 'Ruprecht', 'Siegbert', 'Tassilo', 'Ulfried', 'Volkmar', 'Wendelin', 'Yorick', 'Balduin', 'Eckhart', 'Gundolf', 'Roderich'],
  f: ['Adelheid', 'Brunhild', 'Clothilde', 'Edda', 'Frieda', 'Gisela', 'Hedwig', 'Irmgard', 'Jorinde', 'Kunigunde', 'Liutgard', 'Mechthild', 'Notburga', 'Oda', 'Richildis', 'Sieglind', 'Thekla', 'Uta', 'Walburga', 'Yrsa', 'Alwine', 'Gerlind', 'Swanhild', 'Theodora'],
  e: [['Hat eine Karte an der Wand, auf der nur die eigene Burg eingezeichnet ist.', 'Hinter dem Hügel hört die Welt auf. So steht es jedenfalls auf meiner Karte.', 'Es geht hinter dem Hügel weiter? Wie weit denn?'],
    ['Hat das Lachen verboten und muss seitdem ständig heimlich lachen.', 'Lachen ist hier verboten. Warum grinst du? Hör sofort auf, sonst muss ich auch.', 'Endlich. Weißt du, wie anstrengend das war?'],
    ['Lässt jeden Morgen die Sonne wecken. Mit sechs Trompeten.', 'Ohne meine Trompeten ginge hier keine Sonne auf. Probier es ruhig aus.', 'Heute hat niemand geblasen. Und sie ist trotzdem aufgegangen.'],
    ['Sammelt Kronen. Es sind inzwischen vierzehn, und alle drücken.', 'Schwer ist nicht die Krone. Schwer sind vierzehn Kronen.', 'Nimm sie alle. Mein Nacken dankt dir.'],
    ['Traut niemandem, der pünktlich kommt, und keinem, der zu spät kommt.', 'Du bist genau rechtzeitig da. Das macht dich verdächtig.', 'Ich habe allen misstraut. Am meisten mir selbst.'],
    ['Führt seit Jahren Krieg gegen die Krähen auf dem Dach. Die Krähen führen.', 'Bist du auf der Seite der Krähen? Sag die Wahrheit.', 'Die Krähen sitzen schon auf deinem Banner. Ihr habt euch abgesprochen.'],
    ['Lässt sich jeden Abend eine Geschichte erzählen. Das Ende ist verboten.', 'Erzähl mir etwas. Aber hör vor dem Schluss auf.', 'Das war es also. Das Ende. Gar nicht so schlimm.'],
    ['Hat alle Türen der Burg zumauern lassen, bis auf eine. Und die klemmt.', 'Hier kommt keiner herein. Wie bist du hereingekommen?', 'Lass bitte zuerst ein paar Türen einbauen.'],
    ['Zählt Schafe, um einzuschlafen. Es sind die Schafe der Nachbarn.', 'Deine Schafe sind jetzt meine Schafe. Das steht so im Gesetz. In meinem.', 'Die Schafe kennen den Weg nach Hause. Ich habe meinen vergessen.'],
    ['Schreibt an einem Buch über Bescheidenheit. Es hat schon neun Bände.', 'Niemand ist bescheidener als ich. Lies es nach, Band drei.', 'Band zehn schreibe ich lieber über euch.'],
    ['Hat dem Regen einen Brief geschrieben und wartet noch auf Antwort.', 'Wenn der Regen nicht antwortet, bekommt er Hausverbot.', 'Es regnet. Meinst du, das ist die Antwort?'],
    ['Regiert vom Bett aus und findet das sehr modern.', 'Ich empfange nur im Liegen. Setz dich, steh auf, mach, was du willst.', 'Muss ich jetzt aufstehen? Na gut. Fünf Minuten noch.'],
    ['Wollte eigentlich Bäcker werden. Das ganze Schloss riecht nach Brot.', 'Regieren kann jeder. Aber hast du schon einmal Sauerteig geführt?', 'Darf ich die Backstube behalten? Mehr will ich gar nicht.'],
    ['Hat den Wald zum Feind erklärt und seitdem kein Feuerholz mehr.', 'Die Bäume rücken jede Nacht ein Stück näher. Keiner glaubt mir.', 'Die Bäume haben gewonnen. Grüß sie von mir.'],
    ['Besitzt das größte Banner der Welt. Darunter ist es immer dunkel.', 'Siehst du mein Banner? Nein? Du stehst darunter.', 'So hell war es hier noch nie. Ist das immer so, tagsüber?'],
    ['Hat einen Berater, der nur Ja sagt. Der Berater ist ein Papagei.', 'Mein Berater ist derselben Meinung wie ich. Frag ihn ruhig.', 'Er hat Nein gesagt. Zum ersten Mal. Kluges Tier.'],
    ['Verlangt, dass sich alle verbeugen. Auch die Bäume, deshalb der viele Wind.', 'Du stehst zu gerade. Das macht mich nervös.', 'Jetzt verbeuge ich mich. Fühlt sich komisch an. Aber nicht falsch.'],
    ['Hat Angst vor dem Dunkeln und lässt die ganze Stadt nachts singen.', 'Sing etwas, solange du hier bist. Es wird schon dämmrig.', 'Bei euch singen sie, weil sie wollen. Das klingt viel schöner.']],
  z: ['Was wird jetzt aus mir?', 'Sag mir, wohin ich gehen soll.', 'Entscheide du. Ich habe lange genug entschieden.', 'Und nun? Einen Plan für danach hatte ich nie.'],
};
const Koenig = (() => {
  const K = 16, PLAN = ['haus', 'feld', 'haus', 'holz', 'haus', 'bruch', 'haus', 'wache', 'mine', 'haus', 'jagd', 'werk', 'haus', 'wache', 'haus', 'haus'];
  let liste = [], sig = '', sigM = null, leer = 0, takt = 0;
  const infos = new Map(), rohe = new Map(); let rohS = -1;
  const weltVon = i => i.includes('~') ? i.split('~')[0] || 'erde' : 'erde', karte = i => { const w = weltVon(i); return OM && (OM.id || 'erde') === w ? OM : w === 'erde' ? EARTH : null; }, hier = i => M && M.home && (M.id || 'erde') === weltVon(i);
  // Wer in Gebiet rx, ry regiert: fuer dieselbe Lage immer dasselbe
  // Je Feld aus 5 x 5 Gebieten regiert hoechstens einer: von einem Thron zum naechsten sind es zu Fuss rund fuenf Minuten
  const FELD = 5, mitte = 25, regiert = (w, bx, by) => { if (w === 'erde' && bx === mitte && by === mitte) return null; const h = strHash('feld' + G.seed + w + bx + '_' + by); return [bx * FELD + 1 + h % 3, by * FELD + 1 + (h >> 4) % 3]; };
  const thron = (w, rx, ry) => { const q = regiert(w, Math.floor(rx / FELD), Math.floor(ry / FELD)); return !!q && q[0] === rx && q[1] === ry; };
  // Wer hier frueher das Sagen hatte: der Thron dieses Feldes
  const herrVon = (w, rx, ry) => { const q = regiert(w, Math.floor(rx / FELD), Math.floor(ry / FELD)); return q ? info((w === 'erde' ? '' : w) + '~' + q[0] + '_' + q[1]) : info('k1'); };
  function wuerfle(w, rx, ry) {
    if (w === 'erde') { const a = Math.floor(rx / FELD) - mitte, b = Math.floor(ry / FELD) - mitte, n = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].findIndex(q => q[0] === a && q[1] === b), z = n < 0 ? 9 : (n + G.seed % 8) % 8; if (z < 5) return NACHBARN['k' + (z + 2)]; }
    const r = rng((G.seed + strHash('reich' + w + rx + '_' + ry)) >>> 0), eins = L => L[r() * L.length | 0], fern = Math.hypot(rx - 127.5, ry - 127.5) * 256, frau = r() < .5, e = w === 'erde' ? Math.min(11, Math.max(2, Math.round(2 + Math.min(5, fern / 700) + r() * 4))) : Math.min(11, weltOf(w).lv + (r() * 2 | 0)), q = eins(REICHE.e), n = eins(REICHE.a) + eins(REICHE.b);
    const o = { n: n.replace(/(.)\1\1/, '$1$1'), w: (frau ? 'Königin ' : 'König ') + eins(frau ? REICHE.f : REICHE.m), k: frau ? 'koenigin' : 'koenig', e, wa: 6 + Math.round(e * .8 + r() * 3), h: 5 + (r() * 4 | 0), fa: r() * 6 | 0, l: Figures.randomLook(r, true), d: q[0], sagt: q[1], fall: [q[2], eins(REICHE.z)] }; return w === 'erde' ? o : Sprache.reich(o, w, rx, ry);
  }
  const info = i => { if (KOENIGE[i]) return KOENIGE[i]; if (!i || !i.includes('~')) return undefined; const k = i + G.seed; if (!infos.has(k)) { const [rx, ry] = i.split('~')[1].split('_').map(Number); infos.set(k, wuerfle(weltVon(i), rx, ry)); } return infos.get(k); };
  // Unberuehrter Zustand aus dem Gebiet; null, wenn die Karte dazu gerade nicht geladen ist
  function roh(i) {
    if (rohS !== G.seed) { rohe.clear(); rohS = G.seed; } if (!i.includes('~')) return null; if (rohe.has(i)) return rohe.get(i); const m = karte(i); if (!m || !m.weit) return null; const [rx, ry] = i.split('~')[1].split('_').map(Number), R = m.weit.gebiet(rx, ry), k = R && R.kg; if (!k) return null;
    const v = { x: k.x, y: k.y, b: k.b, st: 0, r: 0, n: 0, s: 1, t: 0, kk: 0 }; rohe.set(i, v); return v;
  }
  const hol = i => (G.kg && G.kg[i]) || roh(i) || undefined, haus = i => { const k = G.kg[i]; return k && k.b || (roh(i) || { b: [] }).b; }, nimm = i => { if (G.kg[i]) return G.kg[i]; const q = roh(i); if (!q) return null; const { b, ...k } = q; return G.kg[i] = k; };
  // Alle auf der Karte, auf der gerade gespielt wird: die der Heimat, die wachen Gebiete und jedes, in dem schon etwas geschah
  const alle = () => { if (!G || !G.kg || !OM) return []; const w = OM.id || 'erde', L = Object.keys(G.kg).filter(i => weltVon(i) === w && (KOENIGE[i] || i.includes('~') && (G.kg[i].st > 1 || roh(i)))); if (OM.weit) for (const R of OM.weit.an()) if (R.kg && !G.kg[R.kg.id]) L.push(R.kg.id); return L; };
  // Fremde Staedte sind immer genau so weit wie du, damit nichts vor seiner Zeit herumsteht
  const zeit = i => Math.min(11, Math.max(0, G.age)), kraft = i => Math.max(info(i).e, Math.min(Math.max(0, G.age), G.gear.weapon));
  const wachen = i => Math.max(2, Math.round((info(i).wa + Math.floor(Math.max(0, G.age - info(i).e) / 3)) * (1 - hol(i).r * .006)));
  const stufe = (t, e) => t === 'zentrum' ? e + 1 : BUILD[t].maxL ? 1 : Math.max(1, (e - BUILD[t].u) * LV + 2);
  const platz = i => { const k = hol(i); return { x: k.x * K + 8, y: (k.y + 3) * K + 10 }; };

  // Stadtplan: Halle in der Mitte, Haeuser dicht darum, Platz davor bleibt frei
  function plane(x, y, hz, boden, platzDa, i, plan = PLAN, R_ = 12) {
    const zu = new Set(), v = [], legt = (t, X, Y) => { const s = BUILD[t].s; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) zu.add((Y + b) * 65536 + X + a); v.push([t, X, Y, 0]); }; legt('zentrum', x - 2, y - 2);
    let h = 0; for (const t of plan) {
      if (t === 'haus' && ++h > hz) continue; const s = BUILD[t].s; let at = null, bd = 1e9;
      for (let Y = y - 13; Y <= y + 12; Y++) for (let X = x - 14; X <= x + 13; X++) {
        const d = Math.hypot(X + s / 2 - x, (Y + s / 2 - y) * 1.15) + Art.hash(X, Y, G.seed % 9973) * 3 + (t === 'wache' ? -Math.hypot(X - x, Y - y) * 1.9 + 14 : t === 'feld' || t === 'mine' ? 2 : 0); if (d >= bd || Math.hypot(X + s / 2 - x, Y + s / 2 - y) > R_) continue;
        let frei = true; for (let b = -1; b <= s && frei; b++) for (let a = -1; a <= s && frei; a++) { const X_ = X + a, Y_ = Y + b, innen = a >= 0 && b >= 0 && a < s && b < s; if (zu.has(Y_ * 65536 + X_) || (innen || b === s) && !boden(X_, Y_) || Y_ > y + 1 && Y_ < y + 7 && Math.abs(X_ - x) < 4) frei = false; }
        if (frei && platzDa(X, Y, s)) { bd = d; at = [X, Y]; }
      }
      if (at) legt(t, ...at);
    }
    // Nachbarhaeuser sollen verschieden aussehen
    const nah = {}; v.forEach((q, n) => { const L = nah[q[0]] = nah[q[0]] || []; q[3] = Forms.waehle(q[0], L.map(o => [o[3], Math.hypot(o[1] - q[1], o[2] - q[2]) / 4]), n + i * 7); L.push(q); });
    return v;
  }

  /* ---------- Einmal gruenden: Lage und Haeuser haengen nur von Karte und Staedten ab ---------- */
  function gruende() {
    const A = EARTH.weit.A, m = { ...EARTH.weit.k, f: EARTH.f.map(f => ({ t: f.t, x: f.x - A * K, y: f.y - A * K })), deco: EARTH.deco.map(f => ({ x: f.x - A * K, y: f.y - A * K })) }, W = m.w, C = W / 2, r = rng(G.seed + 9091), ok = reach(m, C, C + 3, n => m.g[n] > 1), kg = {}, da = [], T = G.towns.filter(t => t.m === 'erde').map(t => ({ x: t.x - A, y: t.y - A })), a0 = r() * 6.283;
    const boden = (x, y) => { const n = y * W + x; return x > 3 && y > 3 && x < W - 4 && y < m.h - 4 && ok[n] && !(m.o[n] && m.o[n].k === 'block'); };
    const gut = (x, y) => { let c = 0; for (let b = -11; b <= 11; b++) for (let a = -11; a <= 11; a++) if (a * a + b * b < 122 && boden(x + a, y + b)) c++; return c / 377; };
    Object.keys(KOENIGE).forEach((id, i) => { const I_ = KOENIGE[id];
      let best = null; for (const [fern, eng] of [[34, .9], [30, .5], [26, 2]]) {
        for (let n = 0; n < 900; n++) {
          const w = a0 + i * 2.4 + (r() - .5) * eng * 2, d = I_.fern[0] + r() * (I_.fern[1] - I_.fern[0]), x = C + Math.cos(w) * d | 0, y = C + Math.sin(w) * d | 0; if (!boden(x, y) || !boden(x, y + 3)) continue;
          if (T.some(t => Math.hypot(t.x - x, t.y - y) < fern + 8) || da.some(t => Math.hypot(t[0] - x, t[1] - y) < 34) || m.f.some(f => Math.hypot(f.x / K - x, f.y / K - y) < (f.t === 'camp' ? 17 : f.t === 'ruine' || f.t === 'tempel' ? 21 : f.t === 'chest' ? 5 : 14)) || m.deco.some(f => Math.hypot(f.x / K - x, f.y / K - y) < 14)) continue;
          const v = gut(x, y); if (!best || v > best[2]) best = [x, y, v];
        }
        if (best && best[2] > .72) break;
      }
      if (!best || best[2] < .5) return; const [x, y] = best; da.push(best);
      const v = plane(x, y, KOENIGE[id].h, boden, (X, Y, s) => !m.f.some(f => f.x / K > X - 1.5 && f.x / K < X + s + 1.5 && f.y / K > Y - 1.5 && f.y / K < Y + s + 2.5), i);
      for (const q of v) { q[1] += A; q[2] += A; }
      kg[id] = { x: x + A, y: y + A, st: 0, r: 0, n: 0, s: 0, t: 0, kk: 0, b: v };
    });
    G.kg = kg;
  }
  function init() { liste = []; sig = ''; leer = 0; rohe.clear(); if (!G.kg) gruende(); if (!Netz.an) for (const i in G.kg) if (G.kg[i].st === 1) Object.assign(G.kg[i], { st: 0, kk: 0 });
    for (const i in KOENIGE) if (G.kg[i]) for (let b = -2; b <= 5; b++) for (let c = -5; c <= 5; c++) if (Math.hypot(c, b * 1.3 - 1.5) < 5.6) EARTH.weit.leer(G.kg[i].x + c, G.kg[i].y + 3 + b); }   // der Platz vor dem Thron bleibt frei

  /* ---------- Was davon auf der Karte steht ---------- */
  const kennung = m => (m.id || 'erde') + ':' + alle().map(i => i + (hol(i).st > 1 ? 'x' : zeit(i) + (hol(i).st ? 'k' : ''))).join() + '|' + Dorf.kennung(m) + '|' + G.seed, neu = () => !!OM && !!OM.weit && kennung(OM) !== sig;
  function haeuser() {
    const m = OM; if (!m || !m.weit) return liste = []; const L = alle(), s = kennung(m); if (s === sig && m === sigM) return liste; sig = s; sigM = m; liste = [];
    const weg = q => !q.kg && !q.df || q.t === 'fund'; m.f = m.f.filter(weg); m.deco = (m.deco || []).filter(weg); m.folk = (m.folk || []).filter(weg);
    for (const id of L) {
      const k = hol(id), I = info(id), e = zeit(id), p = platz(id);
      if (k.st > 1) continue;
      haus(id).forEach(([t, x, y, v], n) => { if (abZeit(t) <= e) liste.push({ id: 5e6 + strHash(id) % 1000 * 100 + n, kg: id, t, x, y, v, l: stufe(t, e) }); });
      m.f.push({ t: 'burg', kg: id, id: 'burg' + id, x: p.x, y: p.y, r: 38 }); if (unruhig()) for (const s of [-1, 1]) m.deco.push({ kg: id, k: 'fahne', a: I.fa, x: p.x + s * 44, y: p.y - 2 });
      const leute = (n, o, R) => { for (let i = 0, z = 0; i < n && z < 90; z++) { const a = Art.hash(z, n, k.x) * 6.283, d = R + Art.hash(z, n, k.y) * 90, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * .8, tx = x >> 4, ty = y >> 4; if (SOLID.has(gB(m, ty * m.w + tx)) || oB(m, ty * m.w + tx) || liste.some(b => tx >= b.x && tx < b.x + BUILD[b.t].s && ty >= b.y && ty < b.y + BUILD[b.t].s)) continue; m.folk.push({ kg: id, mensch: 1, x, y, hx: x, hy: y, w: Art.hash(z, 5, 1) * 4, vx: 0, vy: 0, go: 0, fr: 0, d: 0, ...o(i) }); i++; } };
      if (!k.st) { leute(5 + I.h, () => ({}), 24); if (unruhig()) leute(Math.min(8, I.wa), i => ({ sol: i % 3 === 2 ? 'schuetz' : 'soldat' }), 46); }
    }
    Dorf.haeuser(m, liste, stufe);
    return liste;
  }

  /* ---------- Kampf ---------- */
  const frei = (x, y) => !solid(x >> 4, y >> 4) && !raumAt(x >> 4, y >> 4), meine = i => M.mobs.filter(m => m.kg === i);
  function stelle(id, k, x, y, o) { const m = Object.assign(mkMob(k, x, y, kraft(id)), { feind: 1, kg: id, angry: 1 }, o); M.mobs.push(m); return m; }
  function warum(id) { const k = hol(id); return !unruhig() ? 'Hier wohnen Fremde. Noch wollen sie unter sich bleiben. Komm in der Bronzezeit wieder.' : k.st === 1 ? 'Der Kampf läuft schon.' : !hier(id) || !k || Math.hypot(platz(id).x - P.x, platz(id).y - P.y) > 420 ? 'Dafür musst du in der Stadt sein.' : ''; }
  function krieg(id) {
    const w = warum(id); if (w) return UI.toast(w); const k = nimm(id); if (k.st) return; const p = platz(id), heer = Krieg.stelleAuf({ m: M, kg: id, ort: info(id).n, volk: k.r >= 80 ? 5 : k.r >= 40 ? 3 : 0 }), n = Math.min(26, wachen(id) + Math.round(heer * .75)); Object.assign(k, { st: 1, kk: 0, t: Math.round(G.time) }); leer = 0; rebuild();
    for (let i = 0, z = 0; i < n && z < 400; z++) { const a = Math.random() * 6.283, d = 60 + Math.random() * 110, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * .85; if (!frei(x, y) || Math.hypot(x - P.x, y - P.y) < 62) continue; stelle(id, i % 3 === 2 ? 'schuetz' : 'soldat', x, y); i++; }
    // Wer mitkommt: Leute aus deinen Trupps und, bei genug Rueckhalt, Buerger der Stadt
    const L = G.cit.filter(c => c.j <= -10 || c.j === -1).slice(0, 3); for (let i = 0; i < (k.r >= 80 ? 2 : k.r >= 40 ? 1 : 0); i++) L.push({ id: k.x * 7 + i * 5, n: 'x', h: i }); Gate.gefolge(heer ? [] : L.slice(0, 4));
    UI.close(); snd('horn'); UI.toast(tr('Die Wachen von {S} greifen zu den Waffen!').replace('{S}', info(id).n), 'star');
  }
  function friede(id, still) { const k = hol(id); if (!k || k.st !== 1) return; Object.assign(k, { st: 0, kk: 0 }); M.mobs = M.mobs.filter(m => m.kg !== id || m.ow); Gate.gefolge([]); rebuild(); if (!still) UI.toast(tr('{S} schließt die Tore wieder. Du kannst es jederzeit noch einmal versuchen.').replace('{S}', info(id).n)); }
  function tot(m, drop) {   // laeuft bei dem, der den Gegner fuehrt
    const id = m.kg, k = G.kg[id]; if (!k) return; drop('wissen', amount('wissen', .3, Math.max(0, G.age))); if (k.st !== 1) return;
    if (MOBINFO[m.k].boss) return sieg(id); const rest = meine(id).filter(q => !MOBINFO[q.k].boss).length; if (rest > 2 || k.kk) return;
    k.kk = 1; const p = platz(id), I = info(id); let x = p.x, y = p.y - 6; for (let z = 0; z < 60 && !frei(x, y); z++) { x = p.x + (Math.random() - .5) * 120; y = p.y + Math.random() * 60; } stelle(id, I.k, x, y, { name: tr(I.w), boss: 1 }); burst(x, y - 10, '#ffd45c', 30); snd('horn'); UI.toast(tr(I.w) + tr(' stellt sich dir selbst!'), 'star');
  }

  /* ---------- Sieg: aus der fremden Stadt wird deine ---------- */
  function sieg(id, friedlich) {
    const k = nimm(id), I = info(id); if (!k || k.st > 1) return; const w = weltVon(id), e = zeit(id), a = Math.max(0, G.age); k.st = 2; M.mobs = M.mobs.filter(m => m.kg !== id); Gate.gefolge([]);
    const T = { id: G.nid++, m: w, x: k.x, y: k.y, n: I.n, kg: id }; G.towns.push(T); const neu = [];
    for (const [t, x, y, v] of haus(id)) { if (abZeit(t) > e) continue; const b = { id: G.nid++, t, x, y, v, l: t === 'zentrum' ? a + 1 : Math.max(1, Math.min(stufe(t, e), maxLevel(t, Math.max(0, bauStufe(t))))), c: T.id }; if (w !== 'erde') b.m = w; G.b.push(b); neu.push(b); if (isProd(t)) b.p = t === 'feld' || t === 'jagd' ? 'nahrung' : pickList(b)[0]; }
    // Die Buerger bringen ihre Haeuser mit und arbeiten weiter
    const n = Math.max(4, Math.round(neu.reduce((s, b) => s + (b.t === 'haus' ? homeCap(b.l) : 0), 0) * .8)), da = new Set(G.cit.map(c => c.n)), pool = NAMES.filter(q => !da.has(q)), jobs = neu.filter(b => isProd(b.t) && b.p).sort((x, y) => (y.p === 'nahrung') - (x.p === 'nahrung')).flatMap(b => Array(slots(b.l)).fill(b.id));
    for (let i = 0; i < n; i++) { const nm = pool.length ? pool.splice(Math.random() * pool.length | 0, 1)[0] : NAMES[Math.random() * NAMES.length | 0] + ' ' + (G.nid % 90 + 2); G.cit.push({ id: G.nid++, n: nm, h: Math.random() * 4 | 0, j: jobs[i] || null, xp: 60 * e }); }
    const L = { nahrung: amount('nahrung', 10, a), wissen: amount('wissen', 6, a) }; for (const r of Object.keys(MATS[a]).filter(r => G.seen[r]).slice(0, 3)) L[r] = amount(r, 6, a); for (const r in L) gain(r, L[r], true);
    G.st.kg = (G.st.kg || 0) + 1; rebuild(); unstick(); snd('sieg'); save(); Netz.ev({ a: 'kg', id, n }); gefallen(id, n, friedlich, () => urteil(id, e));
  }
  // Film und Nachricht: bei allen, die mitspielen
  function gefallen(id, n, friedlich, danach) { const I = info(id); if (!I) return; UI.toast(tr('{S} gehört jetzt zu dir. {N} Bürger schließen sich an!').replace('{S}', I.n).replace('{N}', n), 'people'); const f = () => { if (danach) danach(); }; if (scene && !danach) return; Films.play('sturz', { id, frei: friedlich, e: zeit(id) }, f); }
  function urteil(id, e) {
    const I = info(id), a = Math.max(0, G.age); UI.say({ w: I.w, x: e, look: I.l, t: I.fall, pick: [
      ['Bleib und hilf uns', () => { G.cit.push({ id: G.nid++, n: tr(I.w).split(' ').pop(), h: I.l, j: null, xp: 120 * (e + 1) }); UI.toast(tr('{K} arbeitet jetzt wie alle anderen. Und ist erstaunlich gut darin.').replace('{K}', tr(I.w)), 'people'); save(); }],
      ['Geh in Frieden', () => { const w = amount('wissen', 10, a); gain('wissen', w, true); UI.toast(tr('{K} zieht weiter und lässt euch die alten Schriften da: +{N} Wissen').replace('{K}', tr(I.w)).replace('{N}', fmt(w)), 'wissen'); save(); }]] });
  }

  /* ---------- Das Volk gewinnen ---------- */
  const wunsch = id => { const a = Math.max(0, G.age), L = Object.keys(MATS[Math.max(0, a - (a > 1))]).filter(r => G.seen[r] && r !== 'feuerstein'), h = strHash(id + a); return ['nahrung', ...new Set([L[h % L.length], L[(h + 1) % L.length]])].filter(Boolean); };
  const preis = (id, r) => ({ [r]: amount(r, 2.2 * (1 + hol(id).n * .1) * (r === 'nahrung' ? 1.3 : 1), Math.max(0, G.age)) }), mehr = (id, n) => { const k = nimm(id); k.r = Math.min(100, k.r + n); };
  function schenke(id, r) { const k = nimm(id); if (!k || k.st || k.r >= 100 || warum(id)) return UI.toast(warum(id) || 'Mehr Rückhalt geht nicht.'); if (!pay(preis(id, r))) return UI.toast('Dafür fehlt noch Material.'); k.n++; mehr(id, 8); snd('good'); sig = ''; haeuser(); burst(P.x, P.y - 10, '#ffd45c', 14); }
  function aufstand(id) { const k = hol(id); if (!k || k.st || k.r < 100 || warum(id)) return; UI.close(); sieg(id, 1); }
  // Wer Raeuber in der Naehe vertreibt, wird in der Stadt beliebt
  function lager(f) { const L = alle().filter(i => !hol(i).st && hol(i).r < 100).map(i => [i, Math.hypot(hol(i).x - f.x / K, hol(i).y - f.y / K)]).sort((a, b) => a[1] - b[1])[0]; if (!L || L[1] > 60) return; mehr(L[0], 12); UI.toast(tr('In {S} spricht man gut über dich: +12 Rückhalt').replace('{S}', info(L[0]).n), 'people'); }

  /* ---------- Laufend ---------- */
  const gesehen = i => KOENIGE[i] ? G.kg[i].s : G.opened['kg' + i];
  function tick(dt) {
    if (!G.kg) return; for (const i in G.kg) if (G.kg[i].st === 1 && Netz.leiter() && G.time - G.kg[i].t > 14) friede(i, !hier(i)); if (!M.home) return;
    for (const id of alle()) {
      const k = hol(id), d = Math.hypot(platz(id).x - P.x, platz(id).y - P.y); if (d > 2600) continue; if (k.st === 1 && !G.kg[id]) continue;
      if (k.st < 2 && d < (KOENIGE[id] ? 330 : 420) && !gesehen(id)) { if (KOENIGE[id]) k.s = 1; else G.opened['kg' + id] = 1; UI.toast(unruhig() ? tr('{S}. Hier herrscht {K}.').replace('{S}', info(id).n).replace('{K}', tr(info(id).w)) : tr('{S}. Hier wohnen Fremde.').replace('{S}', info(id).n), 'home'); snd(unruhig() ? 'horn' : 'talk'); }
      if (k.st === 1) { if (d < 800) { if (G.time - k.t > 4) k.t = Math.round(G.time); if (M.mobs.some(m => m.kg === id)) leer = 0; else if ((leer += dt) > 8) { leer = 0; friede(id); } } }
      else if (M.mobs.some(m => m.kg === id && !m.ow)) M.mobs = M.mobs.filter(m => m.kg !== id || m.ow);
    }
  }
  const nah = (x, y, r) => alle().some(i => hol(i).st < 2 && Math.hypot(hol(i).x - x, hol(i).y - y) < r);
  return { thron, herrVon, regiert: (w, rx, ry) => regiert(w, Math.floor(rx / FELD), Math.floor(ry / FELD)), init, neu, alle, hol, nimm, haeuser, zeit, kraft, wachen, platz, warum, krieg, friede, tot, sieg, gefallen, wunsch, preis, schenke, aufstand, lager, tick, nah, info, plane, wuerfle, weltVon, gesehen, haus };
})();
window.Koenig = Koenig;

/* ---------- Figuren ---------- */
{
  const Q = Art.RAMP, { Buf } = Art, INK = '#1c0d0a', hell = Q.gold;
  const mann = (b, f, rock, haut, o = {}) => { b.rect(12 + f * 2, 29, 4, 8, rock[1]).rect(19 - f * 2, 29, 4, 8, rock[0]).rect(11 + f * 2, 36, 5, 2, INK).rect(19 - f * 2, 36, 5, 2, INK); for (let q = 0; q < 14; q++) { const w = 7 + q * .12; b.tex(17 - w, 17 + q, w * 2, 1, rock, a => .8 - a * .035 - q * .015); } b.rect(9, 27, 17, 2, o.gurt || Q.hide[1]).ball(17, 11, 7, 6.6, haut); };
  const herr = (f, frau) => {
    const b = new Buf(56, 62), M_ = frau ? Q.purple : Q.red; b.shadow(27, 57, 17, 4); for (let q = 0; q < 34; q++) { const w = 9 + q * .3; b.tex(26 - w, 22 + q, w * 2, 1, M_, a => .78 - a / (w * 2) * .5 - (Math.abs((a + f * 2) % 8) < 1 ? .12 : 0)); } b.rect(18 + f * 2, 50, 6, 7, INK).rect(29 - f * 2, 50, 6, 7, INK);
    for (let q = 0; q < 24; q++) { const w = 7 + q * .12; b.tex(27 - w, 24 + q, w * 2, 1, frau ? Q.white : Q.blue, a => .85 - a * .035 - q * .012); } b.rect(20, 39, 15, 3, hell[3]).rect(26, 39, 3, 3, hell[5]).tex(14, 21, 27, 6, Q.white, (a, c) => a % 5 === 2 && c > 1 ? .1 : .95 - c * .08);
    b.ball(27, 14, 8, 8, Q.skin1).rect(25, 13, 2, 3, INK).rect(31, 13, 2, 3, INK); if (frau) b.ball(19, 17, 4, 9, Q.straw).ball(35, 17, 3, 8, Q.straw).ball(26, 8, 8, 4, Q.straw); else b.ball(27, 20, 6, 5, Q.metal).rect(25, 18, 5, 1, INK);
    b.rect(18, 4, 18, 4, hell[3]).rect(18, 4, 18, 1, hell[5]); for (let i = 0; i < 4; i++) b.rect(18 + i * 5, 0, 3, 5, hell[4]).rect(19 + i * 5, 0, 1, 2, i & 1 ? Q.red[4] : Q.teal[4]);
    if (frau) { for (let i = -15; i <= 15; i++) b.set(47 - i * i * .035, 32 + i, Q.wood[4]).set(46 - i * i * .035, 32 + i, Q.wood[2]); b.line(39, 17, 39, 47, Q.white[4]).line(28, 32, 50, 32, hell[4]); } else b.line(40, 40, 52, 12, Q.metal[5], 3).line(41, 40, 53, 12, Q.metal[3]).rect(36, 38, 9, 3, hell[4]).rect(38, 41, 3, 5, Q.hide[2]);
    return b.outline(.4);
  };
  WArt.MOB.soldat = f => { const b = new Buf(42, 42); mann(b, f, Q.blue, Q.skin1, { gurt: hell[3] }); b.ball(17, 8, 8, 6, Q.metal, { lo: .2 }).rect(9, 9, 17, 2, Q.metal[2]).rect(16, 1, 3, 4, Q.red[3]).rect(18, 11, 2, 2, INK).rect(22, 11, 2, 2, INK).rect(15, 18, 5, 8, hell[3]).ball(9, 25, 6, 7, Q.log).ball(9, 25, 4, 5, Q.red).rect(8, 23, 3, 4, hell[4]).line(28, 38, 34, 4, Q.wood[3], 2).line(34, 4, 35, 0, Q.metal[5], 2); return b.outline(.38); };
  WArt.MOB.schuetz = f => { const b = new Buf(40, 42); mann(b, f, Q.leafS, Q.skin2, { gurt: hell[2] }); b.ball(17, 7, 8, 5, Q.leafU).rect(8, 9, 19, 2, Q.leafU[3]).line(24, 6, 29, 0, Q.white[5], 2).rect(18, 11, 2, 2, INK).rect(22, 11, 2, 2, INK); for (let i = -12; i <= 12; i++) b.set(34 - i * i * .05, 22 + i, Q.wood[4]).set(33 - i * i * .05, 22 + i, Q.wood[2]); b.line(27, 10, 27, 34, Q.white[4]).line(18, 22, 36, 22, Q.wood[5]).rect(35, 21, 3, 3, Q.metal[5]); return b.outline(.36); };
  WArt.MOB.koenig = f => herr(f, 0); WArt.MOB.koenigin = f => herr(f, 1);
}

/* ---------- Fenster ---------- */
(() => {
  const { btn, cost, VIEWS, A } = UI.kit, bar = f => `<span class="bar"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></span>`;
    VIEWS.koenig = id => {
      const k = id && Koenig.hol(id), I = Koenig.info(id); if (!k || k.st > 1) return null; const e = Koenig.zeit(id), l = Koenig.kraft(id), w = Koenig.warum(id), stark = G.gear.weapon >= l, voll = k.r >= 100;
      if (!unruhig()) return [I.n, `<div class="card"><div class="row"><img class="port" src="${Portrait.url(e, I.l, { mood: 0 })}" alt=""><div class="grow"><h3>Fremde</h3><span class="dim">Sie sehen dich lange an. Dann winkt ein Kind.</span></div></div><p>${w || 'Hier wohnen Fremde. Noch wollen sie unter sich bleiben. Komm in der Bronzezeit wieder.'}</p></div>`];
      return [I.n, `<div class="card"><div class="row"><img class="port" src="${Portrait.url(e, I.l, { mood: 0 })}" alt=""><div class="grow"><h3>${I.w}</h3><span class="dim">${I.d}</span></div></div><p>„${I.sagt}“</p></div>
        ${w ? `<p class="no">${w}</p>` : ''}
        <div class="sec"><h3>Das Volk gewinnen</h3><p>Verschenke, was die Leute brauchen, oder vertreibe Räuber in der Umgebung. Je mehr Rückhalt du hast, desto weniger Wachen kämpfen. Bei 100 öffnet dir die Stadt von selbst die Tore, ganz ohne Kampf.</p><p>Rückhalt: ${Math.floor(k.r)} von 100</p>${bar(k.r / 100)}
        ${voll ? btn('kauf', id, 'Die Tore öffnen lassen', { c: 'go', dis: !!w }) : `<div class="grid">${Koenig.wunsch(id).map(r => { const c = Koenig.preis(id, r); return `<div class="card">${cost(c)}${btn('kgift', id + ':' + r, `${RES[r].n} verschenken`, { c: 'go', dis: !!w || !can(c) })}<span class="dim">+8 Rückhalt</span></div>`; }).join('')}</div>`}</div>
        <div class="sec"><h3>Herausfordern</h3><p>${Koenig.wachen(id)} Wachen stehen bereit. Sind sie besiegt, kommt der Thron selbst ins Feld.</p><p class="${stark ? 'ok' : 'no'}">Empfohlene Waffe: ${GEAR.weapon.names[Math.max(1, l)]}</p><p class="dim">Leute aus deinen Trupps kämpfen mit, ab 40 Rückhalt auch Bürger der Stadt. Wenn du umkippst, verlierst du nichts.</p>${btn('kkrieg', id, 'Zum Kampf herausfordern', { dis: !!w })}</div>
        ${UI.kit.heerZiel ? UI.kit.heerZiel({ k: 'kg', id }) : ''}
        <p class="dim">Nach dem Sturz gehört die Stadt dir, mit allen Häusern und Bürgern. Sie zählt nicht zu deinen gegründeten Städten.</p>`];
    };
    Object.assign(A, { kauf: v => Koenig.aufstand(v), kkrieg: v => Koenig.krieg(v), kgift: v => { const [i, r] = v.split(':'); Koenig.schenke(i, r); }, kgo: v => { const p = Koenig.platz(v); Karte.geh({ x: p.x, y: p.y + 10 }); } });
})();
