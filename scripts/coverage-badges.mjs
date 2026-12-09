// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Turn the measured coverage into shields.io endpoint badges.
 *
 *   npm run coverage && node scripts/coverage-badges.mjs [out-dir]   (default dist/badges)
 *
 * Reads coverage/coverage-summary.json (written by `npm run coverage`) and writes
 * line-coverage.json and branch-coverage.json in the shields.io endpoint format
 * (https://shields.io/badges/endpoint-badge). The Pages workflow publishes them next to the game,
 * and the README badges read them from there, so they always show the coverage of the latest push
 * to main without committing anything back. The colour is green at the 99 % gate and above, orange
 * below it. Exit code 2 when the summary is missing.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const summary = 'coverage/coverage-summary.json';
const out = process.argv[2] ?? 'dist/badges';
const GATE = 99;

if (!existsSync(summary)) {
  console.error(`${summary} is missing: run npm run coverage first`);
  process.exit(2);
}
const { total } = JSON.parse(readFileSync(summary, 'utf8'));
mkdirSync(out, { recursive: true });
for (const [file, label, metric] of [
  ['line-coverage.json', 'line coverage', total.lines],
  ['branch-coverage.json', 'branch coverage', total.branches],
]) {
  // Round down, so the badge never claims more than was measured.
  const pct = Math.floor((metric.covered / metric.total) * 1000) / 10;
  const badge = { schemaVersion: 1, label, message: `${pct.toFixed(1)} %`, color: pct >= GATE ? 'brightgreen' : 'orange' };
  writeFileSync(join(out, file), `${JSON.stringify(badge)}\n`);
  console.log(`${file}: ${badge.message} (${metric.covered}/${metric.total})`);
}
