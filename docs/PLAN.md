# Plan

Stand: 2026-09-27. F-01 bis F-29 sind umgesetzt (siehe [`docs/tasks.md`](tasks.md)). Neu dazu kommen
die Wünsche der Spielerfinder vom 2026-09-27 (F-30 bis F-32 in [`visions.md`](../visions.md)) und die
Befunde der Endprüfung. Am Ende steht ein schönes Release.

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

- [ ] `visions.md`: Status „in Arbeit“ und „Was er tut, wenn er lieb ist, ist noch offen“ sind veraltet.
- [ ] Fragenkatalog und `balance.ts` passen nicht zusammen: neues Tier nach 10 Portionen (Code: 3),
      traurig nach etwa 5 Minuten (Code: schmutzige Scheibe nach gut 2 Minuten). Ebenso fehlen Annahmen zu
      Verkaufspreisen und Taschengeld.
- [ ] F-03 „klaut meistens“: Der eigene Krebs ist gleich lange lieb wie frech.
- [ ] E2E-Lücken: Hotkeys L, W, R und Buchstaben auf den Knöpfen, Mausrad-Zoom, Leckerli bringen mehr
      Geld, Diebe klauen wirklich, der Spielstand stellt Schmutz, Vorrat und Junge wieder her.
- [ ] `prefers-reduced-motion` beruhigt auch die 3D-Szene, nicht nur die Oberfläche.
- [x] Unbenutzte Konstante `ROOM` in `balance.ts` (entfernt mit F-32).

## 3. Abschluss

- [ ] Selbstprüfung aller Änderungen (Code-Review), Befunde beheben.
- [ ] README: neue Features, neue Screenshots (Haie, zwei Aquarien, Deko).
- [ ] Endabnahme gegen `visions.md`, komplette Pipeline grün, CI und Docker grün.
- [ ] Schönes Release: Minor-Version mit ausführlichen Release-Notizen (Highlights, Bilder, Spielhinweise
      für Eltern), Tag, Release-Workflow grün, ZIP und Image geprüft.
