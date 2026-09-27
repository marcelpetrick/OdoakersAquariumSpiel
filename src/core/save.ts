// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { ALLOWANCE, MAX_PETS, MAX_SAVED_DECOR, SAND_Y, SHARK, TANK, TEMPER_SWITCH, THIEF_ARRIVAL } from './balance';
import { clamp } from './geometry';
import { createGame, newBoy, type Animal, type DecorKind, type GameState, type Species } from './state';

/**
 * Saving: a compact, versioned snapshot of what matters — animals, eggs, decorations, coins,
 * stock, dirt and where the boy stands. Food in the water, running tasks and exact swimming paths
 * are left out, and numbers are rounded, so a save is a few hundred bytes. Loading is forgiving
 * about what it restores and strict about what it accepts: anything malformed means "no save".
 */

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'odoakers-aquarium/save';
/** Seconds between two automatic saves. */
export const AUTOSAVE_SECONDS = 5;

type AnimalRow = [
  id: number,
  species: string,
  thief: number,
  wild: number,
  x: number,
  y: number,
  z: number,
  hunger: number,
  neglect: number,
  temperIn: number,
  age: number,
  eaten: number,
];
type EggRow = [id: number, species: string, x: number, z: number, hatchIn: number];
type DecorRow = [id: number, kind: string, x: number, z: number];
/** `poisoned` is -1 for a healthy shark. */
type SharkRow = [id: number, x: number, y: number, z: number, biteIn: number, poisoned: number];

interface SaveData {
  v: number;
  s: number;
  t: number;
  c: number;
  k: [number, number, number];
  d: [number, number, number];
  f: number;
  ti: number;
  n: number;
  b: number;
  a: AnimalRow[];
  e: EggRow[];
  o: DecorRow[];
  /** Pocket money progress; missing in saves from before selling existed. */
  al?: number;
  /** Blue shark food in stock, seconds until the next shark, and the sharks; missing in older saves. */
  kb?: number;
  si?: number;
  sh?: SharkRow[];
}

const SPECIES_CODE: Record<Species, string> = { crab: 'c', fish: 'f', turtle: 't' };
const CODE_SPECIES: Record<string, Species> = { c: 'crab', f: 'fish', t: 'turtle' };
const DECOR_KINDS: readonly DecorKind[] = ['castle', 'chest', 'plant', 'rock', 'shell'];

const r1 = (v: number): number => Math.round(v * 10) / 10;
const r2 = (v: number): number => Math.round(v * 100) / 100;

/** The game as a short JSON string. */
export function encode(state: GameState): string {
  const data: SaveData = {
    v: SAVE_VERSION,
    s: state.seed,
    t: Math.round(state.time),
    c: state.coins,
    k: [state.stock.pellet, state.stock.treat, state.stock.red],
    d: [r2(state.care.glass), r2(state.care.sand), r2(state.care.water)],
    f: state.fed,
    ti: Math.round(state.thiefIn),
    n: state.nextId,
    b: r1(state.boy.x),
    a: state.animals
      .filter((a) => a.deadFor === null && !a.leaving)
      .map((a) => [
        a.id,
        SPECIES_CODE[a.species],
        a.temper === 'thief' ? 1 : 0,
        a.wild ? 1 : 0,
        r1(a.pos.x),
        r1(a.pos.y),
        r1(a.pos.z),
        r2(a.hunger),
        Math.round(a.neglect),
        Math.round(a.temperIn),
        Math.round(a.age),
        a.eaten,
      ]),
    e: state.eggs.map((e) => [e.id, SPECIES_CODE[e.species], r1(e.pos.x), r1(e.pos.z), r1(e.hatchIn)]),
    o: state.decor.map((d) => [d.id, d.kind, r1(d.x), r1(d.z)]),
    al: r1(state.allowance),
    kb: state.stock.blue,
    si: Math.round(state.sharkIn),
    sh: state.sharks
      .filter((s) => !s.leaving)
      .map((s) => [s.id, r1(s.pos.x), r1(s.pos.y), r1(s.pos.z), Math.round(s.biteIn), s.poisoned === null ? -1 : r1(s.poisoned)]),
  };
  return JSON.stringify(data);
}

class Invalid extends Error {}

/** Only one shark comes at a time; a few more in a save mean it is not ours. */
const MAX_SHARKS = 3;

function num(value: unknown, min = -Infinity, max = Infinity): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Invalid('not a number');
  return clamp(value, min, max);
}

function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) throw new Invalid('not a list');
  return value as unknown[];
}

/** Exactly three numbers, each clamped to [min, max]. */
function triple(value: unknown, min: number, max: number): [number, number, number] {
  if (!Array.isArray(value) || value.length !== 3) throw new Invalid('not a triple');
  const [a, b, c] = value as unknown[];
  return [num(a, min, max), num(b, min, max), num(c, min, max)];
}

function species(code: unknown): Species {
  const found = typeof code === 'string' ? CODE_SPECIES[code] : undefined;
  if (!found) throw new Invalid('unknown species');
  return found;
}

function decodeAnimal(row: unknown): Animal {
  // Saves from before selling existed have no age and eaten columns; those animals start at 0.
  const [id, sp, thief, wild, x, y, z, hunger, neglect, temperIn, age = 0, eaten = 0] = list(row, 12);
  const pos = { x: num(x, TANK.minX, TANK.maxX), y: num(y, SAND_Y, TANK.maxY), z: num(z, TANK.minZ, TANK.maxZ) };
  return {
    id: num(id, 0),
    species: species(sp),
    temper: num(thief) === 1 ? 'thief' : 'nice',
    wild: num(wild) === 1,
    pos,
    target: { ...pos },
    hunger: num(hunger, 0, 1),
    mood: 'happy',
    neglect: num(neglect, 0),
    deadFor: null,
    temperIn: num(temperIn, 0, TEMPER_SWITCH.max),
    leaving: false,
    age: num(age, 0),
    eaten: num(eaten, 0),
  };
}

/** Parse a saved game, or return null for anything that is not a valid save of this version. */
export function decode(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const raw = JSON.parse(text) as Partial<SaveData> | null;
    if (!raw || typeof raw !== 'object' || raw.v !== SAVE_VERSION) return null;
    const state = createGame(num(raw.s, 0));
    const [pellet, treat, red] = triple(raw.k, 0, 999).map(Math.floor) as [number, number, number];
    const [glass, sand, water] = triple(raw.d, 0, 1);
    state.time = num(raw.t, 0);
    state.coins = Math.floor(num(raw.c, 0, 1e6));
    state.stock = { pellet, treat, red, blue: raw.kb === undefined ? 0 : Math.floor(num(raw.kb, 0, 999)) };
    state.care = { glass, sand, water };
    state.fed = num(raw.f, 0);
    state.thiefIn = num(raw.ti, 0, THIEF_ARRIVAL.max);
    state.allowance = raw.al === undefined ? 0 : num(raw.al, 0, ALLOWANCE.seconds);
    state.boy = newBoy();
    state.boy.x = num(raw.b, -20, 20);
    state.animals = list(raw.a, MAX_PETS + 10).map(decodeAnimal);
    state.eggs = list(raw.e, MAX_PETS).map((row) => {
      const [id, sp, x, z, hatchIn] = list(row, 5);
      return {
        id: num(id, 0),
        species: species(sp),
        pos: { x: num(x, TANK.minX, TANK.maxX), y: SAND_Y, z: num(z, TANK.minZ, TANK.maxZ) },
        hatchIn: num(hatchIn, 0),
      };
    });
    state.decor = list(raw.o, MAX_SAVED_DECOR).map((row) => {
      const [id, kind, x, z] = list(row, 4);
      const known = DECOR_KINDS.find((k) => k === kind);
      if (!known) throw new Invalid('unknown decoration');
      return { id: num(id, 0), kind: known, x: num(x, TANK.minX, TANK.maxX), z: num(z, TANK.minZ, TANK.maxZ) };
    });
    state.sharkIn = raw.si === undefined ? SHARK.first : num(raw.si, 0, SHARK.arrival.max);
    state.sharks = list(raw.sh ?? [], MAX_SHARKS).map((row) => {
      const [id, x, y, z, biteIn, poisoned] = list(row, 6);
      const pos = { x: num(x, TANK.minX, TANK.maxX), y: num(y, SAND_Y, TANK.maxY), z: num(z, TANK.minZ, TANK.maxZ) };
      const since = num(poisoned, -1);
      return { id: num(id, 0), pos, target: { ...pos }, biteIn: num(biteIn, 0, SHARK.biteEvery), poisoned: since < 0 ? null : since, leaving: false };
    });
    const ids = [...state.animals, ...state.eggs, ...state.decor, ...state.sharks].map((item) => item.id);
    const highest = Math.max(0, ...ids);
    state.nextId = Math.max(num(raw.n, 1), highest + 1);
    return state;
  } catch {
    return null;
  }
}

/** The part of the Web Storage API saving needs; `localStorage` fits. */
export type SaveStorage = Pick<Storage, 'getItem' | 'removeItem' | 'setItem'>;

/** Write the game; storage can be full or blocked (private mode), which is not worth a crash. */
export function saveGame(storage: SaveStorage, state: GameState): boolean {
  try {
    storage.setItem(SAVE_KEY, encode(state));
    return true;
  } catch {
    return false;
  }
}

/** Read the saved game, or null when there is none or it is unusable. */
export function loadGame(storage: SaveStorage): GameState | null {
  try {
    return decode(storage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

export function clearSave(storage: SaveStorage): void {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
