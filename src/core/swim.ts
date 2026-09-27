// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { EAT_DISTANCE, FULL_HUNGER, HUNGER_SECONDS, SAD_SPEED, SAND_Y, SPECIES, TANK, THIEF_SPEED } from './balance';
import type { Emit } from './events';
import { canEat, eat } from './food';
import { isAlive } from './mood';
import { distance, moveTowards } from './geometry';
import { range } from './rng';
import type { Animal, Food, GameState, Vec3 } from './state';

/** Height at which walkers (crabs) move: standing on the sand. */
export const WALK_Y = SAND_Y + 0.25;

export function speedOf(animal: Animal): number {
  const speed = animal.temper === 'thief' ? THIEF_SPEED : SPECIES[animal.species].speed;
  return animal.mood === 'happy' ? speed : speed * SAD_SPEED;
}

/** A new place to wander to: anywhere in the water for swimmers, somewhere on the sand for crabs. */
export function wanderTarget(state: GameState, animal: Animal): Vec3 {
  const x = range(state, TANK.minX + 0.8, TANK.maxX - 0.8);
  const z = range(state, TANK.minZ + 0.5, TANK.maxZ - 0.5);
  const y = SPECIES[animal.species].swims ? range(state, SAND_Y + 1, TANK.maxY - 0.7) : WALK_Y;
  return { x, y, z };
}

function nearestFood(state: GameState, animal: Animal): Food | undefined {
  const swims = SPECIES[animal.species].swims;
  let best: Food | undefined;
  let bestDistance = Infinity;
  for (const food of state.food) {
    if (!canEat(food, swims)) continue;
    const d = distance(animal.pos, food.pos);
    if (d < bestDistance) {
      best = food;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * Every animal gets hungrier, swims (or walks) to the nearest food it can eat when it is hungry,
 * and otherwise wanders around the tank on its own.
 */
export function stepAnimals(state: GameState, dt: number, emit: Emit): void {
  for (const animal of state.animals) {
    // Dead animals float up (mood.ts); chased thieves walk out on their own (crabs.ts).
    if (!isAlive(animal) || animal.leaving) continue;
    animal.age += dt;
    animal.hunger = Math.min(1, animal.hunger + dt / HUNGER_SECONDS);
    const food = animal.hunger > FULL_HUNGER ? nearestFood(state, animal) : undefined;
    if (food) {
      animal.target = SPECIES[animal.species].swims ? { ...food.pos } : { x: food.pos.x, y: WALK_Y, z: food.pos.z };
      moveTowards(animal.pos, animal.target, speedOf(animal) * dt);
      if (distance(animal.pos, food.pos) <= EAT_DISTANCE) eat(state, animal, food, emit);
      continue;
    }
    if (moveTowards(animal.pos, animal.target, speedOf(animal) * dt)) animal.target = wanderTarget(state, animal);
  }
}
