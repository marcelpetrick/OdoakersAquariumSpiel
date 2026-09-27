// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { SAND_Y, STATIONS, TANK } from '../core/balance';
import type { Care } from '../core/state';
import { COLORS, type Kit, TANK_BASE } from './kit';
import { Scenery } from './scenery';

const GLASS = 0.15;
const WIDTH = TANK.maxX - TANK.minX + GLASS * 2;
const DEPTH = TANK.maxZ - TANK.minZ + GLASS * 2;
const HEIGHT = TANK.maxY + 0.6;

/** The room around the tank: floor, wall, table, the shop door, the tap and the tank itself. */
export class Room {
  private readonly water: StandardMaterial;
  private readonly sand: StandardMaterial;
  private readonly algae: Mesh;
  private readonly bubbles: Mesh[] = [];
  private readonly scenery: Scenery;

  constructor(private readonly kit: Kit) {
    const scene = kit.scene;
    const root = new TransformNode('room', scene);
    kit.box('floor', root, [60, 0.2, 30], [0, -0.1, 4], kit.mat('floor', COLORS.floor, 0.1));
    kit.box('wall', root, [60, 30, 0.2], [0, 15, 6], kit.mat('wall', COLORS.wall, 0.15));
    this.buildTable(root);
    this.buildDoor(root);
    this.buildTap(root);
    this.scenery = new Scenery(kit);

    const tank = new TransformNode('tank', scene);
    tank.parent = root;
    tank.position.y = TANK_BASE;
    this.sand = kit.mat('sand', COLORS.sand.clone(), 0.3);
    kit.box('sand', tank, [WIDTH - GLASS * 2, SAND_Y, DEPTH - GLASS * 2], [0, SAND_Y / 2, 0], this.sand);
    for (let i = 0; i < 26; i++) {
      const x = TANK.minX + 0.4 + ((i * 7.3) % (WIDTH - 1));
      const z = TANK.minZ + 0.3 + ((i * 3.1) % (DEPTH - 0.8));
      kit.sphere(
        'pebble',
        tank,
        [0.3, 0.18, 0.26],
        [x, SAND_Y, z],
        kit.mat(`pebble-${i % 3}`, [COLORS.rock, COLORS.shell, COLORS.white][i % 3] ?? COLORS.rock, 0.2),
      );
    }
    this.water = kit.mat('water', COLORS.water.clone(), 0.35);
    this.water.alpha = 0.3;
    this.water.backFaceCulling = false;
    // The water starts a hair above the sand so the two surfaces do not flicker against each other.
    const water = kit.box(
      'water',
      tank,
      [WIDTH - GLASS * 2 - 0.02, TANK.maxY - SAND_Y - 0.02, DEPTH - GLASS * 2 - 0.02],
      [0, SAND_Y + (TANK.maxY - SAND_Y) / 2 + 0.01, 0],
      this.water,
    );
    water.alphaIndex = 1;
    const glass = kit.mat('glass', new Color3(0.8, 0.95, 1), 0.3);
    glass.alpha = 0.12;
    const pane = kit.box('glass', tank, [WIDTH, HEIGHT, DEPTH], [0, HEIGHT / 2 - 0.05, 0], glass);
    pane.alphaIndex = 2;
    const rim = kit.mat('rim', COLORS.darkWood, 0.15);
    kit.box('rim-front', tank, [WIDTH + 0.2, 0.25, 0.25], [0, HEIGHT, -DEPTH / 2], rim);
    kit.box('rim-back', tank, [WIDTH + 0.2, 0.25, 0.25], [0, HEIGHT, DEPTH / 2], rim);
    kit.box('base', tank, [WIDTH + 0.3, 0.3, DEPTH + 0.3], [0, -0.15, 0], rim);

    const algae = kit.painted('algae', 256, (ctx, size) => {
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(${60 + (i % 40)}, ${120 + (i % 60)}, 40, 0.75)`;
        ctx.beginPath();
        ctx.arc((i * 97) % size, (i * 57) % size, 3 + (i % 7) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    if (algae.diffuseTexture) algae.diffuseTexture.hasAlpha = true;
    algae.useAlphaFromDiffuseTexture = true;
    this.algae = kit.box('algae', tank, [WIDTH - 0.1, HEIGHT - 0.2, 0.02], [0, HEIGHT / 2, -DEPTH / 2 - 0.02], algae);
    this.algae.alphaIndex = 3;

    for (let i = 0; i < 10; i++)
      this.bubbles.push(kit.sphere('bubble', tank, [0.2, 0.2, 0.2], [TANK.minX + 1, SAND_Y, 1.5], kit.mat('bubble', COLORS.white, 0.8)));
    kit.cylinder('air-stone', tank, 0.3, 0.5, [TANK.minX + 1, SAND_Y + 0.1, 1.5], kit.mat('rock', COLORS.rock, 0.1));
  }

  private buildTable(root: TransformNode): void {
    const wood = this.kit.mat('table', COLORS.wood, 0.25);
    this.kit.box('table-top', root, [WIDTH + 2, 0.4, DEPTH + 1.5], [0, TANK_BASE - 0.5, 0], wood);
    for (const x of [-WIDTH / 2, WIDTH / 2])
      for (const z of [-DEPTH / 2, DEPTH / 2]) this.kit.box('table-leg', root, [0.4, TANK_BASE - 0.6, 0.4], [x, (TANK_BASE - 0.6) / 2, z], wood);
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

  /** The sink with a tap on the right, where the bucket is filled. */
  private buildTap(root: TransformNode): void {
    const metal = this.kit.mat('metal', COLORS.castle, 0.3);
    this.kit.box('sink-cabinet', root, [3.5, 4.5, 2.5], [STATIONS.tap + 1.5, 2.25, 4.4], this.kit.mat('cabinet', COLORS.white, 0.3));
    this.kit.cylinder('tap-pipe', root, 1.6, 0.3, [STATIONS.tap + 1.5, 5.3, 5.3], metal);
    const spout = this.kit.cylinder('tap-spout', root, 1, 0.25, [STATIONS.tap + 1.5, 6, 4.9], metal);
    spout.rotation.x = Math.PI / 2;
  }

  /** Dirt shows as algae on the glass, darker sand and greenish, cloudy water. */
  update(care: Care, time: number): void {
    this.scenery.update(time);
    this.water.diffuseColor = Color3.Lerp(COLORS.water, COLORS.murk, care.water);
    this.water.emissiveColor = this.water.diffuseColor.scale(0.35 * (1 - care.water * 0.6));
    this.water.alpha = 0.3 + care.water * 0.3;
    this.sand.diffuseColor = Color3.Lerp(COLORS.sand, COLORS.mud, care.sand);
    // Algae stay invisible while the glass is only a little dirty, then grow in quickly — but never
    // so thick that the animals disappear behind them.
    this.algae.visibility = Math.pow(care.glass, 1.6) * 0.55;
    this.algae.setEnabled(care.glass > 0.1);
    this.bubbles.forEach((bubble, i) => {
      const rise = (time * 0.9 + i * 0.8) % (TANK.maxY - SAND_Y);
      bubble.position.set(TANK.minX + 1 + Math.sin(time * 3 + i) * 0.15, SAND_Y + rise, 1.5);
    });
  }
}
