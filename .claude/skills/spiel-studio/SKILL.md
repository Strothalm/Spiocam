---
name: spiel-studio
description: Prüflisten und Fachrollen aus "Claude Code Game Studios" für das Spiel Demiurge nutzen. Bei Fragen zu Balance, Kosten und Fortschritt, Spieldesign, Spielgefühl, Leistung, Bedienung, Geschichte oder Testplänen, und wenn jemand "Game Studios", "Spiel-Studio" oder "/spiel-studio" sagt.
argument-hint: "[balance|design|leistung|bedienung|geschichte|test|frage]"
---

# Spiel-Studio

Die Sammlung (MIT-Lizenz, von Donchitos) liegt nicht in diesem Projekt. Sie wird bei Bedarf in einer festen, geprüften Fassung geholt
und dient nur als Nachschlagewerk.

## Holen

Liegt sie noch nicht unter `/home/user/donchitos/claude-code-game-studios`:

```bash
git clone https://github.com/Donchitos/claude-code-game-studios /home/user/donchitos/claude-code-game-studios
git -C /home/user/donchitos/claude-code-game-studios checkout -q abc0de79d6ceb0b5d7aa693945849b3937afbe6a
```

Wird das Klonen verweigert, zuerst `add_repo` mit Lesezugriff aufrufen. Eine neuere Fassung erst nach Durchsicht hier eintragen.

## Was wofür

Pfade unter `.claude/` der Sammlung:

| Thema | Lesen |
| --- | --- |
| Kosten, Fortschritt, Ausreißer | `skills/balance-check/SKILL.md`, `agents/economy-designer.md`, `agents/systems-designer.md` |
| Spieldesign, Spaß, Unklares | `skills/design-review/SKILL.md`, `agents/game-designer.md` |
| Ruckeln, Speicher | `skills/perf-profile/SKILL.md`, `agents/performance-analyst.md` |
| Menüs, Lesbarkeit, Einstieg | `skills/ux-review/SKILL.md`, `agents/ux-designer.md`, `agents/accessibility-specialist.md` |
| Geschichte, Figuren, Welt | `agents/narrative-director.md`, `agents/world-builder.md`, `agents/writer.md` |
| Mehrspieler | `agents/network-programmer.md` |
| Testplan, Testspielen | `skills/qa-plan/SKILL.md`, `skills/playtest-report/SKILL.md`, `agents/qa-lead.md` |
| Alles andere | `skills/` und `agents/` durchsehen, das Passende lesen |

## Regeln

- Nur lesen, was zur Frage passt. Übernommen werden Fragen, Maßstäbe und Prüfschritte, nicht die Abläufe drumherum
  (Freigabestufen, Statusdateien, Epics, Rückfragen vor jedem Schritt).
- Skripte, Hooks und Einstellungen der Sammlung nicht ausführen und nicht in dieses Projekt kopieren.
- Vorgaben für Unity, Godot und Unreal überspringen: Demiurge ist einfaches JavaScript in `game/js`.
- Messen statt schätzen: Werte aus `game/js/data.js` und dem laufenden Spiel (`game/dev.html`) nehmen. Fehlen Daten, das sagen.
- Wünsche der Spieler gehen vor: alles passend zum Zeitalter, lange spielbar ohne Wartezeiten, nicht zu anstrengend, warmer Stil,
  im Mehrspieler alles gleich, alte Spielstände bleiben heil.
- Danach immer `node game/tests/check.js`. Ergebnisse kurz und auf Deutsch, das Wichtigste zuerst.
