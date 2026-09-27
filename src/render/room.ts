// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { MAX_TANKS, STATIONS, TANK_SPACING } from '../core/balance';
import { COLORS, type Kit } from './kit';

/** The room: floor, wall and the shop door on the far left. The aquariums stand in it (TankStand). */
export class Room {
  constructor(private readonly kit: Kit) {
    const root = new TransformNode('room', kit.scene);
    // Wide enough for every aquarium there may be, side by side.
    const width = 60 + (MAX_TANKS - 1) * TANK_SPACING;
    const middle = ((MAX_TANKS - 1) * TANK_SPACING) / 2;
    kit.box('floor', root, [width, 0.2, 30], [middle, -0.1, 4], kit.mat('floor', COLORS.floor, 0.1));
    kit.box('wall', root, [width, 30, 0.2], [middle, 15, 6], kit.mat('wall', COLORS.wall, 0.15));
    this.buildDoor(root);
  }

  /** The door to the shop on the left, with a cart sign. */
  private buildDoor(root: TransformNode): void {
    const door = this.kit.box('door', root, [4, 8, 0.3], [STATIONS.door, 4, 5.8], this.kit.mat('door', COLORS.darkWood, 0.2));
    door.isPickable = false;
    this.kit.sphere('knob', root, [0.35, 0.35, 0.35], [STATIONS.door + 1.4, 4, 5.5], this.kit.mat('gold', COLORS.gold, 0.6));
    const sign = this.kit.painted('shop-sign', 256, (ctx, size) => {
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(0, 0, size, size);
      ctx.font = `${size * 0.6}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🛒', size / 2, size / 2);
    });
    this.kit.box('sign', root, [2, 2, 0.05], [STATIONS.door, 9.3, 5.7], sign);
  }
}
