# 🐠 Odoakers Aquarium

<p align="center">
  <a href="https://marcelpetrick.github.io/OdoakersAquariumSpiel/"><strong>▶ Jetzt kostenlos im Browser spielen</strong></a>
</p>

[![CI](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/ci.yml)
[![Docker](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/docker.yml/badge.svg?branch=main)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/docker.yml)
[![Pages](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/pages.yml)
[![Release](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/release.yml/badge.svg)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/release.yml)
[![GHCR](https://img.shields.io/badge/ghcr.io-odoakersaquariumspiel-2496ed.svg?logo=docker&logoColor=white)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/pkgs/container/odoakersaquariumspiel)
[![License: GPL v3 or later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue.svg)](LICENSE)
[![REUSE 3.3 compliant](https://img.shields.io/badge/REUSE-3.3%20compliant-green.svg)](https://reuse.software/)
[![Line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fmarcelpetrick.github.io%2FOdoakersAquariumSpiel%2Fbadges%2Fline-coverage.json)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/pages.yml)
[![Branch coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fmarcelpetrick.github.io%2FOdoakersAquariumSpiel%2Fbadges%2Fbranch-coverage.json)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/pages.yml)
[![Mutation score](https://img.shields.io/endpoint?url=https%3A%2F%2Fmarcelpetrick.github.io%2FOdoakersAquariumSpiel%2Fbadges%2Fmutation-score.json)](https://github.com/marcelpetrick/OdoakersAquariumSpiel/actions/workflows/mutation.yml)
[![Babylon.js 9.40.0](https://img.shields.io/badge/Babylon.js-9.40.0-bb464b.svg)](https://www.babylonjs.com/)
[![TypeScript 6.0.3](https://img.shields.io/badge/TypeScript-6.0.3-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8.4.6](https://img.shields.io/badge/Vite-8.4.6-646cff.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest 5.1.2](https://img.shields.io/badge/Vitest-5.1.2-6e9f18.svg?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright 1.66.1](https://img.shields.io/badge/Playwright-1.66.1-2ead33.svg?logo=playwright)](https://playwright.dev/)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-5fa04e.svg?logo=nodedotjs&logoColor=white)](https://nodejs.org/)

Ein niedliches 3D-Aquarium-Spiel für Kinder – im Browser, auf Computer, Tablet und Handy.

**Autor:** Marcel Petrick <mail@marcelpetrick.it> · **Lizenz:** GPLv3 oder später ·
**Hinweis:** mit KI erzeugt, die Spielidee stammt von Odoaker.

<p align="center">
  <img src="docs/screenshots/aquarium.png" alt="Das Aquarium mit Burg, Schatztruhe, Muschel und Pflanzen; Fisch, Schildkröte und Krebse schwimmen, der Junge steht davor" width="100%">
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/shark.png" alt="Ein Hai schwimmt ins Aquarium; die Warnung sagt, dass blaues Haifutter hilft"></td>
    <td width="50%"><img src="docs/screenshots/tanks.png" alt="Das zweite Aquarium; ein Pfeil führt zurück zu Aquarium 1, das Hilfe braucht"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/shop.png" alt="Der Laden mit Futter, Haifutter, bemalten Eiern, Deko und einem neuen Aquarium"></td>
    <td width="50%"><img src="docs/screenshots/sell.png" alt="Der Reiter Verkaufen mit dem frechen roten Krebs, dem Fisch und der Schildkröte"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/screenshots/phone.png" alt="Das Spiel auf einem Handy im Hochformat" width="40%"></td>
  </tr>
</table>

## Spielen

Direkt und ohne Installation: **[Odoakers Aquarium auf GitHub Pages spielen](https://marcelpetrick.github.io/OdoakersAquariumSpiel/)**

Alternativ als lokaler Container (das Laden braucht zurzeit eine [Anmeldung](#docker)):

```bash
docker run --rm -p 8080:8080 ghcr.io/marcelpetrick/odoakersaquariumspiel:latest   # dann http://localhost:8080
```

Was ein Kind tut – alles per Tipp, der Junge läuft selbst hin:

- **Eier ausbrüten:** Rotes Ei → Krebs, dunkelblaues mit grünem Punkt → Fisch, hellblaues mit Streifen →
  Schildkröte.
- **Füttern** 🟤 und **Leckerli** 🥖 geben Münzen. Viel Futter bringt neue Eier.
- **Putzen** 🧽 und **Wasser** 🪣 halten das Aquarium sauber. Schmutz macht die Tiere traurig.
- **Freche Krebse** klauen Futter. **Rotes Futter** 🔴 vertreibt sie. Der eigene Krebs ist meistens frech.
- **Haie** fressen Fische. **Blaues Haifutter** 🔵 (20 Münzen) vergiftet sie: erst dick, dann klein, dann
  Bauch nach oben. Ein toter Hai bringt 30 Münzen.
- **Laden** 🛒: Futter, Eier, Deko ohne Grenze (Pflanze, Stein, Muschel, Truhe, Burg) und ein weiteres
  Aquarium (150, dann 300 Münzen). Tiere und tote Haie verkaufen.
- **Mehrere Aquarien:** Pfeile ◀ ▶ wechseln. Jedes Becken lebt weiter; ein blinkender Pfeil ruft um Hilfe.
- **Taschengeld:** alle 10 Sekunden eine Münze.
- **Kein Frust:** kein Game Over. Tiere werden lange vorher traurig, bevor sie sanft verschwinden.

Tasten als Abkürzung (stehen auf den Knöpfen): `F` Füttern · `L` Leckerli · `R` Rotes Futter ·
`H` Haifutter · `P` Putzen · `W` Wasser · `E` Laden · `M` Ton · `+`/`-` Zoom · `←`/`→` Aquarium ·
`Esc` schließen. Englisch mit `?lang=en`.

Kindgerecht: große Knöpfe, wenig Text, leise Töne, keine Werbung, kein Tracking, keine externen
Verbindungen, Spielstand nur im Browser. `prefers-reduced-motion` beruhigt auch die 3D-Szene.

Anforderungen: [`docs/visions.md`](docs/visions.md) · Stand: [`docs/tasks.md`](docs/tasks.md) · Plan:
[`docs/PLAN.md`](docs/PLAN.md) · Fragen an die Spielerfinder: [`docs/FRAGENKATALOG.md`](docs/FRAGENKATALOG.md) ·
Zurückgestellte Updates: [`docs/maintenance-deferrals.md`](docs/maintenance-deferrals.md).

## Schnellstart

Node.js 24, npm; für E2E Google Chrome.

```bash
npm ci
npm run dev                  # http://localhost:5173
npm run build                # statische Seite nach dist/
./localPipeline.sh --noRun   # alles, was CI prüft
```

## Pipeline und Qualität

[`localPipeline.sh`](localPipeline.sh) ist die Pipeline; [`ci.yml`](.github/workflows/ci.yml) ruft sie mit
`--noRun` auf. Jede Stufe schreibt ihr Log nach `.localPipeline/`.

| Stufe         | Prüft                                                                                   |
| ------------- | --------------------------------------------------------------------------------------- |
| lint          | ESLint (typgeprüft), Prettier, Stylelint, markdownlint, SPDX-Header, ShellCheck         |
| reuse         | REUSE-Konformität (`uvx reuse lint`; ohne uv übersprungen)                              |
| hadolint      | `Dockerfile` (Werkzeug oder Docker-Image; sonst übersprungen)                           |
| actionlint    | GitHub-Workflows (Werkzeug oder Docker-Image; sonst übersprungen)                       |
| typecheck     | `tsc --noEmit`, strikt mit `noUncheckedIndexedAccess`                                   |
| knip          | keine unbenutzten Dateien, Exporte oder Abhängigkeiten                                  |
| coverage      | Vitest für alles in `src/`, Schwelle ≥ 99 % für Anweisungen, Zweige, Funktionen, Zeilen |
| audit         | `npm audit --omit=dev --audit-level=high` (ohne Netz übersprungen)                      |
| build, budget | Vite-Build; `dist/` höchstens 464 KiB gzip, größtes Skript höchstens 1484 KiB           |
| e2e           | Playwright in Google Chrome: jedes Feature, Handy hoch und quer, Speichern und Laden    |
| a11y          | axe-core auf Startbild, Laden, Verkaufen, Menü; ernste Verstöße schlagen fehl           |
| docker        | Image bauen, Smoke-Test, `@smoke`-E2E gegen den Container                               |

```bash
./localPipeline.sh --noRun      # wie CI
./localPipeline.sh --noE2E      # schnell, ohne Browser
./localPipeline.sh --noDocker   # ohne Docker
./localPipeline.sh              # alles und danach das Spiel öffnen
```

Einzeln: `npm run lint`, `typecheck`, `test`, `coverage`, `knip`, `e2e`, `a11y`, `budget`. Die
E2E-Tests steuern die Spielzeit über den Test-Hook `window.__aquarium`, weil headless Chrome nur
wenige Bilder pro Sekunde zeichnet. Die Uhr der Seite steht dabei still, damit das Ergebnis nicht vom Tempo des
Rechners abhängt.

**Mutationstests** ([Stryker](https://stryker-mutator.io/)) bauen kleine Fehler in den Code von `src/` ein und
prüfen, ob ein Test sie bemerkt. Weil das Stunden dauert, gehören sie nicht zur lokalen Pipeline:
[`mutation.yml`](.github/workflows/mutation.yml) verteilt sie nach jedem Push auf `main` auf acht Teile, zählt
deren Ergebnisse zusammen und schlägt unter 80 % fehl. Überlebende, nicht abgedeckte, übersprungene,
abgelaufene (Timeout) und abgestürzte Mutanten zählen gegen den Wert; keine Datei und kein Mutant ist ausgenommen. Lokal nur
in einem eigenen Prozess-Namensraum starten, denn ein Mutant ist unberechenbarer Code:

```bash
MUTATION_SHARD=3/8 unshare --user --map-current-user --pid --fork --kill-child --mount-proc npm run mutation
```

## Leistung messen

[`scripts/perf.mjs`](scripts/perf.mjs) baut das Spiel, spielt Spielstände aus den echten Regeln und misst Bildaufwand,
Rechenzeit und Speicher; `--help` erklärt alle Szenarien und Schalter:

```bash
node scripts/perf.mjs --scenario late                  # drei volle Aquarien, fünf Läufe
node scripts/perf.mjs --scenario late --headed --gpu   # mit echter Grafikkarte
```

Augen, Bäckchen, Kiesel und Blasen sind seit 0.20.23 Instanzen weniger gemeinsamer Formen (`Kit.stamp()`).
Vorher → nachher, Median aus fünf Läufen:

| Szenario                                              | Zeichenaufrufe | Geometrien | Skript-CPU je Bild | Speicher       |
| ----------------------------------------------------- | -------------- | ---------- | ------------------ | -------------- |
| `start`: neues Spiel                                  | 150 → 111      | 149 → 110  | 2,9 → 2,6 ms       | 14,2 → 12,8 MB |
| `play`: ein Aquarium, 3 gekaufte Eier, 5 Dekorationen | 244 → 172      | 247 → 172  | 4,0 → 3,7 ms       | 22,9 → 19,4 MB |
| `late`: drei Aquarien, je 9 Eier und 40 Dekorationen  | 433 → 294      | 1235 → 782 | 8,3 → 7,4 ms       | 72,8 → 49,6 MB |

Gemessen in Chromium mit Software-WebGL auf einem ausgelasteten Rechner (Intel i9-12900H). Zeichenaufrufe, Geometrien und
Speicher hängen kaum vom Rechner ab; bei `start` und `play` überschneiden sich die Bereiche der Rechenzeit. Über die Bildrate
auf einem echten Gerät sagen die Zahlen nichts, dafür ist `--gpu` da.

## Docker

nginx ohne Root-Rechte auf Port 8080, mit gzip, Cache-Headern, strenger Content-Security-Policy und
Health-Check `/healthz`.

```bash
docker build -t odoakers-aquarium .
docker run --rm -p 8080:8080 odoakers-aquarium
```

Images auf `ghcr.io/marcelpetrick/odoakersaquariumspiel`: `latest` und `main` (jeder Push auf `main`),
`sha-<commit>`, `X.Y.Z` und `X.Y` (Release-Tags). Das Paket ist zurzeit nicht öffentlich: Vor dem Laden ist
`docker login ghcr.io` mit einem Token nötig, das `read:packages` darf. Ohne Token das Image wie oben selbst bauen.

## Architektur

| Pfad           | Inhalt                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/core/`    | Spielregeln ohne Babylon und DOM: Aquarien, Eier, Schwimmen, Futter, Junge, Krebse, Haie, Laden, Speichern |
| `src/logic/`   | Texte (i18n), Hotkeys, HUD-Modell und Hinweise, Zoom                                                       |
| `src/render/`  | Babylon.js-Szene: Zimmer, ein Stand pro Aquarium, Tiere, Haie, Deko als Instanzen                          |
| `src/ui/`      | HTML-Oberfläche: Statusleiste, Knöpfe, Laden, Menü, Hinweise                                               |
| `src/audio.ts` | Töne aus Web Audio, ohne Audiodateien                                                                      |
| `src/app.ts`   | Bildschleife, Befehle, Ereignisse → Töne und Hinweise, Autosave, Test-Hook                                 |

Der Kern sendet `GameEvent`s; Oberfläche und Ton reagieren, die Szene zeichnet jeden Frame den Zustand.
Der Spielstand ist kompaktes, versioniertes JSON (Version 2 mit allen Aquarien; Version 1 wird
weiter gelesen). Kaputte Stände starten ein neues Spiel statt abzustürzen.

## Skripte

| Skript                                                               | Zweck                                                                                 |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [`localPipeline.sh`](localPipeline.sh)                               | die komplette Prüfung, Grundlage der CI                                               |
| [`scripts/commit.sh`](scripts/commit.sh)                             | formatieren, prüfen (`--full`: ganze Pipeline), committen, pushen                     |
| [`scripts/bump-version.sh`](scripts/bump-version.sh)                 | Version erhöhen und CHANGELOG-Abschnitt anlegen                                       |
| [`scripts/bundle-budget.mjs`](scripts/bundle-budget.mjs)             | Größenbudget für `dist/` (`npm run budget`)                                           |
| [`scripts/docker-smoke.sh`](scripts/docker-smoke.sh)                 | ein Image starten und prüfen, mit `--e2e` auch die `@smoke`-Tests                     |
| [`scripts/capture-screenshots.mjs`](scripts/capture-screenshots.mjs) | README-Screenshots aus einem laufenden Build (`npm run screenshots`)                  |
| [`scripts/perf.mjs`](scripts/perf.mjs)                               | Zeichenaufrufe, Rechenzeit und Speicher messen, Lecks suchen                          |
| [`scripts/coverage-badges.mjs`](scripts/coverage-badges.mjs)         | Coverage-Badges als shields.io-Daten für GitHub Pages (`npm run badges`)              |
| [`scripts/mutation-shards.mjs`](scripts/mutation-shards.mjs)         | teilt `src/` für die Mutationstests auf                                               |
| [`scripts/mutation-score.mjs`](scripts/mutation-score.mjs)           | zählt die Mutationsberichte zusammen, 80-%-Schwelle, Badge (`npm run mutation:score`) |
| [`scripts/spdx.mjs`](scripts/spdx.mjs)                               | SPDX-Header prüfen (`npm run lint:spdx`) und ergänzen (`npm run spdx:fix`)            |

Jedes Skript erklärt sich im Kopfkommentar.

## Versionen und Releases

Jeder Commit erhöht die Version ([SemVer](https://semver.org/)) und ergänzt [`CHANGELOG.md`](CHANGELOG.md);
Commits folgen [Conventional Commits](https://www.conventionalcommits.org/). Ein Tag `vX.Y.Z` passend zu
`package.json` löst Release (ZIP der Seite, Notizen aus dem CHANGELOG) und Docker-Tags aus.

Jeder Push auf `main` baut außerdem die statische Seite mit [`pages.yml`](.github/workflows/pages.yml)
und veröffentlicht sie unter
[`marcelpetrick.github.io/OdoakersAquariumSpiel`](https://marcelpetrick.github.io/OdoakersAquariumSpiel/).
GitHub Pages verwendet dabei in den Repository-Einstellungen **GitHub Actions** als Quelle. Derselbe Lauf misst
die Coverage (mit der 99-%-Schwelle) und legt die Daten der Badges unter `badges/` auf die Seite; sobald ein
Mutationslauf fertig ist, läuft er noch einmal und veröffentlicht dessen Wert, oder „unknown“, wenn der Lauf ohne
Wert endete.

## Lizenz

Copyright © 2026 Marcel Petrick. [GNU General Public License v3.0 oder später](LICENSE). Jede Datei trägt
SPDX-Header oder steht in [`REUSE.toml`](REUSE.toml); das Repository ist [REUSE](https://reuse.software/)-konform.
