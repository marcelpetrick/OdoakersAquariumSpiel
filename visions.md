# Odoakers Aquarium-Spiel – Vision

Status: **in Arbeit** – die Feature-Spezifikationen werden noch gesammelt. Erst wenn diese Datei
als vollständig markiert ist, beginnt die Umsetzung.

## 1. Zielbild

Ein Aquarium-Spiel für Kinder, das ohne Installation im Browser läuft.

## 2. Leitlinien für ein Kinderspiel

Diese Punkte sind Vorschläge und gelten, solange die Feature-Specs nichts anderes sagen.

- **Bedienung:** große Klick- bzw. Touch-Ziele, wenige Knöpfe, alles mit Maus und Touch bedienbar.
  Tastatur ist optional.
- **Wenig Text:** Symbole, Farben und Töne vor Text. Text kurz und einfach. Oberfläche auf
  Deutsch; alle Texte laufen über i18n, damit weitere Sprachen möglich bleiben.
- **Kein Frust:** kein Game Over, keine Strafen und kein Zeitdruck, wenn er nicht ausdrücklich
  gewünscht ist. Fehler werden sanft aufgefangen.
- **Freundliche Inhalte:** keine Gewalt, keine gruseligen Effekte, keine grellen Blitze.
  Lautstärke begrenzt, Ton mit einem Klick stumm schaltbar.
- **Sicher und privat:** keine Werbung, kein Tracking, keine Konten, keine In-App-Käufe, keine
  externen Links im Spiel. Spielstände liegen nur lokal im Browser (`localStorage`).
- **Barrierearm:** gute Kontraste, farbenblind-freundliche Unterscheidungen, reduzierte Bewegung
  bei `prefers-reduced-motion`.
- **Offline-fähig:** läuft als statische Seite, auch aus dem Docker-Image heraus.

## 3. Feature-Spezifikationen

_Wird mit den Eingaben des Auftraggebers gefüllt. Jede Spec bekommt eine ID (F-01, F-02, …),
damit Umsetzung, Tests und die Abschlussprüfung darauf verweisen können._

| ID   | Feature                  | Beschreibung                                                                                                                                                              | Akzeptanzkriterien                                                                                         |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| F-01 | Aquarium                 | Das Spiel dreht sich um ein Aquarium.                                                                                                                                     | Nach dem Start ist ein Aquarium mit Wasser zu sehen.                                                       |
| F-02 | Drei Start-Eier          | Zu Beginn liegen drei Eier im Aquarium, aus denen Tiere schlüpfen.                                                                                                        | Beim Spielstart sind genau drei Eier da, und aus jedem schlüpft ein Tier.                                  |
| F-03 | Krebs-Ei                 | Rotes Ei; daraus schlüpft ein Krebs.                                                                                                                                      | Rotes Ei → roter Krebs.                                                                                    |
| F-04 | Fisch-Ei                 | Dunkelblaues Ei mit einem grünen Punkt; daraus schlüpft ein Fisch.                                                                                                        | Dunkelblaues Ei mit grünem Punkt → Fisch.                                                                  |
| F-05 | Schildkröten-Ei          | Grün-hellblaues Ei mit grünen Streifen; daraus schlüpft eine Schildkröte.                                                                                                 | Hellblaues Ei mit grünen Streifen → Schildkröte.                                                           |
| F-06 | Junge als Spielfigur     | Der Spieler steuert einen Jungen, der zum Aquarium gehen kann.                                                                                                            | Der Junge lässt sich bewegen und bis zum Aquarium laufen.                                                  |
| F-07 | Füttern                  | Am Aquarium kann der Junge die Tiere füttern.                                                                                                                             | Steht der Junge am Aquarium, kann er Futter hineingeben, und die Tiere fressen es.                         |
| F-08 | Geld durchs Füttern      | Gefütterte Tiere geben Geld.                                                                                                                                              | Nach dem Fressen gibt es Geld; der Kontostand ist sichtbar.                                                |
| F-09 | Mehr Tiere durch Füttern | Wer die Tiere viel füttert, bekommt mehr Tiere.                                                                                                                           | Ab einer bestimmten Futtermenge kommt ein neues Tier dazu.                                                 |
| F-10 | Wilde Krebse             | Rote Krebse kommen von selbst ins Aquarium und klauen das Futter.                                                                                                         | Ohne Zutun des Spielers tauchen rote Krebse auf und fressen Futter weg, das für die anderen Tiere gedacht ist. |

### Offene Fragen

- Ist der Krebs aus dem roten Ei ein eigenes, braves Haustier, oder gehört er zu den
  Futter-Dieben aus F-10?
- Wofür wird das Geld ausgegeben (Futter, neue Eier, Deko fürs Aquarium)?
- Kann man die klauenden Krebse vertreiben? Wenn ja, wie?
- Ist das Wasser dunkelblau, oder beschreibt „alles dunkelblau“ nur das Fisch-Ei?

## 4. Technik (abgeleitet aus AlliumAssault)

Das Spiel nutzt denselben Stack wie `~/repos/AlliumAssault`:

- **Sprache:** TypeScript (strict), ES-Module, Node.js 24
- **Rendering:** Babylon.js 9 (`@babylonjs/core`); Imports immer aus dem Modul des Symbols, nie aus
  dem Paket-Root
- **Build/Dev:** Vite 8 mit `base: './'` für eine statische Auslieferung
- **Tests:** Vitest 5 mit v8-Coverage (Schwelle ≥ 95 %, Ziel wie in AlliumAssault 98 % im
  Regelkern) und Playwright (Google Chrome) für E2E über einen `window.__…`-Test-Hook
- **Qualität:** ESLint (typescript-eslint, type-checked), Prettier, Stylelint, markdownlint
- **Abhängigkeiten:** exakt gepinnt, transitive Fixes über `overrides`
- **Architektur:** `src/core/` enthält die reinen Spielregeln ohne Babylon und ohne DOM (per Unit-Test
  abgedeckt). `src/render/` liest den Zustand, `src/ui/` ist die HTML/CSS-Oberfläche,
  `src/audio.ts` erzeugt die Töne synthetisch. Der Core sendet Events, die Render-, UI- und
  Audio-Schicht konsumieren.

## 5. Pipeline, Lizenz, Repo-Konventionen

Übernommen aus AlliumAssault, Cullendula und myLastFmPlayer:

- **`localPipeline.sh`** im Stil von Cullendula und myLastFmPlayer: Kopfkommentar mit Zweck,
  Stufen, Aufruf und Exit-Codes; `--noRun` für CI; Zusammenfassung Stufe für Stufe am Ende.
  Stufen: `npm ci` → Lint (ESLint, Prettier, Stylelint, markdownlint, SPDX) → Typecheck →
  Coverage mit Schwelle → Build → E2E → Docker-Build und Smoke-Test.
- **GitHub Actions:** Der CI-Workflow ruft `./localPipeline.sh --noRun` auf und spiegelt so
  1:1 die lokale Pipeline. Dazu kommen ein REUSE-Check, actionlint und ein Docker-Workflow, der
  das Image baut und auf `ghcr.io` veröffentlicht.
- **Docker:** mehrstufiger Build (Node baut, ein schlanker Webserver liefert `dist/` aus) mit
  Healthcheck.
- **Lizenz:** GPL-3.0-or-later mit `LICENSE`, `LICENSES/` und `REUSE.toml`. SPDX-Header in jeder
  Datei; ein Skript prüft sie und ergänzt fehlende.
- **Git:** Es wird auf `main` gearbeitet, mit atomaren Commits und Conventional-Commit-Nachrichten.
  Jeder Commit erhöht die Version (Patch, für große Features Minor) und ergänzt
  `CHANGELOG.md`. Jeder Commit ist grün.
- **Doku:** `README.md` mit Badges wie in AlliumAssault/myLastFmPlayer (CI, Docker, Release,
  Lizenz, REUSE, Stack-Versionen, Coverage), Setup, Tests, Pipeline, Docker, Nutzung und echten
  Screenshots. `AGENTS.md` enthält die Arbeitsregeln, `docs/tasks.md` die Anforderungen mit
  Status.
- **Skripte:** Kleine, dokumentierte Helfer unter `scripts/` (SPDX, Versions-Bump, Screenshots
  u. a.).
