// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { DEATH_NEGLECT, FADE_SECONDS, RECOVER_RATE, SAD_AT, WARN_NEGLECT } from './balance';
import { dirtiness } from './care';
import type { Emit } from './events';
import type { Animal, GameState, Mood } from './state';

export function isAlive(animal: Animal): boolean {
  return animal.deadFor === null;
}

/**
 * Hunger or a dirty tank make an animal sad; staying sad builds up neglect, and a very long
 * neglect lets it die. Care makes it happy again, and it slowly forgets the bad time.
 * Wild thieves are not the player's animals and do not take part.
 */
export function stepMood(state: GameState, dt: number, emit: Emit): void {
  const dirt = dirtiness(state.care);
  for (const animal of state.animals) {
    if (animal.wild) continue;
    if (!isAlive(animal)) {
      animal.deadFor = (animal.deadFor ?? 0) + dt;
      animal.pos.y += dt * 0.6;
      continue;
    }
    const sad = animal.hunger >= SAD_AT || dirt >= SAD_AT;
    animal.neglect = sad ? animal.neglect + dt : Math.max(0, animal.neglect - dt * RECOVER_RATE);
    if (animal.neglect >= DEATH_NEGLECT) {
      animal.deadFor = 0;
      emit({ type: 'died', id: animal.id, species: animal.species });
      continue;
    }
    const mood: Mood = animal.neglect >= WARN_NEGLECT ? 'verySad' : sad ? 'sad' : 'happy';
    if (mood !== animal.mood) {
      animal.mood = mood;
      emit({ type: 'moodChanged', id: animal.id, mood });
    }
  }
  state.animals = state.animals.filter((a) => (a.deadFor ?? 0) < FADE_SECONDS);
}
