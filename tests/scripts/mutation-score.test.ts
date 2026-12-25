// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = resolve('scripts/mutation-score.mjs');
let project: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), 'mutation-score-'));
  mkdirSync(join(project, 'src/core'), { recursive: true });
  writeFileSync(join(project, 'src/a.ts'), '');
  writeFileSync(join(project, 'src/core/b.ts'), '');
  writeFileSync(join(project, 'src/styles.css'), '');
});

afterEach(() => {
  rmSync(project, { recursive: true });
});

type Counts = Record<string, number>;

/** Write the report of one shard, the way Stryker's JSON reporter does. */
function shard(name: string, mutate: string[], files: Record<string, Counts>): void {
  const mutants = (counts: Counts) =>
    Object.entries(counts).flatMap(([status, count]) =>
      Array.from({ length: count }, () => ({ status, mutatorName: 'BooleanLiteral', location: { start: { line: 7, column: 1 } } })),
    );
  const report = { config: { mutate }, files: Object.fromEntries(Object.entries(files).map(([file, counts]) => [file, { mutants: mutants(counts) }])) };
  mkdirSync(join(project, 'reports/mutation', name), { recursive: true });
  writeFileSync(join(project, 'reports/mutation', name, 'mutation.json'), JSON.stringify(report));
}

function score(): { status: number | null; output: string; badge: unknown } {
  const run = spawnSync(process.execPath, [SCRIPT, 'reports/mutation', 'badges'], { cwd: project, encoding: 'utf8' });
  const badge = join(project, 'badges/mutation-score.json');
  return { status: run.status, output: run.stdout + run.stderr, badge: existsSync(badge) ? JSON.parse(readFileSync(badge, 'utf8')) : null };
}

describe('the mutation gate', () => {
  it('adds up the mutants of all shards instead of averaging their scores', () => {
    shard('1', ['src/a.ts'], { 'src/a.ts': { Killed: 89, Survived: 1 } });
    shard('2', ['src/core/b.ts'], { 'src/core/b.ts': { Killed: 1, Survived: 9 } });
    const { status, output, badge } = score();
    expect(output).toContain('Mutation score 90.0 % (90/100), gate 80 %: passed');
    expect(status).toBe(0);
    expect(badge).toEqual({ schemaVersion: 1, label: 'mutation score', message: '90.0 %', color: 'brightgreen' });
  });

  it('passes at exactly 80 % and fails just below, never rounding up', () => {
    shard('1', ['src/a.ts', 'src/core/b.ts'], { 'src/a.ts': { Killed: 700, Survived: 200 }, 'src/core/b.ts': { Killed: 100 } });
    expect(score().status).toBe(0);
    shard('1', ['src/a.ts', 'src/core/b.ts'], { 'src/a.ts': { Killed: 7899, Survived: 2001 }, 'src/core/b.ts': { Killed: 100 } });
    const { status, output, badge } = score();
    expect(status).toBe(1);
    expect(output).toContain('Mutation score 79.9 % (7999/10000), gate 80 %: FAILED');
    expect(badge).toMatchObject({ message: '79.9 %', color: 'orange' });
  });

  it.each(['Survived', 'NoCoverage', 'Timeout', 'Ignored', 'RuntimeError', 'CompileError'])('counts %s against the score', (kind) => {
    shard('1', ['src/a.ts', 'src/core/b.ts'], { 'src/a.ts': { Killed: 2, [kind]: 1 }, 'src/core/b.ts': { Killed: 1 } });
    const { status, output } = score();
    expect(output).toContain('Mutation score 75.0 % (3/4)');
    expect(status).toBe(1);
  });

  it('lists every timeout with its place', () => {
    shard('1', ['src/a.ts', 'src/core/b.ts'], { 'src/a.ts': { Killed: 1 }, 'src/core/b.ts': { Killed: 9, Timeout: 1 } });
    expect(score().output).toContain('Timeouts, not counted as killed:\n  src/core/b.ts:7 BooleanLiteral');
  });

  it('lists every mutant that crashed, so a broken shard cannot raise the score', () => {
    shard('1', ['src/a.ts'], { 'src/a.ts': { Killed: 4, Survived: 1 } });
    shard('2', ['src/core/b.ts'], { 'src/core/b.ts': { RuntimeError: 4, CompileError: 1 } });
    const { status, output, badge } = score();
    expect(status).toBe(1);
    expect(output).toContain('Mutation score 40.0 % (4/10), gate 80 %: FAILED');
    expect(output).toContain('Crashed, not counted as killed:\n  src/core/b.ts:7 BooleanLiteral (RuntimeError: no reason given)');
    expect(output).toContain('src/core/b.ts:7 BooleanLiteral (CompileError: no reason given)');
    expect(badge).toMatchObject({ message: '40.0 %', color: 'orange' });
  });

  it.each([
    ['a shard is missing', ['src/a.ts'], 'not mutated: src/core/b.ts'],
    ['a file was mutated twice', ['src/a.ts', 'src/a.ts', 'src/core/b.ts'], 'mutated twice or not in src/: src/a.ts'],
    ['a file is not part of the game', ['src/a.ts', 'src/core/b.ts', 'tests/c.ts'], 'mutated twice or not in src/: tests/c.ts'],
  ])('gives no score when %s', (_, mutate, reason) => {
    shard('1', mutate, { 'src/a.ts': { Killed: 10 }, 'src/core/b.ts': { Killed: 10 } });
    const { status, output, badge } = score();
    expect(status).toBe(2);
    expect(output).toContain(`No mutation score: ${reason}`);
    expect(badge).toBeNull();
  });

  it('gives no score for an unfinished run, one without mutants, or none at all', () => {
    expect(score()).toMatchObject({ status: 2, badge: null });
    shard('1', ['src/a.ts', 'src/core/b.ts'], {});
    expect(score()).toMatchObject({ status: 2, badge: null });
    shard('1', ['src/a.ts', 'src/core/b.ts'], { 'src/a.ts': { Killed: 10, Pending: 1 }, 'src/core/b.ts': { Killed: 1 } });
    expect(score()).toMatchObject({ status: 2, badge: null });
  });

  it.each([
    ['has no entry', {}],
    ['has an entry without mutants', { 'src/core/b.ts': {} }],
  ])('gives no score when a file it asked for %s in the results', (_, rest) => {
    shard('1', ['src/a.ts', 'src/core/b.ts'], { 'src/a.ts': { Killed: 10 }, ...rest });
    const { status, output, badge } = score();
    expect(status).toBe(2);
    expect(output).toContain('No mutation score: no results for: src/core/b.ts');
    expect(badge).toBeNull();
  });

  it('knows the files with nothing to mutate, and notices when that changes', () => {
    writeFileSync(join(project, 'src/core/events.ts'), '');
    const all = ['src/a.ts', 'src/core/b.ts', 'src/core/events.ts'];
    const results = { 'src/a.ts': { Killed: 9 }, 'src/core/b.ts': { Killed: 1 } };
    shard('1', all, results);
    expect(score().output).toContain('Mutation score 100.0 % (10/10), gate 80 %: passed');
    shard('1', all, { ...results, 'src/core/events.ts': { Survived: 1 } });
    const { status, output } = score();
    expect(status).toBe(2);
    expect(output).toContain('take them off WITHOUT_MUTANTS: src/core/events.ts');
  });
});

describe('the shards', () => {
  const files = (shard: string) => {
    const code = `import { shardFiles } from ${JSON.stringify(resolve('scripts/mutation-shards.mjs'))}; console.log(JSON.stringify(shardFiles(process.argv[1])))`;
    const run = spawnSync(process.execPath, ['--input-type=module', '--eval', code, '--', shard], { encoding: 'utf8' });
    return run.status === 0 ? (JSON.parse(run.stdout) as string[]) : run.stderr;
  };

  it('together hold every source file exactly once', () => {
    const all = files('');
    expect(all).toContain('src/app.ts');
    expect(all).toContain('src/core/balance.ts');
    const parts = ['1/4', '2/4', '3/4', '4/4'].flatMap(files);
    expect(parts.sort()).toEqual(all);
  });

  it.each(['0/4', '5/4', '2', 'x/y'])('refuse "%s"', (shard) => {
    expect(files(shard)).toContain('is not a shard');
  });
});
