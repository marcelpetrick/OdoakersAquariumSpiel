// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { SAND_Y, TANK } from '../core/balance';
import { COLORS, type Kit, stillness, TANK_BASE } from './kit';

/** Pseudo random but fixed, so the scenery looks the same every time. */
function scatter(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** A texture that only glows: no lighting, colour and transparency from the painting. */
function glowing(material: StandardMaterial): StandardMaterial {
  material.disableLighting = true;
  material.emissiveColor = new Color3(1, 1, 1);
  material.useAlphaFromDiffuseTexture = true;
  material.backFaceCulling = false;
  if (material.diffuseTexture) {
    material.diffuseTexture.hasAlpha = true;
    material.emissiveTexture = material.diffuseTexture;
  }
  return material;
}

/**
 * Everything that makes the tank and the room look lovely but has no rules behind it: dancing
 * light on the sand, a glittering surface, a painted underwater backdrop, starter plants and
 * rocks, a window, a picture and a rug.
 */
export class Scenery {
  private readonly moving: { texture: Texture; u: number; v: number }[] = [];
  private readonly blades: TransformNode[] = [];

  /** Everything is built under `stand`, the aquarium's place in the room. */
  constructor(
    private readonly kit: Kit,
    stand: TransformNode,
    sunnyWindow: boolean,
  ) {
    const tank = new TransformNode('scenery', kit.scene);
    tank.parent = stand;
    tank.position.y = TANK_BASE;
    this.backdrop(tank);
    this.caustics(tank);
    this.surface(tank);
    this.starterPlants(tank);
    this.room(stand, sunnyWindow);
  }

  /** The back wall of the tank: deep blue fading up to turquoise, light rays, far seaweed and rocks. */
  private backdrop(tank: TransformNode): void {
    const material = this.kit.painted('backdrop', 512, (ctx, size) => {
      const sky = ctx.createLinearGradient(0, 0, 0, size);
      sky.addColorStop(0, '#6fd3f5');
      sky.addColorStop(0.6, '#1f7fc4');
      sky.addColorStop(1, '#0d4a85');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
      for (let i = 0; i < 6; i++) {
        const x = scatter(i, 1) * size;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + size * 0.08, 0);
        ctx.lineTo(x + size * 0.2, size);
        ctx.lineTo(x + size * 0.05, size);
        ctx.fill();
      }
      for (let i = 0; i < 26; i++) {
        const x = scatter(i, 2) * size;
        const h = size * (0.25 + scatter(i, 3) * 0.45);
        ctx.strokeStyle = i % 2 ? 'rgba(20, 110, 90, 0.75)' : 'rgba(30, 140, 100, 0.6)';
        ctx.lineWidth = size * 0.014;
        ctx.beginPath();
        ctx.moveTo(x, size);
        ctx.quadraticCurveTo(x + size * 0.05 * (scatter(i, 4) - 0.5) * 4, size - h / 2, x + size * 0.02, size - h);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(12, 50, 90, 0.85)';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.ellipse(scatter(i, 5) * size, size, size * (0.05 + scatter(i, 6) * 0.07), size * (0.04 + scatter(i, 7) * 0.08), 0, Math.PI, 0);
        ctx.fill();
      }
    });
    material.emissiveColor = new Color3(0.55, 0.55, 0.55);
    const width = TANK.maxX - TANK.minX;
    const height = TANK.maxY - SAND_Y;
    const plane = MeshBuilder.CreatePlane('backdrop', { width, height }, this.kit.scene);
    plane.parent = tank;
    plane.position.set(0, SAND_Y + height / 2, TANK.maxZ + 0.02);
    plane.material = material;
    plane.isPickable = false;
  }

  /** Light dancing on the sand, as under real water: two layers drifting in different directions. */
  private caustics(tank: TransformNode): void {
    for (const [layer, u, v] of [
      [0, 0.02, 0.013],
      [1, -0.015, 0.02],
    ] as const) {
      const material = glowing(
        this.kit.painted(`caustics-${layer}`, 256, (ctx, size) => {
          ctx.clearRect(0, 0, size, size);
          ctx.strokeStyle = 'rgba(255, 255, 230, 0.55)';
          ctx.lineWidth = 2.5;
          for (let i = 0; i < 40; i++) {
            ctx.beginPath();
            ctx.ellipse(
              scatter(i, 8 + layer) * size,
              scatter(i, 9 + layer) * size,
              10 + scatter(i, 10) * 26,
              8 + scatter(i, 11) * 20,
              scatter(i, 12) * Math.PI,
              0,
              Math.PI * 2,
            );
            ctx.stroke();
          }
        }),
      );
      material.alpha = 0.55;
      const texture = material.diffuseTexture as Texture;
      texture.uScale = 3;
      texture.vScale = 1;
      const plane = MeshBuilder.CreateGround(`caustics-${layer}`, { width: TANK.maxX - TANK.minX, height: TANK.maxZ - TANK.minZ }, this.kit.scene);
      plane.parent = tank;
      plane.position.y = SAND_Y + 0.02 + layer * 0.01;
      plane.material = material;
      plane.isPickable = false;
      this.moving.push({ texture, u, v });
    }
  }

  /** The water surface glitters from below. */
  private surface(tank: TransformNode): void {
    const material = glowing(
      this.kit.painted('surface', 256, (ctx, size) => {
        ctx.fillStyle = 'rgba(200, 240, 255, 0.35)';
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 30; i++) {
          const y = scatter(i, 13) * size;
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x <= size; x += 16) ctx.lineTo(x, y + Math.sin(x / 20 + i) * 4);
          ctx.stroke();
        }
      }),
    );
    material.alpha = 0.5;
    const texture = material.diffuseTexture as Texture;
    texture.uScale = 2;
    const plane = MeshBuilder.CreateGround('surface', { width: TANK.maxX - TANK.minX, height: TANK.maxZ - TANK.minZ }, this.kit.scene);
    plane.parent = tank;
    plane.position.y = TANK.maxY - 0.02;
    plane.material = material;
    plane.isPickable = false;
    this.moving.push({ texture, u: 0.01, v: 0.006 });
  }

  /** A few plants and rocks along the back from the start, so the tank never looks bare. */
  private starterPlants(tank: TransformNode): void {
    const greens = [COLORS.plant, Color3.FromHexString('#1f9e4a'), Color3.FromHexString('#63d46b')];
    for (const [x, z, count, tall] of [
      [-7.6, 1.9, 6, 4.5],
      [-5.9, 2.1, 4, 3],
      [5.2, 2.0, 5, 3.6],
      [7.4, 1.6, 7, 5.2],
    ] as const) {
      for (let i = 0; i < count; i++) {
        const blade = new TransformNode('starter-blade', this.kit.scene);
        blade.parent = tank;
        blade.position.set(x + (scatter(i, x) - 0.5) * 1.1, SAND_Y, z + (scatter(i, z) - 0.5) * 0.6);
        const height = tall * (0.6 + scatter(i, x + z) * 0.5);
        const green = greens[i % greens.length] ?? COLORS.plant;
        this.kit.cylinder('leaf', blade, height, 0.22, [0, height / 2, 0], this.kit.mat(`starter-green-${i % greens.length}`, green, 0.25), 6, 0.08);
        this.blades.push(blade);
      }
    }
    const stone = this.kit.mat('starter-stone', Color3.FromHexString('#7d8597'), 0.12);
    this.kit.sphere('starter-rock', tank, [2.2, 1.2, 1.4], [-3.2, SAND_Y + 0.25, 2.0], stone);
    this.kit.sphere('starter-rock', tank, [1.2, 0.8, 1.0], [-2.1, SAND_Y + 0.15, 2.2], stone);
    this.kit.sphere('starter-rock', tank, [1.6, 0.9, 1.1], [3.4, SAND_Y + 0.2, 2.1], stone);
  }

  /** Room decorations repeat by each tank, but only the first window shows the sun. */
  private room(stand: TransformNode, sunnyWindow: boolean): void {
    const room = new TransformNode('room-decor', this.kit.scene);
    room.parent = stand;
    const frame = this.kit.mat('frame', COLORS.white, 0.4);
    const sky = this.kit.painted(sunnyWindow ? 'window-sky-sun' : 'window-sky-clouds', 256, (ctx, size) => {
      const gradient = ctx.createLinearGradient(0, 0, 0, size);
      gradient.addColorStop(0, '#7cc8ff');
      gradient.addColorStop(1, '#cdeeff');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      if (sunnyWindow) {
        ctx.fillStyle = '#ffd84a';
        ctx.beginPath();
        ctx.arc(size * 0.75, size * 0.28, size * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      for (const [x, y] of [
        [0.25, 0.35],
        [0.45, 0.6],
      ] as const) {
        for (const dx of [-0.07, 0, 0.07]) {
          ctx.beginPath();
          ctx.arc(size * (x + dx), size * (y + (dx === 0 ? -0.03 : 0)), size * 0.07, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
    sky.emissiveColor = new Color3(0.8, 0.8, 0.8);
    this.kit.box('window', room, [7, 5, 0.05], [0, 16.2, 5.85], sky);
    this.kit.box('window-frame-h', room, [7.6, 0.35, 0.2], [0, 16.2, 5.8], frame);
    this.kit.box('window-frame-v', room, [0.35, 5.6, 0.2], [0, 16.2, 5.8], frame);
    for (const y of [13.55, 18.85]) this.kit.box('window-sill', room, [7.8, 0.35, 0.4], [0, y, 5.8], frame);
    for (const x of [-3.7, 3.7]) this.kit.box('window-side', room, [0.35, 5.6, 0.3], [x, 16.2, 5.8], frame);

    const picture = this.kit.painted('picture', 256, (ctx, size) => {
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.ellipse(size * 0.45, size * 0.5, size * 0.25, size * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(size * 0.68, size * 0.5);
      ctx.lineTo(size * 0.88, size * 0.34);
      ctx.lineTo(size * 0.88, size * 0.66);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(size * 0.32, size * 0.46, size * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4fb3ff';
      ctx.lineWidth = 6;
      for (const [x, y] of [
        [0.2, 0.2],
        [0.3, 0.12],
      ] as const) {
        ctx.beginPath();
        ctx.arc(size * x, size * y, size * 0.04, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    this.kit.box('picture-frame', room, [3.4, 3.4, 0.15], [14.6, 9.2, 5.85], this.kit.mat('picture-frame', COLORS.gold, 0.3));
    this.kit.box('picture', room, [3, 3, 0.1], [14.6, 9.2, 5.78], picture);

    const rug = this.kit.painted('rug', 256, (ctx, size) => {
      const colors = ['#ff9f6b', '#ffd46b', '#8fd8ff', '#b9f28c'];
      for (let r = 8; r >= 1; r--) {
        ctx.fillStyle = colors[r % colors.length] ?? '#ffd46b';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, (size / 2) * (r / 8), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const disc = MeshBuilder.CreateCylinder('rug', { height: 0.05, diameter: 12, tessellation: 48 }, this.kit.scene);
    disc.parent = room;
    disc.position.set(0, 0.03, -7.5);
    disc.scaling.z = 0.55;
    disc.material = rug;
    disc.isPickable = false;
  }

  update(time: number): void {
    if (stillness()) return;
    for (const m of this.moving) {
      m.texture.uOffset = time * m.u;
      m.texture.vOffset = time * m.v;
    }
    this.blades.forEach((blade, i) => {
      blade.rotation.z = Math.sin(time * 1.1 + i * 0.7) * 0.12;
      blade.rotation.x = Math.sin(time * 0.8 + i) * 0.06;
    });
  }
}
