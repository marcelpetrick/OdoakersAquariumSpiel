// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { BREED_POINTS, BREED_WEIGHT, MAX_PETS } from './balance';
import type { Emit, GameEvent } from './events';
import { pick } from './rng';
import { layEgg, petCount, type GameState } from './state';

/**
 * Feeding a lot brings more animals: every bite a pet eats earns points, and once there are enough,
 * a happy pet lays an egg of its own kind. A full tank stops the counting.
 */
export function stepBreeding(state: GameState, events: readonly GameEvent[], emit: Emit): void {
  for (const e of events) if (e.type === 'ate' && e.food !== 'red') state.fed += BREED_WEIGHT[e.food];
  if (petCount(state) >= MAX_PETS) {
    state.fed = Math.min(state.fed, BREED_POINTS);
    return;
  }
  if (state.fed < BREED_POINTS) return;
  const parents = state.animals.filter((a) => !a.wild && a.deadFor === null && a.mood === 'happy');
  if (parents.length === 0) return;
  const parent = pick(state, parents);
  state.fed -= BREED_POINTS;
  const egg = layEgg(state, parent.species, parent.pos);
  emit({ type: 'eggLaid', id: egg.id, species: egg.species });
}
