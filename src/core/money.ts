// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { ALLOWANCE, SELL, SHARK } from './balance';
import type { Emit } from './events';
import { isDeadShark } from './sharks';
import type { Animal, GameState, Shark } from './state';

/** The player's own living animals, which the shop buys. Wild thieves are nobody's to sell. */
export function sellable(state: GameState): Animal[] {
  return state.animals.filter((a) => !a.wild && a.deadFor === null);
}

/** Sharks floating belly up, which the shop buys for SHARK.value coins (F-31). */
export function sellableSharks(state: GameState): Shark[] {
  return state.sharks.filter(isDeadShark);
}

/** The shop's price for an animal: older and better fed animals are worth more. */
export function valueOf(animal: Animal): number {
  const minutes = Math.floor(animal.age / 60);
  const food = Math.floor(animal.eaten * SELL.perFood);
  return Math.min(SELL.max, SELL.base[animal.species] + minutes * SELL.perMinute + food);
}

/** Sell one of the player's animals or a dead shark; returns the coins paid, or 0 when it cannot be sold. */
export function sell(state: GameState, id: number, emit: Emit): number {
  const shark = sellableSharks(state).find((s) => s.id === id);
  if (shark) {
    state.sharks = state.sharks.filter((s) => s !== shark);
    state.coins += SHARK.value;
    emit({ type: 'sold', id, species: 'shark', coins: SHARK.value });
    return SHARK.value;
  }
  const animal = sellable(state).find((a) => a.id === id);
  if (!animal) return 0;
  const coins = valueOf(animal);
  state.animals = state.animals.filter((a) => a !== animal);
  state.coins += coins;
  emit({ type: 'sold', id, species: animal.species, coins });
  return coins;
}

/** A coin every ALLOWANCE.seconds, so running out of money never ends the game. */
export function stepAllowance(state: GameState, dt: number, emit: Emit): void {
  state.allowance += dt;
  while (state.allowance >= ALLOWANCE.seconds) {
    state.allowance -= ALLOWANCE.seconds;
    state.coins += ALLOWANCE.coins;
    emit({ type: 'allowance', coins: ALLOWANCE.coins });
  }
}
