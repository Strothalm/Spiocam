# Demiurge

2D-Pixelspiel: vom Lagerfeuer bis zur galaktischen Zivilisation (Kardaschow-Skala 0 bis 3).

- `index.html` normales Spiel, `dev.html` Entwickler-Version (Zeitraffer, kostenlos bauen, Zeitalter- und Weltensprünge, eigene Spielstände)
- Im Browser öffnen genügt, kein Build nötig
- Windows-Programme bauen: `bash game/desktop/bauen.sh ZIELORDNER` erzeugt `Demiurge.exe` und `Demiurge-Entwickler.exe`
- Erweiterungen: siehe `addons/LIESMICH.md`
- Test: `node game/tests/check.js` prüft, dass jedes Material, jeder Zweig, jedes Ziel und jede Welt erreichbar ist

| Datei | Inhalt |
|---|---|
| `js/data.js`, `js/story.js`, `js/worlds.js` | Materialien, Gebäude, Kosten, Geschichte, Welten, Gegner, Schiffe |
| `js/world.js` | Kartengenerator der Erde |
| `js/game.js`, `js/gate.js`, `js/season.js`, `js/reich.js` | Spiellogik, Tor und Trupps, Jahreszeiten, mehrere Städte |
| `js/art.js`, `js/nature.js`, `js/forms.js`, `js/build.js`, `js/worldart.js`, `js/cities.js`, `js/figures.js`, `js/portrait.js` | Grafik, alles im Code gezeichnet |
| `js/render.js`, `js/ui.js`, `js/menu.js`, `js/films.js` | Darstellung, Oberfläche, Startbild, Filme |
| `js/options.js`, `js/lang.js`, `js/lang-en.js`, `js/addons.js` | Einstellungen, Ton, Sprachen, Erweiterungen |
| `desktop/` | Programm für Windows (Electron) |
