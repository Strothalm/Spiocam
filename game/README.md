# Funke (Arbeitstitel)

2D-Pixelspiel: vom Lagerfeuer bis zur galaktischen Zivilisation (Kardaschow-Skala 0 bis 3).

- `index.html` normales Spiel, `dev.html` Entwickler-Version (Zeitraffer, kostenlos bauen, Zeitalter-Sprünge, eigener Spielstand)
- Starten: Datei im Browser öffnen, kein Build nötig
- `js/data.js` Materialien, Gebäude, Kosten, Spieltitel · `js/story.js` Storyline · `js/world.js` Kartengenerator · `js/sprites.js` Grafik · `js/game.js` Spiellogik · `js/ui.js` Oberfläche
- Test: `node game/tests/check.js` prüft, dass jedes Material, jeder Zweig und jedes Ziel erreichbar ist
