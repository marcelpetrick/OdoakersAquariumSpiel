// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { SAND_Y } from '../core/balance';

/** The tank floor (core y = 0) sits on the table at this world height. */
export const TANK_BASE = 3;
/** The boy walks on the floor at this depth, between the camera and the tank. */
export const BOY_Z = -7.5;

/** Soft, friendly colours. */
export const COLORS = {
  water: Color3.FromHexString('#2f8fd8'),
  murk: Color3.FromHexString('#6f7d3a'),
  sand: Color3.FromHexString('#f2d48a'),
  mud: Color3.FromHexString('#8a6b3c'),
  fish: Color3.FromHexString('#1d3f8f'),
  fishSpot: Color3.FromHexString('#47d16a'),
  turtleShell: Color3.FromHexString('#3fa34d'),
  turtleSkin: Color3.FromHexString('#9be07a'),
  turtleStripe: Color3.FromHexString('#8fd8ff'),
  crabThief: Color3.FromHexString('#d7261e'),
  crabNice: Color3.FromHexString('#ff9a8f'),
  white: Color3.FromHexString('#ffffff'),
  black: Color3.FromHexString('#1b1b24'),
  grey: Color3.FromHexString('#9a9aa6'),
  wood: Color3.FromHexString('#c98f5a'),
  darkWood: Color3.FromHexString('#8a5a33'),
  wall: Color3.FromHexString('#f3dcb2'),
  floor: Color3.FromHexString('#c28e5c'),
  skin: Color3.FromHexString('#f6c9a0'),
  hair: Color3.FromHexString('#6b3f1f'),
  shirt: Color3.FromHexString('#ffd23f'),
  pants: Color3.FromHexString('#3a6fd8'),
  pellet: Color3.FromHexString('#8c5a2b'),
  treat: Color3.FromHexString('#e0863a'),
  red: Color3.FromHexString('#ff2d2d'),
  blue: Color3.FromHexString('#2f7dff'),
  gold: Color3.FromHexString('#f5c542'),
  coin: Color3.FromHexString('#ffa51f'),
  chestWood: Color3.FromHexString('#b8692f'),
  plant: Color3.FromHexString('#2fbf5f'),
  plantLight: Color3.FromHexString('#63d46b'),
  plantDark: Color3.FromHexString('#1f9e4a'),
  blossomPink: Color3.FromHexString('#ff8fc8'),
  blossomCoral: Color3.FromHexString('#ff6f61'),
  blossomLilac: Color3.FromHexString('#b98cff'),
  rock: Color3.FromHexString('#8d8f99'),
  boulder: Color3.FromHexString('#9aa3b5'),
  rockDark: Color3.FromHexString('#7d8597'),
  moss: Color3.FromHexString('#7fcf6a'),
  pebbleSand: Color3.FromHexString('#e8c9a0'),
  pebbleLilac: Color3.FromHexString('#b9b3d6'),
  starfish: Color3.FromHexString('#ff9a4a'),
  shell: Color3.FromHexString('#ffb3c7'),
  shellPink: Color3.FromHexString('#ff7fb0'),
  shellPeach: Color3.FromHexString('#ffa066'),
  pearl: Color3.FromHexString('#fbf4ff'),
  shellInside: Color3.FromHexString('#ffc4dc'),
  castle: Color3.FromHexString('#b8b8c8'),
  roofPink: Color3.FromHexString('#ff6fa8'),
  roofBlue: Color3.FromHexString('#5aa9ff'),
  window: Color3.FromHexString('#ffd23f'),
  bubble: Color3.FromHexString('#dff6ff'),
} as const;

/**
 * True when the device asks for less motion (`prefers-reduced-motion`): the animals still swim
 * where the rules send them, but nothing wiggles, bobs, sways, bubbles or sparkles for show.
 */
export function stillness(): boolean {
  return calm?.matches ?? false;
}

/** Asked once and kept up to date by the browser, since every frame wants to know. */
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

/** A material from `Kit.painted`: its picture is always there. */
export type PaintedMaterial = StandardMaterial & { diffuseTexture: DynamicTexture };

/** The `i`-th of the items, starting over when they run out. */
export function cycle<T>(items: readonly [T, ...T[]], i: number): T {
  return items[i % items.length] ?? items[0];
}

/** Materials by name, so hundreds of meshes share a handful of them. */
export class Kit {
  private readonly materials = new Map<string, StandardMaterial>();
  private readonly moulds = new Map<string, Mesh>();

  constructor(readonly scene: Scene) {}

  /** A matte, slightly glowing material, so colours stay bright in the water. */
  mat(name: string, color: Color3, glow = 0.18): StandardMaterial {
    const found = this.materials.get(name);
    if (found) return found;
    const material = new StandardMaterial(name, this.scene);
    material.diffuseColor = color;
    material.specularColor = new Color3(0.15, 0.15, 0.15);
    material.emissiveColor = color.scale(glow);
    this.materials.set(name, material);
    return material;
  }

  /** A material painted on a canvas: eggs, the turtle shell, signs. */
  painted(name: string, size: number, paint: (ctx: CanvasRenderingContext2D, size: number) => void): PaintedMaterial {
    const found = this.materials.get(name);
    if (found) return found as PaintedMaterial;
    const texture = new DynamicTexture(`${name}-tex`, { width: size, height: size }, this.scene, true);
    const ctx = texture.getContext() as CanvasRenderingContext2D;
    paint(ctx, size);
    texture.update();
    const material = new StandardMaterial(name, this.scene);
    material.diffuseTexture = texture;
    material.emissiveColor = new Color3(0.25, 0.25, 0.25);
    material.specularColor = new Color3(0.1, 0.1, 0.1);
    this.materials.set(name, material);
    return material as PaintedMaterial;
  }

  sphere(name: string, parent: TransformNode, size: [number, number, number], at: [number, number, number], material: StandardMaterial): Mesh {
    const mesh = MeshBuilder.CreateSphere(name, { diameterX: size[0], diameterY: size[1], diameterZ: size[2], segments: 12 }, this.scene);
    return place(mesh, parent, at, material);
  }

  /**
   * Like `sphere`, but all equal parts are instances of one hidden mould, so hundreds of eyes and
   * pebbles cost a handful of draw calls. They share visibility and colour; see `separate`.
   */
  stamp(name: string, parent: TransformNode, size: [number, number, number], at: [number, number, number], material: StandardMaterial): InstancedMesh {
    const key = [name, ...size, material.name].join('/');
    const mould = this.moulds.get(key) ?? this.mould(name, size, material);
    this.moulds.set(key, mould);
    const part = mould.createInstance(name);
    // The last part takes the mould with it, so nothing is left behind.
    part.onDisposeObservable.add(() => {
      if (mould.instances.length > 0) return;
      mould.dispose();
      this.moulds.delete(key);
    });
    part.scaling.setAll(1);
    part.parent = parent;
    part.position.set(at[0], at[1], at[2]);
    part.isPickable = false;
    return part;
  }

  /** The hidden mesh that equal parts are copied from. */
  private mould(name: string, size: [number, number, number], material: StandardMaterial): Mesh {
    const mould = MeshBuilder.CreateSphere(`mould-${name}`, { diameterX: size[0], diameterY: size[1], diameterZ: size[2], segments: 12 }, this.scene);
    mould.material = material;
    mould.isVisible = false;
    mould.isPickable = false;
    // Some parts are squeezed (closed eyes); this makes the shader correct their normals.
    mould.scaling.y = 0.5;
    return mould;
  }

  /** Gives everything stamped under `root` a mesh of its own, so that it can fade alone. */
  separate(root: TransformNode): void {
    for (const part of root.getChildMeshes()) {
      if (!(part instanceof InstancedMesh)) continue;
      const own = part.sourceMesh.clone(part.name, part.parent);
      own.position.copyFrom(part.position);
      own.rotation.copyFrom(part.rotation);
      own.scaling.copyFrom(part.scaling);
      own.isVisible = true;
      for (const child of part.getChildren()) child.parent = own;
      part.dispose();
    }
  }

  box(name: string, parent: TransformNode, size: [number, number, number], at: [number, number, number], material: StandardMaterial): Mesh {
    const mesh = MeshBuilder.CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, this.scene);
    return place(mesh, parent, at, material);
  }

  /** A cylinder, or a cone when `top` is 0. */
  cylinder(
    name: string,
    parent: TransformNode,
    height: number,
    diameter: number,
    at: [number, number, number],
    material: StandardMaterial,
    tessellation = 16,
    top = diameter,
  ): Mesh {
    const mesh = MeshBuilder.CreateCylinder(name, { height, diameterBottom: diameter, diameterTop: top, tessellation }, this.scene);
    return place(mesh, parent, at, material);
  }

  /**
   * Two cartoon eyes with pupils and a glint. They sit at ±`spread` along z and look forward (+x)
   * and a little outward, so they read both from the side and from the front.
   */
  eyes(parent: TransformNode, at: [number, number, number], size: number, spread: number): InstancedMesh[] {
    const pupils: InstancedMesh[] = [];
    for (const side of [-1, 1]) {
      const eye = this.stamp('eye', parent, [size, size, size], [at[0], at[1], at[2] + side * spread], this.mat('eye-white', COLORS.white, 0.6));
      const pupil = this.stamp(
        'pupil',
        eye,
        [size * 0.55, size * 0.55, size * 0.55],
        [size * 0.2, 0, side * size * 0.22],
        this.mat('eye-black', COLORS.black, 0),
      );
      this.stamp('glint', pupil, [size * 0.18, size * 0.18, size * 0.18], [size * 0.18, size * 0.12, 0], this.mat('eye-glint', COLORS.white, 1));
      pupils.push(pupil);
    }
    return pupils;
  }

  /**
   * A smiling mouth, curved in the local y-z plane and facing +x. `scaling.y = -1` turns the smile
   * into a frown; rotate it by π/2 around y to put it on a side of the head.
   */
  mouth(parent: TransformNode, at: [number, number, number], width: number): Mesh {
    const path: Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (i / 12);
      path.push(new Vector3(0, -Math.sin(a) * width * 0.35, Math.cos(a) * width * 0.5));
    }
    const mesh = MeshBuilder.CreateTube('mouth', { path, radius: width * 0.07, tessellation: 6 }, this.scene);
    return place(mesh, parent, at, this.mat('mouth', COLORS.black, 0));
  }
}

function place(mesh: Mesh, parent: TransformNode, at: [number, number, number], material: StandardMaterial): Mesh {
  mesh.parent = parent;
  mesh.position.set(at[0], at[1], at[2]);
  mesh.material = material;
  mesh.isPickable = false;
  return mesh;
}

/** World position of a point in tank coordinates. */
export function toWorld(p: { x: number; y: number; z: number }): Vector3 {
  return new Vector3(p.x, p.y + TANK_BASE, p.z);
}

/** World height of the sand surface. */
export const SAND_TOP = SAND_Y + TANK_BASE;
