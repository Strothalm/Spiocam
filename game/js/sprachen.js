'use strict';
/* Sprachen der fremden Voelker, dazu die Schrift der Ersten und der Asche.
   Jede Sprache ist eine Silbenschrift: fuenf Grundzeichen (Mitlaute) mal drei Marken (Selbstlaute) = 15 Silben, jede mit eigenem Bild.
   Woerter entstehen aus dem Text selbst: dasselbe Wort sieht immer gleich aus. Der Torkristall uebersetzt klein darunter, gesperrt ist also nie etwas.
   G.spr[volk] = 0..100, wie viel man versteht. Fehlt der Wert (alter Stand), ergibt er sich aus der Freundschaft. */
const Sprache = (() => {
  const { Buf, RAMP: Q } = Art, B = 8, H = 8;
  /* c Mitlaute, v Selbstlaute, z Grundzeichen (7 x 6), m Marken darueber (7 x 2), f Farben [hell, dunkel], gr Gruss, dk Dank */
  const V = {
    dunari: { n: 'Dunarisch', c: ['s', 'r', 'h', 'm', 'l'], v: ['a', 'i', 'u'], f: [Q.gold[5], Q.tile[1]], gr: [6, 0, 13], dk: [10, 5, 0], art: 'Fließt wie Sand über eine Düne. Preise und Komplimente klingen fast gleich.',
      z: ['.##..#. #..##.. ....... .##..#. #..##.. .......', '..#.... .#.#... #...#.. .....#. ......# ######.', '.####.. #....#. #..#.#. #.##.#. #....#. .####..', '#.....# .#...#. ..#.#.. ...#... ...#... ..###..', '...##.. ..#.... .#..... .#...#. ..###.. .......'], m: ['...#... .......', '.#...#. .......', '..###.. .......'] },
    moos: { n: 'Wurzelrede', c: ['m', 'w', 'f', 'l', 'n'], v: ['oo', 'e', 'u'], f: [Q.leafS[5], Q.leafS[1]], gr: [12, 0, 4], dk: [9, 7], art: 'Wenige Worte, lange Pausen. Die Pausen gehören dazu.',
      z: ['...#... .#.#.#. ..###.. ...#... ...#... ...#...', '..##... .#..#.. .#.##.. .#..... ..#..#. ...##..', '...#... ..###.. .#.#.#. ...#... ..#.#.. .#...#.', '.##.... #..#... #..#... .##.#.. ....#.. ....#..', '..###.. .#...#. #..#..# .#...#. ..###.. ...#...'], m: ['....... .#...#.', '#.....# .#...#.', '...#... ..#.#..'] },
    uhr: { n: 'Taktsprache', c: ['t', 'k', 'p', 'z', 'd'], v: ['ik', 'ak', 'e'], tr: '-', f: [Q.fallO[5], Q.wood[1]], gr: [0, 4, 0], dk: [11, 13, 3], art: 'Jede Silbe dauert gleich lang. Wer stolpert, fängt den Satz von vorn an.',
      z: ['####### ...#... ...#... .#####. .#...#. .#####.', '#.#.#.# ####### #.....# #..#..# #.....# #######', '#####.. #...#.. #.#.### #...#.. #####.. #......', '####### .....#. ..###.. .#..... ####### .......', '..###.. .#...#. .#.#.#. .#.##.. .#..... ..###..'], m: ['#...... .......', '#.#.... .......', '#.#.#.. .......'] },
    klan: { n: 'Klansch', c: ['hr', 'k', 'g', 't', 'br'], v: ['a', 'o', 'u'], f: [Q.fallR[5], Q.red[1]], gr: [1, 3, 12], dk: [10, 8], art: 'Rau wie eine Decke aus Fell, und genauso warm. Fluchen ist hier höflich.',
      z: ['..#..#. .#..#.. .#.#... #..#... ..#.... .#.....', '#....#. .#..#.. ..##... ..##... .#..#.. #....#.', '#...... ##..... #.#.... #..#... #...#.. #....#.', '...#... ...#... #..#..# .#.#.#. ..###.. ...#...', '#.#.#.. #.#.#.. .#.#.#. .#.#.#. ..#.#.# ..#.#.#'], m: ['..#.... .......', '..###.. .......', '.#.#... .......'] },
    vael: { n: 'Farbrede', c: ['v', 'l', 'n', 'j', 's'], v: ['ae', 'ia', 'uu'], bunt: [[Q.teal[4], Q.teal[2]], [Q.gold[4], Q.gold[2]], [Q.blossom[3], Q.purple[2]]], f: [Q.white[5], Q.purple[1]], gr: [1, 6, 5], dk: [12, 10, 2], art: 'Die Form sagt, was. Die Farbe sagt, wie es gemeint ist.',
      z: ['...#... ..###.. .#####. .#####. ..###.. ...#...', '.#...#. ###.### .#...#. ....... ...#... ..###..', '####### .#####. ..###.. ...#... ....... ...#...', '..###.. .#...#. #..#..# #..#..# .#...#. ..###..', '##...## ##...## ..###.. ..###.. ##...## ##...##'], m: ['...#... .......', '.#...#. .......', '#..#..# .......'] },
    erste: { n: 'Schrift der Ersten', c: ['th', 'n', 'r', 's', 'v'], v: ['o', 'e', 'ei'], f: [Q.teal[5], Q.teal[1]], gr: [3, 7, 0], dk: [13, 6], art: 'Niemand spricht sie mehr. Man lernt sie nur dort, wo die Ersten etwas aufgeschrieben haben.',
      z: ['..###.. .#...#. #.....# #.....# ....... ...#...', '#.....# #.....# #..#..# .#...#. ..###.. .......', '####### ....... ..###.. .#...#. .#...#. ..###..', '...#... ...#... .#.#.#. .#.#.#. .#...#. .#####.', '#.....# .#...#. ..#.#.. ....... ...#... #######'], m: ['...#... .......', '..#.#.. .......', '.#.#.#. .......'] },
    asche: { n: 'Aschezeichen', c: ['g', 'z', 'kr', 'd', 'x'], v: ['a', 'u', 'or'], f: [Q.red[5], Q.red[0]], gr: [8, 2], dk: [9, 1], art: 'Mit glühendem Eisen in die Wand gebrannt. Meistens sind es Befehle.',
      z: ['###.### #.....# #.###.# #.#.#.# ....#.. #####..', '######. ....##. ..###.. ##..... #..###. ######.', '#..#..# ##.#.## .#####. ...#... .#####. ##...##', '#####.. #...##. #.#..#. #.#..#. #...##. #####..', '##..##. .#..#.. .####.. .####.. .#..#.. ##..##.'], m: ['#...... #......', '..##... .......', '#....#. .......'] },
  };
  const VOLK = ['dunari', 'moos', 'uhr', 'klan', 'vael'], ist = r => !!V[r];
  /* Sechzehn Woerter, die man wirklich lernt: [Kennung, Deutsch, Wortstaemme im Text (deutsch und englisch)] */
  const KERN = [['gruss', 'Hallo', /^(hallo|willkommen|gegrüßt|hello|welcome|greetings)/], ['dank', 'Danke', /^(dank|thank)/], ['wasser', 'Wasser', /^(wasser|trink|water|drink)/], ['freund', 'Freund', /^(freund|friend)/], ['stern', 'Stern', /^(stern|star)/], ['haus', 'Haus', /^(haus|häuser|dorf|dörfer|stadt|house|home|village|town|city)/], ['feuer', 'Feuer', /^(feuer|brenn|asche|fire|burn|ash)/], ['weg', 'Weg', /^(weg|wege|pfad|way|path|road)$/],
    ['tor', 'Tor', /^(tor|tore|tür|gate|door)/], ['gold', 'Gold', /^(gold|preis|münz|price|coin)/], ['stein', 'Stein', /^(stein|fels|stone|rock)/], ['essen', 'Essen', /^(essen|isst|iss|brot|food|eat|bread)/], ['sonne', 'Sonne', /^(sonne|licht|hell|sun|light|bright)/], ['pflanze', 'Pflanze', /^(pflanz|wald|baum|bäume|wurzel|plant|forest|tree|root)/], ['mond', 'Mond', /^(mond|nacht|dunkel|moon|night|dark)/], ['buch', 'Wissen', /^(wissen|weiß|weißt|lernen|know|learn)/]];
  const KI = k => KERN.findIndex(q => q[0] === k), jeWort = 100 / KERN.length, gelernt = r => Math.min(KERN.length, Math.floor(stand(r) / jeWort + .001));

  /* ---------- Stand ---------- */
  const stand = r => { if (!G) return 0; const v = G.spr && G.spr[r]; return v != null ? v : VOLK.includes(r) && G.gt && G.gt.met[r] ? Math.min(100, 15 + Gate.relOf(r)) : 0; };
  const STUFE = [[0, 'Noch versteht ihr kein Wort.'], [12, 'Ihr versteht einzelne Worte.'], [38, 'Ihr versteht, worum es geht.'], [70, 'Ihr versteht fast alles.'], [100, 'Ihr versteht jedes Wort.']], stufe = r => STUFE.filter(s => stand(r) >= s[0]).pop()[1];
  function lern(r, n) {
    const a = stand(r); if (a >= 100 && G.spr && G.spr[r] != null) return; const w = gelernt(r), b = Math.min(100, Math.round((a + n) * 10) / 10); (G.spr = G.spr || {})[r] = b; const w2 = gelernt(r);
    if (a < 100 && b >= 100) { snd('level'); UI.toast(tr('Ihr versteht jetzt jedes Wort: {S}').replace('{S}', tr(V[r].n)), 'star'); } else if (w2 > w) UI.toast(tr('Neues Wort gelernt: {W}').replace('{W}', `${latein(r, KERN[w2 - 1][0])} (${tr(KERN[w2 - 1][1])})`), 'wissen');
  }
  const treffen = r => { G.spr = G.spr || {}; G.spr[r] = Math.max(8, G.spr[r] || 0); };
  // Belohnung: bis 15 % guenstigere Geschenke, bis 20 % schnellere Freundschaft
  const kurs = r => 1 - .15 * stand(r) / 100, naehe = r => 1 + .2 * stand(r) / 100;

  /* ---------- Woerter und Zeichen ---------- */
  // Die sechzehn Grundworte sind immer zwei Silben lang und je Sprache alle verschieden
  const kernS = {}, grund = r => { if (kernS[r]) return kernS[r]; const o = kernS[r] = { gruss: V[r].gr, dank: V[r].dk }, da = new Set([V[r].gr.join(), V[r].dk.join()]); for (const [k] of KERN) if (!o[k]) { let h = strHash(r + k), S; do { S = [h % 15, (h >>> 5) % 15]; h += 97; } while (da.has(S.join()) || S[0] === S[1]); da.add(S.join()); o[k] = S; } return o; };
  const silben = (r, w) => { const k = grund(r)[w]; if (k) return k; const h = strHash(r + w); return [h % 15, (h >>> 5) % 15, (h >>> 11) % 15].slice(0, w.length < 4 ? 1 : w.length < 8 ? 2 : 3); };
  const laute = (r, S) => { const s = S.map(i => V[r].c[i / 3 | 0] + V[r].v[i % 3]).join(V[r].tr || ''); return s[0].toUpperCase() + s.slice(1); }, latein = (r, w) => laute(r, silben(r, w));
  const bildpunkte = (r, i) => { const P = []; V[r].m[i % 3].split(' ').concat(V[r].z[i / 3 | 0].split(' ')).forEach((q, y) => { for (let x = 0; x < 7; x++) if (q[x] === '#') P.push([x, y]); }); return P; };
  // Ein Streifen mit allen 15 Zeichen; hell fuer dunkle Fenster, dunkel fuer Papier
  const streifen = (r, art = 0) => WArt.once('schr' + r + art, () => { const L = V[r], b = new Buf(B * 15, H); for (let i = 0; i < 15; i++) for (const [x, y] of bildpunkte(r, i)) b.set(i * B + x, y, L.bunt ? L.bunt[i % 3][art] : L.f[art]); return b.canvas(); });
  function stil() {
    if (document.getElementById('sprst')) return; const e = document.createElement('style'); e.id = 'sprst';
    e.textContent = `.gl{display:inline-block;width:calc(7px*var(--g,2));height:calc(8px*var(--g,2));background-size:calc(120px*var(--g,2)) calc(8px*var(--g,2));background-position:calc(var(--i)*-8px*var(--g,2)) 0;background-repeat:no-repeat;image-rendering:pixelated;margin-right:calc(1px*var(--g,2));vertical-align:-1px}.fw{display:inline-block;white-space:nowrap;margin-right:9px}.tx p.fzl{line-height:1.2;max-height:3.6em;overflow:hidden;--g:3;margin-bottom:6px;color:#ffeccb}.tx p.say.ueb{font-size:20px;line-height:1.15;color:#e2b98a}.fzl .aus{opacity:0}.tafel{display:block;padding:20px 14px;text-align:center;--g:4;font-size:26px}.tafel .fw{margin:3px 8px}.tafel.klein{--g:3;padding:12px 8px}.wbuch{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.wbuch>div{display:grid;grid-template-columns:44px 1fr;gap:8px;align-items:center;background:#f6e3b99c;padding:7px;min-height:58px}.wbuch>div.zu{opacity:.6}.wbuch img{width:40px;height:40px;image-rendering:pixelated}@media(max-width:600px){.tx p.fzl{--g:2;font-size:20px;max-height:2.5em}.tx p.say.ueb{font-size:18px}.fw{margin-right:7px}.tafel{--g:3}.tafel.klein{--g:2}}`
      + Object.keys(V).map(r => `.gl-${r}{background-image:url(${streifen(r).toDataURL()})}.pap .gl-${r}{background-image:url(${streifen(r, 1).toDataURL()})}`).join(''); document.head.append(e);
  }
  const zeichen = (r, S) => { stil(); return `<span class="fw" aria-hidden="true">${S.map(i => `<i class="gl gl-${r}" style="--i:${i}"></i>`).join('')}</span>`; };
  // Ein Satz, wie man ihn gerade versteht: bekannte Worte als Text, der Rest in fremden Zeichen
  const kennt = (r, w, v) => { const s = w.toLowerCase(), k = KERN.findIndex(q => q[2].test(s)); if (k >= 0) return k < gelernt(r) || v >= 95; if (w === G.name || w === G.town || Object.values(RACES).some(R => R.lead.includes(w) && w.length > 3 || R.n === w)) return true; return (strHash('v' + s) >>> 0) % 100 < Math.max(0, v - 12) * 1.05; };
  function satz(r, text, max = 40) { const v = stand(r), e = UI.kit.esc; return text.split(/\s+/).filter(Boolean).slice(0, max).map(t => { const w = (/[\p{L}\d][\p{L}\d'’-]*/u.exec(t) || [])[0]; if (!w || kennt(r, w, v)) return `<span class="fw">${e(t)}</span>`; const k = KERN.find(q => q[2].test(w.toLowerCase())); return zeichen(r, silben(r, k ? k[0] : w.toLowerCase())); }).join(''); }
  // Fuer das Gespraechsfenster: Zeile ueber der Uebersetzung. Wer alles versteht, braucht sie nicht mehr
  const gehoert = new Set(); function zeile(r, text) {
    if (!ist(r)) return null; const v = stand(r); if (VOLK.includes(r) && G.gt.met[r] && !gehoert.has(text) && (!Netz.an || Netz.leiter())) { gehoert.add(text); lern(r, 1); } if (v >= 100) return null; stil();
    const p = document.createElement('p'); p.className = 'fzl'; p.setAttribute('translate', 'no'); p.setAttribute('aria-hidden', 'true'); p.innerHTML = satz(r, text); const L = [...p.children]; for (const e of L) e.classList.add('aus'); let n = 0; p.zeig = f => { const z = Math.ceil(f * L.length); while (n < z) L[n++].classList.remove('aus'); }; return p;
  }

  /* ---------- Klang: leise Sprechlaute, am Regler "Stimmen" ---------- */
  const zuf = (a, b) => a + Math.random() * (b - a); let letzt = 0;
  const KLANG = {
    dunari: (t, k) => { const f = zuf(250, 400), o = k.tone(f, t, .13, 'triangle', .05, .02); o.frequency.linearRampToValueAtTime(f * zuf(.8, 1.35), t + .11); }, moos: (t, k) => { const o = k.tone(zuf(95, 140), t, .3, 'sine', .11, .07); o.frequency.linearRampToValueAtTime(zuf(80, 110), t + .28); k.hiss(t, .16, .012, 'lowpass', 420); },
    uhr: (t, k) => { k.tone([880, 1175][Math.random() * 2 | 0], t, .025, 'square', .02, .002); k.tone(330, t + .03, .03, 'triangle', .04, .002); }, klan: (t, k) => { const f = zuf(95, 135), o = k.tone(f, t, .13, 'sawtooth', .05, .012, 760); o.frequency.exponentialRampToValueAtTime(f * .72, t + .12); k.hiss(t, .05, .02, 'bandpass', 700); },
    vael: (t, k) => { const f = [587, 698, 880, 1047, 1175][Math.random() * 5 | 0]; k.tone(f, t, .5, 'sine', .035, .04); k.tone(f * 1.5, t + .05, .4, 'sine', .015, .05); }, erste: (t, k) => { k.tone([294, 330, 440][Math.random() * 3 | 0], t, .6, 'sine', .04, .1); }, asche: (t, k) => { k.tone(zuf(62, 84), t, .16, 'sawtooth', .06, .01, 420); k.hiss(t, .1, .02, 'lowpass', 900); },
  }, PAUSE = { dunari: 110, moos: 330, uhr: 125, klan: 120, vael: 250, erste: 400, asche: 180 };
  function laut(r) { const t = performance.now(); if (!KLANG[r] || t - letzt < PAUSE[r]) return; letzt = t; Sound.laut(KLANG[r]); }

  /* ---------- Reden ---------- */
  const SAGT = {
    dunari: ['Dein Schatten fällt schön auf unseren Teppich. Er kostet nichts. Heute.', 'Ein Weg ist wie ein Preis: Man geht ihn zusammen, und am Ende ist er kürzer als gedacht.', 'Für dich, Licht meiner Augen, drei gute Ratschläge zum Preis von zweien.', 'Unsere zweite Sonne ist die jüngere. Sie kommt immer zu spät und will immer zuerst essen.', 'Wer Wasser verschenkt, trinkt zweimal. Wer es verkauft, auch. Aber nur einer schläft gut.', 'Ich nenne dir eine Zahl, du lachst, ich weine, und dann trinken wir Tee.'],
    moos: ['Gut. Du bist da.', 'Der Pilz wächst. Wir warten.', 'Zu laut. Besser. Noch besser.', 'Hör hin. Da. Nein. Jetzt.', 'Wurzel kennt Wurzel.', 'Morgen. Vielleicht übermorgen.'],
    uhr: ['Du bist vier Sekunden zu früh. Ich habe sie dir gutgeschrieben.', 'Ich habe heute ein Zahnrad getauscht. Jetzt mag ich Musik.', 'Punkt eins: Guten Tag. Punkt zwei: siehe Punkt eins.', 'Dein Herz schlägt unregelmäßig. Das ist bei euch wohl so vorgesehen.', 'Um sieben Uhr drei wird gelacht. Bitte halte dich bereit.', 'Mein Großvater ist jetzt eine Tür. Er geht immer noch gern auf.'],
    klan: ['Setz dich. Iss. Reden kannst du auch mit vollem Mund.', 'Du stehst da, als ob du frierst. Komm her, hier ist Platz.', 'Meine Maske habe ich verbrannt. Hat schlecht gerochen. Hat gutgetan.', 'Wer mit uns isst, gehört dazu. So einfach ist das, du Dickschädel.', 'Hat dich jemand geärgert? Sag den Namen. Nur so.', 'Ha! Du lebst noch. Habe ich mir gedacht.'],
    vael: ['Ich höre dich in hellem Orange. Das ist die Farbe von Besuch.', 'Heute ist ein blauer Tag mit einem Rand aus Gold.', 'Deine Frage war gelb. Meine Antwort ist grün. Warte, bis sie sich mischen.', 'Vor dreihundert Jahren stand hier ein Violett. Wir vermissen es.', 'Du wirst ein wenig rosa, wenn du flunkerst. Keine Sorge, das tun alle.', 'Weiß ist kein Schweigen. Weiß ist, wenn alle zugleich reden.'],
  };
  const ERST = { dunari: 'Willkommen, du Licht am Rand der Düne! Setz dich, trink etwas, und dann reden wir über Preise.', moos: 'Du. Hier. Warum?', uhr: 'Willkommen. Wir hatten euch vor genau elf Minuten erwartet. Das macht nichts. Fast nichts.', klan: 'Halt! Wer bist du? Und hast du Hunger?', vael: 'Du bist neu. Du leuchtest noch nicht. Sollen wir es dir zeigen?' };
  const FREUT = { dunari: 'Mögen deine Sandalen nie ein Loch bekommen!', moos: 'Gut. Sehr gut.', uhr: 'Eingang vermerkt. Freude ebenfalls.', klan: 'Du alter Schuft! Komm, lass dich drücken!', vael: 'Das ist ein sehr warmes Gold. Wir behalten es lange.' };
  const redT = {}; let redN = Math.random() * 6 | 0;
  function rede(r) {
    const t = performance.now(); if (!redT[r] || t - redT[r] > 9e4) { redT[r] = t; lern(r, 2); } snd('click');
    UI.say({ w: RACES[r].lead, x: r, t: [SAGT[r][redN++ % SAGT[r].length]], pick: [...(stand(r) < 100 ? [['Zeig mir ein paar Worte', () => ueben(r)]] : []), ['Zu Geschenken und Freundschaft', () => UI.open('reich', 'volk')], ['Bis bald!', () => 0]] });
  }
  const geschenkt = r => { lern(r, 5); UI.toast(`${latein(r, 'dank')}! ${tr(FREUT[r])}`, 'people'); };

  /* ---------- Bilder zu den Woertern ---------- */
  const BILD = {
    gruss: b => { b.ball(15, 19, 7, 8, Q.hide); for (let i = 0; i < 4; i++) b.tex(8 + i * 4, 4 + (i === 0 || i === 3 ? 3 : 0), 3, 13, Q.hide, x => .85 - x * .1); b.line(21, 20, 26, 14, Q.hide[4], 3); }, dank: b => { b.ball(10, 11, 7, 7, Q.red).ball(20, 11, 7, 7, Q.red); for (let q = 0; q < 13; q++) b.tex(4 + q, 13 + q, 23 - q * 2, 1, Q.red, x => .6 - x * .014); b.rect(8, 7, 3, 3, Q.red[5]); },
    wasser: b => { for (let q = 0; q < 14; q++) b.tex(15 - q * .55, 3 + q, 1 + q * 1.1, 1, Q.blue, x => .9 - x * .04); b.ball(15, 18, 8, 8, Q.blue).rect(11, 15, 2, 5, Q.white[5]); }, freund: b => { for (const [x, r] of [[9, Q.teal], [21, Q.fallO]]) b.ball(x, 23, 7, 7, r).ball(x, 11, 5, 5, Q.hide); b.rect(3, 27, 25, 4, 0).line(12, 19, 18, 19, Q.hide[4], 3); },
    stern: b => { for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const a = Math.atan2(y, x) + 1.571 + 6.2832, k = Math.abs((a / 1.2566) % 1 - .5) * 2; if (Math.hypot(x, y) < 5.5 + k * k * 8) b.set(15 + x, 15 + y, Q.gold[x + y < -4 ? 5 : x + y < 5 ? 4 : 3]); } }, haus: b => { b.tex(6, 15, 18, 12, Q.plaster, x => .85 - x * .02); for (let q = 0; q < 12; q++) b.tex(15 - q * 1.1, 4 + q, 1 + q * 2.2, 1, Q.tile, x => .8 - x * .015); b.rect(12, 19, 6, 8, Q.wood[1]); },
    feuer: b => { b.ball(15, 18, 8, 9, Q.fallR); for (let q = 0; q < 12; q++) b.tex(14 - q * .5, 3 + q, 1 + q, 1, Q.fallR, () => .7); b.ball(15, 20, 5, 6, Q.gold).line(5, 27, 25, 27, Q.log[2], 3); }, weg: b => { b.ball(15, 24, 13, 6, Q.leafS).ball(15, 10, 9, 5, Q.leafS); for (let q = 0; q < 24; q++) b.tex(12 + Math.sin(q * .25) * 5 - q * .12, 5 + q, 4 + q * .24, 1, Q.sand, x => .8 - x * .03); },
    tor: b => { b.ball(15, 14, 12, 12, Q.stone); b.ball(15, 14, 8, 8, Q.teal, { lo: .5 }).tex(3, 24, 24, 4, Q.stone, x => .7 - x * .015); }, gold: b => { for (const [x, y] of [[9, 22], [20, 23], [14, 15], [22, 14], [15, 8]]) b.ball(x, y, 6, 4, Q.gold).rect(x - 2, y - 1, 4, 1, Q.gold[1]); }, stein: b => { b.ball(14, 17, 12, 10, Q.stone, { rough: .25, seed: 4 }).ball(23, 23, 5, 4, Q.stone, { rough: .2 }); },
    essen: b => { b.ball(15, 13, 10, 6, Q.straw).tex(4, 15, 23, 3, Q.wood, x => .9 - x * .02); for (let q = 0; q < 9; q++) b.tex(5 + q * .7, 18 + q, 21 - q * 1.4, 1, Q.wood, x => .7 - x * .02); }, sonne: b => { for (let i = 0; i < 8; i++) { const a = i * .785; b.line(15 + Math.cos(a) * 9, 15 + Math.sin(a) * 9, 15 + Math.cos(a) * 13, 15 + Math.sin(a) * 13, Q.fallO[4], 2); } b.ball(15, 15, 7, 7, Q.gold, { lo: .5 }); },
    pflanze: b => { b.line(15, 27, 15, 11, Q.leafS[3], 2).ball(9, 13, 6, 3.4, Q.leafS).ball(21, 10, 6, 3.4, Q.leafS).ball(15, 27, 8, 3, Q.dirt); }, mond: b => { for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (Math.hypot(x, y) < 11.5 && Math.hypot(x - 5, y + 3) > 9) b.set(15 + x, 15 + y, Q.white[x + y < -8 ? 5 : 4]); }, buch: b => { b.tex(3, 6, 12, 18, Q.white, (x, y) => y > 2 && y % 4 === 0 && x > 1 && x < 10 ? .3 : .85 - x * .02).tex(15, 6, 12, 18, Q.white, (x, y) => y > 2 && y % 4 === 0 && x > 2 && x < 10 ? .3 : .95 - x * .02).rect(2, 24, 26, 3, Q.red[2]); },
  };
  const urls = new Map(), bild = k => WArt.once('wbild' + k, () => { const b = new Buf(31, 31); BILD[k](b); return b.outline(.4).canvas(); }), bildUrl = k => { if (!urls.has(k)) urls.set(k, bild(k).toDataURL()); return urls.get(k); };
  // Zeichen auf eine Leinwand, s = Vergroesserung, x = Mitte
  function schreib(c, r, S, x, y, s = 1, art = 0) { const im = streifen(r, art), w = (S.length * B - 1) * s, a = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; S.forEach((i, n) => c.drawImage(im, i * B, 0, 7, H, Math.round(x - w / 2 + n * B * s), Math.round(y), 7 * s, H * s)); c.imageSmoothingEnabled = a; return w; }

  /* ---------- Wortspiel: Zeichen nachmalen, dann Wort und Bild zusammenbringen ---------- */
  const { ARTEN, tisch, schrift, funken, once } = Spiel;
  ARTEN.nachmalen = o => {
    const L = o.neu.map(k => ({ k, S: silben(o.r, k) })), G_ = 24, X0 = 300 - G_ * 3.5, Y0 = 34; let n = 0, zu = new Set(), ruhe = 0, F = bildpunkte(o.r, L[0].S[0]);
    return { hint: 'Fahr das Zeichen mit gedrückter Taste nach.', upd(dt, m) {
      if (ruhe > 0) { if ((ruhe -= dt) <= 0) { if (n + 1 >= L.length) { ruhe = 9; this.fertig = true; return; } n++; zu = new Set(); F = bildpunkte(o.r, L[n].S[0]); } return; } const alt = zu.size, auto = m.key[' '] || m.key.enter;
      F.forEach(([x, y], i) => { if (!zu.has(i) && (auto ? Math.random() < dt * 3 : m.d && [0, .25, .5, .75].some(q => Math.hypot(m.x - m.wx * q - X0 - (x + .5) * G_, m.y - m.wy * q - Y0 - (y + .5) * G_) < G_ * .95))) zu.add(i); });
      if (zu.size > alt) laut(o.r); if (zu.size >= F.length) { ruhe = 1.1; snd('lamp'); funken(300, Y0 + G_ * 4, '#ffd45c', 26); }
    }, mal(c, t) {
      c.drawImage(tisch(o.r === 'uhr' || o.r === 'vael' ? 2 : o.r === 'klan' ? 1 : 0), 0, 0); c.drawImage(once('spblatt', () => { const b = new Buf(212, 228); b.tex(4, 4, 204, 220, Q.white, (x, y) => .82 - (x < 4 || y < 4 || x > 199 || y > 215 ? .2 : 0) + (Art.hash(x >> 1, y >> 1, 3) - .5) * .08); return b.outline(.4).canvas(); }), 194, 18);
      F.forEach(([x, y], i) => { const z = zu.has(i), d = z ? 0 : 3; c.fillStyle = z ? '#7a1f12' : `rgba(122,60,30,${.26 + Math.sin(t * 4 + i * .4) * .07})`; c.fillRect(X0 + x * G_ + d, Y0 + y * G_ + d, G_ - d * 2, G_ - d * 2); });
      const q = L[n]; c.imageSmoothingEnabled = false; c.drawImage(bild(q.k), 40, 34, 124, 124); schrift(c, tr(KERN[KI(q.k)][1]), 102, 180, 28); schreib(c, o.r, q.S, 102, 204, 4); schrift(c, latein(o.r, q.k), 102, 258, 22, '#ffd45c'); for (let i = 0; i < L.length; i++) { c.fillStyle = i < n || ruhe ? '#ffd45c' : '#4a261a'; c.fillRect(290 - L.length * 9 + i * 20, 262, 14, 10); }
    } };
  };
  ARTEN.paare = o => {
    const L = o.w.map(k => ({ k, S: silben(o.r, k), ok: 0 })), R = o.w.slice(); for (let i = R.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [R[i], R[j]] = [R[j], R[i]]; } let an = 0, wack = 0, fehl = 0, alt = {}; const Y = i => 42 + i * 66;
    const setze = (S, j) => { const q = L[an]; if (!q || q.ok) return; if (R[j] === q.k) { q.ok = 1; snd('lamp'); funken(372, Y(j), '#ffd45c', 20); an = L.findIndex(p => !p.ok); if (an < 0) { S.fertig = true; S.guete = Math.max(.3, 1 - fehl * .15); } } else if (!L.find(p => p.k === R[j]).ok) { fehl++; wack = .5; snd('dumpf'); } };
    return { hint: 'Welches Bild gehört zu welchem Wort? Tippe erst das Wort an, dann das Bild.', upd(dt, m) { wack = Math.max(0, wack - dt); if (this.fertig) return; if (m.p || m.r) { const i = L.findIndex((q, i) => Math.abs(m.y - Y(i)) < 30); if (i >= 0) { if (m.x < 250) { if (m.p && !L[i].ok) { an = i; laut(o.r); } } else if (m.x > 320 && m.x < 430 && (m.p || m.zieh)) setze(this, i); } m.zieh = m.p && m.x < 250; } for (const k of ['1', '2', '3', '4', 'enter']) { const d = m.key[k]; if (d && !alt[k] && !this.fertig) setze(this, k === 'enter' ? R.indexOf(L[an].k) : +k - 1); alt[k] = d; } },
      mal(c, t) {
        c.drawImage(tisch(0), 0, 0); L.forEach((q, i) => { const y = Y(i), x = 40 + (i === an && wack ? Math.sin(t * 50) * 4 : 0); c.fillStyle = '#140807'; c.fillRect(x - 3, y - 29, 206, 58); c.fillStyle = q.ok ? '#4f5c14' : i === an ? '#8a4a1c' : '#4a261a'; c.fillRect(x, y - 26, 200, 52); schreib(c, o.r, q.S, x + 100, y - 21, 3); schrift(c, latein(o.r, q.k), x + 100, y + 15, 18, q.ok ? '#d8ff8a' : '#ffd45c'); });
        R.forEach((k, j) => { const y = Y(j), i = L.findIndex(q => q.k === k), ok = L[i].ok; c.fillStyle = '#140807'; c.fillRect(343, y - 29, 62, 58); c.fillStyle = ok ? '#6d7420' : '#e4d4bc'; c.fillRect(346, y - 26, 56, 52); c.imageSmoothingEnabled = false; c.drawImage(bild(k), 351, y - 23, 46, 46); if (ok) { c.strokeStyle = '#ffd45c'; c.lineWidth = 3; c.beginPath(); c.moveTo(244, Y(i)); c.lineTo(342, y); c.stroke(); } });
      } };
  };
  function ueben(r) {
    const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, n = gelernt(r), i0 = Math.min(n, KERN.length - 2), namen = KERN.map(k => k[0]), neu = namen.slice(i0, i0 + 2), kenn = mix((n < 2 ? namen.slice(2, 4) : namen.slice(0, i0))).slice(0, 2);
    Spiel.los({ titel: V[r].n, phasen: [{ k: 'nachmalen', r, neu }, { k: 'paare', r, w: mix([...neu, ...kenn]) }], fertig: g => { lern(r, 7 + 7 * g); snd('good'); UI.open('sprache', r); } });
  }

  /* ---------- Orte ---------- */
  const NACH = { dunari: ['', 'sir', 'l'], moos: ['', 'm', 'nn'], uhr: ['-7', '-12', '-30', '-60'], klan: ['k', 'rr', 'sch'], vael: ['', 'l', 'n'], erste: ['', 'n', 's'], asche: ['k', 'sch', 'r'] };
  const ortszeichen = (r, was) => { const h = strHash('ort' + r + was + G.seed) >>> 0; return [h % 15, (h >>> 4) % 15, (h >>> 9) % 15].slice(0, 2 + (h >>> 14) % 2); }, ortsname = (r, was) => laute(r, ortszeichen(r, was)) + NACH[r][(strHash('ort' + r + was + G.seed) >>> 17) % NACH[r].length];
  // Was auf Tafeln und Steinen steht
  const TAFEL = {
    dunari: ['Wer hier rastet, zahlt mit einer Geschichte. Kurze Geschichten kosten extra.', 'Brunnen links. Schatten rechts. Schulden bitte geradeaus.', 'Hier wusste das Lasttier den Weg besser als sein Führer. Seitdem fragen wir das Lasttier.'], moos: ['Leise.', 'Hier wächst etwas. Geh herum.', 'Setz dich. Der Stein ist warm.'], uhr: ['Bitte rechts gehen. Links wird geölt.', 'Diese Tafel wird täglich um 6 Uhr 40 gelesen.', 'Seit 412.307 Tagen kein Unfall. Bis auf Dienstag.'],
    klan: ['Wer Hunger hat, klopft. Wer Streit sucht, klopft lauter.', 'Hier haben neun Masken gebrannt. Es war ein schönes Feuer.', 'Schuhe aus. Waffen an die Wand. Suppe im Topf.'], vael: ['Dieses Blau steht hier länger als das erste Haus.', 'Bitte nicht grau denken.', 'Hier hat jemand ein Lied abgestellt. Du darfst es mitnehmen.'],
    erste: ['Wir sind nicht gegangen. Wir sind nur vorausgegangen.', 'Lasst ein Licht brennen. Irgendjemand kommt immer noch heim.', 'Jedes Tor hat zwei Seiten. Vergiss die andere nicht.', 'Was wir gebaut haben, darf man benutzen. Dafür ist es da.'], asche: ['Wer hier steht, arbeitet. Wer sitzt, brennt.', 'Alles Licht gehört dem Thron.', 'Reden verboten. Singen erst recht.'],
  };
  const vonOrt = id => { if (!id || id === 'erde') return null; const W = weltOf(id); return W.race || W.stadt || null; };
  const tafelbild = (r, S, papier) => { stil(); return `<div class="card tafel${papier ? ' klein pap' : ''}" translate="no"${papier ? '' : ' style="background:#2a1512;color:#ffeccb"'}>${S}</div>`; };
  // Inschrift lesen: Zeichen gross, darunter was der Torkristall daraus macht. id = schon gelesen?
  function lies(r, text, titel, id) { const erst = id && !G.opened[id]; if (id) G.opened[id] = 1; if (erst) { lern(r, VOLK.includes(r) ? 4 : 9); gain('wissen', amount('wissen', 1.5, Math.max(0, G.age))); } laut(r); snd('click'); UI.open('inschrift', { r, t: text, n: titel }); }
  const ortsschild = (r, was) => tafelbild(r, zeichen(r, ortszeichen(r, was)), 1);
  // Schild oder Stein am Wegrand, a = Volk + 8 * Spielart
  WArt.DECO.fschild = a => {
    const r = Object.keys(V)[a & 7], L = V[r], b = new Buf(62, 60), S = [1, 2, 3].map(i => Art.hash(i, a, 3) * 15 | 0), [R, P] = { dunari: [Q.sand, Q.log], moos: [Q.dwood, Q.leafU], uhr: [Q.fallO, Q.metal], klan: [Q.hide, Q.dwood], vael: [Q.slate, Q.teal], erste: [Q.marble, Q.marble], asche: [Q.dark, Q.slate] }[r], f = { moos: L.f[0], asche: Q.red[4], erste: Q.teal[2] }[r] || L.f[1];
    if (r === 'erste' || r === 'asche') b.tex(5, 6, 52, 49, R, (x, y) => x + y < 6 || 51 - x + y < 9 ? null : (r === 'asche' ? .5 : .82) - x * .006 - y * .004 + (Art.hash(x >> 1, y >> 1, 6) - .5) * .1); else { for (const x of r === 'moos' ? [29] : [12, 46]) b.tex(x, 26, 5, 30, P, q => .8 - q * .12); b.tex(4, 8, 54, 26, R, (x, y) => (x < 2 || y < 2 ? .95 : x > 51 || y > 23 ? .25 : .62 - (y % 9 === 0 ? .1 : 0)) + (Art.hash(x >> 2, y >> 1, 8) - .5) * .08); }
    S.forEach((i, n) => { for (const [x, y] of bildpunkte(r, i)) b.rect(8 + n * 16 + x * 2, 12 + y * 2, 2, 2, L.bunt ? L.bunt[i % 3][0] : f); }); return b.outline(.4).shadow(31, 56, 20, 3);
  };
  const malSchild = (c, f) => { const im = WArt.deco('fschild', f.a); c.drawImage(im, f.x * 2 - (im.width >> 1) | 0, f.y * 2 - im.height + 4 | 0); };
  // Fremde Siedlungen bekommen Schilder. Unbewohnte Welten haben keine
  function welt(m) {
    const r = vonOrt(m.id); if (!r || !m.stadt) return; const [x, y] = m.stadt, T = [[4, 7], [-5, 7], [4, -4], [-6, -4], [8, 1], [-8, 3], [0, 10], [2, 12]], K = Object.keys(V).indexOf(r); let n = 0;
    for (const [a, b] of T) { const X = x + a, Y = y + b, i = Y * m.w + X; if (n > 1 || SOLID.has(gB(m, i)) || oB(m, i) || m.f.some(f => Math.hypot(f.x / 16 - X, f.y / 16 - Y) < 3)) continue; const id = 'fs' + m.id + n, was = n++; m.f.push({ t: 'fschild', id, x: X * 16 + 8, y: Y * 16 + 10, r: 24, a: K + 8 * ((strHash(id) >>> 0) % 5), male: malSchild, los: () => { const o = ortsname(r, m.id); if (was) lies(r, TAFEL[r][(strHash(id) >>> 0) % TAFEL[r].length], 'Eine alte Tafel', id); else lies(r, tr('Hier beginnt {S}.').replace('{S}', o), o, id); } }); }
  }
  // Statuen auf fremden Welten tragen eine Inschrift des Volkes oder der Ersten
  function fund(f, neu) { if (!M.welt || f.k !== 'statue') return false; const r = vonOrt(M.id) || 'erste'; if (neu) lern(r, VOLK.includes(r) ? 2 : 6); lies(r, TAFEL[r][f.i % TAFEL[r].length], 'Inschrift auf dem Sockel'); return true; }

  /* ---------- Was auf fremden Welten nicht passt, wird anders gesagt ---------- */
  const KAHL = new Set(['mond', 'sterne', 'eisen', 'rost', 'asche', 'lava', 'salz', 'kristall']), kahl = () => !!(M && M.welt) && KAHL.has(weltOf(M.id).b);
  const PASST = {   // deutscher Satz: [auf gruenen Welten, auf kahlen Welten]; leer = der alte passt
    'Wenn ich groß bin, baue ich ein Haus, das höher ist als alle Bäume.': ['', 'Wenn ich groß bin, baue ich ein Haus, das bis zum Sternentor reicht.'], 'Wusstest du, dass Käfer sechs Beine haben? Ich habe nachgezählt.': ['Die Käfer hier haben acht Beine. Oder neun. Einer ist weggelaufen.', 'Ich habe einen Stein gefunden, der summt. Er heißt jetzt Klaus.'],
    'Mein Magen knurrt lauter als die Wölfe. Wir brauchen mehr zu essen.': ['Mein Magen knurrt lauter als alles, was da draußen herumläuft. Wir brauchen mehr zu essen.'], 'Riechst du das? Alles wird grün.': ['Riechst du das? Hier riecht sogar der Morgen fremd.', 'Hier wächst fast nichts. Ich gieße trotzdem jeden Tag.'], 'Diese Hitze. Haben wir genug Wasser?': ['Der Tag dauert hier einfach zu lange. Haben wir genug Wasser?'],
    'Der Wind frischt auf. Mach lieber die Türen fest.': ['', 'Der Staub kriecht durch jede Ritze. Mach lieber die Türen fest.'], 'Kalt heute. Am Feuer geht es.': ['Zu Hause ist jetzt Winter, glaube ich. Hier weiß das keiner so genau.'], 'Ein altes Hügelgrab. Vor dem Eingang liegen Gaben, die niemand mehr braucht.': ['', 'Ein Grab unter flachen Steinen. Davor liegen Gaben, die niemand mehr braucht.'],
    'Ein umgekippter Karren. Vom Besitzer fehlt jede Spur, von der Ladung nicht.': ['Ein Karren, der es nicht bis zum Tor geschafft hat. Vom Besitzer fehlt jede Spur, von der Ladung nicht.'], 'Das Wasser ist kalt und klar. Du bist wieder bei Kräften.': ['Das Wasser schmeckt nach nichts, was du kennst. Aber es hilft.'], 'Um Mittag wirft kein Stein einen Schatten auf den anderen. Jemand hat hier sehr genau gerechnet.': ['Dieser Kreis zeigt nicht auf die Sonne hier. Er zeigt auf eure.'],
    'Von hier oben siehst du weit ins Land. Auf der Karte ist jetzt viel mehr zu erkennen.': ['Von hier oben siehst du weit über diese fremde Welt. Auf der Karte ist jetzt viel mehr zu erkennen.'],
  };
  Object.assign(PASST, { 'Zu weit weg vom Dorf. Bleib im gestrichelten Kreis.': ['Zu weit weg von eurer Siedlung. Bleib im gestrichelten Kreis.'] });
  const passt = s => { if (!M || !M.welt) return s; const p = PASST[s]; return p ? kahl() && p[1] || p[0] || s : s; }, voegel = () => !(M && M.welt) || !kahl() && weltOf(M.id).b !== 'schwarz';
  /* Freie Siedlungen und Koenigreiche auf fremden Welten: eigene Namen und Eigenheiten, die zur Landschaft passen */
  const LAND = { wueste: 'Dünen Sand Glut Dattel Karawanen', wiese: 'Weit Halm Morgen Halden Lichten', wald: 'Farn Schatten Wurzel Moos Dämmer', rost: 'Rost Schrott Kessel Nieten Zunder', fels: 'Grat Kupfer Klamm Geröll Schiefer', eis: 'Frost Reif Firn Harsch Gletscher', inseln: 'Riff Gezeiten Muschel Flut Perlen', moor: 'Nebel Torf Irrlicht Schlick Dunst', lava: 'Glut Schlacken Esse Basalt Funken', wolken: 'Wolken Höhen Hauch Schwebe Föhn', asche: 'Aschen Ruß Zunder Schwelen Kohlen', blueten: 'Blüten Pollen Honig Kelch Duft', herbst: 'Laub Gold Abend Kupfer Nuss', pilz: 'Sporen Hut Morchel Lamellen Schirm', salz: 'Salz Krusten Kreide Sole Weiß', kristall: 'Klang Splitter Prisma Quarz Schliff', schlucht: 'Schlucht Kluft Steg Abgrund Rot', heide: 'Donner Heide Ginster Blitz Wetter', koralle: 'Korallen Fächer Riff Schnecken Tang', schwarz: 'Tinten Spiegel Schwarz Tiefen Still', mond: 'Staub Krater Silber Stille Zwillings', ruinen: 'Giebel Pflaster Säulen Alt Bogen', eisen: 'Eisen Walzen Bolzen Amboss Zahnrad', sterne: 'Schnuppen Funkel Schweif Staub Glanz', laterne: 'Lampen Docht Schimmer Kerzen Rand' };
  const HIN = ['furt', 'heim', 'au', 'stein', 'hall', 'brück', 'tal', 'berg', 'hafen', 'feld', 'burg', 'grund', 'ried', 'wacht', 'born', 'mark', 'horst', 'steg', 'warte', 'see'], TROCKEN = ['heim', 'stein', 'hall', 'tal', 'berg', 'feld', 'burg', 'grund', 'wacht', 'mark', 'horst', 'steg', 'warte'];
  const nam = (w, h, E) => { const L = (LAND[weltOf(w).b] || LAND.fels).split(' '); return (L[h % L.length] + E[(h >>> 6) % E.length]).replace(/(.)\1\1/, '$1$1'); };
  const EIGEN = {   // Eigenheiten der Koenige, die auf der Erde Tiere, Regen oder Wald brauchen
    'Führt seit Jahren Krieg gegen die Krähen auf dem Dach. Die Krähen führen.': ['Führt seit Jahren Krieg gegen das Echo im Thronsaal. Das Echo führt.', 'Hörst du das? Es sagt immer dasselbe wie ich. Nur später.', 'Jetzt ist es still. Eigentlich war das Echo ganz nett.'],
    'Zählt Schafe, um einzuschlafen. Es sind die Schafe der Nachbarn.': ['Zählt Sterne, um einzuschlafen. Einer davon ist zu Hause, aber welcher?', 'Der dort oben gehört mir. Der daneben auch. Alle anderen habe ich vorgemerkt.', 'Welcher davon ist mein Zuhause? Ich habe mich verzählt.'],
    'Hat dem Regen einen Brief geschrieben und wartet noch auf Antwort.': ['Hat dem Sternentor einen Brief geschrieben und wartet noch auf Antwort.', 'Wenn das Tor nicht antwortet, bekommt es Hausverbot.', 'Du bist durch das Tor gekommen. Meinst du, das ist die Antwort?'],
    'Hat den Wald zum Feind erklärt und seitdem kein Feuerholz mehr.': ['Hat den Horizont zum Feind erklärt, weil er immer weiter weg ist als gedacht.', 'Ich marschiere jeden Morgen auf ihn zu. Er weicht zurück, der Feigling.', 'Der Horizont hat gewonnen. Grüß ihn von mir.'],
    'Hat einen Berater, der nur Ja sagt. Der Berater ist ein Papagei.': ['Hat einen Berater, der nur Ja sagt. Der Berater ist eine kaputte Maschine.', 'Mein Berater ist derselben Meinung wie ich. Frag ihn ruhig.', 'Er hat Nein gesagt. Zum ersten Mal. Kluge Maschine.'],
    'Verlangt, dass sich alle verbeugen. Auch die Bäume, deshalb der viele Wind.': ['Verlangt, dass sich alle verbeugen. Auch die Türme, deshalb stehen sie so schief.', 'Du stehst zu gerade. Das macht mich nervös.', 'Jetzt verbeuge ich mich. Fühlt sich komisch an. Aber nicht falsch.'],
  };
  function reich(o, w, rx, ry) { const h = strHash('reichsname' + w + rx + '_' + ry + G.seed) >>> 0, e = EIGEN[o.d], b = weltOf(w).b; o.n = nam(w, h, KAHL.has(b) || b === 'wueste' || b === 'schlucht' ? TROCKEN : HIN); if (e) { o.d = e[0]; o.sagt = e[1]; o.fall = [e[2], o.fall[1]]; } return o; }
  const SIEDL = {
    holz: { n: 'Sammlersiedlung', von: 'Für {K} haben wir gesammelt, bis die Körbe rissen. Jetzt füllen wir unsere eigenen.', d: 'Körbe, Netze und lange Haken. Was hier wächst, wird geerntet.' }, stein: { n: 'Steinhauersiedlung', von: 'Jeder Stein in der Mauer von {K} kam von uns. Bezahlt wurde mit einem Nicken.', d: 'Selbst die Löffel sind hier aus Stein.' }, erz: { n: 'Grubensiedlung', von: 'Unter Tage haben wir gesungen, damit {K} oben besser schläft. Falsch, und mit Absicht.', d: 'Unter jedem Haus führt eine Leiter nach unten.' },
    jaeger: { n: 'Fährtensiedlung', von: '{K} wollte jedes Tier dieser Welt an der Wand hängen haben. Die meisten haben wir gewarnt.', d: 'Leise Leute. Du siehst sie erst, wenn sie es wollen.' }, bauern: { n: 'Gartensiedlung', von: 'Von zehn Kisten gingen neun an {K}. Die zehnte mussten wir bewachen.', d: 'Gärten unter Tüchern und Glas. Jeder Tropfen wird zweimal gebraucht.' },
  };
  function dorf(o, w, rx, ry) { const s = 'dorf' + w + rx + '_' + ry, h = strHash(s + G.seed) >>> 0; o.A = SIEDL[o.k]; if (o.race) { o.n = ortsname(o.race, s); o.ort = s; o.alt = laute(o.race, [h % 15, (h >>> 4) % 15]); } else o.n = nam(w, h, ['rast', 'lager', 'stätt', 'weiler', 'hütten', 'winkel', 'grund', 'schacht']); return o; }

  /* ---------- Fremde murmeln, wenn man vorbeigeht ---------- */
  let mur = null, murT = 2; const KURZ = ['gruss', 'wasser', 'freund', 'gold', 'essen', 'sonne', 'haus', 'weg', 'stern'];
  function murmel(c) { const k = KI(mur.k), S = silben(mur.r, mur.k), x = mur.n.x * 2 | 0, y = (mur.n.y * 2 | 0) - 66, s = k < gelernt(mur.r) ? tr(KERN[k][1]) + '!' : ''; c.font = '16px Jersey20,monospace'; const w = s ? Math.ceil(c.measureText(s).width) + 14 : S.length * 16 + 12, l = x - (w >> 1); c.fillStyle = '#1c0d0a'; c.fillRect(l - 2, y - 2, w + 4, 26); c.fillRect(x - 2, y + 24, 5, 4); c.fillStyle = '#fbeccb'; c.fillRect(l, y, w, 22); if (s) { c.fillStyle = '#43180f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 11); } else schreib(c, mur.r, S, x, y + 3, 2, 1); }
  function listen(add, see, c, t) {
    if (!M.folk || !M.home) { mur = null; return; } if (murT > t + 30) murT = t + 2; if (mur && t > mur.t) { mur = null; murT = t + 3 + Math.random() * 4; }
    if (!mur && t > murT) { murT = t + 1; let b = null, bd = 74; for (const n of M.folk) if (n.race && ist(n.race)) { const d = Math.hypot(n.x - P.x, n.y - P.y); if (d < bd) { bd = d; b = n; } } if (b) { mur = { n: b, r: b.race, k: Math.random() < .4 ? 'gruss' : KURZ[Math.random() * KURZ.length | 0], t: t + 2.4 }; laut(b.race); } }
    if (mur && see(mur.n.x * 2 - 60, mur.n.y * 2 - 90, 120, 100)) add(mur.n.y + 1, murmel, c);
  }

  /* ---------- Fenster ---------- */
  const { esc, ic, btn, VIEWS, A } = UI.kit, leiste = f => `<span class="bar"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></span>`;
  const kasten = r => `<p>${tr(V[r].n)}: ${tr(stufe(r))}</p>${leiste(stand(r) / 100)}${stand(r) < 38 ? '<p class="dim">Beim Handeln zeigt ihr euch einfach alles mit den Fingern. Das klappt gut.</p>' : ''}${btn('sprache', r, ic('scroll') + (stand(r) < 100 ? 'Worte lernen' : 'Wörterbuch'))}`;
  const buch = r => { stil(); const n = gelernt(r); return `<div class="wbuch pap">${KERN.map((k, i) => `<div class="${i < n ? '' : 'zu'}">${i < n ? `<img src="${bildUrl(k[0])}" alt="">` : '<span></span>'}<span>${zeichen(r, silben(r, k[0]))}<br><span translate="no">${latein(r, k[0])}</span><br><b>${i < n ? tr(k[1]) : '?'}</b></span></div>`).join('')}</div>`; };
  VIEWS.sprache = r => { if (!ist(r)) return null; const v = stand(r), volk = VOLK.includes(r); return [V[r].n, `<div class="card pap"><p>${tr(V[r].art)}</p><p>${tr(stufe(r))} <span translate="no">${Math.floor(v)} %</span></p>${leiste(v / 100)}<p>${tr('Gruß')}: <span translate="no">${latein(r, 'gruss')}</span> ${zeichen(r, V[r].gr)}</p>${volk ? `<p class="ok">${tr('Wer sie versteht, findet schneller Freunde: +{A} %. Geschenke kosten {B} % weniger.').replace('{A}', Math.round((naehe(r) - 1) * 100)).replace('{B}', Math.round((1 - kurs(r)) * 100))}</p>` : ''}${v < 100 ? volk ? btn('sprueben', r, 'Neue Worte üben', { c: 'go' }) + '<p class="dim">Auch Gespräche, Geschenke und Schilder helfen beim Lernen.</p>' : '<p class="dim">Lies Inschriften, um mehr zu verstehen.</p>' : ''}</div><div class="sec"><h3>${tr('Wörterbuch: {A} von {B} Worten').replace('{A}', gelernt(r)).replace('{B}', KERN.length)}</h3>${buch(r)}</div>`]; };
  VIEWS.inschrift = o => { if (!o || !ist(o.r)) return null; const t = tr(o.t); return [o.n, `${tafelbild(o.r, satz(o.r, t))}${stand(o.r) < 100 ? `<p class="dim">Der Torkristall an deinem Gürtel übersetzt:</p>` : ''}<p translate="no" style="font-size:24px">${Lang.cur() === 'en' ? `“${esc(t)}”` : `„${esc(t)}“`}</p><p class="dim">${tr(V[o.r].n)}: ${tr(stufe(o.r))}</p>${btn('sprache', o.r, ic('scroll') + 'Wörterbuch')}`]; };
  Object.assign(A, { sprache: r => UI.open('sprache', r), sprueben: r => { UI.close(); ueben(r); } });
  const lexikon = r => `<p>${tr(V[r].n)}: ${tr(stufe(r))}</p>${leiste(stand(r) / 100)}${btn('sprache', r, ic('scroll') + 'Wörterbuch')}`;

  Gate.NEAR.fschild = 'Lesen';
  return { V, VOLK, KERN, TAFEL, ERST, ist, stand, lern, treffen, gelernt, stufe, kurs, naehe, silben, latein, zeichen, streifen, bildpunkte, schreib, satz, zeile, laut, rede, geschenkt, ueben, ortsname, ortsschild, vonOrt, lies, welt, fund, passt, voegel, kahl, reich, dorf, listen, kasten, lexikon, bild };
})();
window.Sprache = Sprache;
