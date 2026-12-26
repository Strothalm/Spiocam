# Demiurge

2D-Pixelspiel: vom Lagerfeuer bis zur galaktischen Zivilisation (Kardaschow-Skala 0 bis 3).

- `index.html` normales Spiel, `dev.html` Entwickler-Version (Zeitraffer, kostenlos bauen, Zeitalter- und Weltensprünge, eigene Spielstände)
- Im Browser öffnen genügt, kein Build nötig
- Windows-Programme bauen: `bash game/desktop/bauen.sh ZIELORDNER` erzeugt `Demiurge.exe` und `Demiurge-Entwickler.exe` (rund 90 MB, bringt alles selbst mit)
- Kleine Windows-Programme: `bash game/desktop/klein/bauen.sh ZIELORDNER` (rund 9 MB, nutzt das WebView2 von Windows 10 und 11; braucht Go)
- Mac-App: `bash game/desktop/klein/mac-bauen.sh ZIELORDNER` (rund 12 MB, für Apple-Chip und Intel ab macOS 12; geht auch auf Linux, braucht Go, python3 und [rcodesign](https://github.com/indygreg/apple-platform-rs))
- Alles in einer Datei für den Browser: `node game/desktop/eine-datei.js Demiurge.html`
- Mehrspieler-Server: `bash game/server/bauen.sh ZIELORDNER` baut Programme für Windows und Linux samt Anleitung ([server/LIESMICH.txt](server/LIESMICH.txt)). Jede Runde hat einen Code, den man im Spiel erstellt oder eingibt. `DEMIURGE_VERMITTLUNG=http://SERVER:7777 bash game/desktop/klein/bauen.sh ZIELORDNER` baut die EXE für einen bestimmten Server. `installieren.sh` richtet ihn auf Debian ein, `seite.sh` hostet andere Seiten daneben
- Erweiterungen: siehe `addons/LIESMICH.md`
- Test: `node game/tests/check.js` prüft, dass jedes Material, jeder Zweig, jedes Ziel und jede Welt erreichbar ist

| Datei | Inhalt |
|---|---|
| `js/data.js`, `js/story.js`, `js/worlds.js` | Materialien, Gebäude, Kosten, Geschichte, Welten, Gegner, Schiffe |
| `js/world.js` | Kartengenerator der Erde |
| `js/wander.js` | Menschen draußen einladen, Freundschaften, Familien, Feste |
| `js/tutor.js` | Anleitung zum Mitmachen und Hilfe zum Nachschlagen |
| `js/anfang.js` | Kleine Erlebnisse zwischen den ersten Zielen: Feuer, Spuren, Malstein, Angeln, Traum |
| `js/lexikon.js`, `js/begriffe.js` | Nachschlagen mit Suche, Wege zu jedem Material und Ziel |
| `js/weite.js`, `js/karte.js`, `js/tempel.js`, `js/tempelbau.js`, `js/dorf.js`, `js/koenig.js` | Endloses Land, Karte, Tempel, Dörfer und Königreiche |
| `js/krieg.js`, `js/politik.js`, `js/voelker.js` | Heer und Schlachten, Republik, Verträge, Verhandeln mit fremden Völkern |
| `js/basis.js` | Der Torbunker mit seinen Räumen |
| `js/spiele.js`, `js/angeln.js`, `js/neben.js`, `js/automaten.js`, `js/freizeit.js`, `js/funde.js` | Minispiele, Angeln, Nebenaufgaben, Spielautomaten, Freizeitgebäude, Fund-Szenen |
| `js/game.js`, `js/gate.js`, `js/season.js`, `js/reich.js` | Spiellogik, Tor und Trupps, Jahreszeiten, mehrere Städte |
| `js/wege.js` | Wegenetz der Städte: berechnet die Wege von Tür zu Dorfplatz und ihre Form auf dem Boden |
| `js/stimme.js`, `stimmen/`, `werkzeug/` | Aufgenommene Stimmen für Deutsch und Englisch, erzeugt mit Supertonic 3 (Supertone Inc., Modell unter OpenRAIL-M). `werkzeug/zeilen.js` sammelt die Sätze, `werkzeug/stimmen.py` nimmt sie auf. Nach Änderungen an gesprochenen Texten neu aufnehmen |
| `js/netz.js`, `server/` | Mehrspieler: Abgleich im Spiel und der Server dazu. Ohne Server ist `netz.js` untätig |
| `js/art.js`, `js/nature.js`, `js/forms.js`, `js/build.js`, `js/worldart.js`, `js/cities.js`, `js/figures.js`, `js/portrait.js` | Grafik, alles im Code gezeichnet |
| `js/mehrspieler.js` | Serverliste und gemeinsame Spiele im Startbildschirm |
| `js/render.js`, `js/ui.js`, `js/menu.js`, `js/films.js` | Darstellung, Oberfläche, Startbild, Filme |
| `js/fanfaren.js` | Fanfaren für die großen Momente: Truhe, neues Material, Werkzeug, Zeitalter, Sieg, Aufgabe, Republik |
| `js/zeiten.js` | Zwölf Stücke für die zwölf Zeitalter |
| `js/options.js`, `js/lang.js`, `js/lang-en.js`, `js/addons.js` | Einstellungen, Ton, Sprachen, Erweiterungen |
| `desktop/` | Programme für Windows und Mac (`klein/` ist die ausgelieferte EXE und Mac-App, der Rest die frühere große mit Electron) |
