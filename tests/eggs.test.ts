// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { SAND_Y } from '../src/core/balance';
import { Game } from '../src/core/game';
import { createGame } from '../src/core/state';

describe('starting eggs', () => {
  it('a new game has exactly three eggs on the sand: crab, fish, turtle', () => {
    const state = createGame(1);
    expect(state.eggs.map((e) => e.species)).toEqual(['crab', 'fish', 'turtle']);
    expect(state.eggs.every((e) => e.pos.y === SAND_Y)).toBe(true);
    expect(state.animals).toEqual([]);
  });

  it('hatch one after the other into their animals', () => {
    const game = new Game(createGame(1));
    game.advance(3.05);
    expect(game.drainEvents()).toEqual([{ type: 'hatched', id: 1, species: 'crab' }]);
    game.advance(5);
    expect(game.drainEvents().map((e) => (e.type === 'hatched' ? e.species : e.type))).toEqual(['fish', 'turtle']);
    expect(game.state.eggs).toEqual([]);
    expect(game.state.animals.map((a) => a.species)).toEqual(['crab', 'fish', 'turtle']);
  });

  it('the red egg hatches a thief crab, the others nice animals', () => {
    const game = new Game(createGame(1));
    game.advance(10);
    expect(game.state.animals.map((a) => a.temper)).toEqual(['thief', 'nice', 'nice']);
    expect(game.state.animals.every((a) => !a.wild)).toBe(true);
  });

  it('ignores negative time and splits long frames', () => {
    const game = new Game(createGame(1));
    game.advance(-5);
    expect(game.state.time).toBe(0);
    game.advance(1);
    expect(game.state.time).toBeCloseTo(1);
    expect(game.drainEvents()).toEqual([]);
  });

  it('uses the clock as seed by default', () => {
    expect(new Game().state.eggs).toHaveLength(3);
  });
});
