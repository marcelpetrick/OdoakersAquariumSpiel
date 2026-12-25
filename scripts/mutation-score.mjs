// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Add up the mutation reports of all shards, apply the 80 % gate and write the README badge.
 *
 *   node scripts/mutation-score.mjs [report-dir] [badge-dir]   (default reports/mutation, no badge)
 *
 * Reads every *.json below report-dir (written by `npm run mutation`) and adds the raw counts; it
 * never averages the scores of shards. Strict on purpose:
 *
 *   score = killed / (killed + survived + no coverage + timeout + ignored + compile errors + runtime errors)
 *
 * A timeout may be an endless loop or just a slow machine, so it is listed and never counts as
 * killed, also when it was Vitest's time limit that stopped the test and Stryker says "Killed". An ignored mutant counts like a survivor, so ignoring one cannot raise the score. Neither
 * can a crash: a mutant that ended in a compile or runtime error is listed and counts as not noticed.
 *
 * Every file in src/ must have been mutated exactly once and must have results, else the reports are
 * incomplete. Only the files in WITHOUT_MUTANTS may come without any.
 *
 * With badge-dir it writes mutation-score.json in the shields.io endpoint format, below the gate
 * too. Exit codes: 0 gate passed, 1 score below the gate, 2 reports missing or incomplete.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sourceFiles } from './mutation-shards.mjs';

const GATE = 80;
/** Files with nothing to mutate: Stryker leaves types and `as const` tables alone. */
const WITHOUT_MUTANTS = ['src/core/balance.ts', 'src/core/events.ts'];
const COLUMNS = ['Killed', 'Survived', 'NoCoverage', 'Timeout', 'Ignored', 'CompileError', 'RuntimeError'];

const dir = process.argv[2] ?? 'reports/mutation';
const out = process.argv[3];

function incomplete(reason) {
  console.error(`No mutation score: ${reason}`);
  process.exit(2);
}

const reports = existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((name) => String(name).endsWith('.json')) : [];
if (reports.length === 0) incomplete(`there is no report in ${dir}, run npm run mutation first`);

const firstLine = (text) => text.split('\n')[0];
/** Vitest's message for a test or hook that ran into its limit; Stryker takes it for a failed test. */
const TIME_LIMIT = /^(Test|Hook) timed out in \d+ms/;
const statusOf = (mutant) => (mutant.status === 'Killed' && TIME_LIMIT.test(mutant.statusReason ?? '') ? 'Timeout' : mutant.status);
const none = () => Object.fromEntries(COLUMNS.map((status) => [status, 0]));
const total = none();
const perFile = new Map();
const mutated = [];
const timeouts = [];
const crashes = [];
for (const name of reports) {
  const report = JSON.parse(readFileSync(join(dir, String(name)), 'utf8'));
  mutated.push(...report.config.mutate);
  for (const [file, { mutants }] of Object.entries(report.files)) {
    const counts = perFile.get(file) ?? none();
    perFile.set(file, counts);
    for (const mutant of mutants) {
      const status = statusOf(mutant);
      if (!(status in total)) incomplete(`a mutant in ${file} is "${status}"`);
      counts[status]++;
      total[status]++;
      const place = `${file}:${mutant.location.start.line} ${mutant.mutatorName}`;
      if (status === 'Timeout') timeouts.push(`${place} (${firstLine(mutant.statusReason ?? 'time limit reached')})`);
      if (status.endsWith('Error')) crashes.push(`${place} (${status}: ${firstLine(mutant.statusReason ?? 'no reason given')})`);
    }
  }
}

const expected = sourceFiles();
const missing = expected.filter((file) => !mutated.includes(file));
const extra = mutated.filter((file, i) => !expected.includes(file) || mutated.indexOf(file) !== i);
if (missing.length > 0) incomplete(`not mutated: ${missing.join(', ')}`);
if (extra.length > 0) incomplete(`mutated twice or not in src/: ${extra.join(', ')}`);

// Stryker only warns when it skips a file it was asked to mutate, so look at the results too.
const tested = (file) => Object.values(perFile.get(file) ?? {}).some((count) => count > 0);
const skipped = expected.filter((file) => !tested(file) && !WITHOUT_MUTANTS.includes(file));
const outdated = WITHOUT_MUTANTS.filter(tested);
if (skipped.length > 0) incomplete(`no results for: ${skipped.join(', ')}`);
if (outdated.length > 0) incomplete(`these have mutants now, take them off WITHOUT_MUTANTS: ${outdated.join(', ')}`);

const eligible = (counts) => COLUMNS.reduce((sum, status) => sum + counts[status], 0);
if (eligible(total) === 0) incomplete('no mutant was tested');

const percent = (counts) => (eligible(counts) === 0 ? 'n/a' : `${((counts.Killed / eligible(counts)) * 100).toFixed(2)} %`);
const row = (name, counts) => [name, percent(counts), ...COLUMNS.map((status) => counts[status])];
const rows = [
  ['File', 'Score', ...COLUMNS],
  ...[...perFile].sort(([a], [b]) => a.localeCompare(b)).map(([file, counts]) => row(file, counts)),
  row('All files', total),
];
const widths = rows[0].map((_, column) => Math.max(...rows.map((cells) => String(cells[column]).length)));
for (const cells of rows) {
  console.log(cells.map((cell, i) => (i === 0 ? String(cell).padEnd(widths[i]) : String(cell).padStart(widths[i]))).join('  '));
}
if (timeouts.length > 0) console.log(`\nTimeouts, not counted as killed:\n  ${timeouts.join('\n  ')}`);
if (crashes.length > 0) console.log(`\nCrashed, not counted as killed:\n  ${crashes.join('\n  ')}`);

// Compare the exact ratio, and round the badge down: it never claims more than was measured.
const passed = total.Killed * 100 >= GATE * eligible(total);
const shown = (Math.floor((total.Killed * 1000) / eligible(total)) / 10).toFixed(1);
console.log(`\nMutation score ${shown} % (${total.Killed}/${eligible(total)}), gate ${GATE} %: ${passed ? 'passed' : 'FAILED'}`);
if (out) {
  mkdirSync(out, { recursive: true });
  const badge = { schemaVersion: 1, label: 'mutation score', message: `${shown} %`, color: passed ? 'brightgreen' : 'orange' };
  writeFileSync(join(out, 'mutation-score.json'), `${JSON.stringify(badge)}\n`);
}
process.exitCode = passed ? 0 : 1;
