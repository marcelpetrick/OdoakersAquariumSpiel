// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { ShopItem } from './shop';
import type { FoodKind, Mood, Species, Task, Temper } from './state';

/**
 * What happened during a step. The core only emits ids and numbers; the interface turns them into
 * sounds, sparkles and words.
 */
export type GameEvent = (
  | { type: 'hatched'; id: number; species: Species }
  /** A nice animal ate and paid `coins`. */
  | { type: 'ate'; id: number; food: 'pellet' | 'treat'; coins: number }
  /** A thief crab ate food that was meant for the others. */
  | { type: 'stolen'; id: number; food: 'pellet' | 'treat' }
  | { type: 'foodRotted'; id: number }
  /** The boy starts a task (he may still have to walk there). */
  | { type: 'taskStarted'; task: Task }
  /** The boy finished a task. `ok` is false when there was nothing to do it with (e.g. no food). */
  | { type: 'taskDone'; task: Task; ok: boolean }
  /** Blue food was asked for, but no shark hunts in this aquarium. */
  | { type: 'noShark' }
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
  /** No room left for another egg, or for another aquarium in the room. */
  | { type: 'full'; item: ShopItem }
  /** An animal was sold to the shop for `coins`. */
  | { type: 'sold'; id: number; species: Species | 'shark'; coins: number }
  /** A shark swam in and hunts the fish. */
  | { type: 'sharkArrived'; id: number; hasBlue: boolean }
  /** A shark ate the fish `fish`. */
  | { type: 'sharkAte'; id: number; fish: number }
  /** A shark ate blue food and starts to swell. */
  | { type: 'sharkPoisoned'; id: number }
  /** A poisoned shark floats belly up and can be sold. */
  | { type: 'sharkDied'; id: number }
  /** A shark without fish to hunt has left the tank. */
  | { type: 'sharkLeft'; id: number }
  /** Pocket money arrived. */
  | { type: 'allowance'; coins: number }
) & {
  /** The aquarium it happened in, when it belongs to one (F-32). */
  tank?: number;
};

export type Emit = (event: GameEvent) => void;
