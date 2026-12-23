'use strict';
/* Daten fuer Sternentor, fremde Welten, Voelker, Torbunker und Flotte (ohne DOM, laeuft auch in Node). */
raw('sonnenerz', 'Sonnenerz', .35, 6, 'gem', '#e8902a', '#fff0a8', '#7e4309');
raw('relikt', 'Relikte', .12, 6, 'orb', '#429080', '#d4e8b8', '#163f3e');
NODES.sonnenerz = { res: 'sonnenerz', hp: 7, tier: 6, n: 'Sonnenerz' };
NODES.reliktstein = { res: 'relikt', hp: 8, tier: 6, n: 'Reliktstein' };

BUILD.bunker = { line: 'wiss', u: 6, s: 3, w: 1.4, max: () => 1, maxL: () => 1, names: ['Torbunker'], d: 'Der Eingang in den Berg. Unten steht das Sternentor, und Raum für Raum entsteht deine Basis.' };
BUILD.wache = { line: 'sied', u: 1, s: 2, w: .5, max: s => 1 + (s > 3) + (s > 7), maxL: () => 1, names: ['Wachturm'], d: 'Schießt auf Räuber und Angreifer in der Nähe. Wird mit jedem Zeitalter stärker.' };
// nur einmal im ganzen Reich
const UNIQUE = new Set(['zentrum', 'markt', 'monument', 'werkstatt', 'wissen', 'schule', 'kraftwerk', 'fusion', 'dyson', 'rampe', 'tor', 'galaxis', 'bunker']);

Object.assign(MOBINFO, {
  eber: { hp: 1.5, sp: 42, dmg: 1.1, n: 'Eber' }, raeuber: { hp: 1.2, sp: 38, dmg: .9, n: 'Räuber', man: 1 }, bogner: { hp: .8, sp: 32, dmg: .7, rng: 105, n: 'Bogenräuber', man: 1 },
  kaefer: { hp: .35, sp: 52, dmg: .5, n: 'Rostkäfer' }, garde: { hp: 1.5, sp: 34, dmg: 1, n: 'Aschegarde', man: 1 }, lanze: { hp: 1.1, sp: 30, dmg: .9, rng: 125, n: 'Glutlanze', man: 1 },
  hohler: { hp: 1.3, sp: 33, dmg: 1.2, fly: 1, n: 'Hohler' }, fuerst: { hp: 19, sp: 24, dmg: 1.35, rng: 150, boss: 1, n: 'Aschefürst' }, koloss: { hp: 10, sp: 20, dmg: 1.3, boss: 1, n: 'Rostkoloss' },
  splitter: { hp: .8, sp: 62, dmg: .7, rng: 135, ship: 1, n: 'Splitterjäger' }, krone: { hp: 11, sp: 22, dmg: 1.4, rng: 190, ship: 1, boss: 1, n: 'Aschekrone' },
  gluthund: { hp: .6, sp: 62, dmg: .7, n: 'Gluthund' }, schmied: { hp: 3.2, sp: 23, dmg: 1.6, n: 'Glutschmied', man: 1 }, bohrer: { hp: 1, sp: 40, dmg: .9, n: 'Rostbohrer' }, dornling: { hp: 1.1, sp: 36, dmg: .9, n: 'Dornling' },
  spinne: { hp: .7, sp: 55, dmg: .8, n: 'Eisspinne' }, qualle: { hp: .7, sp: 24, dmg: .7, rng: 105, fly: 1, n: 'Glasqualle' }, waechter: { hp: 1.7, sp: 36, dmg: 1, rng: 130, fly: 1, n: 'Bronzewächter' }, dorn: { hp: 2.6, sp: 34, dmg: 1, rng: 165, ship: 1, n: 'Dornenschiff' },
  wurm: { hp: 9, sp: 26, dmg: 1.5, boss: 1, brut: 'eber', n: 'Sandschlinger' }, frostmutter: { hp: 11, sp: 27, dmg: 1.6, boss: 1, brut: 'spinne', n: 'Frostmutter' }, nebelkoenig: { hp: 12, sp: 24, dmg: 1.5, rng: 140, boss: 1, fly: 1, brut: 'hohler', n: 'Nebelkönig' }, urwaechter: { hp: 14, sp: 26, dmg: 1.6, rng: 160, boss: 1, fly: 1, brut: 'waechter', n: 'Urwächter' },
});
MOBINFO.koloss.brut = 'kaefer'; MOBINFO.krone.brut = 'splitter';

/* Voelker. want = Lieblingsgeschenke, eff = Bonus ab Freundschaft (a) und Buendnis (b) */
const RACES = {
  dunari: { n: 'Dunari', lead: 'Sahira', d: 'Karawanenvolk aus den Dünen. Sie kennen jeden Weg und schulden niemandem etwas.', want: ['nahrung', 'stoff', 'glas'], a: { g: .1 }, b: { g: .15 }, ta: '+10 % Ertrag beim Abbau', tb: '+15 % Ertrag beim Abbau', ship: 'segler' },
  moos: { n: 'Moosvolk', lead: 'Fennwurz', d: 'Scheue Waldwesen mit Geweih und Moospelz. Sie heilen, was andere aufgeben.', want: ['fasern', 'papier', 'nahrung'], a: { h: 60 }, b: { h: 90 }, ta: '+60 Leben', tb: '+90 Leben', ship: 'geweih' },
  uhr: { n: 'Uhrwerker', lead: 'Meister Tick', d: 'Sie bauen sich seit tausend Jahren selbst neu zusammen. Pünktlich, höflich, eigensinnig.', want: ['stahl', 'chips', 'kabel'], a: { p: .1 }, b: { p: .15, c: .05 }, ta: '+10 % Produktion', tb: '+15 % Produktion, 5 % billiger bauen', ship: 'galeone' },
  klan: { n: 'Freie Klans', lead: 'Hroka', d: 'Entlaufene Aschegarden. Sie haben ihre Masken verbrannt und kämpfen jetzt für sich.', want: ['leder', 'stahl', 'legierung'], a: { a: .25 }, b: { a: .35 }, ta: '+25 % Schaden', tb: '+35 % Schaden', ship: 'klinge' },
  vael: { n: 'Vael', lead: 'Lumen-Sieben', d: 'Wesen aus Glas und Licht. Sie sprechen in Farben und denken in Jahrhunderten.', want: ['kristall', 'quanten', 'glas', 'iridium'], a: { w: .3 }, b: { w: .4 }, ta: '+30 % Wissen', tb: '+40 % Wissen', ship: 'prisma' },
};
const RELN = ['Fremd', 'Bekannt', 'Freundschaft', 'Bündnis'], RELV = [0, 20, 50, 85];

/* Welten am Tor. b = Landschaft, lv = Gegnerstufe, kern = noetiger Energiekern, res = Vorkommen,
   mobs = Gegner, task = was man dort erledigen muss, damit die Welt frei ist */
const WELT = {
  dunar: { n: 'Dunar', b: 'wueste', lv: 5, kern: 0, res: ['kupfer', 'gold', 'silizium'], race: 'dunari', mobs: ['garde', 'gluthund', 'lanze'], mini: 'wurm', mn: 'Alter Sandschlinger', task: { kill: 10 }, d: 'Endlose Dünen unter zwei Sonnen. Ein kleines Volk schuftet hier für die Aschefürsten.', sieg: 'Die Aschegarde ist aus Dunar vertrieben.' },
  gruenau: { n: 'Grünau', b: 'wiese', lv: 6, kern: 0, res: ['holz', 'eisen', 'lithium'], mobs: ['eber', 'kaefer', 'kaefer'], task: { kill: 12 }, d: 'Sanfte Hügel, klare Flüsse, kein Mensch weit und breit. Ideal für eine neue Stadt.', sieg: 'Grünau ist sicher. Hier könnt ihr eine Stadt gründen.' },
  moosgrund: { n: 'Moosgrund', b: 'wald', lv: 6, kern: 1, res: ['holz', 'fasern', 'uran'], race: 'moos', mobs: ['kaefer', 'dornling', 'garde'], task: { kill: 14 }, d: 'Bäume so alt wie die Berge. Etwas beobachtet euch aus dem Unterholz.', sieg: 'Im Moosgrund ist wieder Ruhe eingekehrt.' },
  rostfeld: { n: 'Rostfeld', b: 'rost', lv: 7, kern: 1, res: ['titan', 'wolfram', 'bauxit'], mobs: ['kaefer', 'kaefer', 'bohrer', 'kaefer'], boss: 'koloss', task: { boss: 1 }, d: 'Eine tote Fabrikwelt. Die Maschinen sind längst weg, die Rostkäfer nicht.', sieg: 'Der Rostkoloss ist gefallen. Seine Schwärme zerfallen zu Staub.' },
  kupferhall: { n: 'Kupferhall', b: 'fels', lv: 7, kern: 2, res: ['kupfer', 'silizium', 'diamant'], race: 'uhr', mobs: ['kaefer', 'lanze', 'bohrer'], task: { relikt: 6 }, d: 'Schluchten voller Zahnräder. Alle vier Stunden schlägt irgendwo eine Glocke.', sieg: 'Die große Uhr von Kupferhall läuft wieder.' },
  frostwacht: { n: 'Frostwacht', b: 'eis', lv: 8, kern: 2, res: ['iridium', 'eis', 'titan'], race: 'klan', mobs: ['garde', 'gluthund', 'spinne'], mini: 'frostmutter', mn: 'Die Frostmutter', task: { kill: 18 }, d: 'Eis, Wind und Lagerfeuer. Die Klans verstecken sich hier vor ihren alten Herren.', sieg: 'Die Verfolger der Klans sind geschlagen.' },
  glasmeer: { n: 'Glasmeer', b: 'inseln', lv: 8, kern: 3, res: ['he3', 'kristall', 'silizium'], race: 'vael', mobs: ['qualle', 'hohler', 'kaefer'], task: { relikt: 8 }, d: 'Ein Meer, so still wie Glas. Nachts leuchtet es von unten.', sieg: 'Das Licht im Glasmeer brennt wieder.' },
  nebelmoor: { n: 'Nebelmoor', b: 'moor', lv: 9, kern: 3, res: ['deut', 'exo', 'uran'], mobs: ['hohler', 'dornling', 'hohler'], mini: 'nebelkoenig', mn: 'Der König ohne Namen', task: { kill: 20 }, d: 'Leere Mäntel ziehen durch den Nebel. Wer ihnen folgt, vergisst seinen Namen.', sieg: 'Der Nebel hebt sich. Darunter liegt fruchtbares Land.' },
  glutkessel: { n: 'Glutkessel', b: 'lava', lv: 9, kern: 4, res: ['platin', 'deut', 'diamant'], mobs: ['garde', 'lanze', 'schmied', 'gluthund'], stadt: 'asche', boss: 'fuerst', bn: 'Aschefürst Karg', task: { boss: 1 }, blockade: 1, d: 'Hier schmieden die Aschefürsten ihre Kronenschiffe. Der Himmel brennt.', sieg: 'Karg ist besiegt. Seine Schmieden stehen still.' },
  wolkenkrone: { n: 'Wolkenkrone', b: 'wolken', lv: 10, kern: 4, res: ['exo', 'kristall', 'platin'], mobs: ['waechter', 'hohler', 'waechter'], stadt: 'erste', mini: 'urwaechter', mn: 'Der letzte Wächter', task: { relikt: 12 }, erste: 1, d: 'Eine schlafende Stadt der Ersten, hoch über den Wolken. Jemand hat das Licht angelassen.', sieg: 'Wolkenkrone erwacht. Die Stadt der Ersten gehört jetzt euch allen.' },
  aschenthron: { n: 'Aschenthron', b: 'asche', lv: 11, kern: 5, res: ['exo', 'platin', 'kristall'], mobs: ['garde', 'lanze', 'schmied', 'gluthund'], stadt: 'asche', boss: 'fuerst', bn: 'Hochfürstin Morvath', task: { boss: 1 }, blockade: 2, d: 'Das Herz des Aschereichs. Morvath wartet seit viertausend Jahren auf jemanden wie dich.', sieg: 'Morvath ist gestürzt. Kein Volk muss mehr vor der Asche knien.' },
};
const RNDNAME = [['Kal', 'Ves', 'Tor', 'Mir', 'Ash', 'Ul', 'Bran', 'Sel', 'Ny', 'Or'], ['ado', 'enna', 'ith', 'uun', 'ara', 'okh', 'eris', 'imar', 'olo', 'ax']];
const FREEB = ['wueste', 'wiese', 'wald', 'rost', 'fels', 'eis', 'inseln', 'moor', 'lava'];
function weltOf(id) {   // feste Welt oder zufaellige Adresse "x123"
  if (WELT[id]) return WELT[id]; const h = strHash('welt' + id), lv = 6 + h % 6, pool = [['kupfer', 'eisen', 'gold'], ['uran', 'bauxit', 'silizium'], ['titan', 'wolfram', 'lithium'], ['diamant', 'iridium', 'he3'], ['platin', 'deut', 'eis'], ['exo', 'kristall', 'platin']][lv - 6];
  return { n: RNDNAME[0][h % 10] + RNDNAME[1][(h >>> 4) % 10], b: FREEB[(h >>> 8) % 9], lv, kern: 0, res: pool, mobs: [['garde', 'lanze', 'gluthund'], ['kaefer', 'kaefer', 'bohrer'], ['hohler', 'qualle'], ['eber', 'wolf', 'kaefer'], ['dornling', 'kaefer'], ['spinne', 'gluthund', 'garde']][(h >>> 12) % 6], task: { kill: 12 }, rnd: 1, d: 'Eine unbekannte Welt. Niemand weiß, was euch dort erwartet.', sieg: 'Diese Welt ist jetzt sicher.' };
}

/* Raeume im Torbunker: x,y,w,h in Kacheln; row 0 liegt ueber dem Gang, row 1 darunter */
const ROOMS = {
  tor: { n: 'Torsaal', x: 32, y: 3, w: 14, h: 11, l0: 1, max: 1, d: 'Hier steht das Sternentor.' },
  leit: { n: 'Leitstand', x: 49, y: 5, w: 8, h: 9, l0: 1, max: 1, d: 'Von hier wählst du Adressen an.' },
  kranken: { n: 'Krankenstation', x: 60, y: 5, w: 8, h: 9, w2: .9, d: 'Du erholst dich schneller und bekommst mehr Leben.', eff: l => `+${l * 30} Leben, Erholung +${l * 40} %` },
  quart: { n: 'Quartiere', x: 21, y: 5, w: 8, h: 9, w2: .8, d: 'Platz für dein Torteam und für weitere Trupps.', eff: l => `${Math.min(4, l)} Begleiter, ${l} ${l === 1 ? 'zusätzlicher Trupp' : 'zusätzliche Trupps'}` },
  waffen: { n: 'Waffenkammer', x: 11, y: 5, w: 8, h: 9, w2: 1, d: 'Der Funkenwerfer: Du und dein Team schießt auf Abstand.', eff: l => `Fernwaffe mit ${60 + l * 20} % Schaden` },
  archiv: { n: 'Kammer der Ersten', x: 1, y: 5, w: 8, h: 9, w2: 1.1, d: 'Hier lest ihr alte Sternkarten und findet unbekannte Adressen.', eff: l => `${l * 2} unbekannte Adressen gleichzeitig` },
  labor: { n: 'Relikt-Labor', x: 1, y: 21, w: 8, h: 8, w2: 1, d: 'Macht aus Relikten Erfindungen der Ersten.', eff: l => `Erfindungen bis Rang ${l}` },
  kern: { n: 'Energiekern', x: 11, y: 21, w: 8, h: 8, w2: 1.3, d: 'Mehr Energie, weitere Adressen.', eff: l => `Reichweite ${l} von 5` },
  schild: { n: 'Schildraum', x: 21, y: 21, w: 8, h: 8, w2: 1, d: 'Ein Schleier aus Funken vor dem Tor. Angriffe durch das Tor werden seltener und schwächer.', eff: l => `Angreifer −${l * 15} %` },
  lift: { n: 'Aufzug', x: 35, y: 21, w: 8, h: 6, l0: 1, max: 1, d: 'Bringt dich an die Oberfläche.' },
  halle: { n: 'Halle der Völker', x: 46, y: 21, w: 8, h: 8, w2: 1, d: 'Hier empfangt ihr Gesandte. Geschenke wirken stärker, und Bündnisse werden möglich.', eff: l => `Vertrauen +${l * 15} %` },
  werft: { n: 'Unterirdische Werft', x: 57, y: 21, w: 12, h: 10, w2: 1.5, d: 'Baut Sternenschiffe. Das Dach öffnet sich zum Himmel.', eff: l => `Schiffsklassen bis ${l}` },
};
const roomCost = (id, l) => ({ ...matCost(Math.min(11.5, 5.7 + l * .95), ROOMS[id].w2 * 1.1, id + l), ...(l > 1 ? { sonnenerz: amount('sonnenerz', 1.2 * l, 5 + l) } : {}) });

/* Erfindungen der Ersten: kosten Relikte */
const RTECH = [
  { id: 'lampe', r: 1, c: 8, n: 'Lichtkugel', d: 'Eine schwebende Lampe folgt dir. Viel mehr Licht in Höhlen.', eff: { l: .6 } },
  { id: 'stiefel', r: 1, c: 14, n: 'Windstiefel', d: '15 % schneller laufen.', eff: { s: .15 } },
  { id: 'hand', r: 2, c: 26, n: 'Resonanzhand', d: '+25 % Ertrag beim Abbau.', eff: { g: .25 } },
  { id: 'schleier', r: 2, c: 34, n: 'Funkenschleier', d: '+100 Leben.', eff: { h: 100 } },
  { id: 'webstuhl', r: 3, c: 55, n: 'Materiewebstuhl', d: '+25 % Produktion.', eff: { p: .25 } },
  { id: 'echo', r: 3, c: 70, n: 'Zwillingsfunke', d: 'Der Funkenwerfer schießt doppelt.' },
  { id: 'faden', r: 4, c: 110, n: 'Gedankenfaden', d: '+50 % Wissen.', eff: { w: .5 } },
  { id: 'sturm', r: 5, c: 180, n: 'Sternensturm', d: '+60 % Schaden und +20 % Produktion.', eff: { a: .6, p: .2 } },
];

/* Schiffe: k = Werftstufe, pw = Kampfkraft, hp/sp/dmg fuer den Flug */
const SHIPS = {
  gluehwurm: { n: 'Glühwurm', k: 1, w: 1.6, pw: 1, hp: 1, sp: 1.35, dmg: .8, d: 'Kleiner Späher mit Laterne am Bug. Flink und kaum zu treffen.' },
  schwalbe: { n: 'Schwalbe', k: 2, w: 2.2, pw: 2, hp: 1.3, sp: 1.5, dmg: 1.2, d: 'Wendiger Jäger mit Sichelflügeln.' },
  fackel: { n: 'Fackel', k: 3, w: 4, pw: 5, hp: 2.4, sp: 1.05, dmg: 1.8, d: 'Fregatte mit brennendem Bug. Das Rückgrat deiner Flotte.' },
  leuchtturm: { n: 'Leuchtturm', k: 4, w: 7, pw: 12, hp: 4.5, sp: .8, dmg: 2.8, d: 'Schwerer Kreuzer. Sein Lichtkegel schneidet durch jede Krone.' },
  sonnenrad: { n: 'Sonnenrad', k: 5, w: 12, pw: 26, hp: 7, sp: .85, dmg: 4, d: 'Flaggschiff. Ein ganzer Reaktor, in Bronze gefasst.' },
  kranich: { n: 'Kranich', k: 2, w: 2.6, pw: 3, hp: 3, sp: 1, dmg: .7, d: 'Transporter mit zwei Auslegern. Langsam, zäh und immer voller Kisten.' },
  igel: { n: 'Igel', k: 3, w: 4.4, pw: 6, hp: 2, sp: .95, dmg: 2.3, d: 'Rundum bewaffnet. Von welcher Seite man auch kommt, es ist die falsche.' },
  sternwal: { n: 'Sternwal', k: 5, w: 10, pw: 22, hp: 8.5, sp: .7, dmg: 3, d: 'Trägerschiff. In seinem Bauch schlafen drei Schwalben.' },
  segler: { n: 'Dünensegler', ally: 'dunari', pw: 6, hp: 2.2, sp: 1.55, dmg: 1.5, d: 'Fährt auf Sonnenwind, wie früher auf Sand. Die Dunari haben die Segel selbst genäht.' },
  prisma: { n: 'Prisma', ally: 'vael', pw: 14, hp: 3.8, sp: 1.25, dmg: 3, d: 'Fünf Kristalle, die sich an der Hand halten. Es singt beim Fliegen.' },
  geweih: { n: 'Geweihschiff', ally: 'moos', pw: 8, hp: 3.5, sp: 1.1, dmg: 1.4, d: 'Gewachsen, nicht gebaut. Ein Geschenk des Moosvolks.' },
  galeone: { n: 'Uhrwerk-Galeone', ally: 'uhr', pw: 11, hp: 4.2, sp: .8, dmg: 2, d: 'Tausend Zahnräder und eine sehr höfliche Bordkanone.' },
  klinge: { n: 'Klingenboot', ally: 'klan', pw: 9, hp: 2.6, sp: 1.4, dmg: 2.2, d: 'Erbeutet, umgebaut und rot bemalt. Die Klans lieben es.' },
};
const shipCost = id => ({ ...matCost(Math.min(11.5, 6 + SHIPS[id].k * .95), SHIPS[id].w, id, 5), sonnenerz: amount('sonnenerz', SHIPS[id].w * .8, 5 + SHIPS[id].k) });
const SECTORS = [
  { id: 'patrouille', n: 'Patrouille im Heimatsystem', lv: 6, pw: 1, w: ['splitter', 5], d: 'Splitterjäger spähen eure Welt aus. Vertreibt sie.' },
  { id: 'konvoi', n: 'Konvoi der Dunari', lv: 7, pw: 4, w: ['splitter', 9], race: 'dunari', d: 'Beschützt die Handelsschiffe der Dunari.' },
  { id: 'truemmer', n: 'Trümmerfeld', lv: 8, pw: 8, w: ['splitter', 8], erz: 1, d: 'Viel Sonnenerz, und ihr seid nicht die Einzigen, die es wissen.' },
  { id: 'glut', n: 'Blockade über Glutkessel', lv: 9, pw: 16, w: ['splitter', 10], boss: 1, block: 1, d: 'Eine Aschekrone versperrt den Weg. Erst wenn sie fällt, ist das Tor dort frei.' },
  { id: 'nebel', n: 'Hinterhalt im Nebel', lv: 9, pw: 20, w: ['splitter', 8], w2: ['dorn', 3], erz: 1, d: 'Dornenschiffe lauern zwischen den Wolken. Jemand muss sie herauslocken.' },
  { id: 'schmiede', n: 'Angriff auf die Kronenschmiede', lv: 10, pw: 32, w: ['splitter', 8], w2: ['dorn', 5], boss: 1, d: 'Hier wächst die nächste Aschekrone heran. Besser, sie wird nie fertig.' },
  { id: 'thron', n: 'Schlacht um den Aschenthron', lv: 11, pw: 45, w: ['splitter', 14], w2: ['dorn', 4], boss: 2, block: 2, d: 'Zwei Aschekronen und alles, was Morvath noch hat. Bringt Freunde mit.' },
];

/* Raeume, Staedte, Grenzen */
const townMax = age => 1 + (age > 0) + Math.floor(Math.max(0, age) / 2);
const foundCost = (n, age) => ({ ...matCost(Math.max(.9, age - .2), 1.6 + n * .5, 'stadt' + n, 4), nahrung: amount('nahrung', 4 + n, Math.max(0, age)) });

/* Zweite Geschichte: das Sternentor. Laeuft neben der Hauptgeschichte, ab der Industriezeit. */
const GSTORY = [
  { age: 5, w: 'Ada', x: 5, t: ['{N}, die Eisenbahner im Süden haben etwas gefunden. Bronze, groß wie ein Haus, halb im Sand. Sie sagen, es summt.', 'Keiner will näher ran. Ich schon. Kommst du mit?', 'Die Karte zeigt dir die Stelle.'], g: 'Finde das halb vergrabene Tor im Süden', need: { g: 'ring', n: 1 }, r: 2 },
  { age: 5, w: 'Ada', x: 5, t: ['Zehn Klingen aus Bronze, und keine einzige Schweißnaht. Das hat niemand von uns gebaut.', 'Wir graben es aus. Mit Seilen, Pferden und sehr viel Kaffee.'], g: 'Grabe das Tor aus', need: { g: 'ring', n: 2 }, r: 3 },
  { age: 6, w: 'Major Brandt', x: 6, t: ['Major Brandt, Sicherheit. Bei allem Respekt: Das Ding gehört nicht auf einen Marktplatz.', 'Wir bringen es unter die Erde. Fels drumherum, eine dicke Tür davor. Und jemand mit kühlem Kopf, der es bewacht. Sie, {N}.'], g: 'Baue den Torbunker', need: { b: 'bunker', l: 1 }, r: 3 },
  { age: 6, w: 'Major Brandt', x: 6, t: ['Der Aufzug fährt. Sehen Sie sich um. Vieles ist noch nackter Fels, aber das Tor steht.', 'Dr. Sato sagt, die Runensteine seien ein Telefonbuch. Die erste Nummer hat sie schon. Gehen Sie zum Leitstand.'], g: 'Wähle Dunar an und geh durch das Tor', need: { g: 'seen', w: 'dunar' }, r: 4 },
  { age: 6, w: 'Sahira', x: 'dunari', t: ['Ihr kommt durch das Tor, und ihr tragt keine Asche im Gesicht. Dann seid ihr keine von ihnen.', 'Die Aschefürsten holen jeden Mond unser Kupfer. Und manchmal unsere Kinder.', 'Helft uns. Oder geht wieder. Aber verratet uns nicht.'], g: 'Befreie Dunar von der Aschegarde', need: { g: 'free', w: 'dunar' }, r: 5 },
  { age: 6, w: 'Major Brandt', x: 6, t: ['Sie haben eine Welt befreit. Mit einer Handvoll Leute. Das wird jemanden sehr wütend machen.', 'Nächstes Mal gehen Sie nicht allein. Richten Sie Quartiere ein und nehmen Sie ein Team mit.'], g: 'Baue die Quartiere und stelle ein Torteam auf', need: { g: 'team', n: 1 }, r: 4 },
  { age: 6, w: 'Major Brandt', x: 6, t: ['Mit Schwertern gegen Glutlanzen, das geht nicht ewig gut. Die Werkstatt hat da eine Idee. Sie nennt es Funkenwerfer.'], g: 'Baue die Waffenkammer', need: { g: 'room', w: 'waffen', n: 1 }, r: 4 },
  { age: 6, w: 'Dr. Yuna Sato', x: 6, t: ['Die zweite Adresse. Grüne Hügel, atembare Luft, keine Nachbarn. {N}, wir könnten dort wohnen.', 'Eine zweite Stadt. Auf einer anderen Welt. Ich muss mich kurz setzen.'], g: 'Gründe eine Stadt auf einer fremden Welt', need: { g: 'offtown', n: 1 }, r: 6 },
  { age: 6, w: 'Dr. Yuna Sato', x: 6, t: ['Für die ferneren Adressen reicht unser Strom nicht. Wir brauchen einen eigenen Energiekern unter dem Berg.'], g: 'Baue den Energiekern', need: { g: 'room', w: 'kern', n: 1 }, r: 5 },
  { age: 6, w: 'Fennwurz', x: 'moos', t: ['Still. Der Wald hat dich schon gehört, bevor du gekommen bist.', 'Rostkäfer nagen an den alten Wurzeln. Wir kämpfen nicht. Aber wir vergessen nie, wer es für uns getan hat.'], g: 'Hilf dem Moosvolk', need: { g: 'free', w: 'moosgrund' }, r: 6 },
  { age: 7, w: 'Milo', x: 7, t: ['Eine Botschaft voller Aliens, und ich darf nicht mal salutieren? Bau ihnen wenigstens einen Raum, in dem sie nicht mit dem Geweih hängen bleiben.'], g: 'Baue die Halle der Völker', need: { g: 'room', w: 'halle', n: 1 }, r: 5 },
  { age: 7, w: 'Milo', x: 7, t: ['Geschenke, Hilfe, Geduld. So macht man Freunde. Bei mir hat es mit Kuchen geklappt.'], g: 'Schließe Freundschaft mit einem Volk', need: { g: 'rel', v: 50, n: 1 }, r: 6 },
  { age: 7, w: 'Major Brandt', x: 7, t: ['Ortung! Splitterjäger am Rand des Systems. Durch das Tor kommen sie nicht mehr so leicht, also kommen sie jetzt von oben.', 'Wir brauchen eine Werft. Und Schiffe.'], g: 'Baue dein erstes Sternenschiff', need: { g: 'ships', n: 1 }, r: 7 },
  { age: 7, w: 'Milo', x: 7, t: ['Sie gehört dir, Kapitän. Dreh eine Runde. Und wenn dir jemand entgegenkommt, der nach Asche riecht: Du weißt schon.'], g: 'Gewinne die Patrouille im Heimatsystem', need: { g: 'sector', w: 'patrouille' }, r: 7 },
  { age: 8, w: 'Hroka', x: 'klan', t: ['Ich trug ihre Maske, vierzig Winter lang. Dann sah ich mein eigenes Dorf brennen.', 'Die Fürsten sagen, sie seien Sterne. Ich habe einen bluten sehen. Willst du wissen, wo?'], g: 'Hilf den Freien Klans auf Frostwacht', need: { g: 'free', w: 'frostwacht' }, r: 7 },
  { age: 8, w: 'Meister Tick', x: 'uhr', t: ['Tick. Verzeihung. Tack. Unsere große Uhr steht. Ohne sie wissen wir nicht, wann wir sind.', 'Es fehlen sechs Teile. Sie liegen in den Schluchten. Käfer sitzen darauf. Wie unhöflich.'], g: 'Bringe die Uhr von Kupferhall in Gang', need: { g: 'free', w: 'kupferhall' }, r: 7 },
  { age: 9, w: 'Lumen-Sieben', x: 'vael', t: ['Wir sahen deinen Stern flackern, kleiner Hüter. Wir sahen auch die, die vor dir kamen.', 'Die Aschefürsten waren einst Schüler der Ersten. Sie wollten das ganze Licht. Als sie es bekamen, verbrannten sie.', 'Was übrig ist, ist Asche mit einer Krone.'], g: 'Entzünde das Licht im Glasmeer', need: { g: 'free', w: 'glasmeer' }, r: 8 },
  { age: 9, w: 'Hroka', x: 'klan', t: ['Karg. Der Schmied unter den Fürsten. Er baut ihre Kronenschiffe im Glutkessel.', 'Eine davon hängt über seinem Tor. Hol sie runter, dann gehen wir gemeinsam rein.'], g: 'Durchbrich die Blockade über Glutkessel', need: { g: 'sector', w: 'glut' }, r: 8 },
  { age: 9, w: 'Hroka', x: 'klan', t: ['Der Weg ist frei. Für mein Dorf, {N}. Und für jedes, das noch brennt.'], g: 'Besiege Aschefürst Karg', need: { g: 'free', w: 'glutkessel' }, r: 9 },
  { age: 10, w: 'Lumen-Sieben', x: 'vael', t: ['Die Ersten haben eine Stadt hinterlassen, über den Wolken. Sie schläft. Sie wartet auf jemanden, der leise auftritt.'], g: 'Wecke Wolkenkrone', need: { g: 'free', w: 'wolkenkrone' }, r: 9 },
  { age: 10, w: 'Sahira', x: 'dunari', t: ['Allein haben wir gekniet. Du hast uns gezeigt, dass man auch zusammen stehen kann.', 'Ruf die Völker, {N}. Sie werden kommen.'], g: 'Schließe Bündnisse mit drei Völkern', need: { g: 'rel', v: 85, n: 3 }, r: 9 },
  { age: 10, w: 'Hroka', x: 'klan', t: ['Alle Schiffe sind da. Geweihe, Zahnräder, Klingen. So eine hässliche Flotte habe ich noch nie gesehen. Ich könnte weinen.'], g: 'Gewinne die Schlacht um den Aschenthron', need: { g: 'sector', w: 'thron' }, r: 10 },
  { age: 10, w: 'Hochfürstin Morvath', x: 'asche', t: ['Viertausend Jahre, Hüter. Dich hat der Stein auch berührt. Du alterst nicht. Du bist wie ich.', 'Komm. Nimm dir das ganze Licht. Oder versuch, es mir zu nehmen.'], g: 'Besiege Morvath auf dem Aschenthron', need: { g: 'free', w: 'aschenthron' }, r: 12 },
  { age: 10, w: 'Sahira', x: 'dunari', t: ['Hörst du das? Nichts. Keine Trommeln, keine Lanzen. Meine Tochter fragt, was Asche ist.', 'Bau weiter, {N}. Es gibt noch viele Tore, hinter denen jemand im Dunkeln sitzt.'], g: 'Hilf fünf unbekannten Welten', need: { g: 'rnd', n: 5 }, r: 10 },
];
/* Erste Begegnung: zwei Antworten, zwei Wirkungen */
const MEET = {
  dunari: ['Wir sind keine Götter. Wir haben nur Wasser dabei.', 12, 'Wer ist hier der Anführer?', 3], moos: ['(Schweigen und warten)', 14, 'Wir können euch beschützen!', 5], uhr: ['Wie spät ist es bei euch?', 14, 'Sind das echte Zahnräder?', 6],
  klan: ['Ich habe Platz an meinem Feuer.', 13, 'Könnt ihr kämpfen?', 9], vael: ['(Die Lampe dreimal an- und ausmachen)', 15, 'Was seid ihr?', 5],
};
const MEETT = { dunari: 'Sahira lacht. „Wasser! Dann seid ihr mir jetzt schon lieber als jeder Fürst.“', moos: 'Ein Geweih neigt sich, ganz langsam. „Endlich jemand, der zuhört.“', uhr: '„Es ist kurz vor Freundschaft“, sagt Meister Tick und klickt zufrieden.', klan: 'Hroka setzt sich. „Gut. Dann rede ich.“', vael: 'Lumen-Sieben blinkt zurück. Dreimal. Dann ein viertes Mal, sehr hell.' };

/* ---------- Kartengeneratoren ---------- */
const BIOM = {   // a Grundboden, b zweiter Boden, w Wasser/Abgrund, wl Anteil davon, n Vorkommen, v Baumart, amb Licht
  wueste: { a: 2, b: 5, w: 1, wl: .2, n: { stein: .025, quarz: .012, baum: .008 }, v: 2, amb: [255, 236, 200] }, wiese: { a: 3, b: 4, w: 1, wl: .3, n: { baum: .05, busch: .02, stein: .015, schilf: .012 }, v: 0, amb: [255, 246, 224] },
  wald: { a: 4, b: 3, w: 1, wl: .24, n: { baum: .16, busch: .03, schilf: .02 }, v: 0, amb: [206, 214, 170] }, rost: { a: 24, b: 20, w: 1, wl: .14, n: { mstein: .04, stein: .02 }, v: 2, amb: [244, 200, 164] },
  fels: { a: 5, b: 3, w: 1, wl: .22, n: { stein: .06, kalk: .04, baum: .015 }, v: 0, amb: [250, 226, 196] }, eis: { a: 6, b: 5, w: 1, wl: .24, n: { baum: .04, stein: .03 }, v: 1, amb: [226, 218, 232] },
  inseln: { a: 3, b: 2, w: 1, wl: .46, n: { baum: .03, schilf: .03, busch: .015 }, v: 0, amb: [186, 206, 220] }, moor: { a: 25, b: 4, w: 0, wl: .3, n: { schilf: .05, baum: .03, stein: .01 }, v: 0, amb: [142, 138, 150] },
  lava: { a: 20, b: 5, w: 21, wl: .3, n: { mstein: .04, stein: .02 }, v: 2, amb: [220, 150, 126] }, wolken: { a: 22, b: 3, w: 23, wl: .36, n: { baum: .03, busch: .02 }, v: 0, amb: [255, 238, 226] }, asche: { a: 20, b: 10, w: 21, wl: .24, n: { mstein: .05 }, v: 2, amb: [168, 122, 118] },
};
const SOLID = new Set([0, 1, 12, 19, 21, 23]);
/* Stadtplan der Voelker: [x, y] = linke untere Kachel eines Hauses, vom Stadtkern aus */
const STADTPLAN = [[-9, -10], [6, -10], [-13, -6], [10, -6], [-14, -1], [11, -1], [-13, 4], [10, 4], [-9, 9], [6, 9], [-15, 9], [12, 9]];
const PFLASTER = { moos: 29, klan: 29, vael: 28, erste: 28, asche: 27 }, NATUR = { wald: ['pilz', 3], moor: ['pilz', 3], inseln: ['riff', 2], eis: ['riff', 2], lava: ['obelisk', 0], asche: ['obelisk', 0] };
/* st = Zustand der Welt { free, kill, teile, mini }, orte = eigene Staedte des Spielers dort */
function genWelt(seed, id, st = {}, orte = []) {
  const W = weltOf(id), B = BIOM[W.b], S = 128, m = blank(id, S, S, B.w), sd = (seed + strHash(id)) >>> 0, n = noise(sd), n2 = noise(sd + 5), n3 = noise(sd + 11), r = rng(sd), far = (x, y, q) => orte.every(t => Math.hypot(t.x - x, t.y - y) >= q), gx = [64, 42, 86, 30, 98].find(x => far(x, 104, 16)) || 64, gy = 104, art = W.race || W.stadt || '', stein = PFLASTER[art] || 26;
  let stadt = null; for (let t = 0; t < 400 && art && !stadt; t++) { const x = 22 + r() * (S - 44) | 0, y = 24 + r() * (S - 60) | 0, d = Math.hypot(x - gx, y - gy); if (d > 36 && d < 62 + t * .1 && far(x, y, t < 300 ? 34 : 24)) stadt = [x, y]; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = Math.hypot(x - 64, y - 64), i = y * S + x, h = n(x / 13, y / 13) + (q > 52 ? -(q - 52) * .09 : 0) + (q < 9 ? .25 : 0), dg = Math.hypot(x - gx, y - gy + 2);
    m.g[i] = dg < 10 || (Math.abs(x - gx + Math.sin(y * .3) * 2) < 2.4 && y > 60 && y < gy) || (stadt && Math.hypot(x - stadt[0], y - stadt[1]) < 18) || !far(x, y, 13) ? B.a : h < B.wl ? B.w : n2(x / 11, y / 11) > .58 ? B.b : B.a;
  }
  const pflaster = (x, y, q, k) => { for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) if (a * a + b * b <= q * q && x + a > 1 && x + a < S - 2 && y + b > 1 && y + b < S - 2 && (k >= 1 || n3((x + a) / 2.3 + 60, (y + b) / 2.3) < k)) m.g[(y + b) * S + x + a] = stein; };
  const strasse = (x0, y0, x1, y1, q, k) => { const l = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), bx = (y1 - y0) / l, by = (x0 - x1) / l; for (let i = 0; i <= l; i++) { const t = i / l, w = l > 20 ? Math.sin(t * 6.283) * 4 : 0, x = Math.round(x0 + (x1 - x0) * t + bx * w), y = Math.round(y0 + (y1 - y0) * t + by * w); for (let b = -q - 1; b <= q + 1; b++) for (let a = -q - 1; a <= q + 1; a++) { const i = (y + b) * S + x + a; if (m.g[i] !== stein) m.g[i] = Math.abs(a) <= q && Math.abs(b) <= q && (k >= 1 || n3((x + a) / 2.3 + 60, (y + b) / 2.3) < k) ? stein : SOLID.has(m.g[i]) ? B.a : m.g[i]; } } };
  pflaster(gx, gy, 7, art ? .74 : .56); if (stadt) { const [x, y] = stadt; strasse(gx, gy - 4, x, y + 5, 1, .78); pflaster(x, y + 1, 7, 1); STADTPLAN.forEach(([a, b]) => strasse(x, y + 1, x + a + 1, y + b + 1, 0, 1)); }
  const ok = reach(m, gx, gy + 1, i => !SOLID.has(m.g[i])), free = (x, y) => x > 2 && y > 2 && x < S - 3 && y < S - 3 && ok[y * S + x], inS = (x, y, q = 18) => stadt && Math.hypot(x - stadt[0], y - stadt[1]) < q || !far(x, y, q);
  const spot = (min, max, clear = 2) => { for (let t = 0; t < 5000; t++) { const x = 6 + r() * (S - 12) | 0, y = 6 + r() * (S - 12) | 0, d = Math.hypot(x - gx, y - gy); if (d < min || d > max || !free(x, y) || inS(x, y, 20) || used.some(u => Math.hypot(u[0] - x, u[1] - y) < 13)) continue; let c = 0; for (let b = -clear; b <= clear; b++) for (let a = -clear; a <= clear; a++) c += free(x + a, y + b) ? 1 : 0; if (c < (clear * 2 + 1) ** 2 * .8) continue; used.push([x, y]); return [x, y]; } return null; };
  const used = [[gx, gy]]; m.deco = []; m.folk = []; m.lights = [];
  const camps = []; for (let i = 0; i < (W.rnd ? 4 : 6); i++) { const c = spot(20, 100, 2); if (c) camps.push(c); }
  const chef = W.boss ? stadt && W.stadt ? [stadt[0], stadt[1] + 3] : spot(40, 100, 3) || spot(24, 110, 2) : null, mini = W.mini && !st.mini ? spot(34, 110, 3) : null, alt = []; for (let i = 0; i < 7; i++) { const c = spot(13, 110, 2); if (c) alt.push(c); }
  for (let y = 3; y < S - 3; y++) for (let x = 3; x < S - 3; x++) {
    const i = y * S + x; if (!ok[i] || m.g[i] >= 26 || Math.hypot(x - gx, y - gy + 1) < 9 || inS(x, y, 16) || used.some((u, k) => k && Math.hypot(u[0] - x, u[1] - y) < 4)) { r(); r(); continue; }
    const p = r(), q = r(), v = n3(x / 7, y / 7); let k = null;
    if (v > .62 && p < .2) k = 'R' + (n(x / 5 + 40, y / 5) > .5 ? 0 : q < .5 ? 1 : 2); else if (v < .28 && p < .12) k = 'sonnenerz'; else { let a = .2; for (const t in B.n) { if (p >= a && p < a + B.n[t]) k = t; a += B.n[t]; } if (p > .9985) k = 'rune'; else if (p > .9965) k = 'reliktstein'; }
    if (k) { const res = k[0] === 'R' ? W.res[+k[1]] : null, o = m.o[i] = mkNode(res ? (NODES[res] ? res : 'erzstein') : k, res || undefined); if (k === 'baum') o.v = B.v; if (res) o.lvl = Math.max(6, W.lv - 1); }
  }
  { let c = m.o.filter(o => o && o.k === 'sonnenerz').length; for (let t = 0; t < 9000 && c < 34; t++) { const x = 4 + r() * (S - 8) | 0, y = 4 + r() * (S - 8) | 0, i = y * S + x; if (ok[i] && !m.o[i] && m.g[i] < 26 && !inS(x, y) && Math.hypot(x - gx, y - gy) > 10 && !used.some(u => Math.hypot(u[0] - x, u[1] - y) < 7)) { m.o[i] = mkNode('sonnenerz'); c++; } } }
  const block = (x, y, w, d = 1) => { for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) if (x + a > 0 && x + a < S && y - b > 0 && far(x + a, y - b, 3)) m.o[(y - b) * S + x + a] = { k: 'block', dead: 0 }; };
  const put = (k, x, y, w, a, d) => { m.deco.push({ k, a, x: (x + w / 2) * 16, y: (y + 1) * 16 }); block(x, y, w, d); };
  // Steinplatz am Tor: Saeulenring, Torharfe
  block(gx - 3, gy - 2, 7); block(gx - 3, gy - 1, 7); m.f.push({ t: 'stor', x: gx * 16 + 8, y: gy * 16, r: 34 });
  const sv = { asche: 6, vael: 4, erste: 4 }[art] || (B.w === 21 ? 6 : 0); for (const [a, b] of [[-7, -3], [7, -3], [-8, 1], [8, 1], [-6, 5], [6, 5], [-4, -6], [4, -6]]) put('saeule', gx + a, gy + b, 1, sv + (r() < (art ? .3 : .6) ? 1 : 0));
  put('harfe', gx + 4, gy + 3, 2); m.f.push({ t: 'harfe', x: (gx + 5) * 16, y: (gy + 4) * 16, r: 26 });
  if (stadt) {
    const [x, y] = stadt; m.stadt = stadt; put('gross', x - 3, y - 5, 7, art, 4); STADTPLAN.forEach(([a, b], i) => put('haus', x + a, y + b, 3, art + ((i * 7 + (r() * 3 | 0)) % 3), 2)); put('brunnen', x - 1, y + 1, 3, art, 2); for (const a of [-5, 5]) for (const b of [-3, 6]) put('laterne', x + a, y + b, 1, art);
    if (W.race) { put('stand', x - 7, y + 2, 2, r() * 4 | 0); put('stand', x + 6, y + 2, 2, r() * 4 | 0); m.f.push({ t: 'npc', race: W.race, x: x * 16 + 8, y: (y + 4) * 16, r: 28 }); m.lights.push({ x: x * 16 + 8, y: y * 16 + 40, r: 230, a: .6 }); for (let i = 0; i < 18; i++) { const h = i < 7 ? [0, 5] : STADTPLAN[i - 7], X = (x + h[0] + (i < 7 ? 0 : 1)) * 16 + 8, Y = (y + h[1] + (i < 7 ? 0 : 2)) * 16 + 8; m.folk.push({ race: W.race, x: X + (i < 7 ? (r() - .5) * 70 : 0), y: Y, hx: X, hy: Y, w: r() * 4, vx: 0, vy: 0, fr: 0 }); } } else put('statue', x - 7, y + 3, 2, 0), put('statue', x + 6, y + 3, 2, 0);
  }
  // Spuren der Ersten, Wracks und Landschaft
  alt.forEach(([x, y], i) => { const k = ['obelisk', 'bogen', 'statue', 'saeule', 'wrack', 'bogen', 'saeule'][i], dk = B.w === 21; if (k === 'obelisk') put(k, x, y, 1, dk ? 1 : 0); else if (k === 'bogen') { m.deco.push({ k, a: dk ? 1 : i === 5 ? 2 : 0, x: x * 16 + 8, y: y * 16 }); block(x - 2, y - 1, 1); block(x + 2, y - 1, 1); } else if (k === 'statue') put(k, x - 1, y, 2, 0); else if (k === 'wrack') put(k, x - 3, y, 6, W.b === 'rost' ? 1 : 0, 2); else for (const [a, b] of [[-2, -1], [2, -1], [-2, 2], [2, 2]]) if (free(x + a, y + b)) put(k, x + a, y + b, 1, sv + (r() < .7 ? 1 : 0)); });
  const nat = NATUR[W.b]; if (nat) for (let i = 0, t = 0; i < 26 && t < 2000; t++) { const x = 6 + r() * (S - 12) | 0, y = 6 + r() * (S - 12) | 0, k = y * S + x; if (!free(x, y) || m.o[k] || m.g[k] >= 26 || inS(x, y, 16) || used.some(u => Math.hypot(u[0] - x, u[1] - y) < 5)) continue; put(nat[0], x, y, nat[0] === 'riff' ? 2 : 1, nat[1] ? i % nat[1] : 1); i++; }
  const mob = (k, x, y, o) => { const b = mkMob(k, x * 16 + 8, y * 16 + 8, W.lv); Object.assign(b, o); m.mobs.push(b); };
  if (mini) { m.deco.push({ k: 'bogen', a: 2, x: mini[0] * 16 + 8, y: (mini[1] - 2) * 16 }); mob(W.mini, mini[0], mini[1], { feind: 1, mini: 1, name: W.mn }); }
  const near = ([x, y], q) => { for (let t = 0; t < 40; t++) { const a = x + (r() * q * 2 - q) | 0, b = y + (r() * q * 2 - q) | 0; if (free(a, b) && !m.o[b * S + a]) return [a, b]; } return [x, y]; };
  camps.forEach((c, i) => { if (!st.free && W.mobs.some(k => MOBINFO[k].man)) put('lager', c[0] - 3, c[1] - 2, 6); m.f.push({ t: 'chest', x: c[0] * 16 + 8, y: c[1] * 16 + 8, id: 'w' + id + i }); if (!st.free) for (let j = 0; j < 4 + (i & 1); j++) mob(W.mobs[j % W.mobs.length], ...near(c, 4), { feind: 1 }); });
  if (!st.free) for (let i = 0; i < 13; i++) { const c = spot2(); mob(W.mobs[i % W.mobs.length], c[0], c[1], { feind: 1 }); } else for (let i = 0; i < 4; i++) { const c = spot2(); mob(['kaefer', 'eber'][i & 1], c[0], c[1]); }
  function spot2() { for (;;) { const x = 6 + r() * (S - 12) | 0, y = 6 + r() * (S - 12) | 0; if (free(x, y) && !m.o[y * S + x] && !(W.race && inS(x, y)) && Math.hypot(x - gx, y - gy) > 15) return [x, y]; } }
  if (W.boss && !st.free) mob(W.boss, chef[0], chef[1], { boss: 1, feind: 1, name: W.bn || MOBINFO[W.boss].n });
  if (W.task.relikt && !st.free) for (let i = 0; i < W.task.relikt; i++) { const c = spot2(); if (!(st.teile || {})[i]) { m.f.push({ t: 'teil', i, x: c[0] * 16 + 8, y: c[1] * 16 + 12, r: 22 }); mob(W.mobs[i % W.mobs.length], ...near(c, 3), { feind: 1 }); } }
  for (let i = 0; i < 4; i++) { const c = spot(14, 110, 1); if (c) { block(c[0], c[1] - 1, 1); m.f.push({ t: 'schrein', x: c[0] * 16 + 8, y: c[1] * 16, id: 's' + id + i, r: 24 }); } }
  Object.assign(m, { id, welt: 1, home: true, lv: W.lv, tier: 6, sx: gx * 16 + 8, sy: (gy + 1) * 16 + 8, res: W.res[0], name: W.n, amb: B.amb, gate: { o: 0, lit: 0, on: 0 }, gx, gy });
  return m;
}
/* Erz auf fremden Welten: gleiche Kristalle, Haerte nach Welt */
NODES.erzstein = { hp: 7, tier: 6, n: 'Erzader' };

function genBunker(rooms) {
  const W = 71, H = 34, m = blank('bunker', W, H, 12), fill = (x, y, w, h, g) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) m.g[(y + b) * W + x + a] = g; }; m.deco = []; m.folk = []; m.lights = [];
  const block = (x, y, w, h = 1) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) m.o[(y - b) * W + x + a] = { k: 'block', dead: 0 }; }, put = (k, x, y, w, a, h) => { m.deco.push({ k, a, x: (x + w / 2) * 16, y: (y + 1) * 16 }); block(x, y, w, h); };
  fill(1, 17, 69, 2, 13); fill(1, 18, 69, 1, 13); for (let i = 0; i < 9; i++) m.lights.push({ x: (4 + i * 8) * 16, y: 17 * 16, r: 170, a: .8 });
  for (const id in ROOMS) {
    const R = ROOMS[id], l = rooms[id] || 0, top = R.y < 15, mid = R.x + (R.w >> 1), y1 = R.y + R.h, D = { tor: 13, leit: 18, quart: 14, halle: 14, archiv: 18 }[id] || 13;
    if (!l) { fill(mid - 1, top ? 14 : 19, 3, top ? 3 : 2, 19); m.f.push({ t: 'plan', room: id, x: mid * 16 + 8, y: (top ? 17 : 18) * 16 + 14, r: 26 }); m.deco.push({ k: 'schild0', x: mid * 16 + 8, y: (top ? 17 : 19) * 16 + 6 }); continue; }
    fill(R.x, R.y, R.w, R.h, D); fill(mid - 1, top ? y1 : 19, 3, top ? 17 - y1 : 2, 13); m.lights.push({ x: (R.x + R.w / 2) * 16, y: (R.y + R.h / 2) * 16, r: 60 + R.w * 26, a: 1 });
    const f = (t, x, y, o) => m.f.push({ t, room: id, x: x * 16 + 8, y: y * 16 + 14, r: 28, ...o }), X = R.x, Y = R.y;
    if (id === 'tor') { fill(37, 8, 5, 6, 15); block(36, 7, 7, 2); m.f.push({ t: 'stor', x: 39 * 16 + 8, y: 8 * 16 + 8, r: 36 }); put('fahne', 33, 3, 1, 3); put('fahne', 45, 3, 1, 2); put('kiste', 33, 12, 2); put('kiste', 43, 12, 2); }
    if (id === 'leit') { put('pult', X + 1, Y + 1, 5); put('karte', X + 2, Y + 5, 4); f('raum', X + 3, Y + 2); }
    if (id === 'kranken') { for (let i = 0; i < 3; i++) put('liege', X + i * 3, Y + 3, 2); put('regal', X + 1, Y, 4); f('raum', X + 4, Y + 5); }
    if (id === 'quart') { for (let i = 0; i < 3; i++) put('bett', X + i * 3, Y + 3, 2); f('raum', X + 4, Y + 5); }
    if (id === 'waffen') { put('waffen', X + 2, Y, 4); put('kiste', X, Y + 6, 2); put('kiste', X + 6, Y + 6, 2); f('raum', X + 4, Y + 1); }
    if (id === 'archiv') { put('regal', X, Y, 4); put('regal', X + 4, Y, 4); put('karte', X + 2, Y + 5, 4); f('raum', X + 4, Y + 1); }
    if (id === 'labor') { put('labor', X + 1, Y + 5, 5); put('regal', X, Y, 3); f('raum', X + 3, Y + 6); }
    if (id === 'kern') { put('kern', X + 2, Y + 4, 4, 0, 2); f('raum', X + 4, Y + 5); m.lights.push({ x: (X + 4) * 16, y: (Y + 3) * 16, r: 190, a: 1, c: [255, 130, 60] }); }
    if (id === 'schild') { put('schild', X + 2, Y + 3, 3); f('raum', X + 4, Y + 4); m.lights.push({ x: (X + 4) * 16, y: (Y + 2) * 16, r: 150, a: .9, c: [130, 230, 220] }); }
    if (id === 'lift') { put('lift', X + 2, Y + 4, 4); f('lift', X + 3, Y + 5); }
    if (id === 'halle') { put('tafel', X + 1, Y + 4, 6); for (let i = 0; i < 5; i++) put('fahne', X + [0, 1, 2, 6, 7][i], Y, 1, i); f('raum', X + 4, Y + 5); }
    if (id === 'werft') { put('kran', X + 1, Y + 6, 9); f('raum', X + 5, Y + 7); put('kiste', X, Y + 9, 2); m.werft = { x: (X + 5.6) * 16, y: (Y + 4) * 16 }; }
    if (id !== 'tor' && id !== 'lift') m.folk.push({ mensch: 1, x: (X + R.w / 2) * 16, y: (Y + R.h - 1.5) * 16, hx: (X + R.w / 2) * 16, hy: (Y + R.h - 2) * 16, w: 1, vx: 0, vy: 0, fr: 0 });
  }
  for (let i = 0; i < 4; i++) m.folk.push({ mensch: 1, x: (10 + i * 14) * 16, y: 18 * 16, hx: (10 + i * 14) * 16, hy: 18 * 16, w: i, vx: 0, vy: 0, fr: 0 });
  return Object.assign(m, { id: 'bunker', paint: 'bunkerJob', name: 'Torbunker', amb: [112, 84, 76], sx: 39 * 16 + 8, sy: 26 * 16 + 14, lv: 6, res: 'wissen', gate: { o: 0, lit: 0, on: 0 }, gx: 39, gy: 8 });
}
function genRaum(seed, s) {   // Flugkarte fuer eine Raumschlacht
  const S = 92, m = blank('raum', S, S, 13), r = rng(seed + strHash(s.id)); m.deco = []; m.folk = []; m.lights = []; for (let i = 0; i < S; i++) for (const k of [i, i * S, i * S + S - 1, (S - 1) * S + i]) m.g[k] = 12;
  for (let i = 0; i < (s.erz ? 150 : 46); i++) { const x = 4 + r() * (S - 8) | 0, y = 4 + r() * (S - 8) | 0; if (Math.hypot(x - 46, y - 74) < 8) continue; m.o[y * S + x] = mkNode(s.erz && r() < .6 ? 'sonnenerz' : 'mstein'); }
  const mob = (k, x, y, o) => { const b = mkMob(k, x * 16, y * 16, s.lv); m.mobs.push(Object.assign(b, { feind: 1 }, o)); };
  for (let i = 0; i < s.w[1]; i++) mob(s.w[0], 14 + r() * 64, 12 + r() * 40); if (s.w2) for (let i = 0; i < s.w2[1]; i++) mob(s.w2[0], 16 + r() * 60, 10 + r() * 30); for (let i = 0; i < (s.boss || 0); i++) mob('krone', 34 + i * 24, 20, { boss: 1, name: 'Aschekrone' });
  return Object.assign(m, { id: 'raum', paint: 'spaceJob', name: s.n, amb: [236, 214, 206], sx: 46 * 16, sy: 74 * 16, lv: s.lv, res: 'sonnenerz', sector: s.id });
}
/* Zusatz fuer die Heimatwelt: Raeuberlager und das alte Tor im Sand. Eigener Zufall, damit alte Karten gleich bleiben. */
function earthExtras(m, seed) {
  const r = rng(seed + 7717), ok = reach(m, CX, CY + 3, n => m.g[n] > 1), F = (x, y) => m.f.every(f => Math.hypot(f.x / 16 - x, f.y / 16 - y) > 9); m.deco = []; let best = null;
  const flat = (x, y, q, want) => { let c = 0; for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const i = (y + b) * WORLD + x + a; if (ok[i] && (want == null || m.g[i] === want)) c++; } return c / (q * 2 + 1) ** 2; };
  for (let t = 0; t < 6000; t++) { const x = 10 + r() * (WORLD - 20) | 0, y = CY + 14 + r() * (WORLD - CY - 24) | 0, d = Math.hypot(x - CX, y - CY); if (d < 26 || !F(x, y)) continue; const v = flat(x, y, 4, 2) * 2 + flat(x, y, 4) - d / 220; if (!best || v > best[2]) best = [x, y, v]; }
  const [x, y] = best; for (let b = -5; b <= 4; b++) for (let a = -6; a <= 6; a++) if (Math.hypot(a, b) < 6.5) { const i = (y + b) * WORLD + x + a; m.o[i] = null; if (m.g[i] > 1) m.g[i] = 2; } for (let a = -3; a <= 3; a++) m.o[(y - 1) * WORLD + x + a] = { k: 'block', dead: 0 }; m.f.push({ t: 'ruine', x: x * 16 + 8, y: y * 16 + 4, r: 44, id: 'ruine' }); m.ruine = [x, y];
  let n = 0; for (let t = 0; t < 6000 && n < 7; t++) { const a = 10 + r() * (WORLD - 20) | 0, b = 10 + r() * (WORLD - 20) | 0, d = Math.hypot(a - CX, b - CY); if (d < 24 || !F(a, b) || flat(a, b, 3) < .95) continue; for (let q = -3; q <= 3; q++) for (let w = -4; w <= 4; w++) m.o[(b + q) * WORLD + a + w] = null; for (let w = -3; w < 3; w++) m.o[(b - 2) * WORLD + a + w] = { k: 'block', dead: 0 }; m.f.push({ t: 'camp', x: a * 16 + 8, y: b * 16 + 8, id: 'c' + n++, r: 24 }); }
  Object.assign(m, { id: 'erde', home: true, folk: [], lights: [] }); return m;
}
