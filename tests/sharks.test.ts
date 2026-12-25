// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { SHARK, TANK } from '../src/core/balance';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { sellableSharks } from '../src/core/money';
import { decode, encode } from '../src/core/save';
import { isDeadShark, phaseOf, sharkScale, spawnShark, stepSharks } from '../src/core/sharks';
import { createGame } from '../src/core/state';

function hatched(seed = 11): Game {
  const game = new Game(createGame(seed));
  game.advance(8);
  game.drainEvents();
  // Thieves would steal the blue food's thunder; they are tested elsewhere.
  game.state.thiefIn = 1e6;
  return game;
}

const fish = (game: Game) => game.state.animals.filter((a) => a.species === 'fish');

/** Advance in one-second steps, keeping the animals fed so only the shark matters. */
function run(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t++) {
    for (const a of game.state.animals) a.hunger = 0;
    game.advance(1);
    events.push(...game.drainEvents());
  }
  return events;
}

describe('sharks', () => {
  it('the first shark comes after a while, only one at a time', () => {
    const game = hatched();
    expect(run(game, SHARK.first - 20).some((e) => e.type === 'sharkArrived')).toBe(false);
    const events = run(game, 30);
    expect(events).toContainEqual(expect.objectContaining({ type: 'sharkArrived', hasBlue: false }));
    expect(game.state.sharks).toHaveLength(1);
    const shark = game.state.sharks[0]!;
    expect(Math.abs(shark.pos.x)).toBeGreaterThan(TANK.maxX - 3);
    game.state.sharkIn = 0;
    run(game, 2);
    expect(game.state.sharks).toHaveLength(1);
  });

  it('no fish, no shark', () => {
    const game = hatched();
    game.state.animals = game.state.animals.filter((a) => a.species !== 'fish');
    game.state.sharkIn = 0;
    run(game, 5);
    expect(game.state.sharks).toEqual([]);
    expect(game.state.sharkIn).toBeGreaterThan(0);
  });

  it('circles first, then eats a fish and leaves turtles and crabs alone', () => {
    const game = hatched();
    const others = game.state.animals.filter((a) => a.species !== 'fish').map((a) => a.id);
    spawnShark(game.state);
    expect(run(game, SHARK.biteEvery - 5).some((e) => e.type === 'sharkAte')).toBe(false);
    const events = run(game, 30);
    expect(events.some((e) => e.type === 'sharkAte')).toBe(true);
    expect(fish(game)).toEqual([]);
    expect(game.state.animals.map((a) => a.id)).toEqual(others);
  });

  it('chases its fish instead of being there at once', () => {
    const { state } = hatched();
    const shark = spawnShark(state);
    const victim = state.animals.find((a) => a.species === 'fish')!;
    shark.pos = { x: -5, y: 4, z: 0 };
    victim.pos = { x: 5, y: 4, z: 0 };
    shark.biteIn = 0;
    stepSharks(state, 0.1, () => undefined);
    expect(shark.pos.x).toBeCloseTo(-5 + SHARK.chaseSpeed * 0.1);
    expect(state.animals).toContain(victim);
  });

  it('swims away once there is no fish left', () => {
    const game = hatched();
    game.state.animals = game.state.animals.filter((a) => a.species !== 'fish');
    spawnShark(game.state);
    const events = run(game, 20);
    expect(events.some((e) => e.type === 'sharkLeft')).toBe(true);
    expect(game.state.sharks).toEqual([]);
  });

  it('blue food: the shark swells, shrinks, floats belly up and sells for 30 coins', () => {
    const game = hatched();
    const shark = spawnShark(game.state);
    game.state.stock.blue = 1;
    expect(game.request('blue')).toBe(true);
    const events: GameEvent[] = [];
    let biggest = 1;
    for (let t = 0; t < 40 && !isDeadShark(shark); t++) {
      game.advance(0.5);
      events.push(...game.drainEvents());
      biggest = Math.max(biggest, sharkScale(shark));
    }
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['sharkPoisoned', 'sharkDied']));
    expect(biggest).toBeCloseTo(SHARK.swellScale, 1);
    expect(sharkScale(shark)).toBe(SHARK.smallScale);
    expect(fish(game)).toHaveLength(1);
    expect(game.state.stock.blue).toBe(0);
    // Belly up it drifts to the surface and waits there, and no new shark comes meanwhile.
    game.state.sharkIn = 0;
    run(game, 20);
    expect(shark.pos.y).toBeCloseTo(TANK.maxY - SHARK.floatDepth);
    expect(game.state.sharks).toEqual([shark]);
    const coins = game.state.coins;
    expect(game.sell(shark.id)).toBe(SHARK.value);
    expect(game.state.coins).toBe(coins + SHARK.value);
    expect(game.state.sharks).toEqual([]);
    expect(game.drainEvents()).toContainEqual({ type: 'sold', id: shark.id, species: 'shark', coins: SHARK.value });
  });

  it('a shark swims for the nearest piece of blue food', () => {
    const game = hatched();
    game.state.sharkIn = 1e6;
    const shark = spawnShark(game.state);
    shark.pos = { x: 0, y: 5, z: 0 };
    const blue = (id: number, x: number) => ({ id, kind: 'blue' as const, pos: { x, y: 5, z: 0 }, onSandFor: 0 });
    const far = blue(9001, -6);
    const near = blue(9002, 2);
    const farther = blue(9003, 9);
    game.state.food.push(far, near, farther);
    stepSharks(game.state, 0.01, () => undefined);
    expect(shark.target).toEqual(near.pos);
    expect(shark.pos.x).toBeGreaterThan(0);
  });

  it('a leaving shark that eats blue food stays and is saved belly up', () => {
    const game = hatched();
    game.state.animals = game.state.animals.filter((a) => a.species !== 'fish');
    const shark = spawnShark(game.state);
    run(game, 1);
    expect(shark.leaving).toBe(true);
    game.state.stock.blue = 1;
    game.feed('blue', shark.pos.x);
    run(game, 25);
    expect(isDeadShark(shark)).toBe(true);
    expect(shark.leaving).toBe(false);
    expect(decode(encode(game.state))!.sharks.map((s) => s.id)).toEqual([shark.id]);
  });

  it('the next shark waits its full time after the last one is gone, however long that took', () => {
    const game = hatched();
    const shark = spawnShark(game.state);
    shark.poisoned = 99;
    game.state.sharkIn = 5;
    run(game, SHARK.arrival.max);
    expect(game.state.sharkIn).toBe(5);
    game.sell(shark.id);
    const events = run(game, 4);
    expect(events.some((e) => e.type === 'sharkArrived')).toBe(false);
    expect(run(game, 2).some((e) => e.type === 'sharkArrived')).toBe(true);
  });

  it('blue food is not wasted where no shark hunts', () => {
    const game = hatched();
    game.state.stock.blue = 1;
    expect(game.request('blue')).toBe(false);
    expect(game.drainEvents()).toContainEqual({ type: 'noShark' });
    expect(game.state.stock.blue).toBe(1);
    spawnShark(game.state).poisoned = 0;
    expect(game.request('blue')).toBe(false);
  });

  it('keeps blue food when the shark leaves before the boy reaches the tank', () => {
    const game = hatched();
    spawnShark(game.state);
    game.state.stock.blue = 1;
    expect(game.request('blue')).toBe(true);
    game.state.sharks = [];
    game.state.sharkIn = SHARK.first;

    game.advance(5);

    expect(game.state.stock.blue).toBe(1);
    expect(game.state.food.filter((food) => food.kind === 'blue')).toEqual([]);
    expect(game.drainEvents()).toEqual(expect.arrayContaining([{ type: 'noShark' }, { type: 'taskDone', task: 'blue', ok: false }]));
  });

  it('only a dead shark can be sold, and the other animals do not touch blue food', () => {
    const game = hatched();
    const shark = spawnShark(game.state);
    expect(sellableSharks(game.state)).toEqual([]);
    expect(game.sell(shark.id)).toBe(0);
    game.state.sharks = [];
    game.feed('blue');
    game.state.stock.blue = 0;
    game.feed('blue');
    expect(game.state.food.filter((f) => f.kind === 'blue')).toHaveLength(0);
    game.state.stock.blue = 1;
    game.feed('blue');
    for (const a of game.state.animals) a.hunger = 1;
    game.advance(10);
    expect(game.state.food.filter((f) => f.kind === 'blue')).toHaveLength(1);
  });

  it('knows its phases', () => {
    const state = createGame(1);
    const shark = spawnShark(state);
    expect(phaseOf(shark)).toBe('hunting');
    shark.poisoned = SHARK.swell / 2;
    expect(phaseOf(shark)).toBe('swelling');
    shark.poisoned = SHARK.swell + 1;
    expect(phaseOf(shark)).toBe('shrinking');
    shark.poisoned = SHARK.swell + SHARK.shrink;
    expect(phaseOf(shark)).toBe('bellyUp');
    stepSharks(state, 0.1, () => undefined);
    expect(state.sharks).toEqual([shark]);
  });

  it('are saved and restored, healthy or poisoned', () => {
    const game = hatched();
    const healthy = spawnShark(game.state);
    healthy.biteIn = 12;
    const dead = spawnShark(game.state);
    dead.poisoned = 99;
    game.state.stock.blue = 2;
    game.state.sharkIn = 77;
    const restored = decode(encode(game.state))!;
    expect(restored.stock.blue).toBe(2);
    expect(restored.sharkIn).toBe(77);
    expect(restored.sharks.map((s) => [s.id, s.poisoned, s.biteIn])).toEqual([
      [healthy.id, null, 12],
      [dead.id, 99, SHARK.biteEvery],
    ]);
    expect(restored.nextId).toBeGreaterThan(dead.id);
  });
});
