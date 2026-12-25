// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Which source files a mutation run changes: all of them, or one shard of them.
 *
 * Used by stryker.config.mjs (what to mutate) and scripts/mutation-score.mjs (was everything
 * mutated?). The files are read from src/, so a new file is mutated without being listed anywhere.
 * A shard "2/8" is the second of eight parts. The largest files are dealt out first, each to the part
 * that has the least so far; every file is in exactly one part.
 */
import { readdirSync, statSync } from 'node:fs';

/** Every TypeScript file below src/, sorted, with forward slashes. */
export function sourceFiles() {
  return readdirSync('src', { recursive: true })
    .map((name) => `src/${String(name).replaceAll('\\', '/')}`)
    .filter((file) => file.endsWith('.ts'))
    .sort();
}

/** The files of one shard ("2/8"), or all files when no shard is given. */
export function shardFiles(shard) {
  const files = sourceFiles();
  if (!shard) return files;
  const [index, count] = shard.split('/').map(Number);
  if (!Number.isInteger(index) || !Number.isInteger(count) || index < 1 || index > count) {
    throw new Error(`"${shard}" is not a shard: use for example 2/8`);
  }
  const parts = Array.from({ length: count }, () => ({ size: 0, files: [] }));
  const bySize = files.map((file) => ({ file, size: statSync(file).size })).sort((a, b) => b.size - a.size);
  for (const { file, size } of bySize) {
    const smallest = parts.reduce((least, part) => (part.size < least.size ? part : least));
    smallest.files.push(file);
    smallest.size += size;
  }
  return parts[index - 1].files;
}
