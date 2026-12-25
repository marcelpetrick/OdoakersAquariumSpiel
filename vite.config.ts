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
    // Loading Babylon.js takes seconds on a busy machine; no test waits for real time to pass.
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'text', 'html', 'lcov', 'json-summary'],
      reportsDirectory: 'coverage',
      // Everything the game is made of. The views, the interface and the sounds run on stand-ins for
      // the GPU, the DOM and Web Audio, see `tests/support/`.
      include: ['src/**/*.ts'],
      thresholds: { statements: 99, branches: 99, functions: 99, lines: 99 },
    },
  },
});
