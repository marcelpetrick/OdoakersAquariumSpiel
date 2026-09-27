// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { BOUGHT_EGG_HATCH, MAX_PETS, MAX_TANKS, SAND_Y, SHOP, TANK, TANK_PRICES } from './balance';
import type { Emit } from './events';
import { range } from './rng';
import { layEgg, newId, newTank, petCount, type DecorKind, type GameState, type Species, type Vec3 } from './state';

export type ShopItem = keyof typeof SHOP;

export const SHOP_ITEMS = Object.keys(SHOP) as ShopItem[];
const EGGS: Partial<Record<ShopItem, Species>> = { crabEgg: 'crab', fishEgg: 'fish', turtleEgg: 'turtle' };
const DECOR: Partial<Record<ShopItem, DecorKind>> = { plant: 'plant', rock: 'rock', shell: 'shell', chest: 'chest', castle: 'castle' };

/** What an item costs; a further aquarium costs more the more there are (TANK_PRICES). */
export function priceOf(item: ShopItem, state?: GameState): number {
  if (item === 'tank' && state) return TANK_PRICES[Math.min(state.tanks.length, TANK_PRICES.length) - 1] ?? SHOP.tank.price;
  return SHOP[item].price;
}

/** Why an item cannot be bought right now, or null when it can. */
export function blocker(state: GameState, item: ShopItem): 'noMoney' | 'full' | null {
  if (item === 'tank' && state.tanks.length >= MAX_TANKS) return 'full';
  if (state.coins < priceOf(item, state)) return 'noMoney';
  if (EGGS[item] && petCount(state) >= MAX_PETS) return 'full';
  return null;
}

/** A free spot on the sand, keeping some distance from the decorations already there. */
function freeSpot(state: GameState): Vec3 {
  let best = { x: 0, y: SAND_Y, z: 0 };
  let bestGap = -1;
  for (let i = 0; i < 12; i++) {
    const spot = { x: range(state, TANK.minX + 1.2, TANK.maxX - 1.2), y: SAND_Y, z: range(state, TANK.minZ + 0.8, TANK.maxZ - 0.8) };
    const gap = Math.min(Infinity, ...state.decor.map((d) => Math.hypot(d.x - spot.x, d.z - spot.z)));
    if (gap > bestGap) {
      best = spot;
      bestGap = gap;
    }
  }
  return best;
}

/** Buy an item: food goes into the stock, eggs onto the sand, decorations into the tank, a tank into the room. */
export function buy(state: GameState, item: ShopItem, emit: Emit): boolean {
  const reason = blocker(state, item);
  if (reason) {
    emit({ type: reason, item });
    return false;
  }
  state.coins -= priceOf(item, state);
  if (item === 'tank') {
    // The new aquarium starts afresh with three eggs, and the player looks at it straight away.
    state.tanks.push(newTank(state));
    state.active = state.tanks.length - 1;
    emit({ type: 'bought', item });
    return true;
  }
  const species = EGGS[item];
  const decor = DECOR[item];
  if (species) layEgg(state, species, freeSpot(state), BOUGHT_EGG_HATCH);
  else if (decor) {
    const spot = freeSpot(state);
    state.decor.push({ id: newId(state), kind: decor, x: spot.x, z: spot.z });
  } else if (item === 'pellet' || item === 'treat' || item === 'red' || item === 'blue') state.stock[item] += SHOP[item].amount;
  emit({ type: 'bought', item });
  return true;
}
