// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { BREED_POINTS, LAID_EGG_HATCH, MAX_PETS, SAND_Y } from '../src/core/balance';
import { stepBreeding } from '../src/core/breeding';
import { spawnThief } from '../src/core/crabs';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { createGame, layEgg, petCount } from '../src/core/state';

function hatched(): Game {
  const game = new Game(createGame(4));
  game.advance(8);
  game.drainEvents();
  for (const a of game.state.animals) a.temper = 'nice';
  return game;
}

const ate = (food: 'pellet' | 'treat'): GameEvent => ({ type: 'ate', id: 1, food, coins: 0 });

describe('breeding', () => {
  it('feeding a lot makes a happy animal lay an egg that hatches into its kind', () => {
    const game = hatched();
    game.state.stock.pellet = 20;
    const before = game.state.animals.length;
    let laid: GameEvent | undefined;
    for (let i = 0; i < 20 && !laid; i++) {
      for (const a of game.state.animals) a.hunger = 0.9;
      game.feed('pellet');
      game.advance(10);
      laid = game.drainEvents().find((e) => e.type === 'eggLaid');
    }
    expect(laid).toBeDefined();
    expect(game.state.eggs).toHaveLength(1);
    expect(game.state.eggs[0]?.pos.y).toBe(SAND_Y);
    game.advance(LAID_EGG_HATCH);
    expect(game.state.animals.length).toBe(before + 1);
  });

  it('treats count more than pellets', () => {
    const state = createGame(1);
    stepBreeding(state, [ate('pellet'), ate('treat')], () => undefined);
    expect(state.fed).toBe(4);
  });

  it('the last point is enough for an egg', () => {
    const { state } = hatched();
    const events: GameEvent[] = [];
    state.fed = BREED_POINTS - 1;
    stepBreeding(state, [], (e) => events.push(e));
    expect(events).toEqual([]);
    stepBreeding(state, [ate('pellet')], (e) => events.push(e));
    expect(events).toEqual([expect.objectContaining({ type: 'eggLaid' })]);
    expect(state.fed).toBe(0);
  });

  it('only the living animals of the player and their eggs take up room', () => {
    const { state } = hatched();
    layEgg(state, 'fish', { x: 0, y: 0, z: 0 });
    expect(petCount(state)).toBe(4);
    spawnThief(state);
    expect(petCount(state)).toBe(4);
    state.animals[0]!.deadFor = 0;
    expect(petCount(state)).toBe(3);
  });

  it('nobody lays eggs in a full tank or when nobody is happy', () => {
    const state = createGame(1);
    state.fed = BREED_POINTS * 3;
    const events: GameEvent[] = [];
    stepBreeding(state, [], (e) => events.push(e));
    expect(events).toEqual([]);
    while (petCount(state) < MAX_PETS) layEgg(state, 'fish', { x: 0, y: 0, z: 0 });
    stepBreeding(state, [], (e) => events.push(e));
    expect(state.fed).toBe(BREED_POINTS);
    expect(events).toEqual([]);
  });
});
