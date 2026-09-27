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
export const START_STOCK = { pellet: 10, treat: 2, red: 1, blue: 0 } as const;

/** How fast each animal moves (units per second) and whether it swims or walks on the sand. */
export const SPECIES = {
  fish: { speed: 2.2, swims: true },
  turtle: { speed: 1.2, swims: true },
  crab: { speed: 1.3, swims: false },
} as const;
/** Thieves scuttle faster than nice crabs, which is what makes them good at stealing. */
export const THIEF_SPEED = 2.4;

/** Hunger grows from 0 (full) to 1 (starving) in this many seconds. */
export const HUNGER_SECONDS = 300;
/** An animal this full ignores food. */
export const FULL_HUNGER = 0.02;
/** How close an animal must get to a piece of food to eat it. */
export const EAT_DISTANCE = 0.7;

/** One tap on "feed" drops this many pellets and uses one portion from the stock. */
export const PELLETS_PER_PORTION = 4;
/** Sinking speed per food kind, units per second. */
export const SINK_SPEED = { pellet: 0.8, treat: 0.6, red: 1, blue: 1 } as const;
/** Food lying on the sand for this long rots away. */
export const FOOD_ROT_SECONDS = 25;
/** Coins a nice animal gives for eating a piece. */
export const COINS_FOR = { pellet: 1, treat: 8 } as const;
/** How much a piece fills an animal up. */
export const FILL = { pellet: 0.15, treat: 0.5 } as const;

export const BOY_SPEED = 5;
/** For long walks between the aquariums he runs this many times faster. */
export const BOY_RUN = { distance: 20, factor: 3 } as const;
/**
 * Further aquariums (F-32) stand to the right of the first one, this far apart in the room, each on
 * its own table with its own tap. There is room for MAX_TANKS; each one costs more than the last.
 */
export const TANK_SPACING = 32;
export const MAX_TANKS = 3;
export const TANK_PRICES = [150, 300] as const;

/**
 * Where the boy stands for each place, for the first aquarium; the others add TANK_SPACING per
 * aquarium, except the shop door on the far left. At a tank he stays near his current spot.
 */
export const STATIONS = { tankMinX: -6, tankMaxX: 6, tap: 13, door: -13.5, rest: 3 } as const;
/** Seconds of work per task step. */
export const WORK_SECONDS = { feed: 1, fetch: 1.2, clean: 2.5, pour: 2, shop: 1.5 } as const;
/** How many tasks the boy remembers; more taps are ignored until he catches up. */
export const MAX_QUEUE = 3;

/** Seconds until the glass, the sand and the water are completely dirty when nobody cares. */
export const DIRT_SECONDS = { glass: 180, sand: 240, water: 360 } as const;
/** Rotting food dirties the sand this much per piece. */
export const ROT_DIRT = 0.03;

/** An animal is sad when it is this hungry or its home is this dirty. */
export const SAD_AT = 0.7;
/** Seconds of sadness in a row before an animal dies (roughly half an hour of play without care). */
export const DEATH_NEGLECT = 1500;
/** From this much neglect on, the game warns that an animal is very sad. */
export const WARN_NEGLECT = 900;
/** A happy animal forgets neglect this many times faster than it built up. */
export const RECOVER_RATE = 3;
/** Sad animals move at this fraction of their speed. */
export const SAD_SPEED = 0.5;
/** Seconds a dead animal takes to float up and fade away. */
export const FADE_SECONDS = 4;

/** Well fed animals lay an egg once they have eaten this much (a pellet counts 1, a treat 3). */
export const BREED_POINTS = 12;
export const BREED_WEIGHT = { pellet: 1, treat: 3 } as const;

/** Seconds between two wild thief crabs sneaking in (drawn from this range). */
export const THIEF_ARRIVAL = { min: 60, max: 120 } as const;
/** At most this many wild thieves at once. */
export const MAX_THIEVES = 2;
/**
 * The own crab changes its mind now and then (F-03: mostly a thief, sometimes nice): it stays a
 * thief for `thief` seconds and nice for `nice` seconds, each drawn from its range.
 */
export const TEMPER_SWITCH = { thief: { min: 60, max: 100 }, nice: { min: 25, max: 45 }, max: 100 } as const;
/** After red food the own crab stays nice at least this long. */
export const RED_CALM_SECONDS = 90;
/** A nice crab alone cleans completely dirty sand in this many seconds. */
export const CRAB_CLEAN_SECONDS = 200;

/** Everything in the shop and its price in coins. Food comes in packs of `amount` portions. */
export const SHOP = {
  pellet: { price: 8, amount: 5 },
  treat: { price: 5, amount: 1 },
  red: { price: 6, amount: 1 },
  blue: { price: 20, amount: 1 },
  crabEgg: { price: 25 },
  fishEgg: { price: 25 },
  turtleEgg: { price: 25 },
  plant: { price: 10 },
  rock: { price: 10 },
  shell: { price: 15 },
  chest: { price: 30 },
  castle: { price: 40 },
  /** The price of the next aquarium comes from TANK_PRICES; this is the first one. */
  tank: { price: TANK_PRICES[0] },
} as const;
/**
 * Decorations have no limit in the shop (F-20). A save with more than this many is treated as
 * broken, which only guards against garbage in the browser's storage.
 */
export const MAX_SAVED_DECOR = 10000;

/**
 * What the shop pays for an animal: a base price per kind, plus a coin per minute of age and half a
 * coin per food point eaten (a pellet counts 1, a treat 3), up to a maximum.
 */
export const SELL = { base: { crab: 5, fish: 6, turtle: 8 }, perMinute: 1, perFood: 0.5, max: 60 } as const;

/**
 * Sharks (F-30, F-31). The first one comes after `first` seconds of play, later ones every
 * `arrival` seconds, one at a time and only while there is a fish to hunt; otherwise the game looks
 * again after `retry` seconds. A shark circles for `biteEvery` seconds before it eats a fish, so
 * there is time to fetch blue food. Blue food makes it swell for `swell` seconds, shrink for
 * `shrink` seconds and then float belly up until the shop buys it for `value` coins.
 */
export const SHARK = {
  first: 300,
  arrival: { min: 240, max: 360 },
  retry: 30,
  speed: 1.6,
  chaseSpeed: 2.8,
  biteEvery: 45,
  biteDistance: 1,
  swell: 2,
  shrink: 5,
  swellScale: 1.5,
  smallScale: 0.5,
  floatSpeed: 0.8,
  /** Belly up it floats this far below the water surface, where it is still well in sight. */
  floatDepth: 1.4,
  value: 30,
} as const;

/** Pocket money: one coin every ten seconds, so the player can always buy food again. */
export const ALLOWANCE = { seconds: 10, coins: 1 } as const;
