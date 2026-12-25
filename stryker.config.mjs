// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Mutation testing: Stryker breaks the code in src/ in many small ways and checks that a test fails.
 *
 *   npm run mutation                       everything (hours on one machine)
 *   MUTATION_SHARD=2/8 npm run mutation    the second of eight parts, as CI runs them
 *   npm run mutation:score                 add up the reports and apply the gate
 *
 * On a developer machine always run it in a process namespace of its own, see AGENTS.md.
 * Nothing is left out: no file is excluded and static mutants are tested too. The gate is in
 * scripts/mutation-score.mjs, because it needs the counts of all shards together.
 */
import { shardFiles } from './scripts/mutation-shards.mjs';

export default {
  mutate: shardFiles(process.env.MUTATION_SHARD),
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  // The usual tests, with Vitest's own time limits out of the way.
  vitest: { configFile: 'vitest.mutation.config.mjs' },
  coverageAnalysis: 'perTest',
  ignoreStatic: false,
  concurrency: Number(process.env.MUTATION_CONCURRENCY ?? 2),
  // Generous, so that a slow machine is not mistaken for an endless loop.
  timeoutMS: 30_000,
  dryRunTimeoutMinutes: 15,
  reporters: ['clear-text', 'json'],
  clearTextReporter: { allowColor: false, logTests: false, reportTests: false, reportScoreTable: true },
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  tempDirName: '.stryker-tmp',
};
