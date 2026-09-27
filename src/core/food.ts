// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { BREED_WEIGHT, COINS_FOR, FILL, FOOD_ROT_SECONDS, PELLETS_PER_PORTION, SAND_Y, SINK_SPEED, TANK } from './balance';
import type { Emit } from './events';
import { clamp } from './geometry';
import { range } from './rng';
import { newId, type Animal, type Food, type FoodKind, type GameState } from './state';

/** Food drops in at the water surface around `x`, spread a little so several animals get a bite. */
export function dropFood(state: GameState, kind: FoodKind, x: number): Food[] {
  const count = kind === 'pellet' ? PELLETS_PER_PORTION : 1;
  const dropped: Food[] = [];
  for (let i = 0; i < count; i++) {
    const food: Food = {
      id: newId(state),
      kind,
      pos: { x: clamp(x + range(state, -2, 2), TANK.minX + 0.5, TANK.maxX - 0.5), y: TANK.maxY - 0.2, z: range(state, -1.5, 1.5) },
      onSandFor: 0,
    };
    state.food.push(food);
    dropped.push(food);
  }
  return dropped;
}

export function isOnSand(food: Food): boolean {
  return food.pos.y <= SAND_Y;
}

/** Can an animal eat this piece? Red and blue food are not eaten, and crabs only reach food on the sand. */
export function canEat(food: Food, swims: boolean): boolean {
  return food.kind !== 'red' && food.kind !== 'blue' && (swims || isOnSand(food));
}

/** Sink food to the sand; food that lay there too long rots away. */
export function stepFood(state: GameState, dt: number, emit: Emit): void {
  state.food = state.food.filter((food) => {
    if (!isOnSand(food)) {
      food.pos.y = Math.max(SAND_Y, food.pos.y - SINK_SPEED[food.kind] * dt);
      return true;
    }
    food.onSandFor += dt;
    if (food.onSandFor < FOOD_ROT_SECONDS) return true;
    emit({ type: 'foodRotted', id: food.id });
    return false;
  });
}

/** `animal` eats `food`: nice animals get fuller and pay coins, thieves just steal it. */
export function eat(state: GameState, animal: Animal, food: Food, emit: Emit): void {
  state.food = state.food.filter((f) => f !== food);
  if (food.kind === 'red' || food.kind === 'blue') return;
  animal.hunger = Math.max(0, animal.hunger - FILL[food.kind]);
  animal.eaten += BREED_WEIGHT[food.kind];
  if (animal.temper === 'thief') {
    emit({ type: 'stolen', id: animal.id, food: food.kind });
    return;
  }
  const coins = COINS_FOR[food.kind];
  state.coins += coins;
  emit({ type: 'ate', id: animal.id, food: food.kind, coins });
}
