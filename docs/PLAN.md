# Plan

Stand: 2026-09-27. F-01 bis F-32 sind umgesetzt (siehe [`docs/tasks.md`](tasks.md)), die Befunde der
Endprüfung behoben, die Qualitätsstufen in der Pipeline und das Release v0.19.0 veröffentlicht. Offen ist
nur, was unten ohne Haken steht.

## 1. Wünsche der Spielerfinder

- [x] **Braune Krebse beim Verkaufen:** Der Verkaufen-Reiter malt den eigenen Krebs hellrot (lieb) oder
      rot (Dieb) wie im Aquarium, mit passendem Namen; traurige Tiere bekommen 😢 statt Grau (v0.16.7).
- [x] **Deko ohne Grenze (F-20):** Die Grenze von 10 Deko-Stücken fällt weg.
- [x] **Hübschere Deko (F-20):** Burg, Pflanze, Muschel, Truhe und Stein sehen niedlicher aus und
      bleiben auch bei sehr vielen Stücken flüssig.
- [x] **Haie (F-30):** Ab und zu kommt ein Hai und frisst nach einer Weile einen Fisch.
- [x] **Blaues Haifutter (F-31):** Kostet 20 Münzen, eigener Knopf; der Hai frisst es, wird kurz dick,
      dann kleiner und kleiner, treibt mit dem Bauch nach oben und bringt beim Verkaufen 30 Münzen.
- [x] **Zweites Aquarium (F-32):** Im Laden kann man ein weiteres Aquarium kaufen; es steht neben dem
      ersten und startet mit drei neuen Eiern. Münzen, Vorrat und der Junge gehören zu allen Becken.

## 2. Befunde der Endprüfung

- [x] `visions.md`: Status „in Arbeit“ und „Was er tut, wenn er lieb ist, ist noch offen“ sind veraltet.
- [x] Fragenkatalog und `balance.ts` passen zusammen: neues Tier nach etwa 3 Portionen, traurig nach
      gut 2 bis 3½ Minuten; Annahmen zu Verkaufspreisen und Taschengeld ergänzt.
- [x] F-03 „klaut meistens“: Der eigene Krebs ist 60 bis 100 Sekunden frech und 25 bis 45 Sekunden lieb.
- [x] E2E-Lücken: Hotkeys L, W, R, H und Buchstaben auf den Knöpfen, Mausrad-Zoom, Leckerli bringen mehr
      Geld, Diebe klauen wirklich, der Spielstand stellt Schmutz, Vorrat und Junge wieder her.
- [x] F-32 abgesichert: kein zweites Aquarium ohne Kauf, zu wenig Münzen wird abgelehnt, „Neues Spiel“
      lässt nur ein Aquarium übrig, kein leerer Tisch für ungekaufte Aquarien.
- [x] `prefers-reduced-motion` beruhigt auch die 3D-Szene, nicht nur die Oberfläche.
- [x] Unbenutzte Konstante `ROOM` in `balance.ts` (entfernt mit F-32).

## 3. Qualitätskontrolle in der Pipeline

- [x] shellcheck für `localPipeline.sh` und `scripts/*.sh` (`npm run lint:sh`).
- [x] hadolint für das `Dockerfile` (übersprungen ohne Docker).
- [x] actionlint auch lokal (übersprungen, wenn nicht installiert).
- [x] Barrierefreiheit: axe-core in Playwright für Startbild, Laden, Verkaufen und Menü.
- [x] Größenbudget für `dist/` mit eigenem Skript.
- [x] Toter Code und unbenutzte Abhängigkeiten (knip).
- [x] `npm audit --omit=dev --audit-level=high` als eigene Stufe (übersprungen ohne Netz).

## 4. Abschluss

- [x] Selbstprüfung aller Änderungen (Code-Review), Befunde beheben: sieben gefunden, alle behoben.
- [x] README knapp und übersichtlich: Pitch, Screenshots, Spielen, Schnellstart, Pipeline-Tabelle, Docker,
      Skripte, Lizenz; neue Screenshots (Haie, mehrere Aquarien, Deko).
- [x] `AGENTS.md` und `docs/tasks.md` beschreiben die neuen Prüfungen.
- [x] Endabnahme gegen `visions.md`, `./localPipeline.sh --noRun` grün, CI und Docker grün.
- [x] Schönes Release [v0.19.0](https://github.com/marcelpetrick/OdoakersAquariumSpiel/releases/tag/v0.19.0):
      Release-Notizen mit Highlights, Bildern und Hinweisen für Eltern; Release- und Docker-Workflow grün,
      ZIP geprüft, Image-Tags `0.19.0`, `0.19`, `latest` gepusht.
