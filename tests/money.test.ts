// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { ALLOWANCE, SELL } from '../src/core/balance';
import { spawnThief } from '../src/core/crabs';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { sellable, stepAllowance, valueOf } from '../src/core/money';
import { decode, encode } from '../src/core/save';
import { createGame } from '../src/core/state';

function hatched(): Game {
  const game = new Game(createGame(12));
  game.advance(8);
  game.drainEvents();
  return game;
}

describe('selling animals', () => {
  it('a fresh animal is worth its base price', () => {
    const game = hatched();
    for (const animal of game.state.animals) expect(valueOf(animal)).toBe(SELL.base[animal.species]);
  });

  it('older and better fed animals are worth more, up to a maximum', () => {
    const fish = hatched().state.animals.find((a) => a.species === 'fish')!;
    const young = valueOf(fish);
    fish.age = 5 * 60;
    expect(valueOf(fish)).toBe(young + 5);
    fish.eaten = 10;
    expect(valueOf(fish)).toBe(young + 5 + 5);
    fish.age = 10_000;
    expect(valueOf(fish)).toBe(SELL.max);
  });

  it('animals grow older and remember what they ate', () => {
    const game = hatched();
    game.feed('treat');
    game.advance(30);
    const animals = game.state.animals.filter((a) => !a.wild);
    expect(animals.every((a) => a.age > 29)).toBe(true);
    expect(animals.some((a) => a.eaten >= 3)).toBe(true);
  });

  it('selling pays the value, removes the animal and sends the boy to the door', () => {
    const game = hatched();
    const turtle = game.state.animals.find((a) => a.species === 'turtle')!;
    turtle.age = 120;
    const coins = game.state.coins;
    expect(game.sell(turtle.id)).toBe(SELL.base.turtle + 2);
    expect(game.state.coins).toBe(coins + SELL.base.turtle + 2);
    expect(game.state.animals).not.toContainEqual(expect.objectContaining({ id: turtle.id }));
    expect(game.drainEvents()).toContainEqual({ type: 'sold', id: turtle.id, species: 'turtle', coins: SELL.base.turtle + 2 });
    expect(game.state.boy.queue).toEqual(['shop']);
  });

  it('wild thieves, dead animals and unknown ids cannot be sold', () => {
    const game = hatched();
    const thief = spawnThief(game.state);
    const fish = game.state.animals.find((a) => a.species === 'fish')!;
    fish.deadFor = 1;
    expect(game.sell(thief.id)).toBe(0);
    expect(game.sell(fish.id)).toBe(0);
    expect(game.sell(9999)).toBe(0);
    expect(
      sellable(game.state)
        .map((a) => a.species)
        .sort(),
    ).toEqual(['crab', 'turtle']);
    expect(game.state.boy.queue).toEqual([]);
  });
});

describe('pocket money', () => {
  it('pays a coin every ten seconds', () => {
    const game = new Game(createGame(1));
    game.state.eggs = [];
    const coins = game.state.coins;
    game.advance(ALLOWANCE.seconds * 3 + 1);
    expect(game.state.coins).toBe(coins + 3 * ALLOWANCE.coins);
    expect(game.drainEvents().filter((e) => e.type === 'allowance')).toHaveLength(3);
    expect(game.state.allowance).toBeCloseTo(1, 5);
  });

  it('catches up after a long step', () => {
    const state = createGame(1);
    const events: GameEvent[] = [];
    stepAllowance(state, ALLOWANCE.seconds * 2.5, (e) => events.push(e));
    expect(events).toHaveLength(2);
    expect(state.allowance).toBeCloseTo(ALLOWANCE.seconds / 2);
  });
});

describe('saving the new fields', () => {
  it('keeps age, food eaten and pocket money progress', () => {
    const game = hatched();
    const fish = game.state.animals.find((a) => a.species === 'fish')!;
    fish.age = 321;
    fish.eaten = 7;
    game.state.allowance = 4.2;
    const restored = decode(encode(game.state))!;
    expect(restored.animals.find((a) => a.id === fish.id)).toMatchObject({ age: 321, eaten: 7 });
    expect(restored.allowance).toBeCloseTo(4.2);
  });

  it('loads saves from before selling existed', () => {
    const { w, ...shared } = JSON.parse(encode(hatched().state)) as { w: { a: unknown[][] }[]; al?: number };
    const data = { ...shared, ...w[0]!, v: 1 };
    data.a = data.a.map((row) => row.slice(0, 10));
    delete data.al;
    const restored = decode(JSON.stringify(data))!;
    expect(restored.animals.every((a) => a.age === 0 && a.eaten === 0)).toBe(true);
    expect(restored.allowance).toBe(0);
  });
});
