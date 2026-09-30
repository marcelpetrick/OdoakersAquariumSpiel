// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { TANK_SPACING } from './balance';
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
import { createGame, viewOf, type FoodKind, type GameState, type Tank, type Task } from './state';
import { stepAnimals } from './swim';

/** Longest step the rules take at once; longer frames are split so nothing tunnels. */
const MAX_STEP = 0.1;

/**
 * The running game: its state, the rules that advance it and the events they produced. With
 * several aquariums (F-32) every one of them lives on; buttons and the shop act on the one in view.
 */
export class Game {
  private readonly home: GameState;
  private readonly views = new WeakMap<Tank, GameState>();
  private events: GameEvent[] = [];

  constructor(state: GameState = createGame()) {
    this.home = state;
  }

  /** The aquarium the player looks at, together with everything the aquariums share. */
  get state(): GameState {
    return this.tank(this.home.active);
  }

  /** The rules' view of aquarium `index`. */
  tank(index: number): GameState {
    const tank = this.home.tanks[index];
    if (!tank) throw new Error(`no aquarium ${index}`);
    let view = this.views.get(tank);
    if (!view) {
      view = viewOf(this.home, tank);
      this.views.set(tank, view);
    }
    return view;
  }

  /** Look at another aquarium; returns false when there is none with that number. */
  show(index: number): boolean {
    if (index < 0 || index >= this.home.tanks.length || index === this.home.active) return false;
    this.home.active = index;
    return true;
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
   * Ask the boy to do a task in the aquarium in view. Food tasks are refused straight away (with a
   * `noStock` event) when that food has run out, so the interface can point at the shop; blue food
   * is refused (`noShark`) when no shark hunts there, so a tap never wastes 20 coins.
   */
  request(task: Task): boolean {
    const food = foodOf(task);
    if (food && this.state.stock[food] <= 0) {
      this.events.push({ type: 'noStock', food });
      return false;
    }
    if (food === 'blue' && !this.state.sharks.some((s) => s.poisoned === null)) {
      this.events.push({ type: 'noShark' });
      return false;
    }
    return requestTask(this.state.boy, task, this.home.active);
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
    if (boy.task !== 'shop' && !boy.queue.includes('shop')) requestTask(boy, 'shop', this.home.active);
    return true;
  }

  /**
   * Sell one of the player's animals to the shop. Returns the coins paid, 0 when it cannot be sold.
   * Like buying, the boy walks to the door and back.
   */
  sell(id: number): number {
    const coins = sell(this.state, id, (e) => this.events.push(e));
    const boy = this.state.boy;
    if (coins > 0 && boy.task !== 'shop' && !boy.queue.includes('shop')) requestTask(boy, 'shop', this.home.active);
    return coins;
  }

  /** Events since the last call, oldest first. */
  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** The effect of a task the boy has just finished at room position `x`, in the aquarium it was for. */
  private perform(task: Task, x: number, emit: (e: GameEvent) => void): boolean {
    const index = this.home.boy.tank;
    const state = this.tank(index);
    if (task === 'clean') clean(state, emit);
    if (task === 'water') changeWater(state, emit);
    const food = foodOf(task);
    if (!food) return true;
    if (state.stock[food] <= 0) {
      emit({ type: 'noStock', food });
      return false;
    }
    // A shark can leave while the boy is still on his way to the tank.
    if (food === 'blue' && !state.sharks.some((shark) => shark.poisoned === null)) {
      emit({ type: 'noShark' });
      return false;
    }
    state.stock[food] -= 1;
    dropFood(state, food, x - index * TANK_SPACING);
    if (food === 'red') chaseThieves(state, emit);
    return true;
  }

  private step(dt: number): void {
    const home = this.home;
    home.time += dt;
    // With several aquariums, events say which one, so the interface can tell when it is not the one in view.
    const emitter =
      (index: number, also?: GameEvent[]) =>
      (event: GameEvent): void => {
        const tagged = home.tanks.length > 1 ? { ...event, tank: index } : event;
        also?.push(tagged);
        this.events.push(tagged);
      };
    stepBoy(
      home.boy,
      dt,
      (e) => {
        emitter(home.boy.tank)(e);
      },
      (task, x) => this.perform(task, x, emitter(home.boy.tank)),
    );
    home.tanks.forEach((_, index) => {
      const state = this.tank(index);
      const stepEvents: GameEvent[] = [];
      const emit = emitter(index, stepEvents);
      stepEggs(state, dt, emit);
      stepFood(state, dt, emit);
      stepAnimals(state, dt, emit);
      stepCrabs(state, dt, emit);
      stepSharks(state, dt, emit);
      stepCare(state, dt);
      soilSand(state, stepEvents);
      stepMood(state, dt, emit);
      stepBreeding(state, stepEvents, emit);
    });
    stepAllowance(home, dt, (e) => this.events.push(e));
  }
}
