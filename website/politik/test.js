/* ============ DATEN ============ */
// Achsen: negative Antwort-Richtung = linker Pol, positive = rechter Pol
const AXES = [
  { id: 'eco', name: 'Wirtschaft',   neg: 'Sozialismus',        pos: 'Kapitalismus' },
  { id: 'sta', name: 'Staat',        neg: 'Libertär',           pos: 'Autoritär' },
  { id: 'soc', name: 'Gesellschaft', neg: 'Progressiv',         pos: 'Konservativ' },
  { id: 'nat', name: 'Nation',       neg: 'Globalistisch',      pos: 'Nationalistisch' },
  { id: 'rel', name: 'Religion',     neg: 'Säkular',            pos: 'Religiös' },
  { id: 'env', name: 'Umwelt',       neg: 'Ökologisch',         pos: 'Industriell' },
  { id: 'mil', name: 'Militär',      neg: 'Pazifistisch',       pos: 'Militaristisch' },
  { id: 'mig', name: 'Migration',    neg: 'Offen',              pos: 'Restriktiv' },
  { id: 'dem', name: 'Demokratie',   neg: 'Volksherrschaft',    pos: 'Expertenherrschaft' },
  { id: 'tec', name: 'Technologie',  neg: 'Technikoptimistisch',pos: 'Technikskeptisch' },
  { id: 'jus', name: 'Justiz',       neg: 'Resozialisierung',   pos: 'Vergeltung' },
  { id: 'ind', name: 'Gemeinschaft', neg: 'Individualistisch',  pos: 'Kollektivistisch' }
];

// Fragen: [Richtung, Text, optionaler Tag]. Richtung +1: Zustimmung verschiebt zum rechten Pol.
const Q = {
eco: [
 [1,"Der freie Markt verteilt Ressourcen besser als der Staat."],
 [-1,"Große Vermögen sollten deutlich stärker besteuert werden."],
 [1,"Die Steuern auf Einkommen und Unternehmensgewinne sollten spürbar sinken."],
 [-1,"Energie-, Wasser- und Bahnnetze sollten in öffentlicher Hand sein."],
 [1,"Ein gesetzlicher Mindestlohn schadet am Ende mehr, als er nützt."],
 [-1,"Ein bedingungsloses Grundeinkommen sollte eingeführt werden."],
 [1,"Privatisierung staatlicher Betriebe führt meist zu mehr Effizienz."],
 [-1,"Gewerkschaften sollten in Betrieben deutlich mehr Macht haben."],
 [1,"Armut ist häufig die Folge persönlicher Entscheidungen."],
 [-1,"Das Gesundheitssystem sollte vollständig staatlich organisiert sein."],
 [1,"Die Erbschaftsteuer sollte abgeschafft werden."],
 [-1,"Mieten sollten gesetzlich streng gedeckelt werden."],
 [1,"Unternehmen sollten so wenig wie möglich reguliert werden."],
 [-1,"Konzerne, die zu mächtig werden, sollten zerschlagen werden."],
 [1,"Sozialleistungen sollten gekürzt werden, damit sich Arbeit stärker lohnt."],
 [-1,"Eine Vier-Tage-Woche bei vollem Lohn sollte zum Standard werden."],
 [1,"Wettbewerb ist wichtiger als Gleichheit."],
 [-1,"Große Wohnungskonzerne sollten enteignet werden."],
 [1,"Die Schuldenbremse sollte strikt eingehalten werden."],
 [-1,"Beschäftigte sollten ihre Betriebe mitbesitzen und mitverwalten."],
 [1,"Die Rente sollte stärker privat und kapitalgedeckt organisiert sein."],
 [-1,"Auch Beamte und Selbstständige sollten in die gesetzliche Rente einzahlen."],
 [1,"Hohe Managergehälter sind gerechtfertigt, wenn sie Leistung widerspiegeln."],
 [1,"Der Kündigungsschutz sollte gelockert werden."],
 [-1,"Der Staat sollte die Preise für Grundnahrungsmittel kontrollieren."]
],
sta: [
 [1,"Der Staat sollte Bürger stärker überwachen, um Terror zu verhindern."],
 [-1,"Alle Drogen sollten entkriminalisiert werden."],
 [1,"Die Vorratsdatenspeicherung ist notwendig."],
 [-1,"Das Recht auf Waffenbesitz sollte ausgeweitet werden."],
 [1,"Die Polizei sollte deutlich mehr Befugnisse bekommen."],
 [-1,"Verschlüsselung darf nie durch Hintertüren geschwächt werden."],
 [1,"Hassrede sollte streng verboten und bestraft werden."],
 [-1,"Meinungsfreiheit darf nur bei direkten Gewaltaufrufen eingeschränkt werden."],
 [1,"Demonstrationen sollten stärker reguliert werden."],
 [-1,"Der Staat darf Bürger nicht zu medizinischen Maßnahmen zwingen."],
 [1,"Eine verpflichtende digitale Identität für alle Behördengänge ist sinnvoll."],
 [-1,"Sexarbeit sollte straffrei und möglichst wenig reguliert sein."],
 [1,"Ein starker Staat ist wichtiger als individuelle Freiheit."],
 [-1,"Der Staat sollte sich nicht in die private Lebensführung einmischen, etwa bei Zucker oder Alkohol."],
 [1,"Extremistische Parteien sollten verboten werden."],
 [-1,"Öffentliche Videoüberwachung lehne ich ab."],
 [1,"Der Staat sollte Medieninhalte stärker kontrollieren."],
 [-1,"Ziviler Ungehorsam ist erlaubt, wenn ein Gesetz ungerecht ist."],
 [1,"Der Verfassungsschutz sollte mehr Rechte bekommen."],
 [-1,"Der Staat sollte nur das Allernötigste regeln."],
 [1,"Ordnung ist wichtiger als Freiheit."],
 [-1,"Whistleblower sollten umfassend rechtlich geschützt werden."],
 [1,"Gesichtserkennung im öffentlichen Raum sollte erlaubt sein."],
 [-1,"Der Staat darf Daten über Bürger nur mit richterlichem Beschluss sammeln."],
 [1,"Rauchen sollte weitgehend verboten werden."]
],
soc: [
 [1,"Die traditionelle Familie aus Mutter, Vater und Kindern ist das beste Modell."],
 [-1,"Die Ehe für alle sollte vollständig gleichgestellt bleiben."],
 [-1,"Menschen sollten ihr Geschlecht im Pass unkompliziert ändern dürfen."],
 [1,"Schwangerschaftsabbrüche sollten stärker eingeschränkt werden."],
 [-1,"Schwangerschaftsabbrüche sollten in den ersten Wochen legal und kostenlos sein."],
 [1,"Gendersprache sollte in Behörden und Schulen verboten werden."],
 [-1,"Frauenquoten in Führungspositionen sind sinnvoll."],
 [1,"Früher war vieles besser."],
 [-1,"Gesellschaftliche Normen sollten ständig hinterfragt werden."],
 [1,"Sterbehilfe sollte verboten bleiben."],
 [-1,"Aktive Sterbehilfe sollte erlaubt sein."],
 [1,"Kinder brauchen eine strenge Erziehung."],
 [-1,"Polyamore und andere Beziehungsformen sollten rechtlich anerkannt werden."],
 [1,"Brauchtum und Traditionen müssen aktiv gepflegt werden."],
 [-1,"Diskriminierung von Minderheiten ist in der Gesellschaft immer noch ein großes Problem."],
 [1,"Die Woke-Bewegung hat es übertrieben."],
 [-1,"Die Kolonialgeschichte sollte im Unterricht intensiver aufgearbeitet werden."],
 [1,"Männer und Frauen haben von Natur aus unterschiedliche Rollen."],
 [-1,"Es gibt mehr als zwei Geschlechter."],
 [-1,"Gleichgeschlechtliche Paare sollten uneingeschränkt Kinder adoptieren dürfen."],
 [1,"Sex vor der Ehe ist moralisch fragwürdig."],
 [1,"Der gesellschaftliche Wandel geht zu schnell."],
 [-1,"Leihmutterschaft sollte unter klaren Regeln erlaubt sein."],
 [1,"Schulen und Medien sollten traditionelle Werte stärker vermitteln."],
 [-1,"Straßen und Denkmäler mit belasteter Geschichte sollten umbenannt oder entfernt werden."]
],
nat: [
 [1,"Die Interessen des eigenen Landes sollten immer Vorrang haben."],
 [-1,"Die EU sollte zu einem Bundesstaat werden."],
 [1,"Deutschland sollte aus der EU austreten."],
 [-1,"Nationale Grenzen sind in der heutigen Welt überholt."],
 [1,"Man sollte stolz auf sein Land sein."],
 [-1,"Globale Probleme brauchen globale Institutionen mit echten Befugnissen."],
 [1,"Die Nationalflagge verdient besonderen Respekt."],
 [-1,"Die Entwicklungshilfe sollte deutlich erhöht werden."],
 [1,"Die nationale Kultur muss vor ausländischem Einfluss geschützt werden."],
 [-1,"Die UNO sollte mehr Macht bekommen."],
 [1,"Es gibt eine deutsche Leitkultur, an die sich alle halten sollten."],
 [1,"Die Einheit der Nation ist wichtiger als Vielfalt."],
 [-1,"Ich sehe mich eher als Weltbürger denn als Deutschen."],
 [1,"Heimische Produkte sollten durch Zölle vor Importen geschützt werden."],
 [-1,"Europäische Steuern und Schulden sollten gemeinsam organisiert werden."],
 [1,"Die Souveränität des Nationalstaats darf nicht eingeschränkt werden."],
 [-1,"Internationale Gerichte sollten über nationalem Recht stehen."],
 [1,"Die Erinnerung an die NS-Zeit sollte nicht mehr im Mittelpunkt der Erinnerungskultur stehen."],
 [-1,"Staaten sollten freiwillig Souveränität an supranationale Organisationen abgeben."],
 [1,"Der Sozialstaat sollte vor allem den eigenen Staatsbürgern dienen."],
 [-1,"Eine Weltregierung wäre langfristig wünschenswert."],
 [1,"Ausländische Investoren sollten Schlüsselindustrien nicht kaufen dürfen."],
 [-1,"Kultureller Austausch mit anderen Ländern bereichert eine Nation immer."],
 [1,"Nationale Symbole sollten in Schulen präsenter sein."],
 [-1,"Ehemalige Kolonialmächte sollten Reparationen zahlen."]
],
rel: [
 [1,"Es gibt einen persönlichen Gott.","god"],
 [1,"Gebet und religiöse Rituale geben dem Leben Sinn.","trad"],
 [1,"Moral braucht eine göttliche Grundlage.","god"],
 [1,"Heilige Schriften enthalten wichtige Wahrheiten für unser Leben.","trad"],
 [1,"Gemeinde und Gottesdienst sind wichtig für ein gutes Leben.","trad"],
 [1,"Es gibt ein Leben nach dem Tod.","spirit"],
 [1,"Der Glaube an Karma und Wiedergeburt erscheint mir plausibel.","spirit"],
 [1,"Spirituelle Erfahrung, etwa Meditation oder Natur, ist wichtiger als jede Institution.","spirit"],
 [1,"Alle großen Religionen weisen im Kern auf dieselbe Wahrheit.","spirit"],
 [1,"Religion sollte eine größere Rolle in der Politik spielen."],
 [1,"Religionsunterricht sollte an allen Schulen Pflicht sein."],
 [1,"Christliche Werte sollten die Grundlage unserer Gesetze sein."],
 [1,"Religiöse Feiertage sollten unbedingt erhalten bleiben."],
 [1,"Jeder darf seinen Glauben öffentlich leben, auch mit Kopftuch, Kippa oder Kreuz."],
 [-1,"Wissenschaft erklärt die Welt besser als Religion.","sci"],
 [-1,"Man kann ohne Religion genauso moralisch sein.","sci"],
 [-1,"Die Evolution erklärt den Ursprung des Menschen vollständig.","sci"],
 [-1,"Staat und Religion müssen strikt getrennt sein."],
 [-1,"Die Kirchensteuer sollte abgeschafft werden."],
 [-1,"Religiöse Symbole gehören nicht in staatliche Institutionen."],
 [-1,"Religion ist ein Relikt vergangener Zeiten."],
 [-1,"Das Verbot der Gotteslästerung sollte abgeschafft werden."],
 [-1,"Kirchen und Religionsgemeinschaften sollten im Arbeitsrecht keine Sonderrechte haben."],
 [-1,"Religionsunterricht sollte durch neutralen Ethikunterricht ersetzt werden."],
 [-1,"Die religiöse Beschneidung von Jungen sollte verboten werden."]
],
env: [
 [1,"Wirtschaftswachstum ist wichtiger als Klimaschutz."],
 [-1,"Der Verbrennungsmotor sollte so schnell wie möglich verboten werden."],
 [1,"Kohlekraftwerke sollten länger laufen, wenn es der Versorgungssicherheit dient."],
 [-1,"Auf Autobahnen sollte ein generelles Tempolimit gelten."],
 [1,"Umweltauflagen belasten die Wirtschaft zu stark."],
 [-1,"Flüge sollten deutlich teurer werden."],
 [1,"Der Klimawandel wird von Politik und Medien übertrieben dargestellt."],
 [-1,"Fleisch sollte höher besteuert werden."],
 [1,"Das Heizungsgesetz zwingt Bürger zu teuren Maßnahmen."],
 [-1,"Der CO2-Preis sollte stark steigen."],
 [1,"Fracking in Deutschland sollte erlaubt werden."],
 [-1,"Massentierhaltung sollte verboten werden."],
 [1,"Neue Autobahnen und Straßen sind für unseren Wohlstand nötig."],
 [-1,"Innenstädte sollten weitgehend autofrei werden."],
 [1,"Windräder verschandeln die Landschaft und sollten begrenzt werden."],
 [-1,"Deutschland sollte bis 2035 klimaneutral sein."],
 [1,"Landwirte sollten weniger Umweltauflagen erfüllen müssen."],
 [-1,"Naturschutzgebiete sollten ausgeweitet werden, auch zulasten von Bauprojekten."],
 [1,"Industriearbeitsplätze haben Vorrang vor Umweltschutz."],
 [-1,"Wir sollten unseren Konsum freiwillig deutlich einschränken."],
 [1,"Jeder sollte selbst entscheiden, wie viel CO2 er verbraucht."],
 [-1,"Klimaschädliche Subventionen sollten komplett gestrichen werden."],
 [1,"Neue Bergbau- und Rohstoffprojekte sind nötig, um unabhängig zu sein."],
 [-1,"Tiere sollten eigene Grundrechte bekommen."],
 [1,"Klimaschutz ist Aufgabe der Wirtschaft, nicht des Staates."]
],
mil: [
 [1,"Die Bundeswehr sollte deutlich mehr Geld bekommen."],
 [-1,"Atomwaffen sollten weltweit abgeschafft werden."],
 [1,"Die Wehrpflicht sollte wieder eingeführt werden."],
 [-1,"Deutschland sollte keine Waffen exportieren."],
 [1,"Deutschland braucht eigene nukleare Abschreckung."],
 [-1,"Krieg ist nie ein legitimes Mittel."],
 [1,"Waffenlieferungen an angegriffene Staaten sind richtig."],
 [-1,"Die NATO sollte aufgelöst werden."],
 [1,"Militärische Stärke ist das Fundament des Friedens."],
 [-1,"Verteidigungsausgaben sollten zugunsten von Bildung gekürzt werden."],
 [1,"Auslandseinsätze der Bundeswehr sind ein legitimes Mittel der Außenpolitik."],
 [-1,"Wer den Kriegsdienst verweigert, sollte nicht zu Ersatzdiensten verpflichtet werden."],
 [1,"Präventivschläge gegen Bedrohungen sind manchmal gerechtfertigt."],
 [-1,"Diplomatie ist immer besser als Abschreckung."],
 [1,"Die Rüstungsindustrie sollte gefördert werden."],
 [-1,"Die Bundeswehr sollte nicht an Schulen werben dürfen."],
 [1,"Ein Land muss bereit sein, für seine Werte zu kämpfen."],
 [-1,"Autonome Waffensysteme und Kampfdrohnen sollten verboten werden."],
 [1,"Zivilschutz und Schutzbunker sollten massiv ausgebaut werden."],
 [-1,"Rüstungswettläufe machen die Welt unsicherer."],
 [1,"Verteidigungsausgaben von mehr als drei Prozent der Wirtschaftsleistung sind angemessen."],
 [-1,"Die Bundeswehr sollte ausschließlich zur Landesverteidigung eingesetzt werden."],
 [1,"US-Waffensysteme in Deutschland sind notwendig."],
 [-1,"Konflikte lassen sich durch Verhandlungen statt durch Gewalt lösen."],
 [1,"Deutschland braucht eine eigenständige Rüstungsindustrie."]
],
mig: [
 [1,"Die Zuwanderung nach Deutschland sollte stark begrenzt werden."],
 [-1,"Asyl ist ein Menschenrecht ohne Obergrenze."],
 [1,"Straffällige Ausländer sollten konsequent abgeschoben werden."],
 [-1,"Einwanderung ist wirtschaftlich ein Gewinn."],
 [1,"Es sollte dauerhaft Grenzkontrollen geben."],
 [-1,"Die Staatsbürgerschaft sollte schneller zu erhalten sein."],
 [1,"Die doppelte Staatsbürgerschaft sollte abgeschafft werden."],
 [-1,"Geflüchtete sollten sofort arbeiten dürfen."],
 [1,"Parallelgesellschaften sind eine große Gefahr."],
 [-1,"Seenotrettung im Mittelmeer sollte staatlich unterstützt werden."],
 [1,"Asylverfahren sollten außerhalb Europas stattfinden."],
 [-1,"Menschen ohne Papiere sollten ein Bleiberecht erhalten können."],
 [1,"Zuwanderer müssen sich vollständig an die deutsche Kultur anpassen."],
 [-1,"Der Familiennachzug sollte erleichtert werden."],
 [1,"Sozialleistungen für Zuwanderer sollten eingeschränkt werden."],
 [-1,"Kulturelle Vielfalt macht ein Land stärker."],
 [-1,"Wer in Deutschland geboren wird, sollte automatisch Staatsbürger werden."],
 [1,"Einwanderer aus fremden Kulturkreisen gefährden den gesellschaftlichen Zusammenhalt."],
 [-1,"Fachkräfte sollten unbürokratisch einwandern dürfen."],
 [1,"Es kommen zu viele Menschen ins Land."],
 [-1,"Ausländer sollten bei Kommunalwahlen wählen dürfen."],
 [1,"Flüchtlinge sollten nach dem Ende eines Krieges zurückkehren müssen."],
 [-1,"Kirchenasyl und ziviler Schutz für Abgelehnte sind legitim."],
 [1,"Die Staatsbürgerschaft sollte nur nach sehr strengen Prüfungen vergeben werden."],
 [-1,"Grenzen sollten für Menschen so offen sein wie für Waren."]
],
dem: [
 [1,"Wichtige Entscheidungen sollten Experten statt Volksabstimmungen treffen."],
 [-1,"Volksentscheide auf Bundesebene sollten üblich sein."],
 [1,"Nicht jeder sollte automatisch wählen dürfen, etwa ohne Mindestwissen über Politik."],
 [-1,"Das Wahlalter sollte auf 16 Jahre sinken."],
 [1,"Politiker sollten längere Amtszeiten haben."],
 [-1,"Politische Ämter sollten teils per Los vergeben werden."],
 [1,"Das Volk lässt sich zu leicht manipulieren."],
 [-1,"Der Bundespräsident sollte direkt gewählt werden."],
 [1,"Eine Expertenregierung wäre besser als Parteienpolitik."],
 [-1,"Bürgerräte sollten verbindlich mitentscheiden."],
 [1,"Das Verfassungsgericht sollte mehr Macht über den Bundestag haben."],
 [-1,"Abgeordnete sollten vom Volk vorzeitig abgewählt werden können."],
 [1,"Demokratie funktioniert in Krisen zu langsam."],
 [-1,"Lobbyismus muss stark eingeschränkt werden."],
 [1,"Starke Führungspersönlichkeiten sind wichtiger als Parteiprogramme."],
 [-1,"Jede Stimme sollte gleich zählen, ohne Fünf-Prozent-Hürde."],
 [1,"Die Fünf-Prozent-Hürde ist für Stabilität notwendig."],
 [-1,"Entscheidungen sollten möglichst lokal getroffen werden."],
 [1,"Eine lange regierende Partei bringt Stabilität."],
 [-1,"Parteien haben zu viel Macht."],
 [1,"Politik sollte mehr von Fachleuten statt von Berufspolitikern geführt werden."],
 [-1,"Über EU-Verträge sollte es verpflichtende Referenden geben."],
 [1,"Regierungen brauchen Spielraum, ohne ständig dem Volkswillen folgen zu müssen."],
 [-1,"Alle Regierungsakten sollten öffentlich einsehbar sein."],
 [1,"Die repräsentative Demokratie ist besser als direkte Demokratie."]
],
tec: [
 [-1,"Atomkraft sollte in Deutschland wieder ausgebaut werden."],
 [-1,"Künstliche Intelligenz wird die Menschheit voranbringen."],
 [1,"Künstliche Intelligenz sollte streng reguliert oder gestoppt werden."],
 [-1,"Gentechnik in der Landwirtschaft ist sinnvoll."],
 [1,"Gentechnisch veränderte Lebensmittel sollten verboten werden."],
 [-1,"Genom-Editierung wie CRISPR sollte auch am Menschen erlaubt sein, um Krankheiten zu verhindern."],
 [1,"Soziale Medien schaden der Gesellschaft mehr, als sie nützen."],
 [-1,"Selbstfahrende Autos sollten schnell eingeführt werden."],
 [1,"Smartphones sollten für Kinder unter 14 Jahren verboten werden."],
 [-1,"Technischer Fortschritt löst die meisten Probleme der Menschheit."],
 [1,"Die Digitalisierung entfremdet die Menschen voneinander."],
 [-1,"Raumfahrt sollte staatlich stark gefördert werden."],
 [1,"Neue Technologien sollten erst nach langer Prüfung zugelassen werden."],
 [-1,"Den Klimawandel können wir vor allem mit Technik lösen, etwa durch CO2-Abscheidung."],
 [1,"Bargeld sollte unbedingt erhalten bleiben."],
 [-1,"Kernfusion wird unsere Energieprobleme lösen."],
 [1,"Roboter und Automatisierung vernichten mehr Arbeit, als sie schaffen."],
 [-1,"Menschen sollten ihren Körper technisch verbessern dürfen."],
 [1,"Ein einfaches Leben mit wenig Technik ist erstrebenswert."],
 [-1,"Die Verwaltung sollte vollständig digitalisiert werden."],
 [1,"Algorithmen sollten keine Entscheidungen über Menschen treffen dürfen."],
 [-1,"Mehr Daten führen zu besseren politischen Entscheidungen."],
 [1,"Wissenschaft und Technik machen uns nicht automatisch glücklicher."],
 [-1,"Wir sollten Technologien nicht aus Angst verbieten."],
 [-1,"Kryptowährungen sind eine sinnvolle Ergänzung zum klassischen Geld."]
],
jus: [
 [1,"Die Todesstrafe sollte für schwerste Verbrechen eingeführt werden."],
 [-1,"Gefängnisse sollten vor allem der Resozialisierung dienen."],
 [1,"Strafen sollten insgesamt deutlich härter ausfallen."],
 [-1,"Lebenslange Haft sollte abgeschafft werden."],
 [1,"Jugendliche Straftäter sollten wie Erwachsene bestraft werden."],
 [-1,"Prävention und Sozialarbeit wirken besser als Strafen."],
 [1,"Wiederholungstäter gehören dauerhaft weggesperrt."],
 [-1,"Kleine Drogendelikte sollten nicht strafrechtlich verfolgt werden."],
 [1,"Folter ist im Ausnahmefall gerechtfertigt."],
 [-1,"Die Zahl der Gefängnisse sollte stark reduziert werden."],
 [1,"Die Polizei sollte Schusswaffen großzügiger einsetzen dürfen."],
 [-1,"Strafgefangene sollten ihr Wahlrecht behalten."],
 [1,"Sexualstraftäter sollten chemisch kastriert werden können."],
 [-1,"Ersttäter sollten Bewährung statt Haft erhalten."],
 [1,"Opferschutz ist wichtiger als Täterschutz."],
 [-1,"Schwarzfahren sollte keine Straftat sein."],
 [1,"Die Strafmündigkeit sollte auf zwölf Jahre gesenkt werden."],
 [-1,"Täter-Opfer-Ausgleich ist besser als Haftstrafe."],
 [1,"Die Gerichte sind zu milde."],
 [-1,"Polizeigewalt muss von unabhängigen Stellen kontrolliert werden."],
 [1,"Lebenslang sollte wirklich lebenslang bedeuten."],
 [-1,"Die Haftbedingungen sollten auch für schwere Verbrecher menschenwürdig sein."],
 [1,"Eine Nulltoleranz-Strategie gegen Kleinkriminalität ist richtig."],
 [-1,"Soziale Ursachen sind bei Kriminalität meist wichtiger als persönliche Schuld."],
 [1,"Wer schwere Verbrechen begeht, verwirkt einen Teil seiner Rechte."]
],
ind: [
 [1,"Das Wohl der Gemeinschaft steht über dem des Einzelnen."],
 [-1,"Jeder ist seines Glückes Schmied."],
 [1,"Ein verpflichtendes Gesellschaftsjahr für alle jungen Menschen wäre gut."],
 [-1,"Individuelle Rechte sind wichtiger als Gruppeninteressen."],
 [1,"Es ist die Pflicht jedes Bürgers, dem Staat zu dienen."],
 [-1,"Mir muss niemand vorschreiben, wie ich zu leben habe."],
 [1,"Gemeinsame Traditionen sind für den Zusammenhalt unverzichtbar."],
 [-1,"Persönliche Individualität ist wichtiger als Gruppenzugehörigkeit."],
 [1,"Familie und Gemeinschaft sollten Vorrang vor der Karriere haben."],
 [-1,"Man sollte vor allem auf sich selbst achten."],
 [1,"Opfer für die Gemeinschaft sind selbstverständlich."],
 [-1,"Unkonventionelle Lebensentwürfe sollten gefördert werden."],
 [1,"Solidarität darf notfalls erzwungen werden."],
 [-1,"Der Staat sollte die Freiheit des Einzelnen vor Mehrheitsinteressen schützen."],
 [1,"Gemeinschaftseigentum ist besser als Privateigentum."],
 [-1,"Privatsphäre ist eines der höchsten Güter."],
 [1,"Menschen sollten eigene Interessen zurückstellen, wenn es der Gruppe nützt."],
 [-1,"Mehrheitsentscheidungen dürfen Minderheitenrechte nie aufheben."],
 [1,"Vereinsleben und Nachbarschaft sind wichtiger als persönliche Selbstverwirklichung."],
 [-1,"Selbstverwirklichung ist das wichtigste Lebensziel."],
 [1,"Gruppendisziplin ist wichtiger als Kreativität."],
 [-1,"Eigenverantwortung ist wichtiger als Solidarität."],
 [1,"Gesellschaftliche Pflichten stehen vor individuellen Rechten."],
 [-1,"Jeder darf leben, wie er will, solange er niemandem schadet."],
 [1,"In Krisen muss sich der Einzelne unterordnen."]
]
};

// Ideologien als 12-D-Vektoren (Reihenfolge wie AXES, Werte -1..1)
const IDEOLOGIES = [
 ['Marxismus-Leninismus',         [-.9, .6,-.2,-.5,-.7, .3, .2,-.3, .4,-.3, .2, .8]],
 ['Demokratischer Sozialismus',   [-.7,-.2,-.5,-.5,-.4,-.2,-.5,-.6,-.4,-.1,-.5, .4]],
 ['Sozialdemokratie',             [-.35,0,-.3,-.3,-.2, 0,-.2,-.3,-.1,-.1,-.3, .2]],
 ['Grüner Progressivismus',       [-.3,-.1,-.7,-.6,-.4,-.8,-.6,-.7,-.3, .2,-.5, 0]],
 ['Ökosozialismus / Degrowth',    [-.6, 0,-.5,-.5,-.2,-.95,-.6,-.6,-.4, .6,-.4, .4]],
 ['Sozialliberalismus',           [ 0,-.5,-.6,-.4,-.4,-.3,-.3,-.5,-.2,-.3,-.5,-.4]],
 ['Klassischer Liberalismus',     [.5,-.5,-.3,-.2,-.2, .1,-.2,-.3, 0,-.5,-.1,-.7]],
 ['Libertarismus',                [.9,-.9,-.2,-.3,-.4, .3,-.4,-.4,-.1,-.7,-.2,-.9]],
 ['Wirtschaftsliberaler Konservatismus', [.8,.2,.3,.1,.1,.4,.3,.2,.2,-.3,.4,-.5]],
 ['Christdemokratie',             [.35,.2,.4, 0,.4,.1,.1,.1,.1, 0,.2,.1]],
 ['Nationalkonservatismus',       [.4,.5,.7,.6,.4,.3,.5,.7,.1,.1,.6,.4]],
 ['Rechtspopulismus',             [.1,.5,.6,.8,.1,.4,.4,.9,-.3,.2,.7,.4]],
 ['Autoritärer Nationalismus',    [0,.9,.8,.9,.3,.4,.8,.9,.7,.1,.9,.8]],
 ['Religiöser Konservatismus',    [.1,.7,.9,.5,.95,.2,.3,.6,.4,.3,.6,.6]],
 ['Sozialer Anarchismus',         [-.8,-.95,-.8,-.8,-.7,-.3,-.8,-.9,-.9, 0,-.8,-.1]],
 ['Technokratie',                 [.2,.4,-.1,-.3,-.6, 0,.1,-.2,.9,-.9,.1,.3]],
 ['Pragmatischer Zentrismus',     [0,0,0,0,0,0,0,0,0,0,0,0]]
];

const PARTIES = [
 ['CDU/CSU',   [.4,.25,.4,.15,.35,.15,.25,.35,.1,-.1,.3,.1]],
 ['SPD',       [-.35,0,-.25,-.15,-.2,0,-.05,-.15,-.1,-.1,-.2,.2]],
 ['Grüne',     [-.3,-.1,-.7,-.5,-.35,-.8,-.4,-.6,-.2,.1,-.4,0]],
 ['FDP',       [.7,-.5,-.1,-.05,-.2,.1,0,-.1,0,-.5,.1,-.6]],
 ['Die Linke', [-.8,-.1,-.6,-.6,-.4,-.3,-.7,-.8,-.4,0,-.5,.4]],
 ['AfD',       [.3,.45,.7,.85,.25,.55,.3,.95,-.2,.2,.7,.4]],
 ['BSW',       [-.55,.3,.4,.4,-.1,.1,-.6,.5,-.1,.1,.2,.4]]
];

// Begriffe: [Suchstämme (klein), Titel, einfache Erklärung]
const GLOSS = [
 [['nulltoleranz'],'Nulltoleranz','Der Staat greift schon bei kleinsten Regelverstößen hart durch, ohne ein Auge zuzudrücken. Beispiel: Auch Schwarzfahren oder Graffiti werden immer verfolgt und bestraft.'],
 [['vorratsdaten'],'Vorratsdatenspeicherung','Telefon- und Internetfirmen müssen speichern, wer wann mit wem Kontakt hatte, und zwar für alle, auch ohne Verdacht. Die Polizei darf später darauf zugreifen.'],
 [['verfassungsschutz'],'Verfassungsschutz','Eine Behörde, die Extremisten und Spione beobachtet, bevor etwas passiert. Sie ist ein Geheimdienst im Inland, kein Teil der Polizei.'],
 [['verschlüsselung','hintertür'],'Verschlüsselung und Hintertüren','Verschlüsselung macht Nachrichten für Fremde unlesbar. Eine Hintertür wäre ein eingebauter Zugang für Behörden, den aber auch Kriminelle finden könnten.'],
 [['ziviler ungehorsam'],'Ziviler Ungehorsam','Du brichst bewusst und gewaltfrei ein Gesetz, um gegen Unrecht zu protestieren, etwa durch eine Blockade, und nimmst die Strafe in Kauf.'],
 [['whistleblower'],'Whistleblower','Eine Person, die Missstände in einer Firma oder Behörde öffentlich macht, zum Beispiel Betrug oder Gesetzesbrüche.'],
 [['entkriminalis'],'Entkriminalisierung','Etwas bleibt verboten, wird aber nicht mehr als Straftat verfolgt. Meist gibt es nur ein Bußgeld oder Beratung. Anders als bei der Legalisierung, bei der es ganz erlaubt wird.'],
 [['legalis'],'Legalisierung','Etwas, das bisher verboten war, wird erlaubt, meist mit Regeln wie Altersgrenzen.'],
 [['schuldenbremse'],'Schuldenbremse','Eine Regel im Grundgesetz: Der Staat darf nur sehr begrenzt neue Schulden machen.'],
 [['kapitalgedeckt'],'Kapitalgedeckte Rente','Du sparst selbst für die Rente und das Geld wird am Aktienmarkt angelegt. Gegenteil: Umlage, bei der die heutigen Arbeitenden die heutigen Rentner bezahlen.'],
 [['privatisier'],'Privatisierung','Der Staat verkauft Betriebe wie Bahn, Stadtwerke oder Krankenhäuser an private Firmen.'],
 [['enteignet','enteignung'],'Enteignung','Der Staat nimmt jemandem Eigentum weg, meist gegen eine Entschädigung, hier etwa Wohnungen großer Firmen.'],
 [['grundeinkommen'],'Bedingungsloses Grundeinkommen','Jeder bekommt jeden Monat Geld vom Staat, egal ob er arbeitet oder nicht und ohne Bedürftigkeitsprüfung.'],
 [['mindestlohn'],'Mindestlohn','Eine gesetzliche Untergrenze für den Stundenlohn. Weniger darf kein Arbeitgeber zahlen.'],
 [['erbschaftsteuer'],'Erbschaftsteuer','Steuer auf Geld und Besitz, die man erbt. Hohe Erbschaften werden stärker besteuert.'],
 [['kündigungsschutz'],'Kündigungsschutz','Regeln, die verhindern, dass Arbeitgeber Beschäftigte ohne guten Grund entlassen.'],
 [['zerschlagen'],'Konzerne zerschlagen','Ein sehr großes Unternehmen wird per Gesetz in mehrere kleinere aufgeteilt, damit es nicht zu viel Marktmacht hat.'],
 [['mieten sollten','mietendeckel','gedeckelt'],'Mietendeckel','Der Staat legt fest, wie hoch Mieten höchstens sein dürfen.'],
 [['gewerkschaft'],'Gewerkschaft','Ein Zusammenschluss von Arbeitnehmern, der mit Arbeitgebern über Lohn und Arbeitsbedingungen verhandelt, notfalls mit Streiks.'],
 [['mitbesitzen','mitverwalten'],'Mitbesitz und Mitverwaltung','Beschäftigte gehören ein Stück der Firma und stimmen bei wichtigen Entscheidungen mit, zum Beispiel in einer Genossenschaft.'],
 [['sozialismus'],'Sozialismus','Wirtschaftsform, in der wichtige Betriebe der Allgemeinheit gehören und der Staat stark für Gleichheit sorgt.'],
 [['kapitalismus'],'Kapitalismus','Wirtschaftsform mit Privateigentum, freiem Markt und Wettbewerb, in der Unternehmen auf Gewinn zielen.'],
 [['sterbehilfe'],'Sterbehilfe','Hilfe für schwer kranke Menschen, die sterben wollen. Bei der aktiven Form gibt zum Beispiel ein Arzt das tödliche Mittel. Das ist in Deutschland verboten, die Beihilfe zum Suizid ist erlaubt.'],
 [['leihmutter'],'Leihmutterschaft','Eine Frau trägt ein Kind für ein anderes Paar aus und gibt es nach der Geburt ab. In Deutschland ist das verboten.'],
 [['polyamor'],'Polyamorie','Mehrere Liebesbeziehungen gleichzeitig, mit Wissen und Einverständnis aller Beteiligten.'],
 [['ehe für alle'],'Ehe für alle','Seit 2017 dürfen auch zwei Männer oder zwei Frauen heiraten, mit denselben Rechten wie andere Ehepaare.'],
 [['gendersprache'],'Gendersprache','Schreibweisen wie „Lehrer:innen“ oder „Lehrer*innen“, die alle Geschlechter sichtbar machen sollen.'],
 [['woke'],'Woke','Ursprünglich „wachsam gegenüber Ungerechtigkeit“. Heute oft ein Schlagwort für starken Einsatz gegen Diskriminierung, von Kritikern auch als übertrieben gemeint.'],
 [['quote'],'Quote','Eine feste Mindestzahl an Plätzen, zum Beispiel 40 % Frauen in Aufsichtsräten.'],
 [['selbstbestimmung','geschlecht im pass','mehr als zwei geschlechter'],'Geschlechtsidentität','Das Geschlecht, als das sich jemand innerlich empfindet. Es kann vom Eintrag bei der Geburt abweichen.'],
 [['kolonial'],'Kolonialgeschichte','Die Zeit, in der europäische Staaten, auch Deutschland, Gebiete in Afrika, Asien und Ozeanien beherrscht und ausgebeutet haben.'],
 [['reparation'],'Reparationen','Wiedergutmachung in Form von Zahlungen für früheres Unrecht.'],
 [['leitkultur'],'Leitkultur','Die Idee, dass es gemeinsame Werte und Bräuche gibt, an die sich alle im Land halten sollen.'],
 [['souveränität'],'Souveränität','Ein Staat entscheidet allein über seine Gesetze und seine Politik, ohne dass andere ihm reinreden.'],
 [['supranational'],'Supranationale Organisation','Ein Staatenbund wie die EU, der in manchen Bereichen über den einzelnen Staaten steht.'],
 [['bundesstaat'],'EU als Bundesstaat','Die EU würde wie Deutschland aus seinen Ländern: Die Mitgliedsstaaten wären nur noch Teilstaaten mit einer starken gemeinsamen Regierung.'],
 [['zölle'],'Zölle','Abgaben auf Waren aus dem Ausland. Sie machen Importe teurer und sollen heimische Produkte schützen.'],
 [['weltbürger'],'Weltbürger','Jemand, der sich als Teil der ganzen Menschheit sieht und nicht in erster Linie einem Land angehörig.'],
 [['uno'],'UNO','Die Vereinten Nationen: eine Organisation fast aller Staaten für Frieden, Menschenrechte und Zusammenarbeit.'],
 [['nato'],'NATO','Ein Militärbündnis, vor allem westlicher Staaten. Wird ein Mitglied angegriffen, helfen die anderen.'],
 [['nukleare abschreckung','atomwaffen'],'Nukleare Abschreckung','Man besitzt Atomwaffen, damit niemand angreift, weil die Antwort zu zerstörerisch wäre.'],
 [['präventivschlag'],'Präventivschlag','Ein Angriff, bevor man selbst angegriffen wird, weil man einen Angriff erwartet.'],
 [['autonome waffen','kampfdrohnen'],'Autonome Waffensysteme','Waffen, die selbst entscheiden, wann sie angreifen, mit Hilfe von Software und Sensoren und ohne Menschen im Einzelfall.'],
 [['wehrpflicht'],'Wehrpflicht','Junge Menschen müssen eine Zeit lang Dienst in der Armee leisten. In Deutschland ist sie seit 2011 ausgesetzt.'],
 [['kriegsdienst','ersatzdienst'],'Kriegsdienstverweigerung','Das Grundrecht, den Dienst an der Waffe aus Gewissensgründen abzulehnen. Bisher gab es dafür einen Ersatzdienst.'],
 [['zivilschutz'],'Zivilschutz','Schutz der Bevölkerung bei Krieg und Katastrophen, zum Beispiel mit Schutzräumen, Sirenen und Vorräten.'],
 [['rüstungsindustrie'],'Rüstungsindustrie','Firmen, die Waffen und Militärtechnik herstellen.'],
 [['waffenexport','waffen exportieren'],'Waffenexport','Verkauf von Waffen an andere Länder.'],
 [['asyl'],'Asyl','Schutz für Menschen, die in ihrem Land verfolgt werden. In Deutschland steht das Recht darauf im Grundgesetz.'],
 [['familiennachzug'],'Familiennachzug','Die Familie eines Geflüchteten oder Zugewanderten darf nachkommen.'],
 [['parallelgesellschaft'],'Parallelgesellschaft','Eine Gruppe lebt weitgehend abgeschottet von der übrigen Gesellschaft, mit eigenen Regeln und wenig Kontakt.'],
 [['bleiberecht'],'Bleiberecht','Das Recht, trotz abgelehntem Asylantrag oder fehlenden Papieren im Land zu bleiben.'],
 [['doppelte staatsbürgerschaft'],'Doppelte Staatsbürgerschaft','Man hat zwei Pässe gleichzeitig, zum Beispiel den deutschen und den türkischen.'],
 [['kirchenasyl'],'Kirchenasyl','Eine Kirchengemeinde nimmt Menschen auf, denen die Abschiebung droht, damit ihr Fall noch einmal geprüft wird.'],
 [['seenotrettung'],'Seenotrettung','Schiffe retten Menschen aus Booten, die auf dem Mittelmeer in Not geraten sind.'],
 [['abschieb'],'Abschiebung','Der Staat bringt Menschen ohne Aufenthaltsrecht zwangsweise in ihr Herkunftsland zurück.'],
 [['grenzkontroll'],'Grenzkontrollen','Polizei prüft an der Grenze, wer einreist. Innerhalb der EU gibt es normalerweise keine.'],
 [['kommunalwahl'],'Kommunalwahl','Wahl in Stadt oder Gemeinde, etwa des Gemeinderats oder Bürgermeisters.'],
 [['volksentscheid','volksabstimmung','referend'],'Volksentscheid und Referendum','Die Bürger stimmen direkt über eine Sachfrage ab, statt dass das Parlament entscheidet.'],
 [['bürgerräte','bürgerrat'],'Bürgerrat','Eine Gruppe ausgeloster Bürger berät über ein Thema und gibt Empfehlungen oder entscheidet mit.'],
 [['los vergeben','per los'],'Losverfahren','Ämter oder Sitze werden verlost statt gewählt, damit alle gleiche Chancen haben.'],
 [['fünf-prozent'],'Fünf-Prozent-Hürde','Eine Partei zieht nur ins Parlament ein, wenn sie mindestens 5 % der Stimmen hat. Das soll viele Kleinstparteien verhindern.'],
 [['lobby'],'Lobbyismus','Interessengruppen wie Firmen oder Verbände versuchen, Politiker bei Gesetzen zu beeinflussen.'],
 [['verfassungsgericht'],'Bundesverfassungsgericht','Das höchste deutsche Gericht. Es prüft, ob Gesetze mit dem Grundgesetz vereinbar sind, und kann sie kippen.'],
 [['repräsentative demokratie'],'Repräsentative Demokratie','Das Volk wählt Abgeordnete, die dann in seinem Namen entscheiden. So ist es in Deutschland.'],
 [['expertenregierung'],'Expertenregierung','Eine Regierung aus Fachleuten statt aus Berufspolitikern, auch Technokratie genannt.'],
 [['abgewählt'],'Abwahl (Recall)','Wähler können Politiker mitten in der Amtszeit absetzen, ohne auf die nächste Wahl zu warten.'],
 [['gentechnik','gentechnisch'],'Gentechnik','Veränderung des Erbguts von Pflanzen, Tieren oder Menschen, zum Beispiel für ertragreichere Pflanzen.'],
 [['genom-editierung','crispr'],'CRISPR / Genom-Editierung','Eine Methode, Erbgut sehr gezielt zu verändern, wie mit einer „Gen-Schere“. Sie könnte Erbkrankheiten verhindern.'],
 [['kernfusion'],'Kernfusion','Energiegewinnung wie in der Sonne durch Verschmelzen von Atomkernen. Sie wäre sauber, ist aber technisch noch nicht praxistauglich.'],
 [['atomkraft'],'Atomkraft','Strom aus Kernspaltung. Er ist klimafreundlich, erzeugt aber Atommüll und birgt Unfallrisiken.'],
 [['co2-abscheidung'],'CO2-Abscheidung','Technik, die CO2 aus Abgasen oder der Luft einfängt und im Boden speichert, damit es nicht ins Klima gelangt.'],
 [['kryptowährung'],'Kryptowährung','Digitales Geld wie Bitcoin, das ohne Bank oder Staat funktioniert und nur im Internet existiert.'],
 [['algorithmen'],'Algorithmen','Rechenregeln, nach denen Computer Entscheidungen vorbereiten, etwa wer einen Kredit bekommt.'],
 [['künstliche intelligenz'],'Künstliche Intelligenz','Computerprogramme, die Aufgaben lösen, die sonst Denken brauchen, zum Beispiel Texte schreiben oder Bilder erkennen.'],
 [['körper technisch verbessern','transhuman'],'Transhumanismus','Die Idee, den Menschen mit Technik zu verbessern, etwa durch Implantate oder Gentechnik.'],
 [['resozialisier'],'Resozialisierung','Straftäter sollen so unterstützt werden, dass sie nach der Haft wieder ein straffreies Leben führen können.'],
 [['täter-opfer-ausgleich'],'Täter-Opfer-Ausgleich','Täter und Opfer sprechen miteinander und der Täter macht den Schaden wieder gut, oft ohne Gefängnis.'],
 [['strafmündigkeit'],'Strafmündigkeit','Das Alter, ab dem man strafrechtlich verantwortlich ist. In Deutschland sind es 14 Jahre.'],
 [['kastriert'],'Chemische Kastration','Medikamente senken den Sexualtrieb bei Sexualstraftätern, um Rückfälle zu verhindern.'],
 [['bewährung'],'Bewährung','Eine Strafe wird nicht vollzogen, solange sich der Täter in einer festgelegten Zeit nichts mehr zuschulden kommen lässt.'],
 [['wiederholungstäter'],'Wiederholungstäter','Menschen, die immer wieder Straftaten begehen.'],
 [['folter'],'Folter','Absichtliche Gewalt oder Qual, um etwas zu erzwingen, etwa ein Geständnis. In Deutschland immer verboten.'],
 [['fracking'],'Fracking','Gas oder Öl wird aus tiefen Gesteinsschichten gewonnen, indem man Wasser mit Chemikalien in den Boden presst.'],
 [['co2-preis'],'CO2-Preis','Wer CO2 ausstößt, zahlt dafür, zum Beispiel beim Tanken oder Heizen. Das soll klimafreundliches Verhalten belohnen.'],
 [['klimaneutral'],'Klimaneutralität','Es wird unterm Strich nicht mehr CO2 ausgestoßen, als wieder gebunden wird.'],
 [['heizungsgesetz'],'Heizungsgesetz','Neue Heizungen sollen überwiegend mit erneuerbarer Energie laufen, zum Beispiel Wärmepumpen statt Gas oder Öl.'],
 [['tempolimit'],'Tempolimit','Eine Höchstgeschwindigkeit auf Autobahnen, etwa 130 km/h. Bisher gibt es sie nicht überall.'],
 [['konsum freiwillig','postwachstum'],'Postwachstum','Die Idee, dass Wohlstand nicht mehr von ständigem Wirtschaftswachstum abhängen soll und wir weniger konsumieren.'],
 [['subventionen'],'Subventionen','Staatliches Geld oder Steuervorteile für bestimmte Branchen, zum Beispiel für Diesel oder Landwirtschaft.'],
 [['verbrennungsmotor'],'Verbrennungsmotor','Der klassische Benzin- oder Dieselmotor. Er stößt CO2 aus, im Gegensatz zum Elektroantrieb.'],
 [['massentierhaltung'],'Massentierhaltung','Sehr viele Tiere auf engem Raum in großen Ställen, billig und effizient, oft kritisiert wegen Tierwohl.'],
 [['rohstoffprojekte','bergbau'],'Rohstoffprojekte','Neue Minen oder Förderanlagen für Metalle, Öl oder Gas, damit man weniger von anderen Ländern abhängt.'],
 [['kirchensteuer'],'Kirchensteuer','Mitglieder der großen Kirchen zahlen einen Teil ihrer Steuer an die Kirche. Der Staat zieht sie für die Kirchen ein.'],
 [['gotteslästerung'],'Gotteslästerung (Blasphemie)','Das Beschimpfen von Gott oder Glauben. In Deutschland kann es unter Umständen strafbar sein, wenn es den öffentlichen Frieden stört.'],
 [['ethikunterricht'],'Ethikunterricht','Ein Schulfach, in dem es um Werte und Moral für alle geht, ohne an eine Religion gebunden zu sein.'],
 [['beschneidung'],'Beschneidung','Entfernung der Vorhaut beim Jungen. Sie ist im Judentum und Islam ein religiöser Brauch.'],
 [['karma'],'Karma und Wiedergeburt','Die Idee, dass Taten Folgen haben, die in diesem oder einem nächsten Leben wirken. Sie kommt vor allem aus Hinduismus und Buddhismus.'],
 [['evolution'],'Evolution','Die wissenschaftliche Erklärung, dass sich Lebewesen über sehr lange Zeit durch Auslese entwickeln.'],
 [['säkular','trennung von staat'],'Säkular','Weltlich, unabhängig von Religion. Ein säkularer Staat ist neutral gegenüber Glaubensfragen.'],
 [['kollektiv'],'Kollektivismus','Die Gruppe, das Volk oder die Gesellschaft zählt mehr als der einzelne Mensch.'],
 [['individual'],'Individualismus','Die Freiheit und die Rechte des einzelnen Menschen stehen im Vordergrund.'],
 [['gesellschaftsjahr'],'Gesellschaftsjahr','Ein Pflichtjahr für junge Menschen, zum Beispiel in sozialen Einrichtungen, bei der Feuerwehr oder bei der Bundeswehr.'],
 [['gemeinschaftseigentum'],'Gemeinschaftseigentum','Besitz, der allen gemeinsam gehört, zum Beispiel öffentliche Betriebe oder Genossenschaften.'],
 [['hassrede'],'Hassrede','Äußerungen, die Menschen wegen Herkunft, Religion, Geschlecht oder Ähnlichem herabwürdigen oder zu Gewalt aufrufen.'],
 [['videoüberwachung'],'Videoüberwachung','Kameras beobachten öffentliche Orte wie Bahnhöfe oder Plätze.'],
 [['gesichtserkennung'],'Gesichtserkennung','Software erkennt Menschen automatisch anhand ihres Gesichts, zum Beispiel auf Videobildern.'],
 [['digitale identität'],'Digitale Identität','Ein elektronischer Ausweis, mit dem du dich online bei Behörden und Firmen ausweist.'],
 [['sexarbeit'],'Sexarbeit','Sexuelle Dienstleistungen gegen Geld. In Deutschland ist das erlaubt und reguliert.'],
 [['minderheitenrechte'],'Minderheitenrechte','Schutz von Gruppen, die in der Minderheit sind, auch wenn die Mehrheit anders entscheiden würde.'],
 [['extremistische parteien'],'Parteiverbot','Das Bundesverfassungsgericht kann Parteien verbieten, die die freiheitliche Grundordnung bekämpfen.'],
 [['woke','diskriminierung'],'Diskriminierung','Menschen werden wegen Merkmalen wie Herkunft, Geschlecht oder Religion schlechter behandelt.'],
 [['lebenslang'],'Lebenslange Haft','Die höchste Strafe in Deutschland. Nach 15 Jahren wird jedoch meist geprüft, ob eine Entlassung möglich ist.'],
 [['todesstrafe'],'Todesstrafe','Hinrichtung als staatliche Strafe. In Deutschland durch das Grundgesetz verboten.'],
 [['solidarität'],'Solidarität','Zusammenhalt: Stärkere helfen Schwächeren, zum Beispiel über Steuern und Sozialversicherung.']
];

/* ============ LOGIK ============ */
const ALL = [];
AXES.forEach((a, ai) => Q[a.id].forEach(q => ALL.push({ id: ALL.length, ax: ai, dir: q[0], text: q[1], tag: q[2] || null })));

const MODES = {
  voll:   { name: 'Vollversion',  per: 25, hint: 'Alle Fragen, genauestes Ergebnis',   time: '45–60 Min.' },
  mittel: { name: 'Mittel',       per: 10, hint: 'Gute Balance',                       time: '15–20 Min.' },
  kurz:   { name: 'Schnelltest',  per: 5,  hint: 'Grobes Bild',                        time: '6–8 Min.' }
};
const ANS = [
  { v: 2,  t: 'Stimme voll zu' },
  { v: 1,  t: 'Stimme zu' },
  { v: 0,  t: 'Neutral' },
  { v: -1, t: 'Lehne ab' },
  { v: -2, t: 'Lehne stark ab' }
];
const KEY = 'politkompass12-v1';
const $ = s => document.querySelector(s);
const app = $('#app');
let S = null; // {mode, order, answers, idx}

function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildOrder(mode) {
  const per = MODES[mode].per, ids = [];
  AXES.forEach((a, ai) => {
    const pos = ALL.filter(q => q.ax === ai && q.dir === 1), neg = ALL.filter(q => q.ax === ai && q.dir === -1);
    const kp = Math.ceil(per / 2), kn = per - kp;
    if (per >= 25) { ALL.filter(q => q.ax === ai).forEach(q => ids.push(q.id)); }
    else { pos.slice(0, kp).forEach(q => ids.push(q.id)); neg.slice(0, kn).forEach(q => ids.push(q.id)); }
  });
  const r = rng(Date.now() % 100000);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (gueltig(s)) return s; } catch (e) {} return null; }
function gueltig(s) {
  const id = n => Number.isInteger(n) && n >= 0 && n < ALL.length;
  return !!s && Object.hasOwn(MODES, s.mode) && Array.isArray(s.order) && s.order.length === MODES[s.mode].per * AXES.length && s.order.every(id) && new Set(s.order).size === s.order.length
    && Number.isInteger(s.idx) && s.idx >= 0 && s.idx <= s.order.length && !!s.answers && typeof s.answers === 'object'
    && Object.keys(s.answers).every(k => s.order.includes(Number(k)) && [-2, -1, 0, 1, 2].includes(s.answers[k]));
}
function clearSave() { try { localStorage.removeItem(KEY); } catch (e) {} }

function scores() {
  const sum = AXES.map(() => 0), cnt = AXES.map(() => 0);
  Object.keys(S.answers).forEach(id => { const q = ALL[id]; sum[q.ax] += S.answers[id] * q.dir; cnt[q.ax]++; });
  return AXES.map((a, i) => cnt[i] ? sum[i] / (2 * cnt[i]) : 0);
}
function degree(v) {
  const a = Math.abs(v);
  if (a < 0.1) return 'ausgewogen';
  if (a < 0.3) return 'leicht';
  if (a < 0.6) return 'deutlich';
  return 'stark';
}
function describe(v, i) {
  const d = degree(v);
  if (d === 'ausgewogen') return 'ausgewogen zwischen ' + AXES[i].neg + ' und ' + AXES[i].pos;
  return d + ' ' + (v < 0 ? AXES[i].neg : AXES[i].pos);
}
function matchList(list, u) {
  return list.map(([n, p]) => {
    const d = Math.sqrt(u.reduce((s, x, i) => s + (x - p[i]) ** 2, 0) / u.length);
    return { n, m: Math.max(0, Math.round(100 * (1 - d / 1.1))) };
  }).sort((a, b) => b.m - a.m);
}
function worldview() {
  const t = { god: [], trad: [], spirit: [], sci: [] };
  Object.keys(S.answers).forEach(id => { const q = ALL[id]; if (q.tag) t[q.tag].push(S.answers[id] / 2); });
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const g = avg(t.god), tr = avg(t.trad), sp = avg(t.spirit), sc = avg(t.sci);
  const n = t.god.length + t.trad.length + t.spirit.length + t.sci.length;
  if (n < 3) return null;
  const G = g ?? 0, T = tr ?? 0, P = sp ?? 0, C = sc ?? 0;
  let name, text;
  if (G > .3 && T > .3) { name = 'Traditionell religiös'; text = 'Du glaubst an Gott und schätzt Gemeinde, Rituale und überlieferte Schriften. Glaube ist für dich ein gelebter Teil des Alltags.'; }
  else if (G > .3) { name = 'Persönlich gläubig, undogmatisch'; text = 'Du glaubst an Gott, aber eher auf eigenem Weg als über Institutionen und feste Rituale.'; }
  else if (G < -.1 && P >= .2) { name = 'Spirituell ohne Gott'; text = 'Du lehnst einen persönlichen Gott eher ab, hältst aber Meditation, Sinnsuche oder Ideen wie Karma für plausibel. Das erinnert an östlich geprägte Haltungen.'; }
  else if (P > .3) { name = 'Spirituell suchend'; text = 'Du bist offen für Spirituelles und für Gemeinsamkeiten zwischen den Religionen, ohne dich fest an eine Lehre zu binden.'; }
  else if (G < -.2 && C > .3) { name = 'Naturalistischer Humanist'; text = 'Du vertraust Wissenschaft und Vernunft, siehst Moral ohne Religion begründet und glaubst nicht an einen Gott.'; }
  else { name = 'Agnostisch und skeptisch'; text = 'Du legst dich nicht fest. Religiöse und weltliche Erklärungen halten sich bei dir die Waage.'; }
  return { name, text };
}

/* ============ ANSICHTEN ============ */
function viewStart() {
  const saved = load();
  const done = saved ? Object.keys(saved.answers).length : 0;
  app.innerHTML = `
  <div class="stack-lg">
    <div class="stack">
      <span class="label">Politischer Test mit 12 Achsen</span>
      <h1>Wo stehst du politisch, wirklich?</h1>
      <p class="muted">Bis zu ${ALL.length} Aussagen zu Wirtschaft, Staat, Gesellschaft, Religion, Umwelt, Militär, Migration und mehr. Am Ende bekommst du zwölf Achsen, die nächstliegenden Ideologien und Parteien, deine Weltanschauung und eine Liste deiner konkreten Positionen.</p>
    </div>
    ${saved && done < saved.order.length ? `<div class="panel stack"><b>Du hast einen Test begonnen (${done} von ${saved.order.length} Fragen).</b><div class="row"><button class="btn" id="resume" type="button">Fortsetzen</button><button class="btn ghost" id="discard" type="button">Verwerfen</button></div></div>` : ''}
    ${saved && done >= saved.order.length ? `<div class="panel stack"><b>Dein letztes Ergebnis ist gespeichert.</b><div class="row"><button class="btn" id="showres" type="button">Ergebnis ansehen</button><button class="btn ghost" id="discard" type="button">Ergebnis löschen</button></div></div>` : ''}
    <div class="stack">
      <h3>Neuen Test wählen</h3>
      <div class="modes">
        ${Object.keys(MODES).map(k => `<button class="mode" type="button" data-mode="${k}"><b>${MODES[k].name}</b><span>${MODES[k].per * 12} Fragen</span><span class="muted small">${MODES[k].hint} · ${MODES[k].time}</span></button>`).join('')}
      </div>
    </div>
    <div class="panel stack">
      <h3>Die zwölf Achsen</h3>
      <div class="axes-grid">${AXES.map(a => `<div><b>${a.name}</b><span>${a.neg} ↔ ${a.pos}</span></div>`).join('')}</div>
      <p class="muted small">Du antwortest auf einer Skala von „Stimme voll zu“ bis „Lehne stark ab“. Mit den Tasten 1 bis 5 geht es schneller, mit der Pfeiltaste links zurück. Der Test läuft komplett in deinem Browser, nichts wird versendet. Dein Stand bleibt nur auf diesem Gerät gespeichert, bis du ihn löschst.</p>
    </div>
  </div>`;
  app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => startTest(b.dataset.mode));
  const r = $('#resume'); if (r) r.onclick = () => { S = saved; viewQuiz(); };
  const d = $('#discard'); if (d) d.onclick = () => { clearSave(); viewStart(); };
  const s = $('#showres'); if (s) s.onclick = () => { S = saved; viewResult(); };
}
function startTest(mode) {
  S = { mode, order: buildOrder(mode), answers: {}, idx: 0 };
  save(); viewQuiz();
}
function viewQuiz() {
  if (S.idx >= S.order.length) { viewResult(); return; }
  const q = ALL[S.order[S.idx]];
  const cur = S.answers[q.id];
  const pct = Math.round(S.idx / S.order.length * 100);
  app.innerHTML = `
  <div class="stack-lg">
    <div class="stack">
      <div class="qmeta"><span>Frage ${S.idx + 1} von ${S.order.length}</span><span>${MODES[S.mode].name}</span></div>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    </div>
    <div class="panel qcard">
      <span class="chip">${AXES[q.ax].name}</span>
      <p class="qtext">${q.text}</p>
    </div>
    <div class="answers">
      ${ANS.map((a, i) => `<button class="ans${cur === a.v ? ' sel' : ''}" type="button" data-v="${a.v}"><kbd>${i + 1}</kbd><span>${a.t}</span></button>`).join('')}
    </div>
    <div class="row" style="justify-content:space-between">
      <button class="btn ghost" id="back" type="button">Zurück</button>
      <button class="btn ghost" id="exit" type="button">Pause (Fortschritt bleibt)</button>
    </div>
    <button class="btn" id="helpBtn" type="button" aria-expanded="${helpOpen}">${helpOpen ? 'Erklärung schließen' : 'Begriffe einfach erklären'}</button>
    <div id="helpBox"></div>
  </div>`;
  app.querySelectorAll('.ans').forEach(b => b.onclick = () => answer(+b.dataset.v));
  $('#back').onclick = back;
  $('#exit').onclick = () => { save(); viewStart(); };
  $('#helpBtn').onclick = () => { helpOpen = !helpOpen; $('#helpBtn').textContent = helpOpen ? 'Erklärung schließen' : 'Begriffe einfach erklären'; $('#helpBtn').setAttribute('aria-expanded', helpOpen); renderHelp(q); };
  renderHelp(q);
}
let helpOpen = false;
function glossHtml(list) {
  return `<dl>${list.map(g => `<div><dt>${g[1]}</dt><dd>${g[2]}</dd></div>`).join('')}</dl>`;
}
function renderHelp(q) {
  const box = $('#helpBox');
  if (!helpOpen) { box.innerHTML = ''; return; }
  const t = q.text.toLowerCase();
  const hits = GLOSS.filter(g => g[0].some(k => t.includes(k)));
  box.innerHTML = `<div class="help">
    <b>In dieser Frage</b>
    ${hits.length ? glossHtml(hits) : '<p class="muted">Hier habe ich keinen schwierigen Begriff gefunden. Du kannst unten selbst nach einem Wort suchen.</p>'}
    <label class="label" for="gsearch">Anderes Wort nachschlagen</label>
    <input id="gsearch" type="search" placeholder="z. B. Nulltoleranz, Lobbyismus, Souveränität" autocomplete="off">
    <div id="gresult"></div>
  </div>`;
  const inp = $('#gsearch'), out = $('#gresult');
  inp.oninput = () => {
    const s = inp.value.trim().toLowerCase();
    if (s.length < 2) { out.innerHTML = ''; return; }
    const r = GLOSS.filter(g => g[1].toLowerCase().includes(s) || g[0].some(k => k.includes(s) || s.includes(k)));
    out.innerHTML = r.length ? glossHtml(r) : '<p class="muted">Dazu habe ich keine Erklärung. Versuche einen Wortstamm, zum Beispiel „privatisier“.</p>';
  };
}
function answer(v) {
  const q = ALL[S.order[S.idx]];
  S.answers[q.id] = v; S.idx++; save(); viewQuiz();
  window.scrollTo(0, 0);
}
function back() { if (S.idx > 0) { S.idx--; save(); viewQuiz(); } }
document.addEventListener('keydown', e => {
  if (!S || !$('.ans') || (e.target && e.target.tagName === 'INPUT')) return;
  if (e.key >= '1' && e.key <= '5') answer(ANS[+e.key - 1].v);
  else if (e.key === 'ArrowLeft') back();
});

function radar(u) {
  const cx = 200, cy = 200, R = 120, n = AXES.length;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  let g = '';
  [0.25, 0.5, 0.75, 1].forEach(f => { g += `<polygon points="${AXES.map((_, i) => pt(i, R * f).join(',')).join(' ')}" fill="none" stroke="var(--line)" stroke-width="1"/>`; });
  AXES.forEach((a, i) => {
    const [x, y] = pt(i, R); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)" stroke-width="1"/>`;
    const [lx, ly] = pt(i, R + 18); const ang = -Math.PI / 2 + i * 2 * Math.PI / n; const c = Math.cos(ang);
    const anchor = Math.abs(c) < 0.2 ? 'middle' : (c > 0 ? 'start' : 'end');
    g += `<text x="${lx}" y="${ly - 1}" text-anchor="${anchor}" font-size="12" font-weight="600">${a.name}</text><text x="${lx}" y="${ly + 12}" text-anchor="${anchor}" font-size="10" fill="var(--muted)" style="fill:var(--muted)">${Math.abs(u[i]) < 0.1 ? 'ausgewogen' : (u[i] < 0 ? a.neg : a.pos)}</text>`;
  });
  const poly = u.map((v, i) => pt(i, R * Math.max(Math.abs(v), 0.03)).join(',')).join(' ');
  g += `<polygon points="${poly}" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>`;
  u.forEach((v, i) => { const [x, y] = pt(i, R * Math.max(Math.abs(v), 0.03)); g += `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--accent)"/>`; });
  return `<svg class="radar" viewBox="-70 -4 540 420" role="img" aria-label="Netzdiagramm deiner zwölf Achsen">${g}</svg>`;
}

function bars(u) {
  return '<div class="bc">' + u.map((v, i) => {
    const a = AXES[i], w = Math.abs(v) * 50, left = v < 0 ? 50 - w : 50, on = Math.abs(v) >= 0.1;
    return `<div class="bc-row"><div class="bc-name"><b>${a.name}</b><span>${describe(v, i)}</span></div>
      <div class="bc-l${on && v < 0 ? ' on' : ''}">${a.neg}</div>
      <div class="track"><div class="fill" style="left:${left}%;width:${w}%;background:${v < 0 ? 'var(--neg)' : 'var(--pos)'}"></div></div>
      <div class="bc-r${on && v > 0 ? ' on' : ''}">${a.pos}</div></div>`;
  }).join('') + '</div>';
}

function viewResult() {
  const u = scores();
  const ideo = matchList(IDEOLOGIES, u), party = matchList(PARTIES, u), wv = worldview();
  const ranked = u.map((v, i) => [Math.abs(v), i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  const summary = ranked.map(i => describe(u[i], i)).join(', ');
  const ids = Object.keys(S.answers).map(Number);
  const strongYes = ids.filter(id => S.answers[id] === 2).slice(0, 14), strongNo = ids.filter(id => S.answers[id] === -2).slice(0, 14);
  const li = id => `<li><span class="tag">${AXES[ALL[id].ax].name}</span><span>${ALL[id].text}</span></li>`;
  const rows = u.map((v, i) => {
    const a = AXES[i], w = Math.abs(v) * 50, left = v < 0 ? 50 - w : 50;
    const pPos = Math.round((v + 1) / 2 * 100);
    return `<div class="axrow"><div class="axhead"><b>${a.name}</b><span class="axval">${100 - pPos} % ${a.neg} · ${pPos} % ${a.pos}</span></div>
      <div class="track"><div class="fill" style="left:${left}%;width:${w}%;background:${v < 0 ? 'var(--neg)' : 'var(--pos)'}"></div></div>
      <div class="poles"><span>${a.neg}</span><span>${a.pos}</span></div>
      <div class="muted small">Du bist ${describe(v, i)}.</div></div>`;
  }).join('');
  const matchRows = l => l.map(x => `<div class="match"><span>${x.n}</span><div class="bar"><i style="width:${x.m}%"></i></div><em>${x.m} %</em></div>`).join('');
  const label = v => ANS.find(a => a.v === v).t;
  const det = AXES.map((a, ai) => {
    const items = S.order.filter(id => ALL[id].ax === ai && S.answers[id] !== undefined);
    return `<details><summary>${a.name} (${items.length} Antworten)</summary><ul class="ans-list">${items.map(id => `<li><b class="v${S.answers[id] < 0 ? 'm' + Math.abs(S.answers[id]) : S.answers[id]}">${label(S.answers[id])}</b><span>${ALL[id].text}</span></li>`).join('')}</ul></details>`;
  }).join('');
  const answered = ids.length, total = S.order.length;
  const partial = answered < total ? `<p class="muted small">Du hast ${answered} von ${total} Fragen beantwortet, das Ergebnis ist entsprechend ungenau.</p>` : '';
  app.innerHTML = `
  <div class="stack-lg">
    <div class="hero-sum">
      <span class="label">Dein Ergebnis · ${MODES[S.mode].name}</span>
      <h1>${ideo[0].n}</h1>
      <p class="muted">Stärkste Ausprägungen: ${summary}.</p>
      ${partial}
    </div>
    <div class="panel stack"><h2>Dein Profil im Überblick</h2>${bars(u)}<p class="muted small">Balken nach links oder rechts zeigen, zu welchem Pol du neigst. Je länger der Balken, desto stärker die Tendenz. Ohne Balken bist du bei dieser Achse ausgewogen.</p></div>
    <div class="panel"><h2 style="margin-bottom:6px">Deine zwölf Achsen</h2>${rows}</div>
    <div class="twocol">
      <div class="panel stack"><h3>Nächste Ideologien</h3><div>${matchRows(ideo.slice(0, 6))}</div></div>
      <div class="panel stack"><h3>Nächste Parteien in Deutschland</h3><div>${matchRows(party)}</div>
      <p class="muted small">Die Einordnung ist eine grobe, eigene Schätzung auf Basis der Grundausrichtung der Parteien, kein Wahlomat. Prüfe die aktuellen Programme selbst.</p></div>
    </div>
    ${wv ? `<div class="panel stack"><span class="label">Religion und Weltanschauung</span><h2>${wv.name}</h2><p>${wv.text}</p><p class="muted small">Das ist eine Einordnung deiner Überzeugungen aus den Glaubensfragen, nicht aus deiner politischen Haltung.</p></div>` : ''}
    <div class="twocol">
      <div class="panel stack"><h3>Hier stimmst du voll zu</h3><ul class="opin">${strongYes.map(li).join('') || '<li class="muted">Keine Aussage mit voller Zustimmung.</li>'}</ul></div>
      <div class="panel stack"><h3>Das lehnst du stark ab</h3><ul class="opin">${strongNo.map(li).join('') || '<li class="muted">Keine Aussage mit starker Ablehnung.</li>'}</ul></div>
    </div>
    <div class="panel stack"><h3>Alle deine Positionen nach Thema</h3><div>${det}</div></div>
    <div class="panel stack"><h3>Ergebnis teilen</h3><textarea class="copybox" id="copybox" readonly></textarea>
      <div class="row"><button class="btn" id="copy" type="button">Text kopieren</button><span class="toast" id="toast" role="status"></span></div></div>
    <div class="row"><button class="btn" id="again" type="button">Neuen Test starten</button><button class="btn ghost" id="home" type="button">Zur Startseite</button></div>
  </div>`;
  const txt = 'Mein Politkompass 12\nNächste Ideologie: ' + ideo[0].n + ' (' + ideo[0].m + ' %)\n' +
    AXES.map((a, i) => a.name + ': ' + describe(u[i], i)).join('\n') + (wv ? '\nWeltanschauung: ' + wv.name : '');
  $('#copybox').value = txt;
  $('#copy').onclick = () => {
    const t = $('#toast'), box = $('#copybox');
    const fallback = () => { box.select(); t.textContent = 'Text markiert, bitte mit Strg+C kopieren.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => t.textContent = 'Kopiert.', fallback); else fallback();
  };
  $('#again').onclick = () => { clearSave(); viewStart(); window.scrollTo(0, 0); };
  $('#home').onclick = () => { viewStart(); window.scrollTo(0, 0); };
  window.scrollTo(0, 0);
}

/* ============ THEMA ============ */
$('#themeBtn').onclick = () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
};

viewStart();
