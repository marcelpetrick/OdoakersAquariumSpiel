// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineConfig } from '@playwright/test';

/** Set BASE_URL to test a running server instead, e.g. the Docker container (scripts/docker-smoke.sh). */
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  // The page shows a change with its next frame, and one frame of software WebGL can take many seconds on
  // a busy machine. The game's clock stands still in nearly all tests, so a longer wait hides nothing.
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  // One retry: the suite is deterministic, but the browser occasionally loses the dev server to a
  // network change, and that says nothing about the game.
  retries: 1,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: external ?? 'http://localhost:4187',
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npm run preview',
        url: 'http://localhost:4187',
        // The suite always builds and serves what it is about to test: reusing a server that happens to
        // be on the port would certify a stale `dist/` (or another project's game) and report it green.
        // The port is our own, away from Vite's default 4173 that sibling projects use.
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
