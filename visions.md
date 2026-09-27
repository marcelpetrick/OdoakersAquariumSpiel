# Odoakers Aquarium-Spiel – Vision

Status: **umgesetzt bis F-29**, F-30 bis F-32 kamen am 2026-09-27 dazu. Neue Wünsche bekommen die
nächste freie ID; ihr Stand steht in [`docs/tasks.md`](docs/tasks.md).

## 1. Zielbild

Ein Aquarium-Spiel für Kinder, das ohne Installation im Browser läuft.

## 2. Leitlinien für ein Kinderspiel

Diese Punkte sind Vorschläge und gelten, solange die Feature-Specs nichts anderes sagen.

- **Bedienung:** große Klick- bzw. Touch-Ziele, wenige Knöpfe, alles mit Maus und Touch bedienbar.
  Tastatur nur als Zusatz über Hotkeys (F-18).
- **Wenig Text:** Symbole, Farben und Töne vor Text. Text kurz und einfach. Oberfläche auf
  Deutsch; alle Texte laufen über i18n, damit weitere Sprachen möglich bleiben.
- **Kein Frust:** kein Game Over und kein Zeitdruck. Vernachlässigte Tiere werden erst lange
  traurig, bevor sie sterben (F-24); ein Tod wird sanft dargestellt, und man kann jederzeit mit
  neuen Eiern weiterspielen.
- **Freundliche Inhalte:** keine Gewalt, keine gruseligen Effekte, keine grellen Blitze.
  Lautstärke begrenzt, Ton mit einem Klick stumm schaltbar.
- **Sicher und privat:** keine Werbung, kein Tracking, keine Konten, keine In-App-Käufe, keine
  externen Links im Spiel. Spielstände liegen nur lokal im Browser (`localStorage`).
- **Barrierearm:** gute Kontraste, farbenblind-freundliche Unterscheidungen, reduzierte Bewegung
  bei `prefers-reduced-motion`.
- **Offline-fähig:** läuft als statische Seite, auch aus dem Docker-Image heraus.

## 3. Feature-Spezifikationen

_Gefüllt mit den Eingaben der Spielerfinder. Jede Spec hat eine ID (F-01, F-02, …), damit Umsetzung,
Tests und die Abschlussprüfung darauf verweisen können._

| ID   | Feature                  | Beschreibung                                                                                                                                                                                                               | Akzeptanzkriterien                                                                                                                                                                                                                                                          |
| ---- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 | Aquarium                 | Das Spiel dreht sich um ein Aquarium.                                                                                                                                                                                      | Nach dem Start ist ein Aquarium mit Wasser zu sehen.                                                                                                                                                                                                                        |
| F-02 | Drei Start-Eier          | Zu Beginn liegen drei Eier im Aquarium, aus denen Tiere schlüpfen.                                                                                                                                                         | Beim Spielstart sind genau drei Eier da, und aus jedem schlüpft ein Tier.                                                                                                                                                                                                   |
| F-03 | Krebs-Ei                 | Rotes Ei; daraus schlüpft ein Krebs.                                                                                                                                                                                       | Rotes Ei → roter Krebs. Er klaut meistens Futter, ist aber manchmal lieb; seine Stimmung ist sichtbar.                                                                                                                                                                      |
| F-04 | Fisch-Ei                 | Dunkelblaues Ei mit einem grünen Punkt; daraus schlüpft ein Fisch.                                                                                                                                                         | Dunkelblaues Ei mit grünem Punkt → Fisch.                                                                                                                                                                                                                                   |
| F-05 | Schildkröten-Ei          | Grün-hellblaues Ei mit grünen Streifen; daraus schlüpft eine Schildkröte.                                                                                                                                                  | Hellblaues Ei mit grünen Streifen → Schildkröte.                                                                                                                                                                                                                            |
| F-06 | Junge als Spielfigur     | Ein Junge erledigt alle Aufgaben. Tippt man auf einen Aktionsknopf, läuft er selbst zum Aquarium bzw. zum Ort der Aufgabe und führt sie aus.                                                                               | Nach einem Tipp auf eine Aktion läuft der Junge sichtbar zum Ziel, macht die Aktion und bleibt dann dort stehen.                                                                                                                                                            |
| F-07 | Füttern                  | Der Knopf „Füttern“ mit Futter-Symbol schickt den Jungen ans Aquarium; er streut Futter hinein.                                                                                                                            | Futter sinkt ins Wasser, die Tiere schwimmen hin und fressen es.                                                                                                                                                                                                            |
| F-08 | Geld durchs Füttern      | Gefütterte Tiere geben Geld.                                                                                                                                                                                               | Nach dem Fressen gibt es Geld; der Kontostand ist sichtbar.                                                                                                                                                                                                                 |
| F-09 | Mehr Tiere durch Füttern | Wer die Tiere viel füttert, bekommt mehr Tiere.                                                                                                                                                                            | Ab einer bestimmten Futtermenge kommt ein neues Tier dazu.                                                                                                                                                                                                                  |
| F-10 | Wilde Krebse             | Rote Krebse kommen von selbst ins Aquarium und klauen das Futter.                                                                                                                                                          | Ohne Zutun des Spielers tauchen rote Krebse auf und fressen Futter weg, das für die anderen Tiere gedacht ist.                                                                                                                                                              |
| F-11 | Futtersorten             | Normales Futter sind kleine Kugeln. Die „Schnecksi“ (Snacks) sind lange Stäbchen und gelten als besondere Leckerli.                                                                                                        | Beide Sorten sehen verschieden aus und lassen sich getrennt füttern; Leckerli wirken stärker (z. B. mehr Geld/Freude).                                                                                                                                                      |
| F-12 | Freies Schwimmen         | Die Fische schwimmen von selbst im Aquarium umher.                                                                                                                                                                         | Die Fische bewegen sich ständig und ohne Zutun natürlich durchs Wasser.                                                                                                                                                                                                     |
| F-13 | Einkaufen                | Futter geht zur Neige und muss ab und zu mit dem verdienten Geld eingekauft werden.                                                                                                                                        | Der Futtervorrat wird angezeigt, und der Knopf „Laden“ (Einkaufen) tauscht Geld gegen Futter bzw. Leckerli.                                                                                                                                                                 |
| F-14 | Putzen                   | Das Aquarium wird mit der Zeit schmutzig; auch der Sand am Boden muss sauber gemacht werden.                                                                                                                               | Schmutz ist sichtbar und wächst mit der Zeit; über „Putzen“ (mit Putz-Symbol) wird das Aquarium samt Sand wieder sauber.                                                                                                                                                    |
| F-15 | Wasserwechsel            | Ab und zu braucht es frisches Wasser: Der Junge holt einen Wasserbehälter und füllt neues Wasser ein.                                                                                                                      | Das Wasser trübt mit der Zeit ein; „Wasser“ (Wasser wechseln) zeigt den Jungen mit Behälter, danach ist das Wasser klar.                                                                                                                                                    |
| F-16 | Sand                     | Am Boden des Aquariums liegt Sand.                                                                                                                                                                                         | Der Boden ist sichtbar mit Sand bedeckt.                                                                                                                                                                                                                                    |
| F-17 | Touch-Bedienung          | Das Spiel wird über Knöpfe am Bildschirm gesteuert, jeweils mit Symbol und Text (Füttern, Leckerli, Putzen, Wasser, Einkaufen). Es muss auch auf dem Handy laufen.                                                         | Alle Aktionen gehen per Touch und Maus. Das Layout passt auf Handy (hoch und quer), Tablet und Desktop, und die Knöpfe sind groß genug für Kinderfinger.                                                                                                                    |
| F-18 | Hotkeys                  | Zusätzlich ein paar Tastenkürzel; die Hauptbedienung bleibt der Bildschirm.                                                                                                                                                | Vorschlag: `F` Füttern, `L` Leckerli, `P` Putzen, `W` Wasser wechseln, `E` Einkaufen, `M` Ton an/aus. Die Kürzel stehen auf den Knöpfen.                                                                                                                                    |
| F-19 | Spielstand speichern     | Der Spielstand wird pro Browser gespeichert, etwa alle 5 Sekunden, und beim nächsten Öffnen wiederhergestellt. Es muss nicht exakt sein, soll aber wenig Speicher brauchen.                                                | Gespeichert werden Tiere (Art, Anzahl, ungefähre Position), Geld, Vorrat, Schmutz, Wasser und Junge. Nach dem Neuladen ist der Stand ungefähr wie vorher. Das Format ist kompakt und versioniert, und ein kaputter Spielstand führt zu einem Neustart statt zum Absturz.    |
| F-20 | Deko kaufen              | Im Laden gibt es Deko fürs Aquarium (z. B. Pflanzen, Steine, Muscheln, eine Burg). Man kann so viel Deko kaufen, wie man möchte, und sie sieht hübsch aus.                                                                 | Gekaufte Deko erscheint im Aquarium und bleibt gespeichert. Es gibt keine Obergrenze, und auch viel Deko ruckelt nicht.                                                                                                                                                     |
| F-21 | Eier kaufen              | Im Laden gibt es neue Eier (Krebs, Fisch, Schildkröte), aus denen im Aquarium Tiere schlüpfen.                                                                                                                             | Ein gekauftes Ei liegt im Aquarium und schlüpft nach kurzer Zeit.                                                                                                                                                                                                           |
| F-22 | Krebs-Farben             | Ein hellroter Krebs ist lieb, ein (kräftig) roter Krebs ist ein Futter-Dieb.                                                                                                                                               | Die beiden Krebsarten sind an der Farbe klar zu unterscheiden. Nur die roten Krebse klauen Futter.                                                                                                                                                                          |
| F-23 | Krebse vertreiben        | Mit rotem Spezialfutter lassen sich die frechen Krebse vertreiben.                                                                                                                                                         | Rotes Futter kann man kaufen und über einen eigenen Knopf füttern; danach verschwinden die Dieb-Krebse aus dem Aquarium.                                                                                                                                                    |
| F-24 | Traurig, dann tot        | Wer lange nicht füttert oder putzt, hat erst traurige Tiere und nach sehr langer Zeit tote.                                                                                                                                | Hunger und Schmutz führen zuerst zu deutlich sichtbarer Traurigkeit (Gesicht, langsames Schwimmen, blassere Farbe). Erst nach sehr langer Vernachlässigung stirbt ein Tier – kindgerecht dargestellt, nicht gruselig. Füttern und Putzen machen traurige Tiere wieder froh. |
| F-25 | Niedliche Tiere          | Alle Tiere sind schön, niedlich und groß dargestellt.                                                                                                                                                                      | Große, freundliche Tiere mit Gesichtern; Kinder erkennen die Tierarten sofort.                                                                                                                                                                                              |
| F-26 | Zoomen                   | Man kann ins Aquarium hinein- und herauszoomen.                                                                                                                                                                            | Zoom per Zwei-Finger-Geste, Mausrad sowie Plus/Minus-Knöpfe, jeweils mit Grenzen, damit man sich nicht verliert.                                                                                                                                                            |
| F-27 | Schönes Aquarium         | Das Aquarium selbst soll schön aussehen.                                                                                                                                                                                   | Wasser mit Licht und Blasen, Sand, Pflanzen, eine sanfte Bewegung im Wasser.                                                                                                                                                                                                |
| F-28 | Tiere verkaufen          | Im Laden gibt es neben „Kaufen“ auch „Verkaufen“. Dort stehen die eigenen Tiere; ältere Tiere, die viel gefressen haben, sind mehr wert.                                                                                   | Der Reiter „Verkaufen“ zeigt jedes eigene Tier mit Preis. Der Preis steigt mit Alter und Gefressenem. Nach dem Verkaufen ist das Tier weg und das Geld da.                                                                                                                  |
| F-29 | Taschengeld              | Alle 10 Sekunden gibt es eine Münze. Ein Fortschrittsbalken zeigt, wann die nächste kommt – so kann man immer wieder Futter kaufen.                                                                                        | Ein Balken neben den Münzen füllt sich in 10 Sekunden; ist er voll, gibt es eine Münze und er beginnt von vorn.                                                                                                                                                             |
| F-30 | Haie                     | Ab und zu kommt ein Hai ins Aquarium. Wenn man nichts tut, frisst er die Fische.                                                                                                                                           | Ein Hai taucht von selbst auf, es gibt eine deutliche Warnung, und erst nach einer Weile frisst er einen Fisch. Schildkröten und Krebse lässt er in Ruhe.                                                                                                                   |
| F-31 | Blaues Haifutter         | Mit blauem Haifutter (teuer, etwa 20 Münzen) wird der Hai vergiftet: Er wird erst dicker, dann kleiner und kleiner und schwimmt schließlich mit dem Bauch nach oben. Den toten Hai kann man verkaufen, etwa für 30 Münzen. | Blaues Futter gibt es im Laden und über einen eigenen Knopf. Nur der Hai frisst es; er wird sichtbar dick, schrumpft, treibt mit dem Bauch nach oben und steht dann im Reiter „Verkaufen“.                                                                                  |
| F-32 | Weiteres Aquarium        | Mit genug Geld kann man ein weiteres Aquarium kaufen. Es wird neben das erste gestellt, und dort fängt man neu an. Das muss zur Ökonomie passen.                                                                           | Im Laden gibt es ein Aquarium zu kaufen. Danach steht ein zweites Becken daneben, mit drei neuen Eiern; man kann zwischen den Becken wechseln. Münzen, Vorrat und der Junge gehören zu allen Becken.                                                                        |

### Geklärte Fragen

- Krebs aus dem roten Ei (F-03): Er ist ein Futter-Dieb, aber manchmal auch lieb. Er wechselt
  also zwischen zwei Stimmungen. Ist er lieb, macht er den Sand langsam sauber (Annahme im
  Fragenkatalog).
- Der Laden hat außer Futter auch Deko und neue Eier (F-20, F-21).
- Die Krebs-Farben sind hellrot für lieb und rot für den Futter-Dieb (F-22). Das ist aus der Beschreibung abgeleitet.
- Die frechen Krebse vertreibt man mit rotem Futter (F-23).
- Beim Deko-Kauf gibt es keine Obergrenze (F-20).
- Haie werden mit blauem Futter vergiftet, nicht mit Harpune oder Kescher (F-30, F-31).
- Bei Vernachlässigung werden die Tiere erst sichtbar traurig und sterben erst nach sehr langer
  Zeit (F-24).

### Offene Fragen

Alle offenen Fragen stehen, jeweils mit der Annahme, mit der gebaut wird, im
[Fragenkatalog](docs/FRAGENKATALOG.md).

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
