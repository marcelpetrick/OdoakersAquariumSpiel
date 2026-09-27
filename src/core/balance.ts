// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Every tuning number of the game in one place. The values are the working assumptions from
 * docs/FRAGENKATALOG.md; change them here when the inventors answer.
 */

/** Inner water volume of the tank in world units. y = 0 is the glass floor. */
export const TANK = { minX: -9, maxX: 9, minY: 0, maxY: 8, minZ: -2.6, maxZ: 2.6 } as const;
/** Height of the sand surface; eggs, crabs and sunken food rest on it. */
export const SAND_Y = 0.5;

/** Seconds until the three starting eggs hatch, one after the other. */
export const START_HATCH_TIMES = [3, 5, 7] as const;
/** Seconds until a bought egg hatches. */
export const BOUGHT_EGG_HATCH = 20;
/** Seconds until an egg laid by a well fed animal hatches. */
export const LAID_EGG_HATCH = 15;
/** Most animals (plus eggs) the player can own; wild thieves do not count. */
export const MAX_PETS = 12;

export const START_COINS = 20;
export const START_STOCK = { pellet: 10, treat: 2, red: 1 } as const;
