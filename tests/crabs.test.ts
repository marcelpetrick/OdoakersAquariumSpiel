// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { CRAB_CLEAN_SECONDS, MAX_THIEVES, RED_CALM_SECONDS, TANK, TEMPER_SWITCH, THIEF_ARRIVAL, THIEF_SPEED } from '../src/core/balance';
import { chaseThieves, isWildThief, spawnThief, stepCrabs } from '../src/core/crabs';
import { dropFood } from '../src/core/food';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { createGame, type GameState } from '../src/core/state';
import { speedOf, WALK_Y } from '../src/core/swim';

function hatched(seed = 11): Game {
  const game = new Game(createGame(seed));
  game.advance(8);
  game.drainEvents();
  return game;
}

const wild = (state: GameState) => state.animals.filter(isWildThief);

describe('crabs', () => {
  it('red thief crabs sneak in on their own from the edge of the sand', () => {
    const game = hatched();
    game.advance(THIEF_ARRIVAL.max);
    const arrived = game.drainEvents().filter((e) => e.type === 'thiefArrived');
    expect(arrived.length).toBeGreaterThanOrEqual(1);
    const [thief] = wild(game.state);
    expect(thief!.temper).toBe('thief');
    expect(thief!.pos.y).toBeCloseTo(WALK_Y);
  });

  it('never more than two thieves, and none without pets', () => {
    const game = hatched();
    game.advance(THIEF_ARRIVAL.max * 6);
    expect(wild(game.state).length).toBeLessThanOrEqual(MAX_THIEVES);
    const empty = createGame(1);
    empty.eggs = [];
    stepCrabs(empty, THIEF_ARRIVAL.max + 1, () => undefined);
    expect(empty.animals).toEqual([]);
  });

  it('a wild thief scuttles at full speed', () => {
    expect(speedOf(spawnThief(createGame(1)))).toBe(THIEF_SPEED);
  });

  it('thieves steal food meant for the others', () => {
    const game = hatched();
    for (const a of game.state.animals) a.hunger = 0;
    const thief = spawnThief(game.state);
    thief.pos.x = 0;
    game.feed('pellet', 0);
    game.advance(30);
    const stolen = game.drainEvents().filter((e) => e.type === 'stolen' && e.id === thief.id);
    expect(stolen.length).toBeGreaterThan(0);
  });

  it('red food keeps a nice own crab nice and calms it for longer', () => {
    const game = hatched();
    const own = game.state.animals.find((x) => x.species === 'crab' && !x.wild)!;
    own.temper = 'nice';
    own.temperIn = 1;
    const thieves = wild(game.state).filter((t) => !t.leaving).length;
    const events: GameEvent[] = [];
    chaseThieves(game.state, (e) => events.push(e));
    expect(own.temper).toBe('nice');
    expect(own.temperIn).toBe(RED_CALM_SECONDS);
    expect(events).toEqual([{ type: 'thievesFled', count: thieves }]);
  });

  it('red food chases every thief out of the tank and calms the own crab', () => {
    const game = hatched();
    const a = spawnThief(game.state);
    const b = spawnThief(game.state);
    a.pos.x = -2;
    b.pos.x = 3;
    const own = game.state.animals.find((x) => x.species === 'crab' && !x.wild)!;
    own.temper = 'thief';
    expect(game.request('red')).toBe(true);
    game.advance(16);
    const events = game.drainEvents();
    expect(events).toContainEqual({ type: 'thievesFled', count: 2 });
    expect(own.temper).toBe('nice');
    expect(own.temperIn).toBeGreaterThan(RED_CALM_SECONDS - 20);
    expect(events).toContainEqual({ type: 'thiefLeft', id: a.id });
    expect(events).toContainEqual({ type: 'thiefLeft', id: b.id });
    expect(wild(game.state)).toEqual([]);
  });

  it('thieves chased to the left leave to the left, the others to the right', () => {
    const state = createGame(1);
    const thief = spawnThief(state);
    thief.pos.x = -1;
    const other = spawnThief(state);
    other.pos.x = 1;
    chaseThieves(state, () => undefined);
    expect(thief.target.x).toBe(TANK.minX);
    expect(other.target.x).toBe(TANK.maxX);
    const events: GameEvent[] = [];
    chaseThieves(state, (e) => events.push(e));
    expect(events).toContainEqual({ type: 'thievesFled', count: 0 });
  });

  it('no thief arrives while red food is in the tank', () => {
    const state = createGame(1);
    state.animals = [];
    state.eggs = [];
    const game = new Game(state);
    game.state.thiefIn = 0.05;
    state.stock.red = 1;
    game.feed('red');
    game.advance(0.1);
    expect(wild(game.state)).toEqual([]);
  });

  it('red food keeps thieves away from pets, other food does not', () => {
    const arrivals = (kind: 'pellet' | 'red'): number => {
      const { state } = hatched();
      state.thiefIn = 0.05;
      dropFood(state, kind, 0);
      stepCrabs(state, 0.1, () => undefined);
      return wild(state).length;
    };
    expect(arrivals('red')).toBe(0);
    expect(arrivals('pellet')).toBe(1);
  });

  it('the own crab switches between nice and thief now and then', () => {
    const game = hatched();
    const own = game.state.animals.find((x) => x.species === 'crab')!;
    const tempers = new Set<string>();
    for (let i = 0; i < 6; i++) {
      game.advance(TEMPER_SWITCH.max);
      tempers.add(own.temper);
    }
    expect(tempers).toEqual(new Set(['nice', 'thief']));
    expect(game.drainEvents().some((e) => e.type === 'temperChanged')).toBe(true);
  });

  it('the own crab is mostly a thief and only sometimes nice (F-03)', () => {
    const state = createGame(7);
    new Game(state).advance(8);
    state.sharkIn = 1e6;
    const own = state.animals.find((x) => x.species === 'crab')!;
    let thief = 0;
    for (let t = 0; t < 2000; t++) {
      stepCrabs(state, 1, () => undefined);
      if (own.temper === 'thief') thief++;
    }
    expect(thief / 2000).toBeGreaterThan(0.6);
  });

  it('a nice crab tidies the sand', () => {
    const state = createGame(1);
    const game = new Game(state);
    game.advance(8);
    const own = state.animals.find((x) => x.species === 'crab')!;
    own.temper = 'nice';
    own.temperIn = 1000;
    state.care.sand = 0.5;
    stepCrabs(state, CRAB_CLEAN_SECONDS / 4, () => undefined);
    expect(state.care.sand).toBeCloseTo(0.25);
    // Once it has died it neither tidies nor changes its mind.
    own.deadFor = 0;
    own.temperIn = 1;
    stepCrabs(state, CRAB_CLEAN_SECONDS / 4, () => undefined);
    expect(state.care.sand).toBeCloseTo(0.25);
    expect(own.temper).toBe('nice');
  });
});
