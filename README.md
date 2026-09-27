# 🐠 Odoakers Aquarium

[![CI](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/ci.yml)
[![Docker](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/docker.yml/badge.svg?branch=main)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/docker.yml)
[![Release](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/release.yml/badge.svg)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/release.yml)
[![GHCR](https://img.shields.io/badge/ghcr.io-odoakersaquariumspiel-2496ed.svg?logo=docker&logoColor=white)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/pkgs/container/odoakersaquariumspiel)
[![License: GPL v3 or later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue.svg)](LICENSE)
[![REUSE 3.3 compliant](https://img.shields.io/badge/REUSE-3.3%20compliant-green.svg)](https://reuse.software/)
[![Coverage ≥ 98 %](https://img.shields.io/badge/coverage-98%25-brightgreen.svg)](vite.config.ts)
[![Babylon.js 9.28.0](https://img.shields.io/badge/Babylon.js-9.28.0-bb464b.svg)](https://www.babylonjs.com/)
[![TypeScript 6.0.3](https://img.shields.io/badge/TypeScript-6.0.3-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8.3.1](https://img.shields.io/badge/Vite-8.3.1-646cff.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest 5.0.2](https://img.shields.io/badge/Vitest-5.0.2-6e9f18.svg?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright 1.63.0](https://img.shields.io/badge/Playwright-1.63.0-2ead33.svg?logo=playwright)](https://playwright.dev/)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-5fa04e.svg?logo=nodedotjs&logoColor=white)](https://nodejs.org/)

Ein niedliches 3D-Aquarium-Spiel für Kinder, das im Browser läuft – auf dem Computer, dem Tablet
und dem Handy. Drei Eier schlüpfen zu einem Krebs, einem Fisch und einer Schildkröte. Ein Junge
füttert sie, putzt das Aquarium, holt frisches Wasser und kauft im Laden ein. Gefütterte Tiere
geben Münzen, gut gefütterte Tiere legen Eier – und freche rote Krebse klauen das Futter, bis man
sie mit rotem Futter vertreibt.

**Autor: Marcel Petrick <mail@marcelpetrick.it>**

**Lizenz: GPLv3 oder später. Siehe [`LICENSE`](LICENSE).**

**Hinweis: Das Projekt ist mit KI erzeugt. Die Spielidee stammt von Odoaker.**

<p align="center">
  <img src="docs/screenshots/aquarium.png" alt="Das Aquarium mit Fisch, Schildkröte, Krebs, Pflanze und Stein; der Junge steht davor, unten die großen Knöpfe" width="100%">
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/shop.png" alt="Der Laden mit Futter, bemalten Eiern und Deko"></td>
    <td width="50%"><img src="docs/screenshots/sell.png" alt="Der Reiter Verkaufen mit den eigenen Tieren und ihren Preisen"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/screenshots/phone.png" alt="Das Spiel auf einem Handy im Hochformat" width="40%"></td>
  </tr>
</table>

## Inhalt

- [Spielen](#spielen)
- [Funktionen](#funktionen)
- [Bedienung](#bedienung)
- [Einrichtung](#einrichtung)
- [Tests](#tests)
- [Pipeline](#pipeline)
- [Docker](#docker)
- [Architektur](#architektur)
- [Skripte](#skripte)
- [Versionierung und Releases](#versionierung-und-releases)
- [Lizenz](#lizenz)

## Spielen

Am schnellsten mit Docker:

```bash
docker run --rm -p 8080:8080 ghcr.io/marcelpetrick/odoakersaquariumspiel:latest
```

Dann <http://localhost:8080> im Browser öffnen. Ohne Docker siehe [Einrichtung](#einrichtung).

Der Spielstand wird alle fünf Sekunden im Browser gespeichert (`localStorage`) und beim nächsten
Öffnen wiederhergestellt – pro Browser und Gerät. Zeit vergeht nur, während das Spiel offen ist.

## Funktionen

Die vollständige Liste der Anforderungen mit IDs steht in [`visions.md`](visions.md), ihr Stand in
[`docs/tasks.md`](docs/tasks.md), offene Fragen an die Spielerfinder im
[Fragenkatalog](docs/FRAGENKATALOG.md).

- **Drei Start-Eier:** Aus dem roten Ei schlüpft ein Krebs, aus dem dunkelblauen Ei mit dem grünen
  Punkt ein Fisch, aus dem hellblauen Ei mit grünen Streifen eine Schildkröte. Eier wackeln kurz
  vor dem Schlüpfen.
- **Der Junge:** Ein Tipp auf eine Aktion – er läuft selbst hin, hat das passende Ding in der Hand
  (Futterdose, Leckerli-Stange, rotes Futter, Schwamm, Eimer, Einkaufstüte) und erledigt die Aufgabe.
  Bis zu drei Aufgaben merkt er sich.
- **Füttern:** Futter sind kleine Kugeln (vier pro Portion), Leckerli lange Stäbchen. Das Futter
  sinkt, hungrige Tiere schwimmen hin und fressen es. Liegengebliebenes Futter verdirbt auf dem Sand.
- **Münzen:** Jede Kugel bringt 1 Münze, jedes Leckerli 8.
- **Nachwuchs:** Wer viel füttert, bekommt mehr Tiere – ein glückliches Tier legt ein Ei seiner Art.
  Höchstens zwölf Tiere passen ins Aquarium.
- **Freche Krebse:** Rote Krebse mit frechen Augenbrauen kommen von selbst und klauen das Futter.
  Rotes Futter vertreibt sie. Der eigene Krebs ist mal hellrot und lieb (dann putzt er den Sand),
  mal rot und ein Futter-Dieb.
- **Putzen und Wasser:** Algen wachsen an der Scheibe, der Sand wird schmutzig, das Wasser trüb.
  Putzen macht Scheibe und Sand sauber; für frisches Wasser holt der Junge einen Eimer am Wasserhahn.
- **Laden:** Futter-Packungen, Leckerli, rotes Futter, Eier aller drei Arten und Deko (Pflanze, Stein,
  Muschel, Schatztruhe, Burg). Was zu teuer ist, ist ausgegraut.
- **Verkaufen:** Im Laden gibt es den Reiter „Verkaufen“ mit allen eigenen Tieren. Ältere Tiere, die
  viel gefressen haben, bringen mehr (Grundpreis plus 1 Münze pro Minute und eine halbe pro
  Futterpunkt, höchstens 60). Verkauft wird erst beim zweiten Tippen.
- **Taschengeld:** Alle 10 Sekunden gibt es eine Münze; der gelbe Balken neben den Münzen zeigt, wann
  die nächste kommt. So kann man immer wieder Futter kaufen.
- **Traurig, dann tot:** Hunger oder Schmutz machen Tiere sichtbar traurig (blass, langsam,
  Mundwinkel nach unten). Sehr traurige Tiere weinen und das Spiel warnt. Erst nach sehr langer
  Vernachlässigung (rund eine halbe Stunde Spielzeit) stirbt ein Tier – es wird grau und verschwindet
  sanft. Pflege macht traurige Tiere wieder froh.
- **Zoomen:** Mit zwei Fingern, dem Mausrad oder den Knöpfen ➖ ➕, jeweils mit Grenzen. Ziehen dreht
  die Ansicht ein wenig.
- **Kindgerecht:** große Knöpfe mit Bild und Wort, kurze Texte, leise synthetische Geräusche (stumm
  schaltbar), keine Werbung, kein Tracking, keine Konten, keine externen Verbindungen.
  `prefers-reduced-motion` wird beachtet.
- **Sprachen:** Deutsch; Englisch mit `?lang=en`.

## Bedienung

Das Spiel ist für Touch gemacht; auf dem Computer geht alles mit der Maus. Tasten sind eine
Abkürzung und stehen klein auf den Knöpfen:

| Taste     | Aktion                         |
| --------- | ------------------------------ |
| `F`       | Füttern                        |
| `L`       | Leckerli                       |
| `R`       | Rotes Futter (vertreibt Diebe) |
| `P`       | Putzen                         |
| `W`       | Frisches Wasser                |
| `E`       | Laden (Einkaufen)              |
| `M`       | Ton an/aus                     |
| `+` / `-` | Zoom                           |
| `Esc`     | Laden oder Menü schließen      |

Über ☰ öffnet sich das Menü mit „Neues Spiel“ (mit Sicherheitsabfrage).

## Einrichtung

Voraussetzungen: Node.js 24 und npm. Für die E2E-Tests Google Chrome, für den REUSE-Check
[uv](https://docs.astral.sh/uv/), für die Docker-Stufe Docker.

```bash
git clone https://github.com/marcelpetrick/OdoakersAquariumSpiel.git
cd OdoakersAquariumSpiel
npm ci
npm run dev          # Entwicklungsserver auf http://localhost:5173
npm run build        # statische Seite nach dist/
npm run preview      # dist/ auf http://localhost:4173 ausliefern
```

`dist/` ist eine rein statische Seite und lässt sich von jedem Webserver ausliefern (`base: './'`).

## Tests

| Ebene       | Werkzeug                  | Was                                                                                                           |
| ----------- | ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest                    | Jede Regel im Kern (`src/core`) und die DOM-freie Oberflächenlogik (`src/logic`)                              |
| Integration | Vitest                    | Ganze Spielabläufe über `Game`: Junge → Futter → Fressen → Münzen → Nachwuchs, Speichern und Laden            |
| End-to-End  | Playwright, Google Chrome | Jedes Feature im echten Browser, auch Handy im Hochformat, Hotkeys, Zoom, Autosave und Neuladen               |
| Container   | Playwright + Docker       | Mit `@smoke` markierte E2E-Tests laufen gegen das fertige Docker-Image, hinter dessen Content-Security-Policy |

```bash
npm test             # Unit- und Integrationstests
npm run coverage     # dasselbe mit Coverage; unter 95 % schlägt es fehl (Bericht in coverage/)
npm run e2e          # baut, startet eine Vorschau und testet im Browser
npm run lint         # ESLint (typgeprüft), Prettier, Stylelint, markdownlint, SPDX
npm run typecheck    # tsc --noEmit
npm run verify       # alles außer Docker
```

Headless Chrome zeichnet mit SwiftShader nur wenige Bilder pro Sekunde. Die E2E-Tests steuern die
Spielzeit deshalb über den Test-Hook `window.__aquarium` (`advance`, `command`, `buy`, `state`).

## Pipeline

[`localPipeline.sh`](localPipeline.sh) führt die ganze Prüfung lokal aus und fasst sie Stufe für
Stufe zusammen:

1. Voraussetzungen (Node.js 24+)
2. `npm ci`
3. Lint: ESLint, Prettier, Stylelint, markdownlint, SPDX-Header
4. REUSE-Konformität (`uvx reuse lint`, übersprungen ohne uv)
5. Typecheck
6. Unit- und Integrationstests mit Coverage-Schwelle 95 %
7. Produktions-Build
8. E2E-Tests in Google Chrome
9. Docker-Build, Smoke-Test und `@smoke`-E2E gegen den Container
10. Startet am Ende das Spiel (unterdrückt mit `--noRun`)

```bash
./localPipeline.sh            # alles, danach öffnet sich das Spiel
./localPipeline.sh --noRun    # wie CI
./localPipeline.sh --noDocker # ohne Docker-Stufe
./localPipeline.sh --noE2E    # schnelle Runde ohne Browser
./localPipeline.sh --help
```

Die Logs jeder Stufe liegen in `.localPipeline/`. GitHub Actions spiegelt die Pipeline:

- [`ci.yml`](.github/workflows/ci.yml) führt `./localPipeline.sh --noRun` unverändert aus, dazu actionlint.
- [`docker.yml`](.github/workflows/docker.yml) baut das Image, testet es und veröffentlicht es auf GHCR.
- [`release.yml`](.github/workflows/release.yml) erstellt für ein Tag `vX.Y.Z` nach grüner Pipeline ein
  GitHub-Release mit der gebauten Seite als ZIP.

## Docker

Das Image baut die Seite mit Node.js 24 und liefert sie mit einem nginx ohne Root-Rechte auf Port
8080 aus. Es enthält gzip, lange Cache-Zeiten für die Assets mit Hash im Namen, Sicherheits-Header,
eine strenge Content-Security-Policy und einen Health-Check unter `/healthz`.

```bash
docker build -t odoakers-aquarium .
docker run --rm -p 8080:8080 odoakers-aquarium
scripts/docker-smoke.sh odoakers-aquarium --e2e   # prüft ein Image wie die Pipeline
```

Veröffentlichte Images auf `ghcr.io/marcelpetrick/odoakersaquariumspiel`:

| Tag            | Wann                       |
| -------------- | -------------------------- |
| `latest`       | jeder Push auf `main`      |
| `sha-<commit>` | jeder Push                 |
| `X.Y.Z`, `X.Y` | jedes Release-Tag `vX.Y.Z` |

## Architektur

```text
src/
  core/     Spielregeln – reines TypeScript ohne Babylon und ohne DOM, voll per Unit-Test abgedeckt
            state.ts (Daten), game.ts (Schleife), eggs, swim, food, boy, care, mood, breeding,
            crabs, shop, save; balance.ts enthält alle Zahlen
  logic/    DOM-freie Oberflächenlogik: Texte (i18n), Hotkeys, HUD-Modell und Hinweise, Zoom
  render/   Babylon.js-Szene: Raum, Aquarium, Tiere, Junge, Eier, Futter, Deko; liest nur den Zustand
  ui/       HTML-Oberfläche: Statusleiste, Knöpfe, Laden, Menü, Hinweise; CSS
  audio.ts  Web-Audio-Synthesizer, alle Geräusche werden erzeugt
  app.ts    Bildschleife, Befehle, Ereignisse → Töne und Hinweise, Autosave, Test-Hook
```

Der Kern sendet `GameEvent`s (geschlüpft, gefressen, geklaut, gekauft, gestorben …). Oberfläche und
Ton reagieren darauf; die 3D-Szene zeichnet jeden Frame den aktuellen Zustand. Der Kern enthält
keine Sätze – alles, was ein Kind liest, kommt aus `src/logic/i18n.ts`. Alle Zufallszahlen kommen
aus einem Seed im Spielstand; Tests sind dadurch deterministisch.

Der Spielstand ist ein kompaktes, versioniertes JSON von wenigen hundert Bytes. Beim Laden werden
Werte in gültige Bereiche geklemmt; alles Kaputte führt zu einem neuen Spiel statt zu einem Absturz.

## Skripte

| Skript                                                               | Zweck                                                                          |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [`localPipeline.sh`](localPipeline.sh)                               | Die komplette Prüfung lokal, Grundlage der CI                                  |
| [`scripts/bump-version.sh`](scripts/bump-version.sh)                 | Version erhöhen (patch/minor/major) und CHANGELOG-Abschnitt anlegen            |
| [`scripts/commit.sh`](scripts/commit.sh)                             | Formatieren, prüfen (`--full`: ganze Pipeline), committen und pushen           |
| [`scripts/docker-smoke.sh`](scripts/docker-smoke.sh)                 | Ein Image starten und prüfen, mit `--e2e` auch die `@smoke`-Tests dagegen      |
| [`scripts/capture-screenshots.mjs`](scripts/capture-screenshots.mjs) | README-Screenshots aus einem laufenden Build aufnehmen (`npm run screenshots`) |
| [`scripts/spdx.mjs`](scripts/spdx.mjs)                               | SPDX-Header prüfen (`npm run lint:spdx`) und ergänzen (`npm run spdx:fix`)     |

Jedes Skript beschreibt Aufruf und Verhalten im Kopfkommentar; die Shell-Skripte zeigen es auch mit
`--help` bzw. ohne Argumente.

## Versionierung und Releases

[Semantic Versioning](https://semver.org/): Jeder Commit erhöht die Version in `package.json` und
bekommt einen Abschnitt in [`CHANGELOG.md`](CHANGELOG.md) – Patch für Korrekturen, Doku und Werkzeuge,
Minor für Features. Commits folgen [Conventional Commits](https://www.conventionalcommits.org/).
Ein Release entsteht durch ein Tag `vX.Y.Z`, das zur Version in `package.json` passen muss.

## Lizenz

Copyright © 2026 Marcel Petrick. Freie Software unter der
[GNU General Public License v3.0 oder später](LICENSE). Jede Datei trägt SPDX-Header oder ist in
[`REUSE.toml`](REUSE.toml) erfasst; das Repository ist [REUSE](https://reuse.software/)-konform.
