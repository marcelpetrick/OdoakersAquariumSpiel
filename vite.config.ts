// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    // Babylon.js is large even when imported module by module; warn only above the real bundle size.
    chunkSizeWarningLimit: 1600,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'text', 'html', 'lcov', 'json-summary'],
      reportsDirectory: 'coverage',
      // The rules core and the DOM-free UI logic are unit tested. `src/render`, `src/ui/view.ts`,
      // `src/audio.ts` and `src/app.ts` need a GPU context, the DOM or Web Audio and are covered by
      // the Playwright suite in `e2e/` instead.
      include: ['src/core/**/*.ts', 'src/logic/**/*.ts'],
      thresholds: { statements: 95, branches: 95, functions: 95, lines: 95 },
    },
  },
});
