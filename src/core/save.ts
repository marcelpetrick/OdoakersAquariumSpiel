// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { ALLOWANCE, MAX_PETS, MAX_SAVED_DECOR, MAX_TANKS, SAND_Y, SHARK, TANK, TANK_SPACING, TEMPER_SWITCH, THIEF_ARRIVAL } from './balance';
import { clamp } from './geometry';
import { createGame, emptyTank, newBoy, viewOf, type Animal, type DecorKind, type GameState, type Species, type Tank } from './state';

/**
 * Saving: a compact, versioned snapshot of what matters — animals, eggs, decorations, coins,
 * stock, dirt and where the boy stands. Food in the water, running tasks and exact swimming paths
 * are left out, and numbers are rounded, so a save is a few hundred bytes. Loading is forgiving
 * about what it restores and strict about what it accepts: anything malformed means "no save".
 */

/** Version 2 holds several aquariums (F-32); version 1 saves had one and still load. */
export const SAVE_VERSION = 2;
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

/** One aquarium. Version 1 saves had exactly one, with these fields at the top level. */
interface TankData {
  d: [number, number, number];
  f: number;
  ti: number;
  a: AnimalRow[];
  e: EggRow[];
  o: DecorRow[];
  /** Seconds until the next shark, and the sharks; missing in saves from before sharks existed. */
  si?: number;
  sh?: SharkRow[];
}

interface SaveData {
  v: number;
  s: number;
  t: number;
  c: number;
  k: [number, number, number];
  n: number;
  b: number;
  /** Pocket money progress; missing in saves from before selling existed. */
  al?: number;
  /** Blue shark food in stock; missing in saves from before sharks existed. */
  kb?: number;
  /** The aquariums and the one in view (version 2). */
  w: TankData[];
  x: number;
}

const SPECIES_CODE: Record<Species, string> = { crab: 'c', fish: 'f', turtle: 't' };
const CODE_SPECIES: Record<string, Species> = { c: 'crab', f: 'fish', t: 'turtle' };
const DECOR_KINDS: readonly DecorKind[] = ['castle', 'chest', 'plant', 'rock', 'shell'];

const r1 = (v: number): number => Math.round(v * 10) / 10;
const r2 = (v: number): number => Math.round(v * 100) / 100;

function encodeTank(tank: Tank): TankData {
  return {
    d: [r2(tank.care.glass), r2(tank.care.sand), r2(tank.care.water)],
    f: tank.fed,
    ti: Math.round(tank.thiefIn),
    a: tank.animals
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
    e: tank.eggs.map((e) => [e.id, SPECIES_CODE[e.species], r1(e.pos.x), r1(e.pos.z), r1(e.hatchIn)]),
    o: tank.decor.map((d) => [d.id, d.kind, r1(d.x), r1(d.z)]),
    si: Math.round(tank.sharkIn),
    sh: tank.sharks
      .filter((s) => !s.leaving)
      .map((s) => [s.id, r1(s.pos.x), r1(s.pos.y), r1(s.pos.z), Math.round(s.biteIn), s.poisoned === null ? -1 : r1(s.poisoned)]),
  };
}

/** The game as a short JSON string. */
export function encode(state: GameState): string {
  const data: SaveData = {
    v: SAVE_VERSION,
    s: state.seed,
    t: Math.round(state.time),
    c: state.coins,
    k: [state.stock.pellet, state.stock.treat, state.stock.red],
    kb: state.stock.blue,
    n: state.nextId,
    b: r1(state.boy.x),
    al: r1(state.allowance),
    w: state.tanks.map(encodeTank),
    x: state.active,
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

function decodeTank(raw: Partial<TankData>): Tank {
  const tank = emptyTank();
  const [glass, sand, water] = triple(raw.d, 0, 1);
  tank.care = { glass, sand, water };
  tank.fed = num(raw.f, 0);
  tank.thiefIn = num(raw.ti, 0, THIEF_ARRIVAL.max);
  tank.animals = list(raw.a, MAX_PETS + 10).map(decodeAnimal);
  tank.eggs = list(raw.e, MAX_PETS).map((row) => {
    const [id, sp, x, z, hatchIn] = list(row, 5);
    return {
      id: num(id, 0),
      species: species(sp),
      pos: { x: num(x, TANK.minX, TANK.maxX), y: SAND_Y, z: num(z, TANK.minZ, TANK.maxZ) },
      hatchIn: num(hatchIn, 0),
    };
  });
  tank.decor = list(raw.o, MAX_SAVED_DECOR).map((row) => {
    const [id, kind, x, z] = list(row, 4);
    const known = DECOR_KINDS.find((k) => k === kind);
    if (!known) throw new Invalid('unknown decoration');
    return { id: num(id, 0), kind: known, x: num(x, TANK.minX, TANK.maxX), z: num(z, TANK.minZ, TANK.maxZ) };
  });
  tank.sharkIn = raw.si === undefined ? SHARK.first : num(raw.si, 0, SHARK.arrival.max);
  tank.sharks = list(raw.sh ?? [], MAX_SHARKS).map((row) => {
    const [id, x, y, z, biteIn, poisoned] = list(row, 6);
    const pos = { x: num(x, TANK.minX, TANK.maxX), y: num(y, SAND_Y, TANK.maxY), z: num(z, TANK.minZ, TANK.maxZ) };
    const since = num(poisoned, -1);
    return { id: num(id, 0), pos, target: { ...pos }, biteIn: num(biteIn, 0, SHARK.biteEvery), poisoned: since < 0 ? null : since, leaving: false };
  });
  return tank;
}

/**
 * Parse a saved game, or return null for anything that is not a valid save. Version 1 (one
 * aquarium, its fields at the top level) is still read.
 */
export function decode(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const raw = JSON.parse(text) as (Partial<SaveData> & Partial<TankData>) | null;
    if (!raw || typeof raw !== 'object' || (raw.v !== 1 && raw.v !== SAVE_VERSION)) return null;
    const state = createGame(num(raw.s, 0));
    const [pellet, treat, red] = triple(raw.k, 0, 999).map(Math.floor) as [number, number, number];
    state.time = num(raw.t, 0);
    state.coins = Math.floor(num(raw.c, 0, 1e6));
    state.stock = { pellet, treat, red, blue: raw.kb === undefined ? 0 : Math.floor(num(raw.kb, 0, 999)) };
    state.allowance = raw.al === undefined ? 0 : num(raw.al, 0, ALLOWANCE.seconds);
    state.boy = newBoy();
    state.boy.x = num(raw.b, -20, 20 + (MAX_TANKS - 1) * TANK_SPACING);
    const tanks = raw.v === 1 ? [raw] : list(raw.w, MAX_TANKS);
    if (tanks.length === 0) throw new Invalid('no aquarium');
    const decoded = tanks.map((t) => {
      if (!t || typeof t !== 'object') throw new Invalid('not an aquarium');
      return decodeTank(t);
    });
    state.tanks.splice(0, state.tanks.length, ...decoded);
    state.active = raw.v === 1 ? 0 : Math.floor(num(raw.x, 0, decoded.length - 1));
    const ids = decoded.flatMap((t) => [...t.animals, ...t.eggs, ...t.decor, ...t.sharks]).map((item) => item.id);
    const highest = Math.max(0, ...ids);
    state.nextId = Math.max(num(raw.n, 1), highest + 1);
    const shown = decoded[state.active];
    if (!shown) throw new Invalid('no aquarium in view');
    return viewOf(state, shown);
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
