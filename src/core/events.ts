// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { FoodKind, Species } from './state';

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
  | { type: 'foodRotted'; id: number };

export type Emit = (event: GameEvent) => void;
