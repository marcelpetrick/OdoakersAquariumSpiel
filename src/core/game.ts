// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { stepEggs } from './eggs';
import type { GameEvent } from './events';
import { dropFood, stepFood } from './food';
import { createGame, type FoodKind, type GameState } from './state';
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
   * Put food into the tank right now, taking one portion from the stock. Returns false when the
   * stock is empty. The boy calls this once he stands at the tank.
   */
  feed(kind: FoodKind, x = 0): boolean {
    if (this.state.stock[kind] <= 0) return false;
    this.state.stock[kind] -= 1;
    dropFood(this.state, kind, x);
    return true;
  }

  /** Events since the last call, oldest first. */
  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private step(dt: number): void {
    const emit = (event: GameEvent): void => {
      this.events.push(event);
    };
    this.state.time += dt;
    stepEggs(this.state, dt, emit);
    stepFood(this.state, dt, emit);
    stepAnimals(this.state, dt, emit);
  }
}
