// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { LAID_EGG_HATCH, SAND_Y, SHARK, START_COINS, START_HATCH_TIMES, START_STOCK, STATIONS, THIEF_ARRIVAL } from './balance';
import type { Seeded } from './rng';

export type Species = 'crab' | 'fish' | 'turtle';
/** A crab is either a nice helper (light red) or a food thief (red). Fish and turtles are always nice. */
export type Temper = 'nice' | 'thief';
/** Pellets are the everyday food, treats the long sticks, red food drives thieves away, blue food poisons sharks. */
export type FoodKind = 'blue' | 'pellet' | 'red' | 'treat';
/** How an animal feels: happy, sad, or so sad the game warns about it. */
export type Mood = 'happy' | 'sad' | 'verySad';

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
  /** 0 = full, 1 = starving. */
  hunger: number;
  mood: Mood;
  /** Seconds of sadness in a row; too much and the animal dies. */
  neglect: number;
  /** Seconds since it died, or null while alive. A dead animal floats up and fades away. */
  deadFor: number | null;
  /** Seconds until an own crab changes its mind between nice and thief. */
  temperIn: number;
  /** A thief chased away by red food, on its way out of the tank. */
  leaving: boolean;
  /** Seconds since it hatched; older animals are worth more in the shop. */
  age: number;
  /** Food points eaten so far (a pellet counts 1, a treat 3); well fed animals are worth more. */
  eaten: number;
}

export interface Food {
  id: number;
  kind: FoodKind;
  pos: Vec3;
  /** Seconds it has been lying on the sand; 0 while it still sinks. */
  onSandFor: number;
}

/** A wild shark (F-30). It is nobody's pet: it hunts fish until blue food poisons it (F-31). */
export interface Shark {
  id: number;
  pos: Vec3;
  target: Vec3;
  /** Seconds until it goes for a fish. */
  biteIn: number;
  /** Seconds since it ate blue food, or null while it is healthy. */
  poisoned: number | null;
  /** No fish left to hunt: it swims out of the tank. */
  leaving: boolean;
}

export interface Egg {
  id: number;
  species: Species;
  pos: Vec3;
  /** Seconds until it hatches. */
  hatchIn: number;
}

/** Something the player asks the boy to do. */
export type Task = 'blue' | 'clean' | 'feed' | 'red' | 'shop' | 'treat' | 'water';
/** What the boy holds while he works; the renderer draws it in his hands. */
export type Carry = 'bag' | 'blue' | 'bucket' | 'food' | 'none' | 'red' | 'sponge' | 'treat';

export interface Boy {
  x: number;
  /** Task he works on, or null when idle. */
  task: Task | null;
  /** Remaining steps of the current task: walk to x, then work for `seconds`. */
  steps: { x: number; seconds: number; carry: Carry }[];
  /** Seconds of work left at the current step once he has arrived. */
  workLeft: number;
  carry: Carry;
  /** Tasks waiting after the current one. */
  queue: Task[];
}

/** How dirty each part of the tank is: 0 = sparkling clean, 1 = filthy. */
export interface Care {
  glass: number;
  sand: number;
  water: number;
}

export type DecorKind = 'castle' | 'chest' | 'plant' | 'rock' | 'shell';

export interface Decoration {
  id: number;
  kind: DecorKind;
  x: number;
  z: number;
}

export interface Stock {
  pellet: number;
  treat: number;
  red: number;
  blue: number;
}

/** The whole game. Plain data, so it can be saved and restored. */
export interface GameState extends Seeded {
  /** Seconds of play so far. Time only passes while the game is open. */
  time: number;
  coins: number;
  stock: Stock;
  animals: Animal[];
  eggs: Egg[];
  food: Food[];
  boy: Boy;
  care: Care;
  /** Food eaten by the player's animals since the last laid egg, in BREED_WEIGHT points. */
  fed: number;
  /** Seconds until the next wild thief crab sneaks in. */
  thiefIn: number;
  sharks: Shark[];
  /** Seconds until the next shark may come. */
  sharkIn: number;
  decor: Decoration[];
  /** Seconds collected towards the next coin of pocket money. */
  allowance: number;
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

export function newBoy(): Boy {
  return { x: STATIONS.rest, task: null, steps: [], workLeft: 0, carry: 'none', queue: [] };
}

/** The player's own living animals plus their eggs; wild thieves do not count. */
export function petCount(state: GameState): number {
  return state.animals.filter((a) => !a.wild && a.deadFor === null).length + state.eggs.length;
}

/** A fresh game: an empty tank with three eggs on the sand — crab (red), fish and turtle. */
export function createGame(seed: number = Date.now()): GameState {
  const state: GameState = {
    seed: seed >>> 0,
    time: 0,
    coins: START_COINS,
    stock: { ...START_STOCK },
    animals: [],
    eggs: [],
    food: [],
    boy: newBoy(),
    care: { glass: 0, sand: 0, water: 0 },
    fed: 0,
    thiefIn: THIEF_ARRIVAL.max,
    sharks: [],
    sharkIn: SHARK.first,
    decor: [],
    allowance: 0,
    nextId: 1,
  };
  const order: Species[] = ['crab', 'fish', 'turtle'];
  order.forEach((species, i) => {
    layEgg(state, species, { x: -4 + i * 4, y: SAND_Y, z: 0.5 }, START_HATCH_TIMES[i]);
  });
  return state;
}
