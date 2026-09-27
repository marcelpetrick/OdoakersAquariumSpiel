// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { DIRT_SECONDS, ROT_DIRT } from './balance';
import type { Emit, GameEvent } from './events';
import type { Care, GameState } from './state';

/** The tank slowly gets dirty: algae on the glass, muck in the sand, cloudy water. */
export function stepCare(state: GameState, dt: number): void {
  const care = state.care;
  care.glass = Math.min(1, care.glass + dt / DIRT_SECONDS.glass);
  care.sand = Math.min(1, care.sand + dt / DIRT_SECONDS.sand);
  care.water = Math.min(1, care.water + dt / DIRT_SECONDS.water);
}

/** Rotting food leaves muck in the sand. */
export function soilSand(state: GameState, events: readonly GameEvent[]): void {
  const rotted = events.filter((e) => e.type === 'foodRotted').length;
  state.care.sand = Math.min(1, state.care.sand + rotted * ROT_DIRT);
}

/** Scrub the glass and wash the sand. */
export function clean(state: GameState, emit: Emit): void {
  state.care.glass = 0;
  state.care.sand = 0;
  emit({ type: 'cleaned' });
}

/** Pour in fresh water. */
export function changeWater(state: GameState, emit: Emit): void {
  state.care.water = 0;
  emit({ type: 'waterChanged' });
}

/** The dirtiest part decides how the animals feel about their home. */
export function dirtiness(care: Care): number {
  return Math.max(care.glass, care.sand, care.water);
}
