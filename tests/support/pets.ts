// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/** Inhabitants for the view tests: calm, happy, in the middle of the tank — unless a test says otherwise. */
import { newBoy, type Animal, type Boy, type Decoration, type Egg, type Food, type Shark, type Species } from '../../src/core/state';

export function pet(species: Species, more: Partial<Animal> = {}): Animal {
  return {
    id: 1,
    species,
    temper: 'nice',
    wild: false,
    pos: { x: 0, y: 2, z: 0 },
    target: { x: 0, y: 2, z: 0 },
    hunger: 0,
    mood: 'happy',
    neglect: 0,
    deadFor: null,
    temperIn: 60,
    leaving: false,
    age: 10,
    eaten: 0,
    ...more,
  };
}

export function wildShark(more: Partial<Shark> = {}): Shark {
  return { id: 1, pos: { x: 0, y: 4, z: 0 }, target: { x: 5, y: 4, z: 0 }, biteIn: 45, poisoned: null, leaving: false, ...more };
}

export function piece(kind: Food['kind'], more: Partial<Food> = {}): Food {
  return { id: 1, kind, pos: { x: 1, y: 2, z: -1 }, onSandFor: 0, ...more };
}

export function egg(species: Species, more: Partial<Egg> = {}): Egg {
  return { id: 1, species, pos: { x: -4, y: 0.5, z: 0.5 }, hatchIn: 10, ...more };
}

export function decoration(kind: Decoration['kind'], more: Partial<Decoration> = {}): Decoration {
  return { id: 1, kind, x: 3, z: 1, ...more };
}

export function helper(more: Partial<Boy> = {}): Boy {
  return { ...newBoy(), x: 0, ...more };
}

/** A step of length one in the direction `heading`, as the views measure it (0 = to the right, counted towards the viewer). */
export function stride(pos: { x: number; y: number; z: number }, heading: number): void {
  pos.x += Math.cos(heading);
  pos.z -= Math.sin(heading);
}
