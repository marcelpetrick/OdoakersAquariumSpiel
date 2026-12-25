// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { FULL_HUNGER, SAND_Y, TANK, THIEF_SPEED } from '../src/core/balance';
import { spawnThief } from '../src/core/crabs';
import { Game } from '../src/core/game';
import { distance, moveTowards } from '../src/core/geometry';
import { createGame } from '../src/core/state';
import { speedOf, stepAnimals, WALK_Y } from '../src/core/swim';
import { dropFood } from '../src/core/food';

function inside(p: { x: number; y: number; z: number }): boolean {
  return p.x >= TANK.minX && p.x <= TANK.maxX && p.y >= SAND_Y && p.y <= TANK.maxY && p.z >= TANK.minZ && p.z <= TANK.maxZ;
}

describe('swimming', () => {
  it('animals keep moving around the tank on their own and stay inside it', () => {
    const game = new Game(createGame(5));
    game.advance(8);
    const fish = game.state.animals.find((a) => a.species === 'fish')!;
    let travelled = 0;
    for (let i = 0; i < 300; i++) {
      const before = { ...fish.pos };
      game.advance(0.1);
      travelled += distance(before, fish.pos);
      for (const a of game.state.animals) expect(inside(a.pos)).toBe(true);
    }
    expect(travelled).toBeGreaterThan(20);
  });

  it('crabs walk on the sand, never swim', () => {
    const game = new Game(createGame(5));
    game.advance(8);
    game.advance(30);
    const crab = game.state.animals.find((a) => a.species === 'crab')!;
    expect(crab.pos.y).toBeCloseTo(WALK_Y);
  });

  it('full animals ignore food', () => {
    const game = new Game(createGame(5));
    game.advance(8);
    for (const a of game.state.animals) a.hunger = 0;
    game.feed('pellet');
    game.advance(3);
    expect(game.drainEvents().filter((e) => e.type === 'ate')).toEqual([]);
    expect(game.state.animals.every((a) => a.hunger > 0 && a.hunger < FULL_HUNGER * 2)).toBe(true);
  });

  it.each([
    ['dead animals', { deadFor: 0 }],
    ['chased thieves', { leaving: true }],
  ])('%s neither swim about nor eat', (_, more) => {
    const { state } = new Game(createGame(5));
    const thief = Object.assign(spawnThief(state), more);
    const [pellet] = dropFood(state, 'pellet', 0);
    pellet!.pos = { ...thief.pos, y: SAND_Y };
    const before = structuredClone(thief);
    const food = state.food.length;
    stepAnimals(state, 0.1, () => undefined);
    expect(thief).toEqual(before);
    expect(state.food).toHaveLength(food);
  });

  it('thieves are faster than nice crabs', () => {
    const game = new Game(createGame(5));
    game.advance(8);
    const crab = game.state.animals.find((a) => a.species === 'crab')!;
    expect(speedOf(crab)).toBe(THIEF_SPEED);
    crab.temper = 'nice';
    expect(speedOf(crab)).toBeLessThan(THIEF_SPEED);
  });

  it('moveTowards stops exactly at the target', () => {
    const p = { x: 0, y: 0, z: 0 };
    expect(moveTowards(p, { x: 3, y: 4, z: 0 }, 1)).toBe(false);
    expect(distance(p, { x: 0, y: 0, z: 0 })).toBeCloseTo(1);
    expect(moveTowards(p, { x: 3, y: 4, z: 0 }, 10)).toBe(true);
    expect(p).toEqual({ x: 3, y: 4, z: 0 });
  });
});
