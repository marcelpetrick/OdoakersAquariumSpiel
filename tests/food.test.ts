// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { COINS_FOR, FOOD_ROT_SECONDS, PELLETS_PER_PORTION, SAND_Y, START_STOCK, TANK } from '../src/core/balance';
import { canEat, dropFood, eat, isOnSand, stepFood } from '../src/core/food';
import { Game } from '../src/core/game';
import { createGame, type Animal, type GameState } from '../src/core/state';
import type { GameEvent } from '../src/core/events';

function hatched(seed = 3): Game {
  const game = new Game(createGame(seed));
  game.advance(8);
  game.drainEvents();
  return game;
}

function animal(state: GameState, species: Animal['species']): Animal {
  const found = state.animals.find((a) => a.species === species);
  if (!found) throw new Error(`no ${species}`);
  return found;
}

describe('feeding', () => {
  it('a portion of pellets drops several pellets at the surface and uses one portion', () => {
    const game = hatched();
    expect(game.feed('pellet')).toBe(true);
    expect(game.state.stock.pellet).toBe(START_STOCK.pellet - 1);
    expect(game.state.food).toHaveLength(PELLETS_PER_PORTION);
    for (const food of game.state.food) {
      expect(food.pos.y).toBeCloseTo(TANK.maxY - 0.2);
      expect(food.pos.x).toBeGreaterThanOrEqual(TANK.minX);
      expect(food.pos.x).toBeLessThanOrEqual(TANK.maxX);
    }
  });

  it('lands where the animals can reach it, even from the very edge', () => {
    const state = createGame(1);
    const xs = (x: number) => Array.from({ length: 10 }, () => dropFood(state, 'pellet', x)).flatMap((food) => food.map((f) => f.pos.x));
    expect(Math.max(...xs(TANK.maxX))).toBe(TANK.maxX - 0.5);
    expect(Math.min(...xs(TANK.minX))).toBe(TANK.minX + 0.5);
  });

  it('treats are one long stick', () => {
    const game = hatched();
    expect(game.feed('treat', 3)).toBe(true);
    expect(game.state.food.map((f) => f.kind)).toEqual(['treat']);
  });

  it('refuses to feed from an empty stock', () => {
    const game = hatched();
    game.state.stock.pellet = 0;
    expect(game.feed('pellet')).toBe(false);
    expect(game.state.food).toEqual([]);
  });

  it('hungry animals swim to the food, eat it and pay coins', () => {
    const game = hatched();
    const before = game.state.coins;
    game.feed('pellet');
    game.advance(20);
    const events = game.drainEvents();
    const ate = events.filter((e): e is Extract<GameEvent, { type: 'ate' }> => e.type === 'ate');
    expect(ate.length).toBeGreaterThan(0);
    const pocket = events.filter((e) => e.type === 'allowance').length;
    expect(game.state.coins).toBe(before + ate.reduce((sum, e) => sum + e.coins, 0) + pocket);
  });

  it('treats pay more than pellets', () => {
    expect(COINS_FOR.treat).toBeGreaterThan(COINS_FOR.pellet);
    const game = hatched();
    const fish = animal(game.state, 'fish');
    game.state.food = [];
    const [treat] = dropFood(game.state, 'treat', 0);
    const coins = game.state.coins;
    eat(game.state, fish, treat!, () => undefined);
    expect(game.state.coins).toBe(coins + COINS_FOR.treat);
    expect(game.state.food).toEqual([]);
  });

  it('a thief eats without paying, and nothing eats red or blue food', () => {
    const game = hatched();
    const crab = animal(game.state, 'crab');
    const events: GameEvent[] = [];
    const [pellet] = dropFood(game.state, 'pellet', 0);
    const coins = game.state.coins;
    eat(game.state, crab, pellet!, (e) => events.push(e));
    expect(game.state.coins).toBe(coins);
    expect(events).toEqual([{ type: 'stolen', id: crab.id, food: 'pellet' }]);
    const hunger = crab.hunger;
    for (const kind of ['red', 'blue'] as const) {
      const [food] = dropFood(game.state, kind, 0);
      eat(game.state, crab, food!, (e) => events.push(e));
      expect(crab.hunger).toBe(hunger);
      expect(events).toHaveLength(1);
      expect(canEat(food!, true)).toBe(false);
    }
  });

  it('crabs only reach food on the sand, swimmers reach it anywhere', () => {
    const state = createGame(1);
    const [pellet] = dropFood(state, 'pellet', 0);
    expect(canEat(pellet!, false)).toBe(false);
    expect(canEat(pellet!, true)).toBe(true);
    pellet!.pos.y = SAND_Y;
    expect(canEat(pellet!, false)).toBe(true);
  });

  it('food sinks to the sand and rots there after a while', () => {
    const state = createGame(1);
    dropFood(state, 'pellet', 0);
    const events: GameEvent[] = [];
    for (let t = 0; t < 20; t += 0.1) stepFood(state, 0.1, (e) => events.push(e));
    expect(state.food.every(isOnSand)).toBe(true);
    for (let t = 0; t < FOOD_ROT_SECONDS; t += 0.1) stepFood(state, 0.1, (e) => events.push(e));
    expect(state.food).toEqual([]);
    expect(events.filter((e) => e.type === 'foodRotted')).toHaveLength(PELLETS_PER_PORTION);
  });
});
