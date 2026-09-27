// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Size budget for the built game in dist/, so a careless import cannot quietly double what a phone
 * has to download.
 *
 *   npm run build && node scripts/bundle-budget.mjs      (or: npm run budget)
 *
 * Checks the total size of dist/, gzipped as the web server sends it, and the largest JavaScript
 * file. The limits sit about 10 % above the size at the time they were last raised; raise them on
 * purpose, in the same commit as the change that needs it. Exit code 1 when a limit is exceeded,
 * 2 when dist/ is missing.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET = {
  /** Everything in dist/, gzipped, in bytes. */
  totalGzip: 475_000,
  /** The largest single JavaScript file, uncompressed, in bytes. */
  largestJs: 1_260_000,
};

const dist = 'dist';
if (!existsSync(dist)) {
  console.error('dist/ is missing: run npm run build first');
  process.exit(2);
}

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const sizes = files(dist).map((path) => {
  const data = readFileSync(path);
  return { path: relative(dist, path), raw: data.length, gzip: gzipSync(data, { level: 9 }).length };
});
const totalGzip = sizes.reduce((sum, f) => sum + f.gzip, 0);
const largest = sizes.filter((f) => f.path.endsWith('.js')).sort((a, b) => b.raw - a.raw)[0] ?? { path: '-', raw: 0 };

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KiB`;
const checks = [
  { name: 'dist/ gzipped', value: totalGzip, limit: BUDGET.totalGzip },
  { name: `largest JS (${largest.path})`, value: largest.raw, limit: BUDGET.largestJs },
];
let failed = false;
for (const check of checks) {
  const ok = check.value <= check.limit;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'OVER'} ${check.name}: ${kb(check.value)} of ${kb(check.limit)} (${Math.round((check.value / check.limit) * 100)} %)`);
}
process.exit(failed ? 1 : 0);
