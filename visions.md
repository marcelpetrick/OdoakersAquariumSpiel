# Odoakers Aquarium-Spiel – Vision

Status: **in Arbeit** – die Feature-Spezifikationen werden noch gesammelt. Erst wenn diese Datei
als vollständig markiert ist, beginnt die Umsetzung.

## 1. Zielbild

Ein Aquarium-Spiel für Kinder, das ohne Installation im Browser läuft.

## 2. Leitlinien für ein Kinderspiel

Diese Punkte sind Vorschläge und gelten, solange die Feature-Specs nichts anderes sagen.

- **Bedienung:** große Klick- bzw. Touch-Ziele, wenige Knöpfe, alles mit Maus und Touch bedienbar.
  Tastatur nur als Zusatz über Hotkeys (F-18).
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
| F-03 | Krebs-Ei                 | Rotes Ei; daraus schlüpft ein Krebs.                                                                                                                                      | Rotes Ei → roter Krebs. Er klaut meistens Futter, ist aber manchmal lieb; seine Stimmung ist sichtbar.   |
| F-04 | Fisch-Ei                 | Dunkelblaues Ei mit einem grünen Punkt; daraus schlüpft ein Fisch.                                                                                                        | Dunkelblaues Ei mit grünem Punkt → Fisch.                                                                  |
| F-05 | Schildkröten-Ei          | Grün-hellblaues Ei mit grünen Streifen; daraus schlüpft eine Schildkröte.                                                                                                 | Hellblaues Ei mit grünen Streifen → Schildkröte.                                                           |
| F-06 | Junge als Spielfigur     | Ein Junge erledigt alle Aufgaben. Tippt man auf einen Aktionsknopf, läuft er selbst zum Aquarium bzw. zum Ort der Aufgabe und führt sie aus.                             | Nach einem Tipp auf eine Aktion läuft der Junge sichtbar zum Ziel, macht die Aktion und bleibt dann dort stehen. |
| F-07 | Füttern                  | Der Knopf „Füttern“ mit Futter-Symbol schickt den Jungen ans Aquarium; er streut Futter hinein.                                                                          | Futter sinkt ins Wasser, die Tiere schwimmen hin und fressen es.                                           |
| F-08 | Geld durchs Füttern      | Gefütterte Tiere geben Geld.                                                                                                                                              | Nach dem Fressen gibt es Geld; der Kontostand ist sichtbar.                                                |
| F-09 | Mehr Tiere durch Füttern | Wer die Tiere viel füttert, bekommt mehr Tiere.                                                                                                                           | Ab einer bestimmten Futtermenge kommt ein neues Tier dazu.                                                 |
| F-10 | Wilde Krebse             | Rote Krebse kommen von selbst ins Aquarium und klauen das Futter.                                                                                                         | Ohne Zutun des Spielers tauchen rote Krebse auf und fressen Futter weg, das für die anderen Tiere gedacht ist. |
| F-11 | Futtersorten             | Normales Futter sind kleine Kugeln. Die „Schnecksi“ (Snacks) sind lange Stäbchen und gelten als besondere Leckerli.                                                     | Beide Sorten sehen verschieden aus und lassen sich getrennt füttern; Leckerli wirken stärker (z. B. mehr Geld/Freude). |
| F-12 | Freies Schwimmen         | Die Fische schwimmen von selbst im Aquarium umher.                                                                                                                        | Die Fische bewegen sich ständig und ohne Zutun natürlich durchs Wasser.                                   |
| F-13 | Einkaufen                | Futter geht zur Neige und muss ab und zu mit dem verdienten Geld eingekauft werden.                                                                                       | Der Futtervorrat wird angezeigt, und der Knopf „Einkaufen“ tauscht Geld gegen Futter bzw. Leckerli.        |
| F-14 | Putzen                   | Das Aquarium wird mit der Zeit schmutzig; auch der Sand am Boden muss sauber gemacht werden.                                                                              | Schmutz ist sichtbar und wächst mit der Zeit; über „Putzen“ (mit Putz-Symbol) wird das Aquarium samt Sand wieder sauber. |
| F-15 | Wasserwechsel            | Ab und zu braucht es frisches Wasser: Der Junge holt einen Wasserbehälter und füllt neues Wasser ein.                                                                    | Das Wasser trübt mit der Zeit ein; „Wasser wechseln“ zeigt den Jungen mit Behälter, danach ist das Wasser klar. |
| F-16 | Sand                     | Am Boden des Aquariums liegt Sand.                                                                                                                                        | Der Boden ist sichtbar mit Sand bedeckt.                                                                   |
| F-17 | Touch-Bedienung          | Das Spiel wird über Knöpfe am Bildschirm gesteuert, jeweils mit Symbol und Text (Füttern, Leckerli, Putzen, Wasser, Einkaufen). Es muss auch auf dem Handy laufen.       | Alle Aktionen gehen per Touch und Maus. Das Layout passt auf Handy (hoch und quer), Tablet und Desktop, und die Knöpfe sind groß genug für Kinderfinger. |
| F-18 | Hotkeys                  | Zusätzlich ein paar Tastenkürzel; die Hauptbedienung bleibt der Bildschirm.                                                                                               | Vorschlag: `F` Füttern, `L` Leckerli, `P` Putzen, `W` Wasser wechseln, `E` Einkaufen, `M` Ton an/aus. Die Kürzel stehen auf den Knöpfen. |
| F-19 | Spielstand speichern     | Der Spielstand wird pro Browser gespeichert, etwa alle 5 Sekunden, und beim nächsten Öffnen wiederhergestellt. Es muss nicht exakt sein, soll aber wenig Speicher brauchen. | Gespeichert werden Tiere (Art, Anzahl, ungefähre Position), Geld, Vorrat, Schmutz, Wasser und Junge. Nach dem Neuladen ist der Stand ungefähr wie vorher. Das Format ist kompakt und versioniert, und ein kaputter Spielstand führt zu einem Neustart statt zum Absturz. |

### Geklärte Fragen

- Krebs aus dem roten Ei (F-03): Er ist ein Futter-Dieb, aber manchmal auch lieb. Er wechselt
  also zwischen zwei Stimmungen. Was er tut, wenn er lieb ist, ist noch offen.

### Offene Fragen

- Gibt es außer Futter noch mehr zu kaufen (neue Eier, Deko)?
- Kann man die klauenden Krebse vertreiben? Wenn ja, wie?
- Ist das Wasser dunkelblau, oder beschreibt „alles dunkelblau“ nur das Fisch-Ei?
- Was passiert, wenn man lange nicht putzt oder füttert? Vorschlag für ein Kinderspiel: Die Tiere werden nur traurig, aber niemand stirbt.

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
