// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { SAND_Y, SHARK } from '../src/core/balance';
import { spawnThief } from '../src/core/crabs';
import { Game } from '../src/core/game';
import { clearSave, decode, encode, loadGame, SAVE_KEY, saveGame, type SaveStorage } from '../src/core/save';
import { spawnShark } from '../src/core/sharks';
import { createGame, type GameState } from '../src/core/state';

function memory(): SaveStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

function played(): Game {
  const game = new Game(createGame(21));
  game.state.coins = 500;
  game.advance(8);
  game.buy('castle');
  game.buy('fishEgg');
  game.request('feed');
  game.advance(12);
  spawnThief(game.state);
  return game;
}

/** The same game as a version 1 save: one aquarium, its fields at the top level. */
function version1(state: GameState): Record<string, unknown> {
  const { w, ...shared } = JSON.parse(encode(state)) as { w: Record<string, unknown>[]; x?: number };
  delete shared.x;
  return { ...shared, ...w[0], v: 1 };
}

describe('saving', () => {
  it('restores animals, eggs, decorations, coins, stock, dirt and the boy approximately', () => {
    const game = played();
    const state = decode(encode(game.state))!;
    expect(state).not.toBeNull();
    expect(state.coins).toBe(game.state.coins);
    expect(state.stock).toEqual(game.state.stock);
    expect(state.animals.map((a) => [a.id, a.species, a.temper, a.wild])).toEqual(game.state.animals.map((a) => [a.id, a.species, a.temper, a.wild]));
    for (const [i, a] of state.animals.entries()) {
      expect(a.pos.x).toBeCloseTo(game.state.animals[i]!.pos.x, 0);
      expect(a.hunger).toBeCloseTo(game.state.animals[i]!.hunger, 1);
    }
    expect(state.eggs.map((e) => e.species)).toEqual(['fish']);
    const [egg] = game.state.eggs;
    expect(state.eggs[0]!.pos).toEqual({ x: expect.closeTo(egg!.pos.x, 0) as number, y: SAND_Y, z: expect.closeTo(egg!.pos.z, 0) as number });
    expect(state.decor.map((d) => d.kind)).toEqual(['castle']);
    expect(state.care.glass).toBeCloseTo(game.state.care.glass, 1);
    expect(state.boy.x).toBeCloseTo(game.state.boy.x, 0);
    expect(state.food).toEqual([]);
    expect(state.nextId).toBeGreaterThan(Math.max(...state.animals.map((a) => a.id)));
  });

  it('is small', () => {
    expect(encode(played().state).length).toBeLessThan(1000);
  });

  it('leaves out dead animals and chased thieves', () => {
    const game = played();
    game.state.animals[0]!.deadFor = 1;
    game.state.animals[1]!.leaving = true;
    expect(decode(encode(game.state))!.animals).toHaveLength(game.state.animals.length - 2);
  });

  it('a restored game keeps running', () => {
    const game = new Game(decode(encode(played().state))!);
    game.advance(30);
    expect(game.state.animals.length).toBeGreaterThan(0);
  });

  it('rejects anything that is not a valid save', () => {
    const good = version1(played().state);
    const broken = (patch: Record<string, unknown>) => JSON.stringify({ ...good, ...patch });
    const current = JSON.parse(encode(played().state)) as Record<string, unknown>;
    for (const text of [
      null,
      '',
      'not json',
      'null',
      '42',
      broken({ v: 99 }),
      broken({ c: 'lots' }),
      broken({ k: [1, 2] }),
      broken({ d: [0, 0] }),
      broken({ a: 'x' }),
      broken({ a: [[1, 'x', 0, 0, 0, 1, 0, 0, 0, 0]] }),
      broken({ e: [[1, 5, 0, 0, 1]] }),
      broken({ o: [[1, 'spaceship', 0, 0]] }),
      broken({ o: new Array(10_001).fill([1, 'rock', 0, 0]) }),
      JSON.stringify({ ...current, w: [] }),
      JSON.stringify({ ...current, w: 'x' }),
      JSON.stringify({ ...current, w: [null] }),
      JSON.stringify({ ...current, w: new Array(4).fill((current.w as unknown[])[0]) }),
    ])
      expect(decode(text)).toBeNull();
  });

  it('clamps numbers into the tank', () => {
    const good = version1(played().state) as { a: unknown[][] };
    good.a[0]![4] = 999;
    good.a[0]![7] = 5;
    const state = decode(JSON.stringify(good))!;
    expect(state.animals[0]!.pos.x).toBe(9);
    expect(state.animals[0]!.hunger).toBe(1);
  });

  it('never hands out an id twice, even when the save says so', () => {
    const newest: ((state: GameState) => { id: number })[] = [(s) => s.animals[0]!, (s) => s.eggs[0]!, (s) => s.decor[0]!, (s) => s.sharks[0]!];
    for (const pick of newest) {
      const { state } = played();
      spawnShark(state);
      pick(state).id = 500;
      const saved = JSON.parse(encode(state)) as Record<string, unknown>;
      expect(decode(JSON.stringify({ ...saved, n: 1 }))!.nextId).toBe(501);
    }
  });

  it('stores, loads and clears through the storage', () => {
    const storage = memory();
    expect(loadGame(storage)).toBeNull();
    expect(saveGame(storage, played().state)).toBe(true);
    expect(storage.data.has(SAVE_KEY)).toBe(true);
    expect(loadGame(storage)?.decor).toHaveLength(1);
    clearSave(storage);
    expect(loadGame(storage)).toBeNull();
  });

  it('opens saves from before sharks: no blue food, no shark, the first one still to come', () => {
    const old = version1(played().state);
    delete old.kb;
    delete old.si;
    delete old.sh;
    const state = decode(JSON.stringify(old))!;
    expect(state.tanks).toHaveLength(1);
    expect(state.active).toBe(0);
    expect(state.stock.blue).toBe(0);
    expect(state.sharks).toEqual([]);
    expect(state.sharkIn).toBe(SHARK.first);
  });

  it('keeps hundreds of decorations, since the shop has no limit', () => {
    const game = new Game(createGame(5));
    game.state.coins = 100_000;
    for (let i = 0; i < 300; i++) game.buy(i % 2 ? 'shell' : 'plant');
    const restored = decode(encode(game.state))!;
    expect(restored.decor).toHaveLength(300);
    expect(restored.decor[299]!.kind).toBe('shell');
  });

  it('survives a blocked or full storage', () => {
    const blocked: SaveStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(saveGame(blocked, createGame(1))).toBe(false);
    expect(loadGame(blocked)).toBeNull();
    expect(() => {
      clearSave(blocked);
    }).not.toThrow();
  });
});
