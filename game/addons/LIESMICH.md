# Erweiterungen für Demiurge

Eine Erweiterung ist ein Ordner mit einer Datei `addon.js`. Sie kann Materialien, Gegnerwelten, Gebäude, Erfindungen, Raumsektoren, Geschichten, Filme und Sprachen mitbringen. Das Grundspiel bleibt dabei unverändert.

## So geht es los

1. Ordner `addons/beispiel` kopieren und umbenennen, zum Beispiel `addons/meine`.
2. In `addon.js` die `id` und den `name` ändern.
3. Laden lassen:
   - **Browser:** Zeile in `addons/liste.js` ergänzen: `'addons/meine/addon.js'`
   - **Windows-Programm:** Ordner `addons` neben die EXE legen, darin `meine/addon.js`. Er wird beim Start von selbst gefunden.
4. Im Spiel unter Einstellungen, Erweiterungen ein- oder ausschalten. Die Änderung gilt nach dem Neuladen.

Mit `standardAus: true` ist eine Erweiterung erst aktiv, wenn man sie einschaltet. Hat eine Erweiterung einen Fehler, steht er in derselben Liste und das Spiel läuft ohne sie weiter.

## Bausteine

| Aufruf | Bringt | Pflichtangaben |
|---|---|---|
| `api.material(id, {...})` | neues Material | `n` Name, `r` Seltenheit, `e` Zeitalter, `c` drei Farben |
| `api.welt(id, {...})` | neue Welt am Tor | `n`, `b` Landschaft, `lv` Stärke, `res`, `mobs`, `task`, `d`, `sieg` |
| `api.landschaft(id, {...})` | neue Bodenart für Welten | `a`, `b`, `w`, `wl`, `n`, `v`, `amb` |
| `api.gebaeude(id, {...})` | neues Gebäude, mit `bild` auch eigene Grafik | `line`, `u`, `s`, `w`, `max`, `names`, `d` |
| `api.erfindung({...})` | neue Erfindung im Labor | `id`, `r`, `c`, `n`, `d` |
| `api.sektor({...})` | neue Raumschlacht | `id`, `n`, `lv`, `pw`, `w`, `d` |
| `api.geschichte([...])` | neue Aufgaben am Ende der Torgeschichte | `age`, `w`, `t`, `g`, `need`, `r` |
| `api.film(id, f)` | neue Filmszene | |
| `api.sprache(id, name, texte)` | neue Sprache | |

Übersetzungen der eigenen Texte stehen in `texte: { en: { 'Deutsch': 'English' } }`. Vorlagen für alle Werte findest du in `js/data.js` und `js/worlds.js`.

Spielstände bleiben gültig, wenn eine Erweiterung ausgeschaltet wird. Ihr Material ist dann nur unsichtbar und kommt beim Einschalten zurück.

## Ideen für später

- **Zweite Galaxie:** ein weit entferntes Torziel mit eigener Stadt als Stützpunkt, neuen Völkern, neuen Gegnern und Schiffen. Alles mit eigenen Entwürfen. Bewusst noch nicht gebaut.
- Parteien und Wahlen in den eigenen Städten.
