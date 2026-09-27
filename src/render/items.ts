// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Decoration, Food } from '../core/state';
import { COLORS, type Kit, SAND_TOP, toWorld } from './kit';

/** Pellets are little brown balls, treats long sticks, red food a glowing red ball. */
export class FoodView {
  readonly root: TransformNode;

  constructor(kit: Kit, food: Food) {
    this.root = new TransformNode(`food-${food.id}`, kit.scene);
    if (food.kind === 'pellet') kit.sphere('pellet', this.root, [0.24, 0.24, 0.24], [0, 0, 0], kit.mat('pellet', COLORS.pellet, 0.3));
    else if (food.kind === 'treat') {
      const stick = kit.cylinder('treat', this.root, 1.0, 0.18, [0, 0, 0], kit.mat('treat', COLORS.treat, 0.3));
      stick.rotation.z = Math.PI / 2;
    } else kit.sphere('red', this.root, [0.4, 0.4, 0.4], [0, 0, 0], kit.mat('red-food', COLORS.red, 0.5));
    this.update(food, 0);
  }

  update(food: Food, time: number): void {
    this.root.position = toWorld(food.pos);
    this.root.rotation.y = time * 0.8 + food.id;
    // Food that lies around too long darkens before it rots away.
    const age = Math.min(1, food.onSandFor / 25);
    for (const mesh of this.root.getChildMeshes()) mesh.visibility = 1 - age * 0.5;
  }

  dispose(): void {
    this.root.dispose();
  }
}

/** Plants sway, rocks and shells lie, the treasure chest glints, the castle has towers. */
export class DecorView {
  readonly root: TransformNode;
  private readonly sway: TransformNode[] = [];

  constructor(kit: Kit, decor: Decoration) {
    const scene = kit.scene;
    this.root = new TransformNode(`decor-${decor.id}`, scene);
    this.root.position.set(decor.x, SAND_TOP, decor.z);
    switch (decor.kind) {
      case 'plant':
        for (let i = 0; i < 5; i++) {
          const blade = new TransformNode('blade', scene);
          blade.parent = this.root;
          blade.position.set((i - 2) * 0.18, 0, ((i * 7) % 3) * 0.12 - 0.12);
          const height = 1.8 + ((i * 5) % 4) * 0.5;
          kit.cylinder('leaf', blade, height, 0.18, [0, height / 2, 0], kit.mat('plant', COLORS.plant, 0.25), 6);
          this.sway.push(blade);
        }
        break;
      case 'rock':
        kit.sphere('rock', this.root, [1.4, 0.8, 1.1], [0, 0.25, 0], kit.mat('rock', COLORS.rock, 0.1));
        kit.sphere('pebble', this.root, [0.6, 0.4, 0.5], [0.7, 0.1, 0.3], kit.mat('rock', COLORS.rock, 0.1));
        break;
      case 'shell': {
        const shell = kit.sphere('shell', this.root, [1.0, 0.45, 0.8], [0, 0.15, 0], kit.mat('shell', COLORS.shell, 0.3));
        shell.rotation.x = 0.3;
        kit.sphere('pearl', this.root, [0.25, 0.25, 0.25], [0, 0.35, -0.15], kit.mat('pearl', COLORS.white, 0.6));
        break;
      }
      case 'chest':
        kit.box('chest', this.root, [1.3, 0.8, 0.9], [0, 0.4, 0], kit.mat('chest', COLORS.darkWood, 0.15));
        kit.cylinder('lid', this.root, 1.3, 0.9, [0, 0.8, 0], kit.mat('chest', COLORS.darkWood, 0.15)).rotation.z = Math.PI / 2;
        kit.box('lock', this.root, [0.25, 0.3, 0.1], [0, 0.6, -0.47], kit.mat('gold', COLORS.gold, 0.6));
        break;
      case 'castle': {
        const stone = kit.mat('castle', COLORS.castle, 0.15);
        kit.box('keep', this.root, [1.6, 1.6, 1.2], [0, 0.8, 0], stone);
        for (const x of [-0.9, 0.9]) {
          kit.cylinder('tower', this.root, 2.4, 0.6, [x, 1.2, 0], stone);
          kit.cylinder('roof', this.root, 0.8, 0.8, [x, 2.8, 0], kit.mat('roof', COLORS.crabThief, 0.2), 16, 0);
        }
        kit.box('gate', this.root, [0.5, 0.7, 0.1], [0, 0.35, -0.61], kit.mat('gate', COLORS.black, 0));
        break;
      }
    }
  }

  update(time: number): void {
    this.sway.forEach((blade, i) => {
      blade.rotation.z = Math.sin(time * 1.2 + i) * 0.15;
    });
  }

  dispose(): void {
    this.root.dispose();
  }
}
