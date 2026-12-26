'use strict';
/* Storyline. {N} = Spielername, {S} = Siedlungsname.
   need: b Gebaeude, gear, cit Buerger, work Buerger mit Arbeit, depth, line, dest, rune, chest, kill, tech, res+min */
const CHAPTERS = ['Der flackernde Stern', 'Sesshaft', 'Rotes Metall', 'Die Karte der Ersten', 'Das Schweigen der Mönche', 'Rauch über der Stadt', 'Das Signal', 'Der erste Schritt', 'Eine Welt', 'Um die Sonne', 'Das Tor', 'Der Funke'];
const STORY = [
  { c: 0, w: 'Ura', x: 0, t: ['Wach auf, {N}. Das Feuer ist fast aus, und wir sind nur noch wenige.', 'Siehst du den Stern da oben? Er flackert. Immer im selben Takt. Meine Großmutter sagte: Er ruft uns.', 'Aber erst müssen wir den Winter überleben. Hol Holz. Lauf zu einem Baum und halte die Aktionstaste.'], g: 'Sammle 10 Holz', need: { res: 'holz', n: 10 }, r: .3 },
  { c: 0, w: 'Ura', x: 0, t: ['Gut. Jetzt Stein. Mit etwas Glück ist Feuerstein dabei.', 'Und bring Schilf mit. Aus den Fasern binden wir alles zusammen.'], g: 'Sammle 8 Stein', need: { res: 'stein', n: 8 }, r: .3 },
  { c: 0, w: 'Ura', x: 0, t: ['Bau uns eine Werkstatt. Öffne „Bauen“ und such einen Platz.', 'Eine gute Hand ist nichts ohne gutes Werkzeug.'], g: 'Baue eine Werkstatt', need: { b: 'werkstatt', l: 1 }, r: .5 },
  { c: 0, w: 'Ura', x: 0, t: ['Mach dir einen Faustkeil. Geh dafür in die Werkstatt, die Tür ist vorn.'], g: 'Stelle einen Faustkeil her', need: { gear: 'tool', l: 1 }, r: .5 },
  { c: 0, w: 'Ura', x: 0, t: ['In der Kälte bleibt niemand bei uns. Bau ein Zelt.', 'Wenn jemand sieht, dass es hier warm ist, kommt er. Und bleibt.'], g: 'Baue ein Zelt', need: { b: 'haus', l: 1 }, r: .5 },
  { c: 0, w: 'Ura', x: 0, t: ['Du kannst nicht alles allein machen, {N}.', 'Arbeit gibt es nur in einem Betrieb. Bau also zuerst ein Holzsammler-Lager.', 'Danach gibst du dort jemandem Arbeit. Das geht im Gebäude oder unter „Bürger“.'], g: 'Baue einen Holzsammler und gib dort einem Bürger Arbeit', need: { work: 1 }, r: .8 },
  { c: 0, w: 'Ura', x: 0, t: ['Im Wald stehen Steine mit leuchtenden Zeichen. Kein Mensch hat sie gemacht.', 'Bau dem Schamanen ein Zelt und berühre einen der Steine. Sag mir, was du siehst.'], g: 'Untersuche 3 Runensteine', need: { rune: 3 }, r: 1 },
  { c: 0, w: 'Ura', x: 0, t: ['Du hast ihn berührt. Und? … Der gleiche Takt. Wie der Stern.', 'Da ist noch etwas, {N}. Ich werde alt. Alle werden alt. Du nicht mehr. Der Stein hat etwas mit dir gemacht.', 'Dann ist es deine Aufgabe. Führe {S}, bis jemand dem Stern antworten kann.'], g: 'Bringe 5 Bürger nach {S}', need: { cit: 5 }, r: 1.5 },

  { c: 1, w: 'Orla', x: 1, t: ['Ich bin Orla, Uras Enkelin. Sie hat mir von dir erzählt. Du siehst wirklich noch aus wie früher.', 'Wir ziehen nicht mehr umher. Entwickle unter „Technik“ den Zweig Land weiter, dann können wir Felder anlegen.'], g: 'Entwickle Land auf „Ackerbau“', need: { line: 'natur', l: 1 }, r: 1 },
  { c: 1, w: 'Orla', x: 1, t: ['Säen, warten, ernten. Klingt langweilig, aber es macht satt.'], g: 'Baue ein Feld', need: { b: 'feld', l: 1 }, r: 1 },
  { c: 1, w: 'Orla', x: 1, t: ['Am Ufer liegt Lehm. Gebrannt wird er hart wie Stein.', 'Mit einer Töpferei machen wir daraus Ziegel, aus Holz Bretter und aus Fasern Stoff.'], g: 'Baue eine Töpferei', need: { b: 'werk', l: 1 }, r: 1 },
  { c: 1, w: 'Orla', x: 1, t: ['Nördlich von hier ist ein Loch im Berg. Nachts leuchtet es darin blau.', 'Nimm eine Waffe mit. Da unten lebt etwas.'], g: 'Betritt eine Höhle', need: { depth: 1 }, r: 1.5 },
  { c: 1, w: 'Orla', x: 1, t: ['Diese Truhen in der Höhle … Holz verrottet, die aber nicht. Wer lagert etwas für tausend Jahre?'], g: 'Öffne 3 Truhen', need: { chest: 3 }, r: 2 },

  { c: 2, w: 'Bero', x: 2, t: ['Bero, Schmied. Beziehungsweise wäre ich gern einer.', 'Kupfer ist weich, Zinn ist weich. Zusammen sind sie hart. Frag mich nicht, warum. Bau mir einen Schmelzofen.'], g: 'Baue einen Schmelzofen', need: { b: 'schmelze', l: 1 }, r: 1.5 },
  { c: 2, w: 'Bero', x: 2, t: ['Schau, wie das glänzt! Damit kommst du tiefer in den Berg.'], g: 'Stelle eine Bronzehacke her', need: { gear: 'tool', l: 3 }, r: 2 },
  { c: 2, w: 'Bero', x: 2, t: ['Zehn Leute, und jeder will was anderes. {S} ist ein richtiges Dorf geworden.', 'Gib ihnen Arbeit, die zu ihnen passt. Wer lange dasselbe macht, wird darin richtig gut.'], g: 'Lass 10 Bürger arbeiten', need: { work: 10 }, r: 2 },
  { c: 2, w: 'Bero', x: 2, t: ['In der Salzgrotte ist eine Wand voller Zeichen. Dieselben wie auf den Runensteinen, nur viel mehr.', 'Sammle, was du findest. Vielleicht kann es eines Tages jemand lesen.'], g: 'Untersuche 15 Runensteine', need: { rune: 15 }, r: 2.5 },

  { c: 3, w: 'Kora', x: 3, t: ['Ich bin Kora. Ich habe die Zeichen verglichen. Es ist keine Schrift, {N}. Es ist eine Karte.', 'Eine Karte des Himmels. Und in der Mitte ist nicht unsere Sonne.'], g: 'Baue das Wissensgebäude auf Stufe 16 aus', need: { b: 'wissen', l: 16 }, r: 2 },
  { c: 3, w: 'Kora', x: 3, t: ['Händler aus dem Süden erzählen dieselbe Geschichte vom rufenden Stern. Überall. In jeder Sprache.', 'Bau einen Markt. Wer handelt, hört zu.'], g: 'Baue einen Markt', need: { b: 'markt', l: 1 }, r: 2 },
  { c: 3, w: 'Kora', x: 3, t: ['Ich nenne sie „die Ersten“. Sie waren lange vor uns hier. Und dann waren sie weg.', 'Im Eisen unter der Tropfsteinhöhle stecken Reste ihrer Mauern.'], g: 'Erreiche Höhlenebene 3', need: { depth: 3 }, r: 2.5 },

  { c: 4, w: 'Bruder Odo', x: 4, t: ['Verzeih die Störung. Bruder Odo. Unser Kloster bewahrt ein Buch, das niemand öffnen darf.', 'Ich habe es geöffnet. Darin steht dein Name, {N}. Auf jeder Seite. Seit viertausend Jahren.'], g: 'Baue eine Kathedrale', need: { b: 'monument', l: 1 }, r: 2.5 },
  { c: 4, w: 'Bruder Odo', x: 4, t: ['Der Abt sagt, die Ersten seien bestraft worden, weil sie zu hoch hinauswollten.', 'Ich glaube das nicht. Such in der Goldader. Dort soll ihr letztes Haus stehen.'], g: 'Erreiche Höhlenebene 4', need: { depth: 4 }, r: 3 },
  { c: 4, w: 'Bruder Odo', x: 4, t: ['Eine Tafel aus Gold! „Wir haben unser Feuer schneller vergrößert als unser Herz.“', 'Das klingt nicht nach einer Strafe. Das klingt nach einem Fehler.'], g: 'Entwickle Wissenschaft auf „Aufklärung“', need: { line: 'wiss', l: 5 }, r: 3 },

  { c: 5, w: 'Ada', x: 5, t: ['Ada Kessler, Ingenieurin. Ihr habt hier ernsthaft noch Pferde?', 'Dampf, {N}! Ein Kessel arbeitet für hundert Leute. Schalte den Zweig Energie frei.'], g: 'Schalte Energie frei', need: { line: 'ener', l: 5 }, r: 3 },
  { c: 5, w: 'Ada', x: 5, t: ['Ohne Stahl kein Druck, ohne Druck keine Zukunft.'], g: 'Baue ein Kohlekraftwerk auf Stufe 3 aus', need: { b: 'kraftwerk', l: 3 }, r: 3 },
  { c: 5, w: 'Ada', x: 5, t: ['Der Himmel ist seit Tagen grau. Die Kinder husten. Wir sehen den Stern nicht mehr.', '„Schneller als unser Herz“ … Lass uns die Leute besser unterbringen, bevor wir weiterbauen.'], g: 'Biete 30 Bürgern ein Zuhause', need: { cit: 30 }, r: 3.5 },

  { c: 6, w: 'Dr. Yuna Sato', x: 6, t: ['Dr. Yuna Sato, Radioastronomie. Ich weiß, wer Sie sind. Ich habe alle Fotos verglichen. Sie altern nicht.', 'Das Flackern ist ein Funksignal. Es kommt von Kepler-442b, 1.200 Lichtjahre entfernt. Und es ist an uns gerichtet.'], g: 'Baue ein Elektronikwerk', need: { b: 'chipfab', l: 1 }, r: 3 },
  { c: 6, w: 'Dr. Yuna Sato', x: 6, t: ['Wir haben die erste Zeile entschlüsselt: „Wenn ihr das lest, habt ihr das Feuer gemeistert. Kommt nicht allein.“', 'Um mehr zu hören, brauchen wir Ohren im All.'], g: 'Schalte Raumfahrt frei', need: { line: 'raum', l: 7 }, r: 4 },

  { c: 7, w: 'Milo', x: 7, t: ['Kommandant Milo, ich fliege das Ding. Sofern es irgendwann ein Ding gibt.', 'Bau die Startrampe und schick einen Satelliten hoch.'], g: 'Starte einen Satelliten', need: { sat: 1 }, r: 4 },
  { c: 7, w: 'Milo', x: 7, t: ['Triebwerk, Tank, Kapsel. Und dann du und ich. Der Mond wartet.'], g: 'Fliege zum Mond', need: { dest: 'mond' }, r: 5 },
  { c: 7, w: 'Milo', x: 7, t: ['{N}, sieh dir das an. Hier oben steht ein Runenstein. Auf dem Mond!', 'Sie waren hier. Die Ersten sind von der Erde gestartet.'], g: 'Errichte einen Mond-Außenposten auf Stufe 3', need: { post: 'mond', l: 3 }, r: 5 },

  { c: 8, w: 'Runa', x: 8, t: ['Ich bin Runa, Sprecherin des Weltrats. Zum ersten Mal reden alle mit einer Stimme.', 'Typ 1, {N}. Ein ganzer Planet. Zündet den Fusionsreaktor.'], g: 'Baue einen Fusionsreaktor', need: { b: 'fusion', l: 1 }, r: 5 },
  { c: 8, w: 'Runa', x: 8, t: ['Der nächste Teil der Botschaft liegt auf dem Mars, sagt Dr. Satos KI. Sie wollten, dass wir ihn dort abholen.'], g: 'Fliege zum Mars', need: { dest: 'mars' }, r: 6 },

  { c: 9, w: 'Sato-KI', x: 9, t: ['Guten Tag, {N}. Yuna hat mir ihre Erinnerungen hinterlassen. Sie hat dich gemocht.', 'Die Marstafel zeigt einen Bauplan: Spiegel um die Sonne. Und eine Warnung: „Nehmt nie das ganze Licht.“'], g: 'Baue die Dyson-Kontrolle auf Stufe 3 aus', need: { b: 'dyson', l: 3 }, r: 6 },
  { c: 9, w: 'Sato-KI', x: 9, t: ['Ich verstehe jetzt, was geschah. Die Ersten umhüllten ihren Stern ganz. Ihre Heimatwelt erfror in einer einzigen Nacht.', 'Wir lassen eine Lücke. Für die Erde. Hol Platin für den Rahmen.'], g: 'Fliege zum Asteroidengürtel', need: { dest: 'astro' }, r: 7 },

  { c: 10, w: 'Sato-KI', x: 10, t: ['Ein ganzer Stern gehört dir. Genug Energie, um den Raum zu falten.', 'Die letzte Zeile des Signals ist keine Sprache. Es ist eine Adresse. Aber keine, die das alte Tor kennt.', 'Dafür brauchen wir ein eigenes. Größer. Gespeist von der ganzen Sonne.'], g: 'Baue das Ferntor', need: { b: 'tor', l: 1 }, r: 7 },
  { c: 10, w: 'Sato-KI', x: 10, t: ['Das Tor steht. 1.200 Lichtjahre, ein einziger Schritt. Ich habe so etwas wie Angst. Interessant.'], g: 'Reise nach Kepler-442b', need: { dest: 'exo' }, r: 8 },

  { c: 11, w: 'Stimme der Ersten', x: 11, t: ['{N}. Du hast lange gebraucht. Das ist gut. Wir waren zu schnell.', 'Wir sind nicht mehr. Aber wir haben auf jeder jungen Welt einen Stein gelassen, und in jedem Stein einen Hüter. Dich.', 'Bau das Netz zu Ende. Diesmal gemeinsam.'], g: 'Baue das Galaktische Netz', need: { b: 'galaxis', l: 1 }, r: 8 },
  { c: 11, w: 'Stimme der Ersten', x: 11, t: ['Tausend Welten leuchten. Keine davon allein.', 'Eine letzte Sache fehlt. Du weißt, welche.'], g: 'Baue das Galaktische Netz auf Stufe 5 aus', need: { b: 'galaxis', l: 5 }, r: 10 },
  { c: 11, w: 'Stimme der Ersten', x: 11, t: ['Auf einer kleinen, grünen Welt sitzt heute Nacht jemand am Feuer. Es ist fast aus.', 'Lass einen Stern flackern, {N}. Immer im selben Takt.', 'Damit sie wissen, dass jemand wartet.'], g: 'Schicke den Funken weiter', need: { final: 1 }, r: 10, end: true },
];
