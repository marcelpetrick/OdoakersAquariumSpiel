// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { ShopItem } from './shop';
import type { FoodKind, Mood, Species, Task, Temper } from './state';

/**
 * What happened during a step. The core only emits ids and numbers; the interface turns them into
 * sounds, sparkles and words.
 */
export type GameEvent =
  | { type: 'hatched'; id: number; species: Species }
  /** A nice animal ate and paid `coins`. */
  | { type: 'ate'; id: number; food: FoodKind; coins: number }
  /** A thief crab ate food that was meant for the others. */
  | { type: 'stolen'; id: number; food: FoodKind }
  | { type: 'foodRotted'; id: number }
  /** The boy starts a task (he may still have to walk there). */
  | { type: 'taskStarted'; task: Task }
  /** The boy finished a task. `ok` is false when there was nothing to do it with (e.g. no food). */
  | { type: 'taskDone'; task: Task; ok: boolean }
  /** The stock of this food is empty: time to go shopping. */
  | { type: 'noStock'; food: FoodKind }
  | { type: 'cleaned' }
  | { type: 'waterChanged' }
  | { type: 'moodChanged'; id: number; mood: Mood }
  | { type: 'died'; id: number; species: Species }
  /** A well fed animal laid an egg. */
  | { type: 'eggLaid'; id: number; species: Species }
  /** A wild thief crab sneaked into the tank. */
  | { type: 'thiefArrived'; id: number }
  /** The own crab changed its mind. */
  | { type: 'temperChanged'; id: number; temper: Temper }
  /** Red food chased `count` thieves away. */
  | { type: 'thievesFled'; count: number }
  /** A chased thief has left the tank. */
  | { type: 'thiefLeft'; id: number }
  | { type: 'bought'; item: ShopItem }
  /** Not enough coins for this item. */
  | { type: 'noMoney'; item: ShopItem }
  /** No room left for another egg or decoration. */
  | { type: 'full'; item: ShopItem }
  /** An animal was sold to the shop for `coins`. */
  | { type: 'sold'; id: number; species: Species; coins: number }
  /** Pocket money arrived. */
  | { type: 'allowance'; coins: number };

export type Emit = (event: GameEvent) => void;
