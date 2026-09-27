# Plan

Stand: 2026-09-27. Alle Features aus [`visions.md`](../visions.md) (F-01 bis F-29)
sind umgesetzt und getestet, siehe [`docs/tasks.md`](tasks.md). Die Verschönerung ist erledigt;
das Release [v0.16.5](https://github.com/marcelpetrick/OdoakersAquariumSpiel/releases/tag/v0.16.5) ist
veröffentlicht. Nichts ist offen.

## 1. Verschönerung („make it pretty“)

Ziel: Das Aquarium soll auf den ersten Blick schön, lebendig und gemütlich aussehen, ohne dass es auf
dem Handy ruckelt und ohne dass Tiere verdeckt werden.

- [x] **Wasser:** Lichtspiel (Kaustiken) auf dem Sand, glitzernde Wasseroberfläche, sanfter Verlauf
      von hell oben nach dunkel unten.
- [x] **Aquarium-Rückwand:** gemalter Unterwasser-Hintergrund mit Tang und Felsen, damit das Becken
      nicht leer wirkt.
- [x] **Grundausstattung:** ein paar Wasserpflanzen und Steine von Anfang an (zählen nicht zur Deko-Grenze).
- [x] **Tiere:** rosa Bäckchen, glänzende Augen; ein Funkeln, wenn ein Ei schlüpft.
- [x] **Zimmer:** Fenster mit Himmel und Sonne, Teppich, ein Bild an der Wand – gemütliches Kinderzimmer.
- [x] **Oberfläche:** Münzen hüpfen, wenn Geld kommt; „+1“ fliegt zum Münzzähler; Hinweise seitlich,
      damit sie das Aquarium nicht verdecken.
- [x] Screenshots in der README neu aufnehmen.

## 2. Abschluss

- [x] Endabnahme: jeden Punkt in `visions.md` gegen Spiel, Code und Tests prüfen. Gefunden und
      behoben: Querformat auf dem Handy verdeckte das Aquarium (F-17); die Meldung ohne WebGL lief nicht
      über i18n.
- [x] Komplette lokale Pipeline (`./localPipeline.sh --noRun`) grün.
- [x] GitHub Actions (CI, Docker) grün; veröffentlichtes Image auf GHCR geprüft.
- [x] GitHub-Release `vX.Y.Z` taggen; Release-Workflow grün, ZIP und Notizen vorhanden.
- [x] Alles gepusht, Arbeitsverzeichnis sauber.

## Erledigt

- [x] Spielkern, 3D-Szene, Oberfläche, Speichern, Laden, Verkaufen, Taschengeld (F-01 bis F-29)
- [x] `localPipeline.sh`, CI, Docker-Image mit Workflow für GHCR, Release-Workflow
- [x] README mit Badges und Screenshots, `AGENTS.md`, Fragenkatalog, Aufgabenliste
- [x] `/reviewBranch` (leerer Diff, da direkt auf `main`), `/githubAbout` (About und Topics gesetzt)
