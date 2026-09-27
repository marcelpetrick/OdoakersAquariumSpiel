// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { SAND_Y, SHARK, TANK } from './balance';
import type { Emit } from './events';
import { distance, moveTowards } from './geometry';
import { random, range } from './rng';
import { newId, type Animal, type Food, type GameState, type Shark, type Vec3 } from './state';

/** What a shark is up to: hunting, swelling up and shrinking after blue food, or floating belly up. */
export type SharkPhase = 'hunting' | 'swelling' | 'shrinking' | 'bellyUp';

export function phaseOf(shark: Shark): SharkPhase {
  if (shark.poisoned === null) return 'hunting';
  if (shark.poisoned < SHARK.swell) return 'swelling';
  if (shark.poisoned < SHARK.swell + SHARK.shrink) return 'shrinking';
  return 'bellyUp';
}

/** How big the shark looks: it swells up on blue food, then shrinks until it is small. */
export function sharkScale(shark: Shark): number {
  if (shark.poisoned === null) return 1;
  if (shark.poisoned < SHARK.swell) return 1 + (SHARK.swellScale - 1) * (shark.poisoned / SHARK.swell);
  const shrunk = Math.min(1, (shark.poisoned - SHARK.swell) / SHARK.shrink);
  return SHARK.swellScale + (SHARK.smallScale - SHARK.swellScale) * shrunk;
}

/** A shark floating belly up; the shop buys it. */
export function isDeadShark(shark: Shark): boolean {
  return phaseOf(shark) === 'bellyUp';
}

/** The fish a shark may eat: the player's living fish. */
function prey(state: GameState): Animal[] {
  return state.animals.filter((a) => a.species === 'fish' && !a.wild && a.deadFor === null);
}

function swimSpot(state: GameState): Vec3 {
  return {
    x: range(state, TANK.minX + 1.5, TANK.maxX - 1.5),
    y: range(state, SAND_Y + 1.5, TANK.maxY - 1),
    z: range(state, TANK.minZ + 0.6, TANK.maxZ - 0.6),
  };
}

/** A shark swims in from the left or right edge, high up in the water. */
export function spawnShark(state: GameState): Shark {
  const x = random(state) < 0.5 ? TANK.minX : TANK.maxX;
  const pos = { x, y: range(state, TANK.maxY * 0.5, TANK.maxY - 1), z: 0 };
  const shark: Shark = { id: newId(state), pos, target: swimSpot(state), biteIn: SHARK.biteEvery, poisoned: null, leaving: false };
  state.sharks.push(shark);
  return shark;
}

function nearest<T extends { pos: Vec3 }>(from: Vec3, items: T[]): T | undefined {
  let best: T | undefined;
  for (const item of items) if (!best || distance(from, item.pos) < distance(from, best.pos)) best = item;
  return best;
}

/** One shark's turn: blue food first, otherwise circle and now and then catch a fish. */
function stepShark(state: GameState, shark: Shark, dt: number, emit: Emit): boolean {
  if (shark.poisoned !== null) {
    const before = phaseOf(shark);
    shark.poisoned += dt;
    if (phaseOf(shark) !== 'bellyUp') return true;
    if (before !== 'bellyUp') emit({ type: 'sharkDied', id: shark.id });
    moveTowards(shark.pos, { x: shark.pos.x, y: TANK.maxY - SHARK.floatDepth, z: shark.pos.z }, SHARK.floatSpeed * dt);
    return true;
  }
  const blue: Food | undefined = nearest(
    shark.pos,
    state.food.filter((f) => f.kind === 'blue'),
  );
  if (blue) {
    moveTowards(shark.pos, (shark.target = { ...blue.pos }), SHARK.chaseSpeed * dt);
    if (distance(shark.pos, blue.pos) <= SHARK.biteDistance) {
      state.food = state.food.filter((f) => f !== blue);
      shark.poisoned = 0;
      // A shark that was already on its way out stays now, to be sold (and saved) belly up.
      shark.leaving = false;
      emit({ type: 'sharkPoisoned', id: shark.id });
    }
    return true;
  }
  const fish = prey(state);
  if (fish.length === 0 && !shark.leaving) {
    shark.leaving = true;
    shark.target = { x: shark.pos.x < 0 ? TANK.minX - 2 : TANK.maxX + 2, y: shark.pos.y, z: 0 };
  }
  if (shark.leaving) {
    if (!moveTowards(shark.pos, shark.target, SHARK.speed * dt)) return true;
    emit({ type: 'sharkLeft', id: shark.id });
    return false;
  }
  shark.biteIn -= dt;
  const victim = shark.biteIn <= 0 ? nearest(shark.pos, fish) : undefined;
  if (!victim) {
    if (moveTowards(shark.pos, shark.target, SHARK.speed * dt)) shark.target = swimSpot(state);
    return true;
  }
  moveTowards(shark.pos, (shark.target = { ...victim.pos }), SHARK.chaseSpeed * dt);
  if (distance(shark.pos, victim.pos) <= SHARK.biteDistance) {
    state.animals = state.animals.filter((a) => a !== victim);
    shark.biteIn = SHARK.biteEvery;
    shark.target = swimSpot(state);
    emit({ type: 'sharkAte', id: shark.id, fish: victim.id });
  }
  return true;
}

/** Sharks arrive now and then while there are fish, hunt them, and die of blue food. */
export function stepSharks(state: GameState, dt: number, emit: Emit): void {
  // The clock for the next shark only runs while there is none, dead or alive.
  if (state.sharks.length === 0) state.sharkIn -= dt;
  if (state.sharkIn <= 0) {
    if (state.sharks.length === 0 && prey(state).length > 0) {
      state.sharkIn = range(state, SHARK.arrival.min, SHARK.arrival.max);
      emit({ type: 'sharkArrived', id: spawnShark(state).id, hasBlue: state.stock.blue > 0 });
    } else state.sharkIn = SHARK.retry;
  }
  state.sharks = state.sharks.filter((shark) => stepShark(state, shark, dt, emit));
}
