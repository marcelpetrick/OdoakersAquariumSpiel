// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * The tests as `npm run mutation` runs them: the same as in vite.config.ts, with longer time limits.
 *
 * Vitest reports a test that runs into its limit as failed, and Stryker takes a failed test for a
 * mutant that was noticed. With limits far above Stryker's own (`timeoutMS` in stryker.config.mjs),
 * Stryker is the one that stops a mutant which only runs too long, and reports it as a timeout.
 *
 * The reporter is named, because on GitHub Vitest would else add one that reports every noticed mutant
 * as an error of the run.
 */
import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vite.config.ts';

const LIMIT = 120_000;

export default mergeConfig(base, defineConfig({ test: { testTimeout: LIMIT, hookTimeout: LIMIT, reporters: ['default'] } }));
