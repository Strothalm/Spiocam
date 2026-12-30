'use strict';
const DEC = () => Lang.cur() === 'de' ? ',' : '.';
/* Alle Spieldaten und Balancing-Formeln (ohne DOM, laeuft auch in Node).
   Kosten sind in "Minuten Arbeit" angegeben; rate(stufe) rechnet sie in Mengen um.
   Es gibt KEINEN globalen Epochen-Aufstieg: sieben Zweige (LINES) werden einzeln entwickelt,
   das angezeigte Zeitalter ergibt sich aus ihrem Durchschnitt. */
const GAME_TITLE = 'Demiurge';                       // Name des Spiels, nur hier aendern
const GROWTH = 1.55, LV = 5;                         // LV = Gebaeudestufen je Entwicklungsstufe
const rate = e => 60 * Math.pow(GROWTH, e);          // Standard-Einkommen pro Minute auf Stufe e
const timeFactor = e => .35 + .9 * Math.pow(e, 1.1) + .14 * Math.pow(e, 2.4);  // Anfang schnell, spaeter dauert alles deutlich laenger

const RES = {}, RECIPES = {};
const raw = (id, n, r, e, i, ...c) => { RES[id] = { n, r, e, i, c }; };
const made = (id, n, rec, e, i, ...c) => { RECIPES[id] = rec; let t = 0; for (const k in rec) t += rec[k] / RES[k].r; RES[id] = { n, r: .9 / t, e, i, c, made: true }; };
raw('holz', 'Holz', 1, 0, 'log', '#8a5a33', '#c98d52', '#5b3820');
raw('stein', 'Stein', 1, 0, 'rock', '#8d9490', '#c3c9c1', '#565e5c');
raw('nahrung', 'Nahrung', .9, 0, 'food', '#c9412f', '#f08a5d', '#7d2320');
raw('fasern', 'Fasern', .9, 0, 'plant', '#8fae4a', '#c7dc7d', '#56702a');
raw('feuerstein', 'Feuerstein', .4, 0, 'rock', '#4a4e58', '#9aa2b2', '#262930');
raw('fell', 'Fell', .35, 0, 'cloth', '#9a6a44', '#cfa27a', '#5e3d24');
raw('wissen', 'Wissen', .3, 0, 'book', '#2f7fa8', '#f6edd2', '#1b4c69');
raw('lehm', 'Lehm', .8, 1, 'rock', '#b06a48', '#dc9a72', '#74402b');
raw('sand', 'Sand', .8, 1, 'heap', '#dcc283', '#f3e2b0', '#a98d4e');
raw('kalk', 'Kalkstein', .8, 2, 'rock', '#d5d0bd', '#f7f3e4', '#98937f');
raw('kupfer', 'Kupfererz', .6, 2, 'ore', '#d9773a', '#ffb27a', '#8b4218');
raw('zinn', 'Zinn', .5, 2, 'ore', '#9fb4b8', '#e3f0f2', '#64787c');
raw('salz', 'Salz', .5, 3, 'heap', '#eceae4', '#ffffff', '#b7a9a9');
raw('kohle', 'Kohle', .6, 3, 'rock', '#33363b', '#676c75', '#17191c');
raw('eisen', 'Eisenerz', .6, 3, 'ore', '#b98a78', '#eecdbf', '#75503f');
raw('silber', 'Silber', .35, 3, 'ore', '#d4dbe0', '#ffffff', '#8b959d');
raw('gold', 'Gold', .3, 3, 'ore', '#f0c22e', '#fff09a', '#a67a0d');
raw('schwefel', 'Schwefel', .5, 5, 'ore', '#e4e04a', '#fbfab0', '#98951c');
raw('oel', 'Öl', .5, 5, 'drop', '#2d2a33', '#7d7690', '#121015');
raw('silizium', 'Silizium', .5, 6, 'gem', '#a9c7cf', '#f0fbff', '#5f838c');
raw('bauxit', 'Bauxit', .5, 6, 'rock', '#c25b3a', '#ec977a', '#7c3118');
raw('uran', 'Uran', .3, 6, 'gem', '#7bd12f', '#d8ff8a', '#3f7a10');
raw('lithium', 'Lithium', .4, 7, 'ore', '#e59ac0', '#ffd9ec', '#96526f');
raw('wolfram', 'Wolfram', .4, 7, 'ore', '#5f6b78', '#a9b8c6', '#353d46');
raw('titan', 'Titan', .4, 7, 'ore', '#c7ccd6', '#ffffff', '#7d8494');
raw('diamant', 'Diamant', .2, 8, 'gem', '#7fe3f2', '#f0ffff', '#3a94a6');
raw('he3', 'Helium-3', .4, 8, 'drop', '#58cfe0', '#d5fbff', '#1f7f91');
raw('iridium', 'Iridium', .3, 8, 'gem', '#8a93c9', '#dfe4ff', '#4a5287');
raw('deut', 'Deuterium', .4, 9, 'drop', '#e8604c', '#ffc2b0', '#93281b');
raw('eis', 'Marseis', .5, 9, 'gem', '#bfe6f5', '#ffffff', '#79a9bd');
raw('platin', 'Platin', .4, 9, 'gem', '#dfe3da', '#ffffff', '#8f978a');
raw('exo', 'Exotische Materie', .35, 11, 'orb', '#37e0a4', '#e0fff2', '#0f7d59');
raw('kristall', 'Sternkristall', .3, 11, 'gem', '#ffd45c', '#fffbe0', '#b8851a');
made('bretter', 'Bretter', { holz: 2 }, 1, 'plank', '#c98d52', '#e8b67c', '#8a5a33');
made('stoff', 'Stoff', { fasern: 2 }, 1, 'cloth', '#e8dfc6', '#ffffff', '#b3a784');
made('leder', 'Leder', { fell: 1, holz: 1 }, 1, 'cloth', '#8a4f2c', '#b97a4e', '#542d16');
made('ziegel', 'Ziegel', { lehm: 2, holz: 1 }, 2, 'brick', '#b9523a', '#de8468', '#76301f');
made('bronze', 'Bronze', { kupfer: 2, zinn: 1 }, 2, 'bar', '#c08a34', '#eec168', '#7a5216');
made('glas', 'Glas', { sand: 2, kohle: 1 }, 3, 'pane', '#a8dbe2', '#effdff', '#6aa3ad');
made('papier', 'Papier', { holz: 1, fasern: 2 }, 4, 'pane', '#f3ead0', '#ffffff', '#bfb391');
made('stahl', 'Stahl', { eisen: 2, kohle: 1 }, 5, 'bar', '#8fa3b0', '#d9e6ec', '#50626e');
made('beton', 'Beton', { kalk: 1, sand: 1, stein: 1 }, 5, 'brick', '#a4a8a5', '#cfd3cf', '#6c706d');
made('kunststoff', 'Kunststoff', { oel: 2, kohle: 1 }, 6, 'bar', '#e8604c', '#ffa394', '#93281b');
made('alu', 'Aluminium', { bauxit: 2, kohle: 1 }, 6, 'bar', '#dfe5e8', '#ffffff', '#9ba5aa');
made('kabel', 'Kabel', { kupfer: 1, kunststoff: 1 }, 6, 'coil', '#d9773a', '#ffb27a', '#8b4218');
made('chips', 'Chips', { silizium: 2, gold: 1 }, 6, 'chip', '#1f8a5b', '#f0d060', '#0f4a31');
made('solar', 'Solarzellen', { silizium: 2, alu: 1 }, 7, 'pane', '#2b5da8', '#7fb0f0', '#183766');
made('akku', 'Akkus', { lithium: 2, kabel: 1 }, 7, 'chip', '#4c9240', '#d9e6ec', '#2b5a24');
made('legierung', 'Titanlegierung', { titan: 2, wolfram: 1 }, 8, 'bar', '#9aa6c4', '#e2e9ff', '#5c6785');
made('nano', 'Nanofaser', { kunststoff: 1, diamant: 1 }, 8, 'coil', '#30405a', '#8fb0e0', '#18212f');
made('plasma', 'Plasma', { he3: 2, uran: 1 }, 8, 'orb', '#ff8a3d', '#fff0a8', '#b03d12');
made('quanten', 'Quantenchips', { chips: 2, iridium: 1 }, 9, 'chip', '#8fd0ea', '#ffffff', '#2f7fa8');
made('anti', 'Antimaterie', { he3: 2, deut: 2 }, 9, 'orb', '#e64a8b', '#ffd0e4', '#7d1745');
made('warp', 'Warpkern', { anti: 1, kristall: 1 }, 11, 'orb', '#4a7dff', '#dce8ff', '#1d3a8f');

// Materialtoepfe je Stufe; jedes Gebaeude nimmt daraus eine andere Mischung
const MATS = [
  { holz: 1, stein: .7, fasern: .5, feuerstein: .3, fell: .3 },
  { holz: .6, stein: .6, lehm: .7, bretter: .6, stoff: .5, leder: .4 },
  { bretter: .6, bronze: .7, ziegel: .6, kalk: .6, stoff: .5, sand: .4 },
  { eisen: .8, ziegel: .6, glas: .5, bronze: .5, kalk: .6, salz: .4 },
  { eisen: .7, gold: .5, silber: .5, glas: .5, papier: .5, leder: .4 },
  { stahl: .9, beton: .7, kohle: .6, schwefel: .4, glas: .5, bretter: .5 },
  { stahl: .6, kunststoff: .6, kabel: .6, chips: .6, alu: .6, beton: .6 },
  { titan: .7, akku: .5, alu: .6, chips: .6, solar: .6, uran: .4 },
  { he3: .6, legierung: .7, plasma: .5, nano: .5, iridium: .5, solar: .5 },
  { platin: .7, deut: .6, quanten: .6, nano: .5, eis: .5, legierung: .5 },
  { anti: .7, platin: .6, quanten: .6, diamant: .5, plasma: .5, iridium: .5 },
  { exo: .8, kristall: .6, warp: .6, anti: .6, quanten: .5, nano: .5 },
];

const ERAS = [
  { n: 'Steinzeit', k: 0, ac: '#e8853d' }, { n: 'Jungsteinzeit', k: .08, ac: '#d9a441' }, { n: 'Bronzezeit', k: .16, ac: '#d98a3a' },
  { n: 'Antike', k: .25, ac: '#e0654f' }, { n: 'Mittelalter', k: .35, ac: '#d4574a' }, { n: 'Industriezeitalter', k: .5, ac: '#e39b52' },
  { n: 'Moderne', k: .73, ac: '#4fc08d' }, { n: 'Raumfahrtzeitalter', k: .85, ac: '#6db6f2' }, { n: 'Planetare Zivilisation', k: 1, ac: '#4fd6c9' },
  { n: 'Interplanetares Zeitalter', k: 1.5, ac: '#ff7d5c' }, { n: 'Stellare Zivilisation', k: 2, ac: '#ffd45c' }, { n: 'Galaktisches Zeitalter', k: 2.5, ac: '#5cf0b4' },
];
const K_END = 3;
const kOf = dev => { const i = Math.min(11, Math.floor(dev)), a = ERAS[i].k, b = i < 11 ? ERAS[i + 1].k : K_END; return a + (b - a) * Math.min(1, dev - i); };

// Entwicklungszweige: start = Stufe bei Freischaltung, need = Voraussetzungen dafuer
const LINES = {
  sied: { n: 'Siedlung', start: 0, i: 'home', d: 'Häuser, Markt und Kultur', st: ['Zelte', 'Lehmbau', 'Holzbau', 'Steinstädte', 'Fachwerk', 'Mietshäuser', 'Hochbau', 'Wohntürme', 'Habitate', 'Arkologien', 'Sternentürme', 'Lichtarchitektur'] },
  natur: { n: 'Land', start: 0, i: 'fasern', d: 'Wald, Feld, Jagd und Steinbruch', st: ['Sammeln', 'Ackerbau', 'Pflug', 'Bewässerung', 'Dreifelder', 'Landmaschinen', 'Agrartechnik', 'Gewächshäuser', 'Hydroponik', 'Biosphären', 'Terraforming', 'Weltengärten'] },
  berg: { n: 'Bergbau', start: 0, i: 'pick', d: 'Minen und Bohrtürme', st: ['Graben', 'Gruben', 'Erzminen', 'Stollen', 'Tiefe Schächte', 'Dampfpumpen', 'Tagebau', 'Tiefbohrung', 'Robotermine', 'Plasmabohrung', 'Kernbohrung', 'Materiewandler'] },
  hand: { n: 'Handwerk', start: 0, i: 'build', d: 'Werkzeug, Schmelzen und Fabriken', st: ['Faustkeile', 'Töpferei', 'Bronzeguss', 'Eisenschmiede', 'Zünfte', 'Fabriken', 'Elektronik', 'Automation', 'Nanotechnik', 'Quantentechnik', 'Antimaterie', 'Raumzeit-Bau'] },
  wiss: { n: 'Wissenschaft', start: 0, i: 'wissen', d: 'Forschung und Bildung', st: ['Mythen', 'Kalender', 'Schrift', 'Philosophie', 'Klöster', 'Aufklärung', 'Informatik', 'Astrophysik', 'Künstliche Intelligenz', 'Quantenphysik', 'Stellarphysik', 'Kosmologie'] },
  ener: { n: 'Energie', start: 5, i: 'star', need: { hand: 5, berg: 4 }, d: 'Strom, Fusion und Dyson-Schwarm', st: [, , , , , 'Dampfkraft', 'Kernkraft', 'Solarkraft', 'Fusion', 'Dyson-Schwarm', 'Sternenkraft', 'Galaktische Energie'] },
  raum: { n: 'Raumfahrt', start: 7, i: 'rocket', need: { hand: 7, ener: 6, wiss: 6 }, d: 'Raketen, Außenposten und Ferntore', st: [, , , , , , , 'Raketen', 'Marsflüge', 'Asteroidenflüge', 'Ferntore', 'Galaktisches Netz'] },
};

/* Drei kleine Schritte je Zweig und Zeitalter. STEP[Zweig][Zeitalter] fuehrt in das naechste Zeitalter; der dritte Schritt hebt den Zweig an. */
const STEP = {
  sied: ['Windschutz|Feste Feuerstelle|Lehm stampfen', 'Flechtwände|Dichte Dächer|Pfosten setzen', 'Steinfundamente|Gepflasterte Wege|Behauene Quader', 'Säulen und Bögen|Wasserleitungen|Balkenwerk', 'Kamine|Glasfenster|Ziegel brennen', 'Gaslaternen|Kanalisation|Stahlträger', 'Stahlbeton|Aufzüge|Fertigteile', 'Frische Luft im Kreislauf|Dichte Schleusen|Druckkuppeln', 'Dachgärten|Eigener Strom|Stadt in einem Haus', 'Schwebende Etagen|Magnetgerüste|Orbitalseile', 'Lichtwände|Formenergie|Häuser aus Licht'],
  natur: ['Beeren trocknen|Fährten lesen|Samen aufheben', 'Zäune|Vorratsgruben|Zugtiere', 'Bronzesicheln|Dünger|Gräben ziehen', 'Obstgärten|Wassermühlen|Fruchtfolge', 'Schwerer Pflug|Windmühlen|Sämaschine', 'Dampfpflug|Kunstdünger|Traktoren', 'Kühlhäuser|Neue Sorten züchten|Glasdächer', 'Pflanzenlampen|Nährlösung|Wachsen ohne Erde', 'Geschlossener Kreislauf|Künstlicher Regen|Eigenes Klima', 'Eis schmelzen|Luft erschaffen|Erste Wälder', 'Wandernde Gärten|Samenschiffe|Blühende Monde'],
  berg: ['Grabstock|Feuerstein suchen|Erste Schächte', 'Geweihhacken|Holzleitern|Erz erkennen', 'Feuer am Fels|Tragkörbe|Stützbalken', 'Öllampen|Schöpfräder|Eisenkeile', 'Förderkorb|Schienen aus Holz|Pumpwerk', 'Grubenlampen|Sprengmeister|Bagger', 'Förderbänder|Bodenradar|Bohrkronen', 'Fernsteuerung|Grubensensoren|Selbstfahrende Lader', 'Magnetfelder|Hitzeschilde|Plasmabrenner', 'Kernsonden|Druckpanzer|Gebündelte Strahlen', 'Atome sortieren|Stoffe umbauen|Materiestrahl'],
  hand: ['Scharfe Abschläge|Knochennadeln|Brenngrube', 'Steinschliff|Garn spinnen|Kupfer hämmern', 'Gussformen|Blasebalg|Rennofen', 'Hammerwerk|Glasblasen|Meister und Lehrling', 'Uhrwerke|Buchdruck|Mechanischer Webstuhl', 'Fließband|Glühlampen|Telegraf', 'Transistoren|Platinen|Roboterarme', 'Reinräume|Feinste Fasern|Winzige Motoren', 'Kältekammern|Verschränkung|Quantenschalter', 'Teilchenfalle|Magnetflasche|Antiwasserstoff', 'Gekrümmter Raum|Zeitkristalle|Raumfalten'],
  wiss: ['Geschichten am Feuer|Höhlenbilder|Mondphasen', 'Zählsteine|Sternbilder|Bildzeichen', 'Tontafeln|Land vermessen|Lehrer und Schüler', 'Geometrie|Bibliotheken|Abschriften', 'Kräuterbücher|Brillengläser|Gelehrte', 'Mikroskop|Ordnung der Elemente|Rechenmaschine', 'Programmiersprachen|Datenbanken|Weltraumteleskop', 'Große Rechner|Muster erkennen|Lernende Programme', 'Quantenbits|Teilchen zerlegen|Unschärfe messen', 'Neutrinos fangen|Sternbeben|Sonnenmodelle', 'Schwerkraftwellen|Dunkle Materie|Anfang der Zeit'],
  ener: [, , , , 'Wasserräder|Kohlemeiler|Dampfkessel', 'Generatoren|Stromnetz|Uran entdecken', 'Sichere Reaktoren|Stromspeicher|Solarzellen', 'Supraleiter|Plasma zünden|Magnetkäfig', 'Sonnensegel|Spiegelschwarm|Strahlempfänger', 'Sonnenwind ernten|Sternenheber|Koronafänger', 'Schwarzes Loch anzapfen|Pulsaruhr|Sternennetz'],
  raum: [, , , , , , 'Höhenraketen|Funk ins All|Startplatz', 'Raumanzüge|Andocken|Lange Reisen', 'Ionenantrieb|Schürfroboter|Bahnen berechnen', 'Faltantrieb|Zielkoordinaten|Torringe', 'Torknoten|Sternenkarten|Rufzeichen der Völker'],
};
for (const l in STEP) STEP[l] = STEP[l].map(s => s.split('|'));
const STEPS = 3, STEPW = [.2, .3, .5], STEPP = .003;   // Anteil an den Kosten, Bonus auf die Produktion fuer jeden kleinen Schritt

/* line = Zweig, u = Stufe ab der es das Gebaeude gibt, s = Groesse, w = Kostenfaktor, max = Anzahl,
   pick = waehlbare Produkte, f = Produktionsfaktor, boost = Bonus je Stufe */
const BUILD = {
  zentrum: { line: 'sied', u: 0, s: 4, w: 0, max: () => 1, names: ['Lagerfeuer', 'Versammlungsplatz', 'Langhaus', 'Forum', 'Burg', 'Rathaus', 'Regierungsviertel', 'Raumfahrtzentrale', 'Weltrat', 'Systemrat', 'Sternenrat', 'Galaktischer Rat'], d: 'Das Herz deiner Siedlung. Es wächst von selbst mit dem Zeitalter.' },
  haus: { line: 'sied', u: 0, s: 3, w: .3, max: s => Math.min(14, 3 + s), names: ['Zelt', 'Lehmhütte', 'Holzhaus', 'Stadthaus', 'Fachwerkhaus', 'Mietshaus', 'Wohnblock', 'Wohnturm', 'Habitat', 'Arkologie', 'Himmelsturm', 'Lichtspitze'], d: 'Wohnraum. Neue Bürger ziehen ein, wenn Platz und Nahrung da sind.' },
  markt: { line: 'sied', u: 3, s: 3, w: .5, max: () => 1, names: ['Markt', 'Handelsplatz', 'Handelshaus', 'Handelskontor', 'Börse', 'Orbitalhandel', 'Sternenhandel'], d: 'Tausche Materialien. Höhere Stufen geben bessere Kurse.' },
  monument: { line: 'sied', u: 4, s: 3, w: .7, max: () => 1, boost: .015, names: ['Kathedrale', 'Oper', 'Museum', 'Medienturm', 'Weltausstellung', 'Lichtgarten', 'Sternenchor'], d: 'Kultur beflügelt: +1,5 % Produktion pro Stufe.' },
  holz: { line: 'natur', u: 0, s: 3, w: .4, max: s => 1 + (s > 1) + (s > 5), pick: ['holz'], f: .4, names: ['Holzsammler', 'Holzfäller', 'Holzfäller', 'Sägerei', 'Sägemühle', 'Dampfsägewerk', 'Holzwerk', 'Holzlabor', 'Zuchtwald', 'Kuppelwald', 'Baumschiff', 'Weltenwald'], d: 'Liefert laufend Holz.' },
  bruch: { line: 'natur', u: 0, s: 3, w: .4, max: s => 1 + (s > 0) + (s > 2) + (s > 5), pick: ['stein', 'feuerstein', 'lehm', 'sand', 'kalk'], f: .4, names: ['Steinsammler', 'Steinbruch', 'Steinbruch', 'Steinmetz', 'Steinmetz', 'Zementwerk', 'Baustoffwerk', 'Verbundwerk', 'Gesteinsdrucker', 'Kraterbruch', 'Asteroidenbruch', 'Mondbrecher'], d: 'Fördert Stein, Feuerstein, Lehm, Sand oder Kalkstein.' },
  jagd: { line: 'natur', u: 0, s: 3, w: .4, max: s => 1 + (s > 3), pick: ['fell', 'nahrung'], f: .5, names: ['Jagdlager', 'Jagdhütte', 'Viehweide', 'Viehhof', 'Gutshof', 'Viehbetrieb', 'Tierzucht', 'Laborfleischerei', 'Weidekuppel', 'Rote Weide', 'Herdenschiff', 'Ewige Weide'], d: 'Liefert Fell oder Nahrung.' },
  feld: { line: 'natur', u: 1, s: 3, w: .35, max: s => 1 + (s > 1) + (s > 3) + (s > 6), pick: ['nahrung', 'fasern'], f: .5, names: ['Feld', 'Acker', 'Bewässertes Feld', 'Dreifelderacker', 'Landgut', 'Agrarbetrieb', 'Gewächshaus', 'Hydroponik', 'Eisacker', 'Schwebeacker', 'Garten der Fülle'], d: 'Baut Nahrung oder Fasern an.' },
  mine: { line: 'berg', u: 1, s: 3, w: .45, max: s => Math.min(6, 1 + Math.floor(s * .6)), pick: ['kupfer', 'zinn', 'salz', 'kohle', 'eisen', 'silber', 'gold', 'schwefel', 'silizium', 'bauxit', 'uran', 'lithium', 'wolfram', 'titan', 'diamant'], f: .45, names: ['Grube', 'Erzmine', 'Stollen', 'Zeche', 'Schachtanlage', 'Tagebau', 'Tiefenmine', 'Robotermine', 'Plasmamine', 'Kernmine', 'Planetenbohrer'], d: 'Fördert ein Erz deiner Wahl, das du schon selbst gefunden hast.' },
  pumpe: { line: 'berg', u: 5, s: 2, w: .4, max: s => 1 + (s > 6), pick: ['oel'], f: .5, names: ['Ölpumpe', 'Bohrturm', 'Raffinerie', 'Synthesewerk'], d: 'Fördert laufend Öl.' },
  werkstatt: { line: 'hand', u: 0, s: 3, w: .4, max: () => 1, maxL: () => 1, names: ['Werkstatt'], d: 'Hier baust du Werkzeug, Waffen und Rüstung.' },
  werk: { line: 'hand', u: 1, s: 3, w: .45, max: s => 1 + (s > 1) + (s > 3) + (s > 5), pick: ['bretter', 'stoff', 'leder', 'ziegel', 'glas', 'papier', 'beton'], f: .6, names: ['Töpferei', 'Werkhof', 'Handwerkshaus', 'Manufaktur', 'Fabrik', 'Großfabrik', 'Automatenwerk', 'Nanowerk', 'Schwebefabrik', 'Schwarmfabrik', 'Schöpfwerk'], d: 'Verarbeitet Rohstoffe zu Baumaterial.' },
  schmelze: { line: 'hand', u: 2, s: 3, w: .5, max: s => 1 + (s > 4) + (s > 7), pick: ['bronze', 'stahl', 'alu', 'legierung'], f: .6, names: ['Schmelzofen', 'Schmiede', 'Hammerwerk', 'Stahlwerk', 'Hüttenwerk', 'Elektroofen', 'Orbitalschmiede', 'Vakuumofen', 'Sonnenschmelze', 'Urschmiede'], d: 'Schmilzt Erze zu Metall.' },
  chemie: { line: 'hand', u: 6, s: 3, w: .5, max: s => 1 + (s > 7), pick: ['kunststoff', 'akku', 'nano'], f: .6, names: ['Chemiewerk', 'Kunststoffwerk', 'Molekülwerk', 'Nanofabrik'], d: 'Kunststoff, Akkus und Nanofasern.' },
  chipfab: { line: 'hand', u: 6, s: 3, w: .5, max: s => 1 + (s > 7), pick: ['kabel', 'chips', 'solar', 'quanten'], f: .6, names: ['Elektronikwerk', 'Chipfabrik', 'Lichtchipwerk', 'Quantenfabrik'], d: 'Kabel, Chips, Solarzellen und Quantenchips.' },
  beschl: { line: 'hand', u: 8, s: 3, w: .6, max: s => 1 + (s > 9), pick: ['plasma', 'anti', 'warp'], f: .6, names: ['Teilchenbeschleuniger', 'Antimateriewerk', 'Warpschmiede'], d: 'Plasma, Antimaterie und Warpkerne.' },
  wissen: { line: 'wiss', u: 0, s: 3, w: .5, max: () => 1, pick: ['wissen'], f: .8, names: ['Schamane', 'Ältestenrat', 'Schreibstube', 'Bibliothek', 'Kloster', 'Universität', 'Forschungszentrum', 'Raumlabor', 'KI-Labor', 'Quantenlabor', 'Sternenarchiv', 'Weltgeist'], d: 'Erzeugt Wissen für neue Entwicklungen.' },
  schule: { line: 'wiss', u: 2, s: 3, w: .4, max: () => 1, eff: { w: .004 }, names: ['Lehrhütte', 'Schule', 'Klosterschule', 'Gymnasium', 'Akademie', 'Hochschule', 'Kuppelschule'], d: 'Bürger lernen ihren Beruf 10 % schneller pro Stufe.' },
  kraftwerk: { line: 'ener', u: 5, s: 3, w: .6, max: () => 1, boost: .02, names: ['Kohlekraftwerk', 'Atomkraftwerk', 'Solarkraftwerk', 'Orbitalkraftwerk'], d: 'Strom für alle: +2 % Produktion pro Stufe.' },
  fusion: { line: 'ener', u: 8, s: 3, w: .8, max: () => 1, boost: .03, names: ['Fusionsreaktor', 'Plasmakern', 'Kunstsonne'], d: 'Sonnenfeuer im Kessel: +3 % Produktion pro Stufe.' },
  dyson: { line: 'ener', u: 9, s: 3, w: 1.1, max: () => 1, boost: .04, names: ['Dyson-Kontrolle'], d: 'Startet Spiegel um die Sonne: +4 % Produktion pro Stufe.' },
  rampe: { line: 'raum', u: 7, s: 3, w: .8, max: () => 1, boost: .01, names: ['Startrampe', 'Raumhafen', 'Sternenhafen'], d: 'Baue Raketen, starte Satelliten und fliege zu anderen Welten.' },
  tor: { line: 'raum', u: 10, s: 3, w: 1, max: () => 1, boost: .05, names: ['Ferntor'], d: 'Ein eigenes Tor, gespeist von einem ganzen Stern. Es reicht weiter als das alte: bis nach Kepler-442b.' },
  galaxis: { line: 'raum', u: 11, s: 3, w: 1.4, max: () => 1, boost: .06, names: ['Galaktisches Netz'], d: 'Verbindet Milliarden Sterne: +6 % Produktion pro Stufe.' },
};
const REFINER = {}; for (const t in BUILD) for (const r of BUILD[t].pick || []) if (RECIPES[r]) REFINER[r] = t;

const GEAR = {
  tool: { n: 'Werkzeug', w: 1.6, names: ['Bloße Hände', 'Faustkeil', 'Steinbeil', 'Bronzehacke', 'Eisenhacke', 'Schmiedehacke', 'Dampfbohrer', 'Elektrobohrer', 'Titanbohrer', 'Plasmaschneider', 'Antimaterie-Bohrer', 'Quantenbohrer', 'Raumzeit-Bohrer'], d: 'Baut mehr pro Schlag ab und schafft härteres Gestein.' },
  weapon: { n: 'Waffe', w: .9, names: ['Fäuste', 'Keule', 'Speer', 'Bronzeschwert', 'Eisenschwert', 'Ritterschwert', 'Säbel', 'Elektrolanze', 'Lasersäbel', 'Plasmaklinge', 'Antimaterie-Klinge', 'Quantenklinge', 'Sternenklinge'], d: 'Mehr Schaden gegen Höhlenwesen.' },
  armor: { n: 'Rüstung', w: .9, names: ['Fell', 'Lederhemd', 'Dicke Kluft', 'Bronzepanzer', 'Kettenhemd', 'Ritterrüstung', 'Schutzmantel', 'Schutzweste', 'Raumanzug', 'Kraftanzug', 'Plasmaschild', 'Quantenschild', 'Sternenschild'], d: 'Du steckst weniger Schaden ein.' },
};
// g Abbau, p Produktion, s Tempo, h Leben, l Licht, w Wissen, c billiger, b Buerger lernen
const TECHS = [
  { id: 'auto', e: 0, m: .8, n: 'Routine', d: 'Schaltet Auto-Sammeln frei: Du suchst dir selbst das nächste Vorkommen.' },
  { id: 'feuer', e: 0, m: 1.5, n: 'Fackeln', d: 'Größerer Lichtkreis in Höhlen und bei Nacht.', eff: { l: .3 } },
  { id: 'schuhe', e: 0, m: 2, n: 'Fellschuhe', d: '12 % schneller laufen.', eff: { s: .12 } },
  { id: 'korb', e: 1, m: 3, n: 'Tragekorb', d: '+15 % Ertrag beim Abbau.', eff: { g: .15 } },
  { id: 'saat', e: 1, m: 3, n: 'Aussaat', d: '+10 % Produktion.', eff: { p: .1 } },
  { id: 'rad', e: 2, m: 3, n: 'Das Rad', d: '+15 % Produktion.', eff: { p: .15 } },
  { id: 'wege', e: 2, m: 3, n: 'Wegenetz', d: 'Auf der Karte direkt zu entdeckten Höhlen reisen.' },
  { id: 'schrift', e: 3, m: 4, n: 'Alphabet', d: '+25 % Wissen.', eff: { w: .25 } },
  { id: 'heil', e: 3, m: 3, n: 'Heilkunde', d: '+40 Leben.', eff: { h: 40 } },
  { id: 'huf', e: 4, m: 4, n: 'Hufeisen', d: '12 % schneller laufen.', eff: { s: .12 } },
  { id: 'zunft', e: 4, m: 4, n: 'Zunftordnung', d: 'Bauen ist 8 % billiger.', eff: { c: .08 } },
  { id: 'dampf', e: 5, m: 5, n: 'Dampfmaschine', d: '+20 % Produktion.', eff: { p: .2 } },
  { id: 'dynamit', e: 5, m: 5, n: 'Dynamit', d: '+20 % Ertrag beim Abbau.', eff: { g: .2 } },
  { id: 'netz', e: 6, m: 5, n: 'Internet', d: '+35 % Wissen.', eff: { w: .35 } },
  { id: 'medizin', e: 6, m: 4, n: 'Moderne Medizin', d: '+60 Leben.', eff: { h: 60 } },
  { id: 'robot', e: 7, m: 5, n: 'Robotik', d: '+20 % Produktion.', eff: { p: .2 } },
  { id: 'jet', e: 7, m: 5, n: 'Jetpack', d: '20 % schneller laufen.', eff: { s: .2 } },
  { id: 'ki', e: 8, m: 6, n: 'Lernende Maschinen', d: '+40 % Wissen.', eff: { w: .4 } },
  { id: 'recycling', e: 8, m: 5, n: 'Kreislaufwirtschaft', d: 'Bauen ist 8 % billiger.', eff: { c: .08 } },
  { id: 'nanob', e: 9, m: 6, n: 'Nanobots', d: '+30 % Ertrag beim Abbau.', eff: { g: .3 } },
  { id: 'schwarm', e: 9, m: 6, n: 'Drohnenschwarm', d: '+25 % Produktion.', eff: { p: .25 } },
  { id: 'warpf', e: 10, m: 6, n: 'Warpfeld', d: '20 % schneller laufen.', eff: { s: .2 } },
  { id: 'geist', e: 10, m: 6, n: 'Vernetzter Geist', d: '+30 % Produktion.', eff: { p: .3 } },
  { id: 'raumzeit', e: 11, m: 7, n: 'Raumzeit-Technik', d: '+40 % Ertrag beim Abbau.', eff: { g: .4 } },
];
// pl = noetige Stufe von Startrampe bzw. Sternentor
const DEST = {
  mond: { n: 'Mond', e: 7, pl: 1, res: ['he3', 'iridium'], lv: 8, via: 'rampe', d: 'Grauer Staub voller Helium-3 und Iridium.' },
  mars: { n: 'Mars', e: 8, pl: 6, res: ['deut', 'eis'], lv: 9, via: 'rampe', d: 'Rote Wüste mit Deuterium und Eis.' },
  astro: { n: 'Asteroidengürtel', e: 8, pl: 8, res: ['platin', 'iridium'], lv: 10, via: 'rampe', d: 'Fliegende Berge aus Platin.' },
  exo: { n: 'Kepler-442b', e: 10, pl: 1, res: ['exo', 'kristall'], lv: 11, via: 'tor', d: 'Eine fremde Welt. Von hier kam das Signal.' },
};
const ROCKET_PARTS = ['Triebwerk', 'Tank', 'Kapsel'];
const DEPTH = [null,
  { tier: 1, lv: 1, ores: { kupfer: 5, zinn: 4 }, n: 'Obere Höhle' },
  { tier: 2, lv: 2, ores: { kohle: 4, salz: 4, zinn: 2, kupfer: 2 }, n: 'Salzgrotte' },
  { tier: 3, lv: 3, ores: { eisen: 6, kohle: 4 }, n: 'Tropfsteinhöhle' },
  { tier: 4, lv: 4, ores: { silber: 5, gold: 5, eisen: 2 }, n: 'Goldader' },
  { tier: 5, lv: 5, ores: { schwefel: 6, kohle: 3, gold: 2 }, n: 'Schwefelschlund' },
  { tier: 6, lv: 6, ores: { bauxit: 5, uran: 4, lithium: 3 }, n: 'Leuchtende Tiefe' },
  { tier: 7, lv: 7, ores: { titan: 5, wolfram: 5, lithium: 3 }, n: 'Unterer Mantel' },
  { tier: 8, lv: 8, ores: { diamant: 5, wolfram: 3, titan: 3, uran: 2 }, n: 'Kernrand' },
];

function nice(n) { if (n < 1) return 1; const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; }
const amount = (res, min, e) => nice(min * rate(e) * RES[res].r);
const strHash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function matCost(e, weight, key, n = 4) {
  const fe = Math.min(11, Math.floor(e + 1e-9)), pool = Object.entries(MATS[fe]), out = {}, k = strHash(key || '');
  n = Math.min(n, pool.length);
  for (let i = 0; i < n; i++) { const [r, w] = pool[(k + i) % pool.length]; out[r] = amount(r, w * weight * timeFactor(e), e); }
  return out;
}
/* Alles zu seiner Zeit: Welche Zweige ein Zeitalter braucht, und wie weit die Welt damit ist.
   Ein Zeitalter beginnt, wenn alle seine Zweige dort angekommen sind. Kein Zweig darf mehr als einen Schritt voraus sein. */
const zeitZweige = e => Object.keys(LINES).filter(l => LINES[l].start <= e);
const zeitVon = line => { let e = 0; while (e < 11 && zeitZweige(e + 1).every(l => line[l] >= e + 1)) e++; return e; };
const lvEra = (u, l) => u + (l - 1) / LV;
const maxLevel = (t, s) => t === 'zentrum' ? 12 : BUILD[t].maxL ? 1 : Math.max(0, (s - BUILD[t].u + 1) * LV);
const FIRST = { haus: { holz: 10, fasern: 5 }, werkstatt: { holz: 8, stein: 6 }, wissen: { holz: 12, stein: 8 }, holz: { holz: 10, stein: 8 }, bruch: { holz: 14, stein: 5 }, jagd: { holz: 12, fasern: 8, feuerstein: 2 } };
// Stufe 1 nutzt Material der vorigen Stufe, sonst braeuchte z. B. der Schmelzofen schon Bronze
const levelCost = (t, l) => l === 1 ? FIRST[t] ? { ...FIRST[t] } : matCost(Math.max(0, BUILD[t].u - .1), BUILD[t].w, t) : matCost(lvEra(BUILD[t].u, l), BUILD[t].w, t + l);
const gearCost = (g, tier) => tier === 1 ? { tool: { holz: 6, stein: 6, feuerstein: 2 }, weapon: { holz: 15, fasern: 6 }, armor: { fell: 4, fasern: 10 } }[g] : { ...matCost(tier - 1, GEAR[g].w * (g === 'tool' && tier === 3 ? .55 : 1), g + tier) };   // die erste Bronzehacke ist ein Ziel der Geschichte und darum guenstiger
const techCost = t => ({ wissen: amount('wissen', t.m * timeFactor(t.e), t.e) });
// Kosten, um einen Zweig von Stufe s auf s+1 zu bringen (s = -1: Zweig freischalten)
const lineCost = (l, s) => { const e = s < 0 ? LINES[l].start - 1 : s; return { wissen: amount('wissen', 4 * timeFactor(e), e), ...matCost(e, 2, l + e, 5) }; };
const slots = l => 1 + Math.floor((l - 1) / 10);
const homeCap = l => 2 + Math.floor((l - 1) / 5);   // jedes neue Haus-Aussehen bringt einen Menschen mehr
const ZWEITE = .2;                                  // so viel schafft jeder weitere Arbeiter zusaetzlich zum ersten
const prodPerMin = (t, l, res) => BUILD[t].f * rate(lvEra(BUILD[t].u, l)) * RES[res].r;
const partCost = (d, i) => matCost(DEST[d].e, 1.6, d + i);
const fuelCost = d => d === 'exo' ? { anti: amount('anti', .3, 10) } : { oel: amount('oel', .5, DEST[d].e) };
// Wie weit ein Aussenposten im Zeitalter z wachsen darf: Seine Kosten bleiben im Material dieser Zeit
const postMax = (d, z) => Math.max(0, Math.min(11, z) - DEST[d].e + 1) * LV;
const postCost = (d, l) => matCost(lvEra(DEST[d].e, l), .6, d + l);
const postProd = (d, l, i) => l ? .35 * rate(lvEra(DEST[d].e, l)) * RES[DEST[d].res[i]].r : 0;
const satCost = n => matCost(7 + n / 10, .7, 'sat' + n);
// ae = Zeitalter, in dem das Haus gebaut wurde: Es sieht nie aelter aus und heisst nie aelter als die Zeit seines Baus. Kosten und Wirkung haengen nur an der Stufe.
const buildName = (t, l, ae = 0) => { const n = BUILD[t].names; return n[Math.min(n.length - 1, t === 'zentrum' ? l - 1 : Math.max(Math.floor((l - 1) / LV), ae - BUILD[t].u))]; };
const buildStyle = (t, l, ae = 0) => Math.min(11, t === 'zentrum' ? l - 1 : BUILD[t].maxL ? globalThis.WORKSHOP_STYLE || 0 : Math.max(ae, Math.floor(lvEra(BUILD[t].u, l) + 1e-9)));
// Baustelle: b.bz = Bauarbeit, die noch fehlt (Sekunden), b.bg = Bauarbeit gesamt. Erst ein fertiges, heiles Haus ist im Dienst.
const rohbau = b => b.bz > 0, imDienst = b => !b.kap && !(b.bz > 0);
const NAMES = 'Ada Aino Alma Arne Askan Bela Bero Birk Brida Cleo Dario Dela Edda Eik Elif Enno Fara Finja Freya Gero Gisa Hanno Hedda Ida Ilay Inka Jaro Jella Juna Kaja Kian Kora Lasse Leni Levi Lia Lono Mats Mera Milo Mina Nala Neo Nilo Nora Odo Oona Orla Pia Quentin Rana Remy Rika Runa Samu Selma Skadi Smilla Sota Suri Tarek Tilda Timo Tove Ulla Uma Vito Wanda Wim Yara Yuna Zoe'.split(' ');

function fmt(n) {
  n = Math.floor(n + 1e-6); if (n < 10000) return String(n);
  for (const [v, s] of [[1e12, ' Bio'], [1e9, ' Mrd'], [1e6, ' Mio'], [1e3, 'k']]) if (n >= v) { const x = n / v; return (x < 100 ? x.toFixed(1).replace('.', DEC()) : Math.floor(x)) + tr(s); }
}
// Kardaschow-Formel nach Sagan: K = (log10(P in Watt) - 6) / 10
function fmtWatt(k) {
  const p = 10 * k + 6, u = ['W', 'kW', 'MW', 'GW', 'TW', 'PW', 'EW', 'ZW', 'YW', 'RW', 'QW'], i = Math.min(10, Math.floor(p / 3 + 1e-9)), v = Math.pow(10, p - i * 3);
  return v < 1000 ? (v < 10 ? v.toFixed(1).replace('.', DEC()) : Math.round(v)) + ' ' + u[i] : '10^' + Math.round(p) + ' W';
}
const fmtK = k => k.toFixed(2).replace('.', DEC());
