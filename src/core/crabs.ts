// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { CRAB_CLEAN_SECONDS, MAX_THIEVES, RED_CALM_SECONDS, TANK, TEMPER_SWITCH, THIEF_ARRIVAL } from './balance';
import type { Emit } from './events';
import { moveTowards } from './geometry';
import { random, range } from './rng';
import { newId, type Animal, type GameState } from './state';
import { speedOf, WALK_Y } from './swim';

export function isWildThief(animal: Animal): boolean {
  return animal.wild && animal.species === 'crab';
}

function ownCrabs(state: GameState): Animal[] {
  return state.animals.filter((a) => a.species === 'crab' && !a.wild && a.deadFor === null);
}

/** A wild thief crab (red) sneaks in from the left or right edge of the sand. */
export function spawnThief(state: GameState): Animal {
  const x = random(state) < 0.5 ? TANK.minX : TANK.maxX;
  const pos = { x, y: WALK_Y, z: range(state, TANK.minZ + 0.5, TANK.maxZ - 0.5) };
  const thief: Animal = {
    id: newId(state),
    species: 'crab',
    temper: 'thief',
    wild: true,
    pos,
    target: { x: x * 0.6, y: WALK_Y, z: pos.z },
    hunger: 1,
    mood: 'happy',
    neglect: 0,
    deadFor: null,
    temperIn: 0,
    leaving: false,
    age: 0,
    eaten: 0,
  };
  state.animals.push(thief);
  return thief;
}

/**
 * Crab business: wild thieves arrive now and then as long as the player has animals, the own crab
 * switches between nice (light red) and thief (red), nice crabs tidy the sand, and chased thieves
 * walk out of the tank.
 */
export function stepCrabs(state: GameState, dt: number, emit: Emit): void {
  const thieves = state.animals.filter(isWildThief).length;
  const hasPets = state.animals.some((a) => !a.wild);
  const redInTank = state.food.some((f) => f.kind === 'red');
  state.thiefIn -= dt;
  if (state.thiefIn <= 0) {
    state.thiefIn = range(state, THIEF_ARRIVAL.min, THIEF_ARRIVAL.max);
    if (hasPets && thieves < MAX_THIEVES && !redInTank) emit({ type: 'thiefArrived', id: spawnThief(state).id });
  }

  for (const crab of ownCrabs(state)) {
    crab.temperIn -= dt;
    if (crab.temperIn > 0) continue;
    crab.temper = crab.temper === 'nice' ? 'thief' : 'nice';
    const stay = TEMPER_SWITCH[crab.temper];
    crab.temperIn = range(state, stay.min, stay.max);
    emit({ type: 'temperChanged', id: crab.id, temper: crab.temper });
  }

  const helpers = ownCrabs(state).filter((c) => c.temper === 'nice').length;
  state.care.sand = Math.max(0, state.care.sand - (helpers * dt) / CRAB_CLEAN_SECONDS);

  state.animals = state.animals.filter((animal) => {
    if (!animal.leaving) return true;
    if (!moveTowards(animal.pos, animal.target, speedOf(animal) * dt)) return true;
    emit({ type: 'thiefLeft', id: animal.id });
    return false;
  });
}

/** Red food: every wild thief runs for the nearest edge, and the own crab calms down for a while. */
export function chaseThieves(state: GameState, emit: Emit): void {
  let count = 0;
  for (const animal of state.animals) {
    if (!isWildThief(animal) || animal.leaving) continue;
    animal.leaving = true;
    animal.target = { x: animal.pos.x < 0 ? TANK.minX : TANK.maxX, y: WALK_Y, z: animal.pos.z };
    count++;
  }
  for (const crab of ownCrabs(state)) {
    if (crab.temper === 'thief') {
      crab.temper = 'nice';
      emit({ type: 'temperChanged', id: crab.id, temper: 'nice' });
    }
    crab.temperIn = Math.max(crab.temperIn, RED_CALM_SECONDS);
  }
  state.thiefIn = Math.max(state.thiefIn, THIEF_ARRIVAL.min);
  emit({ type: 'thievesFled', count });
}
