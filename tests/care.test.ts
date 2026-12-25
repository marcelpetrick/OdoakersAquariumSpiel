// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DIRT_SECONDS, ROT_DIRT, STATIONS } from '../src/core/balance';
import { dirtiness, soilSand } from '../src/core/care';
import { Game } from '../src/core/game';
import { createGame } from '../src/core/state';

describe('cleaning and water', () => {
  it('a new tank is clean', () => {
    expect(createGame(1).care).toEqual({ glass: 0, sand: 0, water: 0 });
  });

  it('glass, sand and water get dirty over time, up to completely', () => {
    // An empty tank: no nice crab tidying the sand.
    const game = new Game(createGame(1));
    game.state.eggs = [];
    game.advance(60);
    const { glass, sand, water } = game.state.care;
    expect(glass).toBeCloseTo(60 / DIRT_SECONDS.glass, 3);
    expect(sand).toBeGreaterThan(0);
    expect(water).toBeCloseTo(60 / DIRT_SECONDS.water, 3);
    game.advance(DIRT_SECONDS.water);
    expect(game.state.care).toEqual({ glass: 1, sand: 1, water: 1 });
    expect(dirtiness(game.state.care)).toBe(1);
  });

  it('rotting food dirties the sand extra', () => {
    const game = new Game(createGame(1));
    for (const a of game.state.animals) a.hunger = 0;
    game.state.eggs = [];
    game.feed('pellet');
    game.advance(60);
    const rotted = game.drainEvents().filter((e) => e.type === 'foodRotted').length;
    expect(rotted).toBeGreaterThan(0);
    expect(game.state.care.sand).toBeCloseTo(60 / DIRT_SECONDS.sand + rotted * ROT_DIRT, 3);
  });

  it('only rotting food leaves muck, not everything that happens', () => {
    const state = createGame(1);
    soilSand(state, [{ type: 'cleaned' }, { type: 'foodRotted', id: 1 }, { type: 'ate', id: 1, food: 'pellet', coins: 1 }]);
    expect(state.care.sand).toBeCloseTo(ROT_DIRT);
  });

  it('cleaning makes glass and sand sparkle, but not the water', () => {
    const game = new Game(createGame(1));
    game.advance(100);
    game.request('clean');
    game.advance(0.2);
    expect(game.state.boy.carry).toBe('sponge');
    game.advance(6);
    expect(game.state.care.glass).toBeLessThan(0.05);
    expect(game.state.care.sand).toBeLessThan(0.05);
    expect(game.state.care.water).toBeGreaterThan(0.25);
    expect(game.drainEvents().map((e) => e.type)).toContain('cleaned');
  });

  it('for fresh water the boy fetches a bucket at the tap and pours it in', () => {
    const game = new Game(createGame(1));
    game.advance(100);
    game.request('water');
    let reachedTap = false;
    for (let i = 0; i < 80; i++) {
      game.advance(0.1);
      if (game.state.boy.x === STATIONS.tap) reachedTap = true;
      if (game.state.boy.task) expect(game.state.boy.carry).toBe('bucket');
    }
    expect(reachedTap).toBe(true);
    expect(game.state.care.water).toBeLessThan(0.05);
    expect(game.drainEvents()).toContainEqual({ type: 'waterChanged' });
  });
});
