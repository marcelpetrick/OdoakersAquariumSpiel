# AGENTS.md

Guidance for coding agents (and humans) working on Odoakers Aquarium.

## Project

A cute 3D aquarium game for children that runs in the browser, on phones too. The requirements
live in [`docs/visions.md`](docs/visions.md) (German, with IDs F-01 …), their status in
[`docs/tasks.md`](docs/tasks.md), open questions and working assumptions in
[`docs/FRAGENKATALOG.md`](docs/FRAGENKATALOG.md).

- Stack: TypeScript (strict, `noUncheckedIndexedAccess`), Babylon.js 9 (`@babylonjs/core`), Vite 8,
  Vitest 5, Playwright on Google Chrome; ESLint (typescript-eslint type-checked), Prettier,
  Stylelint, markdownlint. Dependencies are pinned to exact versions. Same stack as AlliumAssault.
- Player-facing language is German; English exists via `?lang=en`. Code, comments, commits and
  CHANGELOG are English.
- Children are the audience: big touch targets, few words, no ads, no tracking, no external
  requests, gentle presentation of sadness and death, quiet sounds.

## Layout

| Path                  | Contents                                                                                               | Rule                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `src/core/`           | Game rules: home and tanks, eggs, swimming, food, boy, care, mood, breeding, crabs, sharks, shop, save | Pure TypeScript — no Babylon, no DOM. Unit tested, ≥ 99 %.       |
| `src/core/balance.ts` | Every tuning number                                                                                    | Values follow the question catalogue's assumptions               |
| `src/logic/`          | DOM-free interface logic: i18n, hotkeys, HUD model and hints, zoom limits                              | Unit tested                                                      |
| `src/render/`         | Babylon.js scene: room, one stand per tank, animals, sharks, boy, items                                | Reads core state, never changes rules                            |
| `src/ui/`             | HTML/CSS overlay: status bar, buttons, shop, menu, hints                                               | Shows state, reports commands                                    |
| `src/audio.ts`        | Web Audio synthesizer; no audio files                                                                  |                                                                  |
| `src/app.ts`          | Frame loop, commands, events → sounds and hints, autosave, `window.__aquarium` test hook               |                                                                  |
| `tests/`              | Vitest unit and integration tests; `tests/support/` replaces the GPU, the DOM and Web Audio            | Assert behaviour; read every snapshot change before accepting it |
| `e2e/`                | Playwright tests; `@smoke` ones also run against the Docker image                                      | Every user-visible feature gets an E2E test                      |
| `scripts/`            | Pipeline helpers, see README "Skripte"                                                                 | Every script documents itself in its header                      |
| `docker/`             | nginx configuration of the image                                                                       |                                                                  |

The core emits `GameEvent`s; the interface and sounds consume them. The renderer reads the state
every frame. `src/core` never holds a sentence: player-facing text goes through `t()` in
`src/logic/i18n.ts`, and a new key goes into both catalogues (a test checks).

## Commands

```bash
npm ci
npm run dev                     # http://localhost:5173
npm run lint                    # ESLint, Prettier, Stylelint, markdownlint, SPDX, ShellCheck
npm run typecheck
npm test                        # Vitest
npm run coverage                # with the 99 % gate
npm run knip                    # unused files, exports and dependencies
npm run e2e                     # Playwright, builds and serves on :4187
npm run a11y                    # axe-core accessibility checks (Playwright, tagged @a11y)
npm run budget                  # size budget for dist/ (after npm run build)
node scripts/perf.mjs --help    # measures draw calls, CPU time and memory; see README "Leistung messen"
npm run mutation                # Stryker over src/, hours; read "Mutation tests" below first
./localPipeline.sh --noRun      # everything CI runs: also hadolint, actionlint, audit, Docker
npm run screenshots -- http://localhost:4187   # README screenshots from a preview build
```

## Working rules

- **Green commits:** every commit passes the pipeline. `scripts/commit.sh [--full] "<message>"`
  formats, verifies, commits and pushes; use `--full` for anything the browser or Docker sees.
- **Versioning:** every commit bumps the version with `scripts/bump-version.sh` (patch for fixes,
  docs, tooling; minor for features) and adds the matching CHANGELOG section.
- **Commits:** small, atomic, Conventional Commits (`feat(core): …`, `fix(render): …`, `docs: …`)
  with a body saying why.
- **Tasks:** update `docs/tasks.md` when a requirement is added or done.
- **Quality gates:** coverage stays ≥ 99 % for lines, branches, statements and functions over all of `src/` (never lower the threshold or exclude a file);
  new UI must pass `npm run a11y`; a bigger bundle means raising the budget in
  `scripts/bundle-budget.mjs` on purpose, in the same commit.
- **Mutation tests:** the score over all of `src/` stays ≥ 80 % (`.github/workflows/mutation.yml`, every push
  to `main`). Never exclude a file, ignore a mutant or lower the gate: write a test that notices.
  A mutant is code nobody wrote, so on a developer machine always start them in a process namespace of
  their own: `unshare --user --map-current-user --pid --fork --kill-child --mount-proc npm run mutation`,
  one part with `MUTATION_SHARD=3/8`. If that is not possible, leave it to CI. Never let `src/` or a test
  signal processes.
- **E2E in headless Chrome** renders at a few frames per second: drive time through
  `window.__aquarium` (`advance`, `command`, `buy`, `state`) instead of waiting. `open()` in `e2e/support.ts`
  stops the page's clock, so nothing hatches, fades or runs out between two steps on a slow machine; only a
  test about real time, or one with axe, which needs timers, opens the game with `{ clock: 'running' }`.
- **Babylon imports:** always from the symbol's own module, never from the package root.
- **Licensing:** every file carries SPDX headers (GPL-3.0-or-later) or is covered by `REUSE.toml`;
  `npm run spdx:fix` adds them.
- **Releases:** tag `vX.Y.Z` matching `package.json` and push the tag; the release and Docker
  workflows do the rest.
