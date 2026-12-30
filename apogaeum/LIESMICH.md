# Apogäum

Raketen berechnen und fliegen, direkt im Browser. Ein kleiner Node-Server liefert die Seite aus und hält gemeinsame Projekte synchron.

- `spiel/` ist alles, was auf den Server kommt. **Was hier auf den Veröffentlichungs-Zweig gepusht wird, ist ein paar Minuten später online.**
- `holen.sh` holt neue Stände auf den Server. Startet einer nicht, läuft wieder der alte.
- `einrichten.sh` einmal als root ausführen, danach geht alles von selbst.
- Tests: `node apogaeum/test/server.js` und `node apogaeum/test/physik.mjs`
