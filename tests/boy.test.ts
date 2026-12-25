// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { BOY_RUN, BOY_SPEED, MAX_QUEUE, STATIONS, TANK_SPACING, WORK_SECONDS } from '../src/core/balance';
import { foodOf, plan, requestTask, stepBoy } from '../src/core/boy';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { createGame, newBoy } from '../src/core/state';

describe('the boy', () => {
  it('walks to the tank with food, feeds and stays there', () => {
    const game = new Game(createGame(2));
    game.state.boy.x = 12;
    expect(game.request('feed')).toBe(true);
    game.advance(0.1);
    expect(game.state.boy.carry).toBe('food');
    expect(game.state.boy.x).toBeLessThan(12);
    expect(game.state.food).toEqual([]);
    game.advance(3);
    expect(game.state.boy.x).toBe(STATIONS.tankMaxX);
    expect(game.state.food.length).toBeGreaterThan(0);
    const events = game.drainEvents().map((e) => e.type);
    expect(events).toContain('taskStarted');
    expect(events).toContain('taskDone');
    game.advance(1);
    expect(game.state.boy.carry).toBe('none');
    expect(game.state.boy.task).toBeNull();
  });

  it('feeds from where he stands when he is already at the tank', () => {
    expect(plan('treat', 2)).toEqual([{ x: 2, seconds: expect.any(Number) as number, carry: 'treat' }]);
    expect(plan('red', -20)[0].x).toBe(STATIONS.tankMinX);
  });

  it('carries what the task needs', () => {
    const carried = (['feed', 'treat', 'red', 'blue', 'clean', 'shop'] as const).map((task) => plan(task, 0)[0].carry);
    expect(carried).toEqual(['food', 'treat', 'red', 'blue', 'sponge', 'bag']);
  });

  it('fills the bucket at the tap of the right aquarium, then pours it in there', () => {
    for (const tank of [0, 2])
      expect(plan('water', 0, tank)).toEqual([
        { x: STATIONS.tap + tank * TANK_SPACING, seconds: WORK_SECONDS.fetch, carry: 'bucket' },
        { x: STATIONS.tankMaxX + tank * TANK_SPACING, seconds: WORK_SECONDS.pour, carry: 'bucket' },
      ]);
  });

  it('walks at his own pace and runs when it is far', () => {
    const after = (x: number, seconds: number): number => {
      const boy = newBoy();
      boy.x = x;
      requestTask(boy, 'shop');
      stepBoy(
        boy,
        seconds,
        () => undefined,
        () => true,
      );
      return x - boy.x;
    };
    expect(after(STATIONS.door + 10, 0.1)).toBeCloseTo(BOY_SPEED * 0.1);
    expect(after(STATIONS.door + 10, 1)).toBeCloseTo(BOY_SPEED);
    expect(after(STATIONS.door + BOY_RUN.distance + 10, 0.1)).toBeCloseTo(BOY_SPEED * BOY_RUN.factor * 0.1);
  });

  it('goes to the door to shop', () => {
    const game = new Game(createGame(2));
    game.request('shop');
    game.advance(10);
    expect(game.state.boy.x).toBe(STATIONS.door);
    expect(game.drainEvents()).toContainEqual({ type: 'taskDone', task: 'shop', ok: true });
  });

  it('does tasks one after the other and ignores taps beyond the queue', () => {
    const boy = newBoy();
    for (let i = 0; i < MAX_QUEUE; i++) expect(requestTask(boy, 'feed')).toBe(true);
    expect(requestTask(boy, 'feed')).toBe(false);
    const events: GameEvent[] = [];
    const done: string[] = [];
    for (let i = 0; i < 100; i++)
      stepBoy(
        boy,
        0.1,
        (e) => events.push(e),
        (task) => {
          done.push(task);
          return true;
        },
      );
    expect(done).toEqual(['feed', 'feed', 'feed']);
    expect(events.filter((e) => e.type === 'taskStarted')).toHaveLength(3);
  });

  it('counts the task in hand towards the queue limit', () => {
    const boy = newBoy();
    expect(requestTask(boy, 'feed')).toBe(true);
    stepBoy(
      boy,
      0.1,
      () => undefined,
      () => true,
    );
    expect(boy.task).toBe('feed');
    expect(boy.queue).toEqual([]);
    for (let i = 1; i < MAX_QUEUE; i++) expect(requestTask(boy, 'clean')).toBe(true);
    expect(requestTask(boy, 'clean')).toBe(false);
    expect(boy.queue).toHaveLength(MAX_QUEUE - 1);
  });

  it('takes a queued task without a recorded aquarium to the first one', () => {
    const boy = newBoy();
    boy.tank = 1;
    boy.queue.push('clean');
    stepBoy(
      boy,
      0.1,
      () => undefined,
      () => true,
    );
    expect(boy.task).toBe('clean');
    expect(boy.tank).toBe(0);
    expect(boy.steps).toEqual(plan('clean', STATIONS.rest, 0));
  });

  it('refuses food tasks when the stock is empty and says so', () => {
    const game = new Game(createGame(2));
    game.state.stock.treat = 0;
    expect(game.request('treat')).toBe(false);
    expect(game.drainEvents()).toEqual([{ type: 'noStock', food: 'treat' }]);
  });

  it('reports a failed feed when the food ran out on the way', () => {
    const game = new Game(createGame(2));
    game.state.stock.red = 1;
    game.request('red');
    game.state.stock.red = 0;
    game.advance(5);
    const events = game.drainEvents();
    expect(events).toContainEqual({ type: 'taskDone', task: 'red', ok: false });
    expect(events).toContainEqual({ type: 'noStock', food: 'red' });
  });

  it('knows which food a task needs', () => {
    expect(foodOf('feed')).toBe('pellet');
    expect(foodOf('treat')).toBe('treat');
    expect(foodOf('red')).toBe('red');
    expect(foodOf('shop')).toBeNull();
  });

  it('works through tasks with several steps', () => {
    const boy = newBoy();
    boy.x = 0;
    boy.task = 'shop';
    boy.steps = [
      { x: 2, seconds: 1, carry: 'bag' },
      { x: -2, seconds: 1, carry: 'food' },
    ];
    boy.workLeft = 1;
    const carried: string[] = [];
    let done = 0;
    for (let i = 0; i < 40; i++) {
      stepBoy(
        boy,
        0.1,
        () => undefined,
        () => {
          done++;
          return true;
        },
      );
      carried.push(boy.carry);
    }
    expect(done).toBe(1);
    expect(boy.x).toBe(-2);
    expect(carried).toContain('bag');
    expect(carried).toContain('food');
  });

  it('guards against a task without steps', () => {
    const boy = newBoy();
    boy.task = 'feed';
    expect(() => {
      stepBoy(
        boy,
        0.1,
        () => undefined,
        () => true,
      );
    }).toThrow('at least one step');
  });
});
