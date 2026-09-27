// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { BOUGHT_EGG_HATCH, MAX_PETS, SHOP, START_STOCK } from '../src/core/balance';
import { Game } from '../src/core/game';
import { blocker, priceOf, SHOP_ITEMS } from '../src/core/shop';
import { createGame, layEgg, petCount } from '../src/core/state';

function rich(): Game {
  const game = new Game(createGame(6));
  game.state.coins = 1000;
  return game;
}

describe('shop', () => {
  it('sells food packs into the stock', () => {
    const game = rich();
    expect(game.buy('pellet')).toBe(true);
    expect(game.buy('treat')).toBe(true);
    expect(game.buy('red')).toBe(true);
    expect(game.buy('blue')).toBe(true);
    expect(game.state.stock).toEqual({
      pellet: START_STOCK.pellet + SHOP.pellet.amount,
      treat: START_STOCK.treat + SHOP.treat.amount,
      red: START_STOCK.red + SHOP.red.amount,
      blue: START_STOCK.blue + SHOP.blue.amount,
    });
    expect(game.state.coins).toBe(1000 - priceOf('pellet') - priceOf('treat') - priceOf('red') - priceOf('blue'));
  });

  it('sells eggs of every kind, which hatch after a while', () => {
    const game = rich();
    game.advance(8);
    game.buy('crabEgg');
    game.buy('fishEgg');
    game.buy('turtleEgg');
    expect(game.state.eggs.map((e) => e.species)).toEqual(['crab', 'fish', 'turtle']);
    game.advance(BOUGHT_EGG_HATCH);
    expect(game.state.eggs).toEqual([]);
    expect(game.state.animals.filter((a) => !a.wild)).toHaveLength(6);
  });

  it('sells decorations that stay in the tank, spread over the sand', () => {
    const game = rich();
    for (const item of ['plant', 'rock', 'shell', 'chest', 'castle'] as const) expect(game.buy(item)).toBe(true);
    expect(game.state.decor.map((d) => d.kind)).toEqual(['plant', 'rock', 'shell', 'chest', 'castle']);
    const [a, b] = game.state.decor;
    expect(Math.hypot(a!.x - b!.x, a!.z - b!.z)).toBeGreaterThan(1);
  });

  it('refuses without enough coins and says so', () => {
    const game = new Game(createGame(1));
    game.state.coins = 3;
    expect(game.buy('castle')).toBe(false);
    expect(game.drainEvents()).toEqual([{ type: 'noMoney', item: 'castle' }]);
    expect(game.state.coins).toBe(3);
  });

  it('refuses eggs in a full tank but never decorations', () => {
    const game = rich();
    while (petCount(game.state) < MAX_PETS) layEgg(game.state, 'fish', { x: 0, y: 0, z: 0 });
    expect(blocker(game.state, 'fishEgg')).toBe('full');
    expect(game.buy('fishEgg')).toBe(false);
    expect(game.drainEvents()).toContainEqual({ type: 'full', item: 'fishEgg' });
    game.state.coins = 100_000;
    for (let i = 0; i < 200; i++) expect(game.buy('castle')).toBe(true);
    expect(game.state.decor).toHaveLength(200);
    expect(blocker(game.state, 'pellet')).toBeNull();
  });

  it('sends the boy to the door and back once per shopping trip', () => {
    const game = rich();
    game.buy('pellet');
    game.buy('treat');
    expect(game.state.boy.queue).toEqual(['shop']);
    game.advance(1);
    expect(game.state.boy.carry).toBe('bag');
  });

  it('lists every item with a positive price', () => {
    expect(SHOP_ITEMS.length).toBe(12);
    expect(SHOP_ITEMS.every((i) => priceOf(i) > 0)).toBe(true);
  });
});
