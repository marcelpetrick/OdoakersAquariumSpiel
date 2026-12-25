# Aufgaben und Stand

Jede Anforderung aus [`visions.md`](visions.md) und aus dem Arbeitsauftrag, mit Stand, Version
und den Tests, die sie absichern.

## Features (visions.md)

| ID   | Anforderung                                | Stand | Seit   | Abgesichert durch                                                                                                                                                                                                           |
| ---- | ------------------------------------------ | ----- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 | Aquarium                                   | ✅    | 0.11.0 | E2E `start › shows the aquarium …`, Screenshots                                                                                                                                                                             |
| F-02 | Drei Start-Eier                            | ✅    | 0.2.0  | `tests/eggs.test.ts`, E2E `start › shows the aquarium …`                                                                                                                                                                    |
| F-03 | Krebs-Ei (rot)                             | ✅    | 0.2.0  | `tests/eggs.test.ts`, `tests/render/animals.test.ts` (`eggMaterial`), Laden-Icon                                                                                                                                            |
| F-04 | Fisch-Ei (dunkelblau, grüner Punkt)        | ✅    | 0.2.0  | wie F-03                                                                                                                                                                                                                    |
| F-05 | Schildkröten-Ei (hellblau, grüne Streifen) | ✅    | 0.2.0  | wie F-03                                                                                                                                                                                                                    |
| F-06 | Junge als Spielfigur                       | ✅    | 0.4.0  | `tests/boy.test.ts`, E2E `caring › feeding …`, `controls › hotkeys …`                                                                                                                                                       |
| F-07 | Füttern                                    | ✅    | 0.3.0  | `tests/food.test.ts`, E2E `caring › feeding …`                                                                                                                                                                              |
| F-08 | Geld durchs Füttern                        | ✅    | 0.3.0  | `tests/food.test.ts`, E2E `caring › feeding …`                                                                                                                                                                              |
| F-09 | Mehr Tiere durch Füttern                   | ✅    | 0.7.0  | `tests/breeding.test.ts`, E2E `caring › much food brings a new egg`                                                                                                                                                         |
| F-10 | Wilde Krebse klauen                        | ✅    | 0.8.0  | `tests/crabs.test.ts`, E2E `caring › thief crabs sneak in and steal …`                                                                                                                                                      |
| F-11 | Futtersorten                               | ✅    | 0.3.0  | `tests/food.test.ts`, E2E `caring › treats are long sticks that pay more`                                                                                                                                                   |
| F-12 | Freies Schwimmen                           | ✅    | 0.3.0  | `tests/swim.test.ts`                                                                                                                                                                                                        |
| F-13 | Einkaufen                                  | ✅    | 0.9.0  | `tests/shop.test.ts`, E2E `shop › …`, `caring › without food …`                                                                                                                                                             |
| F-14 | Putzen                                     | ✅    | 0.5.0  | `tests/care.test.ts`, E2E `caring › cleaning …`                                                                                                                                                                             |
| F-15 | Wasserwechsel                              | ✅    | 0.5.0  | `tests/care.test.ts`, E2E `caring › cleaning …`                                                                                                                                                                             |
| F-16 | Sand                                       | ✅    | 0.5.0  | `tests/care.test.ts`, `tests/render/room.test.ts` (`dirt clouds the water …`)                                                                                                                                               |
| F-17 | Touch-Bedienung                            | ✅    | 0.12.0 | E2E `start › every action has a big button …`, `controls › plays on a phone held upright`, `… held sideways`                                                                                                                |
| F-18 | Hotkeys                                    | ✅    | 0.12.0 | `tests/logic.test.ts`, E2E `controls › hotkeys …`, `controls › the other hotkeys …`, `start › every action has a big button …`                                                                                              |
| F-19 | Spielstand speichern                       | ✅    | 0.12.0 | `tests/save.test.ts`, E2E `saving › …` (Münzen, Vorrat, Schmutz, Junge, Deko, Tiere)                                                                                                                                        |
| F-20 | Deko kaufen (ohne Grenze, hübsch)          | ✅    | 0.17.0 | `tests/shop.test.ts`, `tests/save.test.ts`, E2E `shop › buys food, eggs and decorations …`, `shop › decorations have no limit …`                                                                                            |
| F-21 | Eier kaufen                                | ✅    | 0.9.0  | `tests/shop.test.ts`, E2E `shop › eggs bought in the shop hatch …`                                                                                                                                                          |
| F-22 | Krebs-Farben                               | ✅    | 0.8.0  | `tests/crabs.test.ts`, `tests/render/animals.test.ts` (hellrot/rot, freche Augenbrauen)                                                                                                                                     |
| F-23 | Krebse vertreiben                          | ✅    | 0.8.0  | `tests/crabs.test.ts`, E2E `caring › thief crabs …`                                                                                                                                                                         |
| F-24 | Traurig, dann tot                          | ✅    | 0.6.0  | `tests/mood.test.ts`, E2E `mood › …`                                                                                                                                                                                        |
| F-25 | Niedliche Tiere                            | ✅    | 0.11.0 | `tests/render/animals.test.ts`, Screenshots                                                                                                                                                                                 |
| F-26 | Zoomen                                     | ✅    | 0.12.0 | `tests/logic.test.ts`, E2E `controls › zooms …`, `controls › the mouse wheel zooms too …`                                                                                                                                   |
| F-27 | Schönes Aquarium                           | ✅    | 0.11.0 | `tests/render/room.test.ts`, Screenshots                                                                                                                                                                                    |
| F-28 | Tiere verkaufen                            | ✅    | 0.15.0 | `tests/money.test.ts`, E2E `money › sells an own animal …`, `money › without animals …`                                                                                                                                     |
| F-29 | Taschengeld                                | ✅    | 0.15.0 | `tests/money.test.ts`, E2E `money › pays a coin every ten seconds …`                                                                                                                                                        |
| F-30 | Haie                                       | ✅    | 0.17.0 | `tests/sharks.test.ts`, E2E `sharks › left alone, the shark eats the fish …`                                                                                                                                                |
| F-31 | Blaues Haifutter                           | ✅    | 0.17.0 | `tests/sharks.test.ts`, E2E `sharks › a shark comes, blue food makes it swell …`                                                                                                                                            |
| F-32 | Weiteres Aquarium                          | ✅    | 0.18.0 | `tests/tanks.test.ts`, E2E `aquariums › a new game has one aquarium only …`, `aquariums › "New game" … leaves exactly one …`, `aquariums › a further aquarium …`, `aquariums › the buttons care for the aquarium in view …` |

## Leitlinien für ein Kinderspiel (visions.md, Abschnitt 2)

| Leitlinie           | Stand | Umsetzung                                                                                          |
| ------------------- | ----- | -------------------------------------------------------------------------------------------------- |
| Bedienung           | ✅    | Knöpfe ≥ 64 px (Handy hochkant ≥ 56 px, quer ≥ 48 px), Touch und Maus, Hotkeys als Zusatz          |
| Wenig Text          | ✅    | Symbol plus ein Wort pro Knopf; kurze Hinweise; Texte in `src/logic/i18n.ts`                       |
| Kein Frust          | ✅    | kein Game Over, lange Vorwarnung vor dem Tod, Eier im Laden jederzeit                              |
| Freundliche Inhalte | ✅    | sanftes Verblassen statt Gewalt; leise Töne, stumm schaltbar                                       |
| Sicher und privat   | ✅    | keine Werbung, kein Tracking, keine Konten, keine externen Anfragen (CSP `default-src 'self'`)     |
| Barrierearm         | ✅    | `aria-label`s, Meter mit `role="meter"`, `prefers-reduced-motion` auch in 3D, Hinweise `aria-live` |
| Offline-fähig       | ✅    | statische Seite, keine externen Ressourcen, läuft aus dem Docker-Image                             |

## Arbeitsauftrag

| Anforderung                                                                        | Stand | Umsetzung                                          |
| ---------------------------------------------------------------------------------- | ----- | -------------------------------------------------- |
| Gleicher Stack wie AlliumAssault                                                   | ✅    | TypeScript, Babylon.js 9, Vite, Vitest, Playwright |
| Direkt auf `main`, atomare Conventional Commits, SemVer je Commit                  | ✅    | `scripts/bump-version.sh`, `scripts/commit.sh`     |
| `localPipeline.sh` mit Tests, Lint, Format, Typen, Coverage, Build, E2E, Docker    | ✅    | [`localPipeline.sh`](../localPipeline.sh)          |
| Coverage ≥ 99 % (Zeilen und Zweige)                                                | ✅    | Schwelle in `vite.config.ts`, für alles in `src/`  |
| Mutationswert ≥ 80 % für alles in `src/` (Schwelle in CI, erste Messung steht aus) | ⏳    | `mutation.yml`, `scripts/mutation-score.mjs`       |
| GitHub Actions spiegeln die Pipeline                                               | ✅    | `ci.yml` ruft `localPipeline.sh --noRun`           |
| Kleine, dokumentierte Skripte                                                      | ✅    | `scripts/`, README „Skripte“                       |
| Docker, Build und Veröffentlichung auf GHCR                                        | ✅    | `Dockerfile`, `docker.yml`                         |
| GPLv3 mit `LICENSE` und Headern                                                    | ✅    | SPDX/REUSE, `npm run lint:spdx`, `uvx reuse lint`  |
| README mit Badges, Setup, Tests, Pipeline, Docker, Nutzung, Screenshot             | ✅    | [`README.md`](../README.md)                        |
| Unit-, Integrations- und E2E-Tests                                                 | ✅    | `tests/`, `e2e/`                                   |
| GitHub-Release                                                                     | ✅    | `release.yml`, Tag `vX.Y.Z`                        |
| Fragenkatalog als Markdown                                                         | ✅    | [`docs/FRAGENKATALOG.md`](FRAGENKATALOG.md)        |
| ShellCheck, hadolint, actionlint in der Pipeline                                   | ✅    | `npm run lint:sh`, Stufen `hadolint`, `actionlint` |
| Barrierefreiheit geprüft                                                           | ✅    | axe-core, `npm run a11y`, Stufe `a11y`             |
| Größenbudget, toter Code, Abhängigkeits-Audit                                      | ✅    | Stufen `budget`, `knip`, `audit`                   |
