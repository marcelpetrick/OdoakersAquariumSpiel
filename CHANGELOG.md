# Changelog

All notable changes to this project are documented here. Versions follow [SemVer](https://semver.org/).

## [0.20.31] — 2026-12-25

### Changed

- Summary of this release (everything since 0.20.6): the game itself plays as before, and existing saves keep working.
- The game needs about a third less memory in a full aquarium: 50 MB instead of 73 MB, because eyes, cheeks, pebbles and bubbles share their shapes. It also draws with a third fewer calls; the time per picture stays about the same.
- Babylon.js 9.40.0, and all tools, GitHub Actions and Docker base images are up to date. Updates that have to wait are listed in docs/maintenance-deferrals.md.
- The coverage gate of 99 % and a new mutation gate of 80 % now cover all of src/; the README shows the measured values.
- The browser tests no longer depend on the speed of the machine.
- The README says that loading the Docker image from ghcr.io needs a login at present.
- A deployment of the website that failed can be run again on GitHub; until now every further attempt failed too.

## [0.20.30] — 2026-12-25

### Fixed

- A deployment of the website that failed can be run again on GitHub.

## [0.20.29] — 2026-12-25

### Changed

- The README says that loading the Docker image from ghcr.io needs a login at present.

## [0.20.28] — 2026-12-25

### Fixed

- A mutation run on GitHub no longer reports every noticed mutant as an error of the run.

## [0.20.27] — 2026-12-25

### Added

- Tests for rules that could break unnoticed, found by the mutation tests: how fast the boy and a hunting shark move, that the boy fills his bucket at the right aquarium, where thieves flee to, that only red food keeps them away, that dead animals and chased thieves do nothing any more and take up no room, and that a saved egg keeps its place.

## [0.20.26] — 2026-12-25

### Fixed

- The tests that look for leftovers of animals and aquariums build less, so they no longer run out of time on a busy machine.

## [0.20.25] — 2026-12-25

### Added

- scripts/perf.mjs measures draw calls, CPU time and memory in games from a fresh start to three full aquariums and looks for leaks; the README shows the numbers before and after the shared shapes.

## [0.20.24] — 2026-12-25

### Added

- Tests for the shared shapes: a full game with three aquariums needs no more of them than a small one, nothing stays behind when animals, sharks and aquariums go, and a dying animal fades alone.

## [0.20.23] — 2026-12-25

### Changed

- Eyes, cheeks, pebbles and bubbles are drawn as copies of a few shared shapes. With three full aquariums that takes a third fewer draw calls (433 → 294) and a third less memory (72.8 → 49.6 MB); the picture stays the same.

## [0.20.22] — 2026-12-25

### Changed

- The browser tests give the page 30 seconds to draw a change instead of 5, because one frame of software WebGL can take that long on a busy machine.

## [0.20.21] — 2026-12-25

### Fixed

- The browser tests wait for the drawn frame after moving the game's time, so a machine that needs seconds for one frame does not fail them.

## [0.20.20] — 2026-12-25

### Fixed

- The app tests leave no hint timers behind; on a slow machine one could fire after the test page was gone and fail the whole run with "window is not defined".

## [0.20.19] — 2026-12-25

### Fixed

- The browser tests no longer depend on how fast the machine is: the page's clock stands still while they look and tap, so no egg hatches, no hint fades and no "tap again" runs out between two steps.

## [0.20.18] — 2026-12-25

### Fixed

- Two app tests now check what their names say: a saved shark and a further aquarium come back on screen, and blue food in stock stays there while no shark is around.

## [0.20.17] — 2026-12-25

### Fixed

- The mutation score badge shows the newest completed run on main, also one started by hand, and says "unknown" when that run ended without a score; before, it went on showing the score of an older run.

## [0.20.16] — 2026-12-25

### Fixed

- A mutant that only made a test run too long no longer counts as noticed: mutation runs use Vitest time limits of 120 s (vitest.mutation.config.mjs), so Stryker stops such a mutant itself, and the score script counts Vitest's own time-limit errors as timeouts.

## [0.20.15] — 2026-12-25

### Fixed

- Mutants that crash (compile or runtime errors) count against the mutation score and are listed; before, they were left out, so a broken shard could raise the score.

## [0.20.14] — 2026-12-25

### Fixed

- The usage example for one part of the mutation tests names eight parts, as CI runs them.

## [0.20.13] — 2026-12-25

### Fixed

- The mutation gate fails when Stryker has no results for a file it was asked to change; before, such a file silently dropped out of the score. Only the two files with nothing to change (balance.ts and events.ts) are allowed to have none.

## [0.20.12] — 2026-12-25

### Fixed

- The README names the main image tag too, and the question catalogue shows the feed button's real symbol.

## [0.20.11] — 2026-12-25

### Added

- Mutation testing with Stryker over all of src/: after every push to main the Mutation workflow breaks the code in about 4,900 small ways, in eight parts, and fails when the tests notice less than 80 % of them (npm run mutation, npm run mutation:score). Timeouts and ignored mutants count against the score. A README badge shows the measured value through GitHub Pages.
- CI now checks every push to main to the end, even when the next one follows quickly.
- npm overrides give Stryker the patched minimatch and qs, so npm audit still reports no vulnerabilities (MD-06 in docs/maintenance-deferrals.md).

## [0.20.10] — 2026-12-25

### Changed

- The 99 % coverage gate now covers all of src/: the 3D views, the interface, the sounds and the frame loop too, not only the rules and the interface logic. The coverage badges show the whole game.

## [0.20.9] — 2026-12-25

### Changed

- Removed branches of the 3D views that could never run: fallback colours for lists that are never empty, checks for textures and limbs that always exist, and the unused World.setDistance. The scene looks exactly as before.

## [0.20.8] — 2026-12-25

### Added

- Tests for the 3D views, the interface, the sounds, the frame loop and the start page, running on happy-dom, Babylon's NullEngine and a recording canvas and Web Audio (tests/support). Snapshots pin how every animal, decoration and room part looks: its place, size, colour and painting.

## [0.20.7] — 2026-12-25

### Changed

- Updated Babylon.js from 9.39.0 to 9.40.0, Playwright from 1.65.2 to 1.66.1, Vite from 8.4.2 to 8.4.6, ESLint from 10.16.0 to 10.17.0, typescript-eslint from 8.75.0 to 8.77.0, Knip from 6.55.0 to 6.58.0, markdownlint-cli2 from 0.24.2 to 0.25.0, Prettier from 3.10.2 to 3.10.3, Stylelint from 18.2.0 to 18.3.0, globals from 17.15.0 to 17.15.1, @types/node from 24.19.4 to 24.19.5 and the cross-spawn override from 7.1.1 to 7.1.2.
- Updated the Docker build image to node 24.24.0 and hadolint to v2.17.0.
- Dropped the smol-toml override: Knip and markdownlint-cli2 ask for the patched 1.9.1 themselves now.
- docs/maintenance-deferrals.md lists the updates that are held back on purpose, with the reason for each.

## [0.20.6] — 2026-12-09

### Security

- Pinned the development-only cross-spawn to 7.1.1 (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f, via ESLint) and KaTeX to 0.19.1 (GHSA-238p-pmpm-9mq7, via markdownlint's math syntax) with npm overrides; npm audit now reports no vulnerabilities, including dev dependencies.

## [0.20.5] — 2026-12-09

### Added

- Line and branch coverage badges in the README, measured on every push to main by the Pages workflow and served as shields.io data from GitHub Pages (scripts/coverage-badges.mjs).

## [0.20.4] — 2026-12-09

### Changed

- Raised the coverage gate for src/core and src/logic from 95 % to 99 % for lines, branches, statements and functions; branch coverage rose from 97.6 % to 99.3 % with tests for the boy's queue limit, red food on a calm crab and a shark choosing the nearest blue food.

## [0.20.3] — 2026-12-09

### Changed

- Moved visions.md to docs/visions.md next to the task list and question catalogue; the root keeps only README, AGENTS, CHANGELOG and LICENSE.

## [0.20.2] — 2026-12-09

### Changed

- Updated Babylon.js from 9.29.0 to 9.39.0, Playwright from 1.63.0 to 1.65.2, @axe-core/playwright from 4.13.0 to 4.14.1, Vite from 8.3.2 to 8.4.2, Vitest and coverage from 5.0.3 to 5.1.2, ESLint from 10.12.0 to 10.16.0, typescript-eslint from 8.71.0 to 8.75.0, Stylelint from 17.16.0 to 18.2.0 with stylelint-config-standard 41.1.0, Prettier from 3.9.9 to 3.10.2, Knip from 6.39.0 to 6.55.0, markdownlint-cli2 from 0.23.3 to 0.24.2, globals from 17.13.0 to 17.15.0, @types/node from 24.19.1 to 24.19.4 and smol-toml from 1.9.0 to 1.9.1.
- Updated the Docker base images to node 24.23.0 and nginx-unprivileged 1.30.6, hadolint to v2.16.1 and setup-uv to v10.4.2.
- Raised the largest-script budget to 1484 KiB: Babylon.js 9.39.0 adds about 120 KiB to the main bundle.

### Fixed

- Screen readers now hear the visible text of the action buttons, the food pack size and the sell cards, including their age, food eaten and the "tap again" confirmation (WCAG 2.5.3, reported by axe-core 4.14).

## [0.20.1] — 2026-12-09

### Fixed

- Silence the setup-uv cache warning in CI and release runs: the project has no Python lockfile to cache against.

## [0.20.0] — 2026-10-03

### Added

- Publish the playable browser game on GitHub Pages after every push to main.

## [0.19.5] — 2026-10-03

### Changed

- Updated Babylon.js from 9.28.0 to 9.29.0, Vite from 8.3.1 to 8.3.2, ESLint from 10.11.0 to 10.12.0, globals from 17.12.0 to 17.13.0, Stylelint from 17.15.0 to 17.16.0 and @types/node from 24.19.0 to 24.19.1.

## [0.19.4] — 2026-09-30

### Changed

- Updated Vitest and coverage from 5.0.2 to 5.0.3 and Knip from 6.38.0 to 6.39.0.
- Versioned Docker images now publish only after the release tag matches the package version and the full pipeline passes.
- Corrected the Vitest badge and the sand implementation pointer in the documentation.

### Fixed

- Keep the game clock in step with visible elapsed time on slow devices while limiting animation movement per frame.
- Start, save and reset the game when the browser blocks access to local storage.
- Keep blue shark food when its target leaves before the boy reaches the tank.
- Ignore gameplay hotkeys while a dialog is open and reset the new-game confirmation when the menu reopens.

## [0.19.3] — 2026-09-29

### Fixed

- Only the first aquarium window shows a sun when more aquariums are added.

## [0.19.2] — 2026-09-29

### Changed

- Updated typescript-eslint from 8.70.1 to 8.71.0 for the latest compatible lint fixes.
- Corrected the vision status to show F-01 through F-32 as implemented.

## [0.19.1] — 2026-09-27

### Changed

- `docs/PLAN.md`: release v0.19.0 published; everything in the plan is done.

## [0.19.0] — 2026-09-27

**Sharks, blue shark food, as many pretty decorations as you like, and more aquariums**, all wished
for by the game's young inventors. This release sums up 0.16.6 to 0.18.8.

![A shark swims into the aquarium](https://raw.githubusercontent.com/marcelpetrick/OdoakersAquariumSpiel/v0.19.0/docs/screenshots/shark.png)

### Highlights

- 🦈 **Sharks (F-30):** now and then a shark swims in, circles for a while and then eats a fish.
  Turtles and crabs are safe. A warning says in time what to do.
- 🔵 **Blue shark food (F-31):** 20 coins, its own button (key `H`). The shark swells, shrinks and floats
  belly up; the shop pays 30 coins for it.
- 🏰 **Decorations without a limit (F-20):** a castle with towers, flags and bubbles, flowering plants,
  a shell with a pearl, an open treasure chest, a rock with moss and a starfish. Hundreds of them
  still run smoothly.
- 🐠 **More aquariums (F-32):** in the shop for 150, then 300 coins. The new tank stands next to the
  first and starts with three eggs; the ◀ ▶ arrows switch. Every tank lives on, and a blinking arrow
  calls for help.
- 🦀 **Crabs in the shop** show their real colour: light red and nice, or red and cheeky. The own crab
  is now mostly cheeky, as the inventors wanted.

![The second aquarium](https://raw.githubusercontent.com/marcelpetrick/OdoakersAquariumSpiel/v0.19.0/docs/screenshots/tanks.png)

### For parents

- Still no game over, no ads, no tracking and no external requests. The game is German; add
  `?lang=en` for English.
- Old saves keep working and load as one aquarium.
- `prefers-reduced-motion` now calms the 3D scene too.
- Better contrast and keyboard order, checked with axe-core.

### Quality

- New pipeline stages, the same locally and in CI: ShellCheck, hadolint, actionlint, knip,
  `npm audit`, a bundle size budget and accessibility checks (axe-core).
- 112 unit tests (99.9 % statements, 97.6 % branches; the gate is 95 %), 36 end-to-end tests and 3
  accessibility tests.
- A self-review found seven bugs and all are fixed. One example: queued tasks could end up in the
  wrong aquarium.

### Play

```bash
docker run --rm -p 8080:8080 ghcr.io/marcelpetrick/odoakersaquariumspiel:0.19.0
```

Or unpack `odoakers-aquarium-v0.19.0.zip` and serve it from any web server. Every intermediate
version is described in [`CHANGELOG.md`](https://github.com/marcelpetrick/OdoakersAquariumSpiel/blob/v0.19.0/CHANGELOG.md).

## [0.18.8] — 2026-09-27

### Fixed

- A queued task stays with the aquarium it was asked for; switching the view or buying an aquarium no longer sends the boy to clean or feed the wrong one.
- After a dead shark is sold, the next one waits its full 4 to 6 minutes instead of coming back within 30 seconds.
- Blue shark food is refused (with a hint) where no shark hunts, so a tap never wastes 20 coins.
- The arrow keys do not switch the aquarium behind an open shop.
- The aquarium number for screen readers is only rewritten when it changes, so it is not read out again and again.
- Less work per frame: the reduced-motion setting is asked once, and warnings of other aquariums are checked without building views.

## [0.18.7] — 2026-09-27

### Changed

- README rewritten short and scannable: pitch, screenshots up front, what a child does, quick start, one table for every pipeline stage, Docker, scripts, licence. The coverage badge shows the 95 % gate instead of a stale number.
- New screenshots: a decorated tank, a shark on the hunt and a second aquarium; `npm run screenshots` plays with good care (and blue food for sharks) to get there.
- `AGENTS.md` and `docs/tasks.md` list the new quality gates.

## [0.18.6] — 2026-09-27

### Added

- Pipeline stage `budget` (`npm run budget`, `scripts/bundle-budget.mjs`): dist/ may be at most 464 KiB gzipped and its largest script 1230 KiB, about 10 % above today.
- Pipeline stage `audit`: `npm audit --omit=dev --audit-level=high`, skipped when the npm registry cannot be reached.

## [0.18.5] — 2026-09-27

### Added

- Pipeline stage `a11y` (`npm run a11y`): axe-core checks the main screen, the shop, the sell tab and the menu and fails on serious or critical violations.
- Pipeline stage `knip` (`npm run knip`): no unused files, exports or dependencies.

### Fixed

- Contrast: the stock badges, the selected shop tab and the green and red buttons have white text on darker colours (at least 4.5:1).
- The 3D canvas no longer takes tab index 1, which put it ahead of every button in the keyboard order.
- Seven exports nobody imported are module-private now.

## [0.18.4] — 2026-09-27

### Added

- Pipeline stages `hadolint` (Dockerfile) and `actionlint` (workflows), so a local run checks what CI checks. Each uses the installed tool, else its pinned Docker image, and is skipped when neither is there.

### Fixed

- The Docker health check uses the JSON form hadolint asks for (DL3025).

## [0.18.3] — 2026-09-27

### Added

- `npm run lint:sh`: ShellCheck over `localPipeline.sh` and `scripts/*.sh`, part of `npm run lint` and so of every pipeline run.

## [0.18.2] — 2026-09-27

### Fixed

- With `prefers-reduced-motion` the 3D scene calms down too: no wiggling, bobbing, swaying plants, bubbles or sparkles, and the camera jumps to another aquarium instead of gliding. The animals still swim where they want to go.

### Added

- E2E tests for the gaps the audit found: the letters on every button and the L, W, R and H hotkeys, zooming with the mouse wheel, treats paying more than pellets, thieves really stealing, and a reload restoring stock, dirt and the boy. For F-32: a new game has one aquarium, a further one is refused without coins, and "New game" leaves exactly one.

## [0.18.1] — 2026-09-27

### Changed

- The own crab is mostly a thief, as F-03 says: it steals for 60 to 100 seconds and is nice for 25 to 45 seconds (it was the same time for both).
- `docs/FRAGENKATALOG.md` matches the numbers in the game (new egg after about 3 portions, sad after 2 to 3½ minutes) and adds the assumptions for selling prices and pocket money; `visions.md` names the buttons as the game does; `docs/PLAN.md` adds the quality-control stages.

## [0.18.0] — 2026-09-27

### Added

- Further aquariums (F-32): the shop sells a second aquarium for 150 coins and a third for 300. It stands next to the first on its own table with its own tap and starts afresh with three eggs. Arrows (or ← →) switch between them; coins, food, pocket money and the boy are shared, and he runs the long way over. Every aquarium lives on while another is in view; a warning and a blinking arrow say when one needs help, and hints say which aquarium they come from.
- Saves are version 2 and hold every aquarium; version 1 saves still load as one aquarium.

### Removed

- The unused `ROOM` constant; the room now grows with the aquariums.

## [0.17.0] — 2026-09-27

### Added

- Sharks (F-30): now and then a shark swims in, circles for a while and then eats a fish; turtles and crabs are safe. A warning and a hint say what to do.
- Blue shark food (F-31) for 20 coins with its own button (H): the shark swells, shrinks, floats belly up and sells for 30 coins.
- Decorations have no limit any more (F-20) and look much cuter: a castle with towers, flags and bubbles, flowering swaying plants, a scallop shell with a pearl, an open treasure chest with coins and a rock with moss and a starfish. Each kind is drawn as instances of one template, so hundreds stay smooth.

### Changed

- The preview and E2E server use port 4187 instead of Vite's default 4173, and Playwright never reuses a running server: another project's preview on 4173 made the suite test the wrong game and fail when it stopped.

## [0.16.8] — 2026-09-27

### Changed

- `docs/PLAN.md`: plan for the inventors' new wishes (sharks, blue shark food, unlimited and prettier decorations, a further aquarium), the audit findings and a release.
- `visions.md`: F-30 to F-32 added, F-20 without a limit, outdated status removed; `docs/FRAGENKATALOG.md`: assumptions for sharks and further aquariums.

## [0.16.7] — 2026-09-27

### Fixed

- Sell tab: own crabs are painted light red (nice) or red (thief) like in the tank, with a matching name, instead of an emoji that looked brown on sad crabs; sad animals get a 😢 instead of a grey filter.

## [0.16.6] — 2026-09-27

### Changed

- `docs/PLAN.md`: release v0.16.5 published; nothing open.

## [0.16.5] — 2026-09-27

### Changed

- `docs/PLAN.md`: final check done; `docs/tasks.md`: button sizes per orientation.

## [0.16.4] — 2026-09-27

### Fixed

- The message for devices without WebGL goes through the text catalogue like every other text (German and English) and is covered by an E2E test.

## [0.16.3] — 2026-09-27

### Fixed

- Phones held sideways: compact action buttons and hints at the side, so the tank, the animals and the boy stay visible (F-17 asks for upright and sideways).

## [0.16.2] — 2026-09-27

### Changed

- README screenshots retaken with the prettier tank, plus a new one of selling animals; `npm run screenshots` also captures `sell.png`.
- `docs/PLAN.md`: polishing is done.

## [0.16.1] — 2026-09-27

### Changed

- The coin counter hops and a "+N" floats up when money comes in; hints sit at the left edge on wide screens so they no longer cover the tank; the status bar stays on one line on narrow phones.

## [0.16.0] — 2026-09-27

### Added

- Prettier tank: light dancing on the sand, a glittering water surface, a painted underwater backdrop with light rays, seaweed and rocks, and swaying starter plants and stones.
- Cute details: rosy cheeks on every animal and a golden sparkle when an egg hatches.
- Cosy room: a window with sky, sun and clouds, a fish picture on the wall and a round striped rug.

## [0.15.2] — 2026-09-27

### Added

- `docs/PLAN.md`: the remaining plan — prettier visuals and the release checklist.

## [0.15.1] — 2026-09-27

### Changed

- `docs/tasks.md`: selling (F-28) and pocket money (F-29) are done.

## [0.15.0] — 2026-09-27

### Added

- Shop tabs "Kaufen" and "Verkaufen": the sell tab lists every own animal with age, food eaten and price; a first tap asks, a second tap sells.
- A yellow bar next to the coins fills up in ten seconds and pays a coin of pocket money.

## [0.14.1] — 2026-09-27

### Fixed

- `scripts/commit.sh` stopped only at the last failing check of an `&&` chain, so a failing lint or typecheck could still be committed; every check now aborts the script.

## [0.14.0] — 2026-09-27

### Added

- Selling: animals grow older and remember what they ate; the shop buys the player's animals for a base price plus a coin per minute of age and half a coin per food point, up to 60 coins.
- Pocket money: a coin every ten seconds, so the player can always buy food again.
- Saves keep age, food eaten and pocket money progress; older saves still load.

## [0.13.4] — 2026-09-27

### Added

- Vision: selling animals (F-28) and pocket money every ten seconds (F-29).

## [0.13.3] — 2026-09-27

### Fixed

- CI and release workflows pin `astral-sh/setup-uv` to v10.2.0; the action publishes no floating `v10` tag.

## [0.13.2] — 2026-09-27

### Added

- README with badges, screenshots, features, controls, setup, tests, pipeline, Docker, architecture, scripts and versioning (German, like the game).
- `AGENTS.md` with the working rules, `docs/tasks.md` with every requirement, its status and its tests.
- `scripts/capture-screenshots.mjs` (`npm run screenshots`) takes the README screenshots from a running build.

## [0.13.1] — 2026-09-27

### Added

- Release workflow: a tag vX.Y.Z runs the full pipeline, checks the tag against package.json and publishes a GitHub release with the built site as a ZIP and the CHANGELOG section as notes.

## [0.13.0] — 2026-09-27

### Added

- Docker image: multi-stage build (Node.js 24 builds, unprivileged nginx 1.30 serves on port 8080) with gzip, long caching for hashed assets, security headers, a strict Content-Security-Policy and a `/healthz` health check.
- `scripts/docker-smoke.sh`: starts an image, waits until healthy, checks page, asset, health endpoint and non-root user, and optionally runs the @smoke E2E tests against the container.
- Docker workflow: builds and smoke-tests every push and pull request and publishes to ghcr.io (`latest`, branch, sha, and `X.Y.Z`/`X.Y` for release tags).
- The local pipeline builds and tests the image as its last stage.

## [0.12.0] — 2026-09-27

### Added

- Playable in the browser: big touch buttons with picture, word and hotkey (Füttern, Leckerli, Rotes Futter, Putzen, Wasser, Laden), coin counter, stock badges and meters for cleanliness, water and mood.
- Shop dialog with painted eggs, decorations and food packs; items the coins do not cover are greyed out.
- Menu with a new game after a safety question, the list of hotkeys, zoom buttons and a sound switch.
- Hints for hatching, new eggs, thieves, cleaning, shopping and deaths; warnings for hunger, dirt, cloudy water and very sad animals; the shop button bounces when food runs out.
- Soft synthesised sounds (no audio files), quiet by default and mutable.
- Autosave every five seconds and when the page is hidden; a broken save starts a fresh game.
- End-to-end tests in Google Chrome for every feature, including a phone held upright.

## [0.11.0] — 2026-09-27

### Added

- 3D scene with Babylon.js: a cosy room with the aquarium on a table, sand with pebbles, bubbles, the shop door and the tap.
- Cute animals with big eyes and a smile: a dark blue fish with green spots, a turtle with a green shell and light blue stripes, a crab that is light red when nice and red with cheeky eyebrows when it is a thief. Sad animals frown and turn pale, very sad ones cry, dead ones fade away.
- The boy walks, turns to the tank and carries food, treat, red food, sponge, bucket or shopping bag.
- Painted eggs that wobble before hatching, sinking food, and decorations (swaying plant, rock, shell, treasure chest, castle).
- Dirt shows as algae on the glass, muddy sand and cloudy water. Zoom by pinch, mouse wheel or buttons within limits.

## [0.10.2] — 2026-09-27

### Changed

- TypeScript checks every array and record lookup for `undefined` (`noUncheckedIndexedAccess`).

## [0.10.1] — 2026-09-27

### Added

- Interface logic without DOM: German texts with an English catalogue (`?lang=en`), hotkeys F/L/R/P/W/E/M/+/−/Esc, status bar model with warnings, event hints and zoom limits.

## [0.10.0] — 2026-09-27

### Added

- Saving: a compact, versioned snapshot (animals, eggs, decorations, coins, stock, dirt, boy) of a few hundred bytes. Loading clamps values into the tank and treats any malformed save as no save.

## [0.9.0] — 2026-09-27

### Added

- Shop: food packs, treats and red food for the stock, eggs of every kind (hatch after 20 s) and five decorations (plant, rock, shell, treasure chest, castle). The boy walks to the door and back with a shopping bag.

## [0.8.0] — 2026-09-27

### Added

- Wild red thief crabs sneak into the tank on their own (at most two) and steal food from the others.
- The own crab switches between light red (nice, tidies the sand) and red (thief).
- Red food chases every thief out of the tank and calms the own crab for a while.

## [0.7.0] — 2026-09-27

### Added

- Breeding: feeding a lot makes a happy animal lay an egg of its own kind, which hatches after a while. Treats count triple; the tank holds at most twelve pets.

## [0.6.0] — 2026-09-27

### Added

- Mood: hungry animals or a dirty tank make animals visibly sad and slow; care makes them happy again.
- After a very long neglect (about half an hour of play) the game first warns that an animal is very sad; only then it dies, floats up gently and fades away.

## [0.5.0] — 2026-09-27

### Added

- Care: the glass grows algae, the sand gets mucky (faster with rotting food) and the water turns cloudy over time.
- Cleaning: the boy scrubs glass and sand with a sponge. Fresh water: he fills a bucket at the tap and pours it into the tank.

## [0.4.0] — 2026-09-27

### Added

- The boy: every task walks him to the right place (tank or shop door), he works there with the matching item in his hands and then stays put. Up to three taps are queued; food tasks without stock are refused with a hint.

## [0.3.0] — 2026-09-27

### Added

- Animals swim (fish, turtle) or walk on the sand (crab) around the tank on their own.
- Feeding: pellets drop in portions, sink and rot on the sand; long treat sticks; hungry animals swim to the food.
- Nice animals pay coins for every bite, treats pay more; thief crabs eat without paying.

## [0.2.0] — 2026-09-27

### Added

- Game core: three eggs (red crab, dark blue fish with a green dot, striped turtle) hatch one after the other.
- Seeded random numbers so saved games and tests are deterministic.
- `scripts/commit.sh`: format, verify, commit and push in one go.

## [0.1.1] — 2026-09-27

### Added

- `docs/FRAGENKATALOG.md`: open questions for the game's inventors, each with the assumption the game is built on.

## [0.1.0] — 2026-09-27

### Added

- Project scaffold: TypeScript, Babylon.js, Vite, Vitest with a 95 % coverage gate, Playwright,
  ESLint, Prettier, Stylelint, markdownlint, SPDX/REUSE licensing under GPL-3.0-or-later.
- `localPipeline.sh` and a CI workflow that runs it unchanged.
- `scripts/bump-version.sh` to bump the version and open a CHANGELOG section.
