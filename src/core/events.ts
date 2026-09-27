// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Species } from './state';

/**
 * What happened during a step. The core only emits ids and numbers; the interface turns them into
 * sounds, sparkles and words.
 */
export interface GameEvent {
  type: 'hatched';
  id: number;
  species: Species;
}

export type Emit = (event: GameEvent) => void;
