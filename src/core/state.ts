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
  /** Where he stands in the room; the aquariums stand side by side along x (TANK_SPACING apart). */
  x: number;
  /** The aquarium his current task is for. */
  tank: number;
  /** Task he works on, or null when idle. */
  task: Task | null;
  /** Remaining steps of the current task: walk to x, then work for `seconds`. */
  steps: { x: number; seconds: number; carry: Carry }[];
  /** Seconds of work left at the current step once he has arrived. */
  workLeft: number;
  carry: Carry;
  /** Tasks waiting after the current one. */
  queue: Task[];
  /** For each queued task, the aquarium it was asked for (F-32). */
  queueTanks: number[];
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

interface Stock {
  pellet: number;
  treat: number;
  red: number;
  blue: number;
}

/** Everything that belongs to one aquarium (F-32): its animals, eggs, food, dirt, decorations and visitors. */
export interface Tank {
  animals: Animal[];
  eggs: Egg[];
  food: Food[];
  care: Care;
  /** Food eaten by the player's animals since the last laid egg, in BREED_WEIGHT points. */
  fed: number;
  /** Seconds until the next wild thief crab sneaks in. */
  thiefIn: number;
  sharks: Shark[];
  /** Seconds until the next shark may come. */
  sharkIn: number;
  decor: Decoration[];
}

/** What all aquariums share: time, coins, the food stock, the boy and pocket money. */
export interface Home extends Seeded {
  /** Seconds of play so far. Time only passes while the game is open. */
  time: number;
  coins: number;
  stock: Stock;
  boy: Boy;
  /** Seconds collected towards the next coin of pocket money. */
  allowance: number;
  nextId: number;
  /** The aquariums side by side in the room, the first one on the left. */
  tanks: Tank[];
  /** The aquarium the player looks at; buttons and the shop act on it. */
  active: number;
}

/**
 * The game as the rules see it: the shared home together with one of its tanks. Reading or
 * assigning a tank field (`state.animals = …`) goes to that tank, everything else to the home, so
 * every rule works on one aquarium at a time without knowing that there can be several.
 */
export interface GameState extends Home, Tank {}

const HOME_KEYS = ['seed', 'time', 'coins', 'stock', 'boy', 'allowance', 'nextId', 'tanks', 'active'] as const satisfies readonly (keyof Home)[];
const TANK_KEYS = ['animals', 'eggs', 'food', 'care', 'fed', 'thiefIn', 'sharks', 'sharkIn', 'decor'] as const satisfies readonly (keyof Tank)[];

/** The rules' view of `tank` in `home`. It holds no data of its own; see GameState. */
export function viewOf(home: Home, tank: Tank): GameState {
  const view = {};
  const forward = <T extends object>(target: T, key: keyof T): void => {
    Object.defineProperty(view, key, {
      enumerable: true,
      get: () => target[key],
      set: (value: T[keyof T]) => {
        target[key] = value;
      },
    });
  };
  for (const key of HOME_KEYS) forward(home, key);
  for (const key of TANK_KEYS) forward(tank, key);
  return view as GameState;
}

/** An aquarium with nothing in it yet. */
export function emptyTank(): Tank {
  return {
    animals: [],
    eggs: [],
    food: [],
    care: { glass: 0, sand: 0, water: 0 },
    fed: 0,
    thiefIn: THIEF_ARRIVAL.max,
    sharks: [],
    sharkIn: SHARK.first,
    decor: [],
  };
}

/** A new aquarium with three eggs on the sand — crab (red), fish and turtle. */
export function newTank(home: Home): Tank {
  const tank = emptyTank();
  const state = viewOf(home, tank);
  const order: Species[] = ['crab', 'fish', 'turtle'];
  order.forEach((species, i) => {
    layEgg(state, species, { x: -4 + i * 4, y: SAND_Y, z: 0.5 }, START_HATCH_TIMES[i]);
  });
  return tank;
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
  return { x: STATIONS.rest, tank: 0, task: null, steps: [], workLeft: 0, carry: 'none', queue: [], queueTanks: [] };
}

/** The player's own living animals plus their eggs; wild thieves do not count. */
export function petCount(state: GameState): number {
  return state.animals.filter((a) => !a.wild && a.deadFor === null).length + state.eggs.length;
}

/** A fresh game: one aquarium with three eggs, and the boy ready to help. */
export function createGame(seed: number = Date.now()): GameState {
  const home: Home = {
    seed: seed >>> 0,
    time: 0,
    coins: START_COINS,
    stock: { ...START_STOCK },
    boy: newBoy(),
    allowance: 0,
    nextId: 1,
    tanks: [],
    active: 0,
  };
  const tank = newTank(home);
  home.tanks.push(tank);
  return viewOf(home, tank);
}
