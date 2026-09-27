// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { BOY_SPEED, MAX_TANKS, SAD_AT, STATIONS, TANK_PRICES, TANK_SPACING } from '../src/core/balance';
import { Game } from '../src/core/game';
import { decode, encode } from '../src/core/save';
import { blocker, priceOf } from '../src/core/shop';
import { createGame } from '../src/core/state';
import { hintFor, hudModel } from '../src/logic/hud';

function rich(seed = 3): Game {
  const game = new Game(createGame(seed));
  game.advance(8);
  game.drainEvents();
  game.state.coins = 1000;
  return game;
}

describe('further aquariums', () => {
  it('a new game has exactly one; another one only comes by buying it with enough coins', () => {
    const game = new Game(createGame(1));
    expect(game.state.tanks).toHaveLength(1);
    game.advance(120);
    expect(game.state.tanks).toHaveLength(1);
    game.state.coins = TANK_PRICES[0] - 1;
    expect(blocker(game.state, 'tank')).toBe('noMoney');
    expect(game.buy('tank')).toBe(false);
    expect(game.drainEvents()).toContainEqual({ type: 'noMoney', item: 'tank' });
    expect(game.state.tanks).toHaveLength(1);
    game.state.coins = TANK_PRICES[0];
    expect(game.buy('tank')).toBe(true);
    expect(game.state.tanks).toHaveLength(2);
    expect(game.state.coins).toBe(0);
  });

  it('the next aquarium costs more each time; there is room for three', () => {
    const game = rich();
    expect(priceOf('tank', game.state)).toBe(TANK_PRICES[0]);
    expect(game.buy('tank')).toBe(true);
    expect(game.state.coins).toBe(1000 - TANK_PRICES[0]);
    expect(priceOf('tank', game.state)).toBe(TANK_PRICES[1]);
    expect(game.buy('tank')).toBe(true);
    expect(game.state.tanks).toHaveLength(MAX_TANKS);
    expect(blocker(game.state, 'tank')).toBe('full');
    expect(game.buy('tank')).toBe(false);
    expect(game.drainEvents()).toContainEqual({ type: 'full', item: 'tank' });
  });

  it('a new aquarium starts afresh with three eggs and comes into view; coins and stock are shared', () => {
    const game = rich();
    const first = game.state;
    const stock = { ...first.stock };
    game.buy('tank');
    const second = game.state;
    expect(second.active).toBe(1);
    expect(second.eggs.map((e) => e.species)).toEqual(['crab', 'fish', 'turtle']);
    expect(second.animals).toEqual([]);
    expect(second.decor).toEqual([]);
    expect(first.animals).toHaveLength(3);
    expect(second.coins).toBe(first.coins);
    expect(second.stock).toEqual(stock);
  });

  it('every aquarium lives on, also the ones not in view', () => {
    const game = rich();
    game.buy('tank');
    game.state.coins = 0;
    game.advance(10);
    expect(game.tank(1).animals).toHaveLength(3);
    const first = game.tank(0);
    const hunger = first.animals.map((a) => a.hunger);
    game.advance(30);
    expect(first.animals.every((a, i) => a.hunger > hunger[i]!)).toBe(true);
    expect(first.care.glass).toBeGreaterThan(0.1);
  });

  it('buttons act on the aquarium in view: the boy walks over and feeds only that one', () => {
    const game = rich();
    game.buy('tank');
    game.advance(10);
    game.drainEvents();
    game.request('feed');
    game.advance(0.1);
    expect(game.state.boy.tank).toBe(1);
    game.advance(15);
    expect(game.state.boy.x).toBeGreaterThanOrEqual(STATIONS.tankMinX + TANK_SPACING);
    const events = game.drainEvents();
    expect(events.some((e) => e.type === 'ate' && e.tank === 1)).toBe(true);
    expect(events.some((e) => e.type === 'ate' && e.tank === 0)).toBe(false);
  });

  it('a queued task stays with the aquarium it was asked for, even after switching or buying', () => {
    const game = rich();
    game.state.care.glass = 1;
    game.request('feed');
    game.request('clean');
    game.buy('tank');
    game.advance(40);
    // Aquarium 1 was cleaned (and has only begun to get dirty again).
    expect(game.tank(0).care.glass).toBeLessThan(0.5);
    const cleaned = game.drainEvents().filter((e) => e.type === 'cleaned');
    expect(cleaned.map((e) => e.tank)).toEqual([0]);
  });

  it('he runs the long way between aquariums', () => {
    const game = rich();
    game.buy('tank');
    game.advance(10);
    const from = game.state.boy.x;
    game.request('clean');
    game.advance(1);
    expect(game.state.boy.x - from).toBeGreaterThan(BOY_SPEED * 2);
  });

  it('switches the view only to aquariums that exist', () => {
    const game = rich();
    expect(game.show(1)).toBe(false);
    game.buy('tank');
    expect(game.show(1)).toBe(false);
    expect(game.show(0)).toBe(true);
    expect(game.state.active).toBe(0);
    expect(game.show(-1)).toBe(false);
    expect(() => game.tank(5)).toThrow();
  });

  it('says when another aquarium needs help and where a hint comes from', () => {
    const game = rich();
    game.buy('tank');
    game.show(0);
    game.tank(1).care.water = SAD_AT;
    expect(hudModel(game.state).calling).toEqual([2]);
    expect(hudModel(game.state).tank).toEqual({ index: 0, count: 2 });
    expect(hintFor({ type: 'cleaned', tank: 1 }, 0)?.text).toBe('Aquarium 2: Blitzblank!');
    expect(hintFor({ type: 'cleaned', tank: 0 }, 0)?.text).toBe('Blitzblank!');
    expect(hintFor({ type: 'bought', item: 'tank' })?.text).toBe('Ein neues Aquarium! Hier fängst du neu an.');
    expect(hintFor({ type: 'full', item: 'tank' })?.text).toBe('Mehr Aquarien passen nicht ins Zimmer.');
  });

  it('are all saved, together with the one in view', () => {
    const game = rich();
    game.buy('castle');
    game.buy('tank');
    game.buy('plant');
    game.advance(10);
    const restored = decode(encode(game.state))!;
    expect(restored.tanks).toHaveLength(2);
    expect(restored.active).toBe(1);
    expect(restored.decor.map((d) => d.kind)).toEqual(['plant']);
    expect(restored.tanks[0]!.decor.map((d) => d.kind)).toEqual(['castle']);
    expect(restored.tanks[1]!.animals).toHaveLength(3);
    const again = new Game(restored);
    again.show(0);
    expect(again.state.decor.map((d) => d.kind)).toEqual(['castle']);
  });
});
