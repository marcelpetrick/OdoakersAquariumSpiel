// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Boy, Carry } from '../core/state';
import { BOY_Z, COLORS, type Kit } from './kit';

/** The boy: big head, yellow shirt, blue trousers. He walks, turns to the tank and works with his hands. */
export class BoyView {
  readonly root: TransformNode;
  /** Left and right. */
  private readonly legs: readonly [TransformNode, TransformNode];
  private readonly arms: readonly [TransformNode, TransformNode];
  private readonly items = new Map<Carry, Mesh>();
  private facing = 0;
  private lastX: number;

  constructor(kit: Kit, boy: Boy) {
    const scene = kit.scene;
    this.root = new TransformNode('boy', scene);
    const skin = kit.mat('boy-skin', COLORS.skin, 0.25);
    const shirt = kit.mat('boy-shirt', COLORS.shirt);
    const pants = kit.mat('boy-pants', COLORS.pants);
    const hair = kit.mat('boy-hair', COLORS.hair, 0.1);
    const leg = (side: number): TransformNode => {
      const hip = new TransformNode('hip', scene);
      hip.parent = this.root;
      hip.position.set(side * 0.35, 2.1, 0);
      kit.cylinder('leg', hip, 2, 0.5, [0, -1, 0], pants);
      kit.sphere('shoe', hip, [0.6, 0.35, 0.85], [0, -2, -0.15], kit.mat('boy-shoe', COLORS.darkWood, 0.1));
      return hip;
    };
    this.legs = [leg(-1), leg(1)];
    kit.cylinder('torso', this.root, 2, 1.4, [0, 3, 0], shirt);
    kit.sphere('belly', this.root, [1.4, 0.6, 1.4], [0, 2.05, 0], shirt);
    const head = new TransformNode('head', scene);
    head.parent = this.root;
    head.position.set(0, 4.9, 0);
    kit.sphere('face', head, [1.8, 1.8, 1.8], [0, 0, 0], skin);
    kit.sphere('hair', head, [1.9, 1.2, 1.9], [0, 0.45, 0.12], hair);
    const eyes = new TransformNode('eyes', scene);
    eyes.parent = head;
    eyes.rotation.y = Math.PI / 2;
    kit.eyes(eyes, [0.75, 0.1, 0], 0.32, 0.32);
    const mouth = kit.mouth(eyes, [0.86, -0.35, 0], 0.5);
    mouth.rotation.z = -0.2;
    const arm = (side: number): TransformNode => {
      const shoulder = new TransformNode('shoulder', scene);
      shoulder.parent = this.root;
      shoulder.position.set(side * 0.9, 3.8, 0);
      kit.cylinder('arm', shoulder, 1.6, 0.36, [0, -0.8, 0], shirt);
      kit.sphere('hand', shoulder, [0.45, 0.45, 0.45], [0, -1.65, 0], skin);
      return shoulder;
    };
    this.arms = [arm(-1), arm(1)];
    this.buildItems(kit, this.arms[1]);
    this.lastX = boy.x;
    this.root.position.set(boy.x, 0, BOY_Z);
  }

  /** Everything he can carry, hidden until needed. */
  private buildItems(kit: Kit, hand: TransformNode): void {
    const at: [number, number, number] = [0, -1.9, -0.25];
    this.items.set('food', kit.box('food-box', hand, [0.5, 0.7, 0.3], at, kit.mat('food-box', COLORS.pellet)));
    this.items.set('treat', kit.cylinder('treat-stick', hand, 0.9, 0.16, at, kit.mat('treat', COLORS.treat)));
    this.items.set('red', kit.sphere('red-jar', hand, [0.5, 0.6, 0.5], at, kit.mat('red-food', COLORS.red, 0.5)));
    this.items.set('blue', kit.sphere('blue-jar', hand, [0.5, 0.6, 0.5], at, kit.mat('blue-food', COLORS.blue, 0.5)));
    this.items.set('sponge', kit.box('sponge', hand, [0.6, 0.35, 0.45], at, kit.mat('sponge', COLORS.shirt, 0.3)));
    this.items.set('bucket', kit.cylinder('bucket', hand, 0.8, 0.8, [0, -2.1, -0.3], kit.mat('bucket', COLORS.turtleStripe, 0.3)));
    this.items.set('bag', kit.box('bag', hand, [0.8, 0.9, 0.5], [0, -2.1, -0.2], kit.mat('bag', COLORS.wood, 0.2)));
    for (const mesh of this.items.values()) mesh.setEnabled(false);
  }

  update(boy: Boy, dt: number, time: number): void {
    const walking = Math.abs(boy.x - this.lastX) > 1e-4;
    const direction = Math.sign(boy.x - this.lastX);
    this.lastX = boy.x;
    this.root.position.set(boy.x, 0, BOY_Z);

    // His face looks along -z (at the viewer). Walking he turns to his way; at work he faces the tank.
    const want = walking ? -direction * (Math.PI / 2) : boy.task ? Math.PI : 0;
    this.facing += (want - this.facing) * Math.min(1, dt * 8);
    this.root.rotation.y = this.facing;

    const swing = walking ? Math.sin(time * 10) * 0.6 : 0;
    const [left, right] = this.legs;
    left.rotation.x = swing;
    right.rotation.x = -swing;
    const [leftArm, rightArm] = this.arms;
    leftArm.rotation.x = -swing * 0.7;
    const working = boy.task !== null && !walking;
    const scrub = boy.carry === 'sponge' ? Math.sin(time * 12) * 0.5 : 0;
    rightArm.rotation.x = working ? -2.4 + scrub : swing * 0.7;
    rightArm.rotation.z = working && boy.carry === 'bucket' ? Math.sin(time * 3) * 0.3 : 0;
    this.root.position.y = walking ? Math.abs(Math.sin(time * 10)) * 0.12 : 0;

    for (const [carry, mesh] of this.items) mesh.setEnabled(carry === boy.carry);
  }
}
