// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { foodOf, requestTask, stepBoy } from './boy';
import { stepBreeding } from './breeding';
import { chaseThieves, stepCrabs } from './crabs';
import { changeWater, clean, soilSand, stepCare } from './care';
import { stepEggs } from './eggs';
import type { GameEvent } from './events';
import { dropFood, stepFood } from './food';
import { sell, stepAllowance } from './money';
import { stepMood } from './mood';
import { stepSharks } from './sharks';
import { buy, type ShopItem } from './shop';
import { createGame, type FoodKind, type GameState, type Task } from './state';
import { stepAnimals } from './swim';

/** Longest step the rules take at once; longer frames are split so nothing tunnels. */
export const MAX_STEP = 0.1;

/** The running game: its state, the rules that advance it and the events they produced. */
export class Game {
  state: GameState;
  private events: GameEvent[] = [];

  constructor(state: GameState = createGame()) {
    this.state = state;
  }

  /** Advance the game by `seconds`, in slices of at most MAX_STEP. */
  advance(seconds: number): void {
    let left = Math.max(0, seconds);
    while (left > 1e-9) {
      const dt = Math.min(MAX_STEP, left);
      this.step(dt);
      left -= dt;
    }
  }

  /**
   * Ask the boy to do a task. Food tasks are refused straight away (with a `noStock` event) when
   * that food has run out, so the interface can point at the shop.
   */
  request(task: Task): boolean {
    const food = foodOf(task);
    if (food && this.state.stock[food] <= 0) {
      this.events.push({ type: 'noStock', food });
      return false;
    }
    return requestTask(this.state.boy, task);
  }

  /**
   * Put food into the tank right now, taking one portion from the stock. Returns false when the
   * stock is empty. The boy calls this once he stands at the tank.
   */
  feed(kind: FoodKind, x = 0): boolean {
    if (this.state.stock[kind] <= 0) return false;
    this.state.stock[kind] -= 1;
    dropFood(this.state, kind, x);
    return true;
  }

  /**
   * Buy something in the shop. It arrives at once; the boy still walks to the door and back with a
   * shopping bag, so the purchase can be seen.
   */
  buy(item: ShopItem): boolean {
    if (!buy(this.state, item, (e) => this.events.push(e))) return false;
    const boy = this.state.boy;
    if (boy.task !== 'shop' && !boy.queue.includes('shop')) requestTask(boy, 'shop');
    return true;
  }

  /**
   * Sell one of the player's animals to the shop. Returns the coins paid, 0 when it cannot be sold.
   * Like buying, the boy walks to the door and back.
   */
  sell(id: number): number {
    const coins = sell(this.state, id, (e) => this.events.push(e));
    const boy = this.state.boy;
    if (coins > 0 && boy.task !== 'shop' && !boy.queue.includes('shop')) requestTask(boy, 'shop');
    return coins;
  }

  /** Events since the last call, oldest first. */
  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** The effect of a task the boy has just finished at `x`. */
  private perform(task: Task, x: number, emit: (e: GameEvent) => void): boolean {
    if (task === 'clean') clean(this.state, emit);
    if (task === 'water') changeWater(this.state, emit);
    const food = foodOf(task);
    if (!food) return true;
    if (this.feed(food, x)) {
      if (food === 'red') chaseThieves(this.state, emit);
      return true;
    }
    emit({ type: 'noStock', food });
    return false;
  }

  private step(dt: number): void {
    const stepEvents: GameEvent[] = [];
    const emit = (event: GameEvent): void => {
      stepEvents.push(event);
      this.events.push(event);
    };
    this.state.time += dt;
    stepBoy(this.state.boy, dt, emit, (task, x) => this.perform(task, x, emit));
    stepEggs(this.state, dt, emit);
    stepFood(this.state, dt, emit);
    stepAnimals(this.state, dt, emit);
    stepCrabs(this.state, dt, emit);
    stepSharks(this.state, dt, emit);
    stepCare(this.state, dt);
    soilSand(this.state, stepEvents);
    stepMood(this.state, dt, emit);
    stepBreeding(this.state, stepEvents, emit);
    stepAllowance(this.state, dt, emit);
  }
}
