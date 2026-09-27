// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Seeded pseudo random numbers (mulberry32). The seed lives in the game state, so a saved game
 * continues the same sequence and tests are deterministic.
 */
export interface Seeded {
  seed: number;
}

/** Next number in [0, 1); advances `holder.seed`. */
export function random(holder: Seeded): number {
  holder.seed = (holder.seed + 0x6d2b79f5) >>> 0;
  let t = holder.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Uniform number in [min, max). */
export function range(holder: Seeded, min: number, max: number): number {
  return min + random(holder) * (max - min);
}

/** One element of a non-empty list. */
export function pick<T>(holder: Seeded, items: readonly T[]): T {
  const item = items[Math.floor(random(holder) * items.length)];
  if (item === undefined) throw new Error('pick() needs a non-empty list');
  return item;
}
