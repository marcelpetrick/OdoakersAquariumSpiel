// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { TEMPER_SWITCH } from './balance';
import type { Emit } from './events';
import type { Animal, Egg, GameState } from './state';

/** Count every egg down; a finished egg turns into its animal at the same spot. */
export function stepEggs(state: GameState, dt: number, emit: Emit): void {
  const waiting: Egg[] = [];
  for (const egg of state.eggs) {
    egg.hatchIn -= dt;
    if (egg.hatchIn > 0) {
      waiting.push(egg);
      continue;
    }
    const animal = hatch(egg);
    state.animals.push(animal);
    emit({ type: 'hatched', id: animal.id, species: animal.species });
  }
  state.eggs = waiting;
}

/** The animal keeps the egg's id, so the renderer can play the hatching at the right place. */
function hatch(egg: Egg): Animal {
  // A freshly hatched crab from the red egg starts as the cheeky thief it mostly is.
  const temper = egg.species === 'crab' ? 'thief' : 'nice';
  return {
    id: egg.id,
    species: egg.species,
    temper,
    wild: false,
    pos: { ...egg.pos },
    target: { ...egg.pos },
    hunger: 0.3,
    mood: 'happy',
    neglect: 0,
    deadFor: null,
    temperIn: TEMPER_SWITCH.thief.max,
    leaving: false,
    age: 0,
    eaten: 0,
  };
}
