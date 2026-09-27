// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { LAID_EGG_HATCH, SAND_Y, START_COINS, START_HATCH_TIMES, START_STOCK } from './balance';
import type { Seeded } from './rng';

export type Species = 'crab' | 'fish' | 'turtle';
/** A crab is either a nice helper (light red) or a food thief (red). Fish and turtles are always nice. */
export type Temper = 'nice' | 'thief';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Animal {
  id: number;
  species: Species;
  temper: Temper;
  /** Came into the tank on its own (a thief crab), not hatched from the player's egg. */
  wild: boolean;
  pos: Vec3;
  /** Where the animal is heading; renderers turn it to face this way. */
  target: Vec3;
}

export interface Egg {
  id: number;
  species: Species;
  pos: Vec3;
  /** Seconds until it hatches. */
  hatchIn: number;
}

export interface Stock {
  pellet: number;
  treat: number;
  red: number;
}

/** The whole game. Plain data, so it can be saved and restored. */
export interface GameState extends Seeded {
  /** Seconds of play so far. Time only passes while the game is open. */
  time: number;
  coins: number;
  stock: Stock;
  animals: Animal[];
  eggs: Egg[];
  nextId: number;
}

export function newId(state: GameState): number {
  return state.nextId++;
}

export function layEgg(state: GameState, species: Species, pos: Vec3, hatchIn = LAID_EGG_HATCH): Egg {
  const egg: Egg = { id: newId(state), species, pos: { x: pos.x, y: SAND_Y, z: pos.z }, hatchIn };
  state.eggs.push(egg);
  return egg;
}

/** A fresh game: an empty tank with three eggs on the sand — crab (red), fish and turtle. */
export function createGame(seed: number = Date.now()): GameState {
  const state: GameState = { seed: seed >>> 0, time: 0, coins: START_COINS, stock: { ...START_STOCK }, animals: [], eggs: [], nextId: 1 };
  const order: Species[] = ['crab', 'fish', 'turtle'];
  order.forEach((species, i) => {
    layEgg(state, species, { x: -4 + i * 4, y: SAND_Y, z: 0.5 }, START_HATCH_TIMES[i]);
  });
  return state;
}
