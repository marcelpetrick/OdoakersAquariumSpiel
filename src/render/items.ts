// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/instancedMesh';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Decoration, Food } from '../core/state';
import { COLORS, type Kit, SAND_TOP, toWorld } from './kit';

/** Pellets are little brown balls, treats long sticks, red and blue food glowing balls. */
export class FoodView {
  readonly root: TransformNode;

  constructor(kit: Kit, food: Food) {
    this.root = new TransformNode(`food-${food.id}`, kit.scene);
    if (food.kind === 'pellet') kit.sphere('pellet', this.root, [0.24, 0.24, 0.24], [0, 0, 0], kit.mat('pellet', COLORS.pellet, 0.3));
    else if (food.kind === 'treat') {
      const stick = kit.cylinder('treat', this.root, 1.0, 0.18, [0, 0, 0], kit.mat('treat', COLORS.treat, 0.3));
      stick.rotation.z = Math.PI / 2;
    } else if (food.kind === 'blue') kit.sphere('blue', this.root, [0.4, 0.4, 0.4], [0, 0, 0], kit.mat('blue-food', COLORS.blue, 0.5));
    else kit.sphere('red', this.root, [0.4, 0.4, 0.4], [0, 0, 0], kit.mat('red-food', COLORS.red, 0.5));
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

/** Pseudo random but fixed per decoration, so each one keeps its little turn and size. */
function scatter(id: number, salt: number): number {
  const x = Math.sin(id * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Children who asked their device for less motion get still plants, no bubbles and no glints. */
function stillness(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** A material with a shine, for gold, pearls and the inside of shells. */
function shiny(kit: Kit, name: string, color: Color3, glow: number, shine: number, power: number): StandardMaterial {
  const material = kit.mat(name, color, glow);
  material.specularColor = new Color3(shine, shine, shine);
  material.specularPower = power;
  return material;
}

/** A child node turned and moved, to hang tilted parts on: leaves, the open lid, a starfish arm. */
function pivot(kit: Kit, parent: TransformNode, at: [number, number, number], rotation: [number, number, number]): TransformNode {
  const node = new TransformNode('pivot', kit.scene);
  node.parent = parent;
  node.position.set(at[0], at[1], at[2]);
  node.rotation.set(rotation[0], rotation[1], rotation[2]);
  return node;
}

/**
 * Templates: every kind of decoration is built from its parts once per scene, merged into one mesh
 * with one piece per material, and hidden. Each decoration in the tank is an instance of it, so
 * two hundred castles cost about as many draw calls as one.
 */
const templates = new WeakMap<Kit, Map<string, Mesh>>();

function template(kit: Kit, name: string, build: (parts: TransformNode) => void): Mesh {
  let cache = templates.get(kit);
  if (!cache) {
    cache = new Map();
    templates.set(kit, cache);
  }
  const found = cache.get(name);
  if (found) return found;
  const parts = new TransformNode(`${name}-parts`, kit.scene);
  build(parts);
  const byMaterial = new Map<unknown, Mesh[]>();
  for (const mesh of parts.getChildMeshes()) {
    if (!(mesh instanceof Mesh)) continue;
    const group = byMaterial.get(mesh.material) ?? [];
    group.push(mesh);
    byMaterial.set(mesh.material, group);
  }
  const pieces = [...byMaterial.values()].map((group) => Mesh.MergeMeshes(group, true, true)).filter((piece) => piece !== null);
  const merged = pieces.length > 1 ? Mesh.MergeMeshes(pieces, true, true, undefined, false, true) : pieces[0];
  parts.dispose();
  if (!merged) throw new Error(`decoration template ${name} is empty`);
  merged.name = `${name}-template`;
  merged.isVisible = false;
  merged.isPickable = false;
  cache.set(name, merged);
  return merged;
}

/** Friendly pastel bricks, painted once and shared by every castle. */
function bricks(kit: Kit, name: string, stone: string, mortar: string): StandardMaterial {
  const material = kit.painted(name, 128, (ctx, size) => {
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = stone;
    const rows = 6;
    const h = size / rows;
    for (let row = 0; row < rows; row++) {
      const shift = row % 2 ? h : 0;
      for (let x = -h * 2 + shift; x < size; x += h * 2) ctx.fillRect(x + 3, row * h + 3, h * 2 - 6, h - 6);
    }
  });
  material.emissiveColor = new Color3(0.3, 0.3, 0.3);
  return material;
}

/** A round, cheerful castle: lilac walls, pink and blue pointed roofs with flags, lit windows. */
function buildCastle(kit: Kit, parts: TransformNode): void {
  const wall = bricks(kit, 'castle-wall', '#ece6ff', '#cfc6f2');
  const tower = bricks(kit, 'castle-tower', '#d4cbf5', '#b3a7e6');
  const pink = kit.mat('castle-roof-pink', COLORS.roofPink, 0.25);
  const blue = kit.mat('castle-roof-blue', COLORS.roofBlue, 0.25);
  const flag = kit.mat('castle-flag', COLORS.shirt, 0.35);
  const pole = kit.mat('castle-pole', COLORS.white, 0.4);
  const window = kit.mat('castle-window', COLORS.window, 0.7);
  const door = kit.mat('castle-door', COLORS.wood, 0.2);
  const gold = shiny(kit, 'gold-shiny', COLORS.gold, 0.35, 0.8, 24);

  kit.box('keep', parts, [1.9, 1.5, 1.2], [0, 0.75, 0], wall);
  for (const x of [-0.7, -0.23, 0.23, 0.7]) for (const z of [-0.5, 0.5]) kit.box('merlon', parts, [0.26, 0.26, 0.2], [x, 1.62, z], wall);
  kit.cylinder('middle-tower', parts, 1.0, 0.7, [0, 1.95, 0.1], tower, 12);
  kit.cylinder('middle-roof', parts, 1.05, 0.95, [0, 2.97, 0.1], blue, 12, 0);
  kit.box('middle-window', parts, [0.18, 0.3, 0.06], [0, 2.0, -0.26], window);

  for (const [x, roof] of [
    [-1.1, pink],
    [1.1, pink],
  ] as const) {
    kit.cylinder('tower', parts, 2.5, 0.85, [x, 1.25, 0], tower, 12);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      kit.box('tower-merlon', parts, [0.2, 0.22, 0.2], [x + Math.cos(a) * 0.38, 2.6, Math.sin(a) * 0.38], tower);
    }
    kit.cylinder('roof', parts, 1.1, 1.05, [x, 3.15, 0], roof, 12, 0);
    kit.cylinder('pole', parts, 0.55, 0.04, [x, 3.9, 0], pole, 6);
    kit.box('flag', parts, [0.34, 0.2, 0.03], [x + 0.18, 4.05, 0], flag);
    kit.box('tower-window', parts, [0.2, 0.3, 0.06], [x, 1.75, -0.42], window);
    kit.cylinder('tower-window-arch', parts, 0.06, 0.2, [x, 1.9, -0.42], window, 10).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.5, 0.5]) {
    kit.box('window', parts, [0.2, 0.26, 0.06], [x, 1.05, -0.6], window);
    kit.cylinder('window-arch', parts, 0.06, 0.2, [x, 1.18, -0.6], window, 10).rotation.x = Math.PI / 2;
  }
  kit.box('door', parts, [0.56, 0.52, 0.08], [0, 0.26, -0.6], door);
  kit.cylinder('door-arch', parts, 0.08, 0.56, [0, 0.52, -0.6], door, 16).rotation.x = Math.PI / 2;
  kit.sphere('door-knob', parts, [0.08, 0.08, 0.08], [0.14, 0.3, -0.66], gold);
}

/** A bushy plant with leaves in four greens and a flower on a long stem. */
function buildPlant(kit: Kit, parts: TransformNode, blossom: Color3, variant: number): void {
  const greens = [COLORS.plant, COLORS.plantLight, COLORS.plantDark, COLORS.turtleSkin];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + variant;
    const height = 1.3 + ((i * 5) % 7) * 0.17;
    const lean = 0.22 + (i % 3) * 0.1;
    const leaf = pivot(kit, parts, [Math.cos(a) * 0.15, 0, Math.sin(a) * 0.12], [Math.sin(a) * lean, 0, -Math.cos(a) * lean]);
    const green = greens[i % greens.length] ?? COLORS.plant;
    kit.sphere('leaf', leaf, [0.36, height, 0.16], [0, height / 2, 0], kit.mat(`plant-green-${i % greens.length}`, green, 0.25));
  }
  const stem = pivot(kit, parts, [0.1, 0, -0.1], [-0.12, 0, -0.12]);
  kit.cylinder('stem', stem, 2.1, 0.07, [0, 1.05, 0], kit.mat('plant-green-2', COLORS.plantDark, 0.25), 6);
  const petal = kit.mat(`blossom-${variant}`, blossom, 0.35);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    kit.sphere('petal', stem, [0.28, 0.28, 0.1], [Math.cos(a) * 0.17, 2.15 + Math.sin(a) * 0.17, -0.02], petal);
  }
  const heart = kit.mat('blossom-heart', COLORS.shirt, 0.45);
  kit.sphere('blossom-heart', stem, [0.2, 0.2, 0.14], [0, 2.15, -0.06], heart);
  // A little bud on a shorter stem, still closed.
  const bud = pivot(kit, parts, [-0.15, 0, -0.05], [0.1, 0, 0.3]);
  kit.cylinder('stem', bud, 1.3, 0.06, [0, 0.65, 0], kit.mat('plant-green-2', COLORS.plantDark, 0.25), 6);
  kit.sphere('bud', bud, [0.2, 0.3, 0.2], [0, 1.35, 0], petal);
}

/** Round, friendly stones with a mossy cap, two pastel pebbles and a little starfish. */
function buildRock(kit: Kit, parts: TransformNode): void {
  kit.sphere('boulder', parts, [1.5, 1.05, 1.2], [0, 0.32, 0.05], kit.mat('boulder', COLORS.boulder, 0.15));
  kit.sphere('stone', parts, [0.9, 0.7, 0.8], [0.8, 0.18, 0.25], kit.mat('rock-dark', COLORS.rockDark, 0.12));
  const moss = kit.mat('moss', COLORS.moss, 0.25);
  kit.sphere('moss', parts, [0.7, 0.26, 0.6], [-0.18, 0.8, 0.12], moss);
  kit.sphere('moss', parts, [0.45, 0.2, 0.4], [0.22, 0.74, 0.02], moss);
  kit.sphere('moss', parts, [0.4, 0.18, 0.34], [0.85, 0.5, 0.3], moss);
  kit.sphere('pebble', parts, [0.36, 0.22, 0.3], [-0.85, 0.06, -0.3], kit.mat('pebble-sand', COLORS.pebbleSand, 0.2));
  kit.sphere('pebble', parts, [0.3, 0.2, 0.26], [0.35, 0.05, -0.62], kit.mat('pebble-lilac', COLORS.pebbleLilac, 0.2));
  const star = pivot(kit, parts, [-0.3, 0.52, -0.48], [-0.9, 0.2, 0]);
  const orange = kit.mat('starfish', COLORS.starfish, 0.3);
  for (let i = 0; i < 5; i++) {
    const arm = pivot(kit, star, [0, 0, 0], [0, (i / 5) * Math.PI * 2, 0]);
    kit.sphere('starfish-arm', arm, [0.12, 0.07, 0.36], [0, 0, 0.14], orange);
  }
  kit.sphere('starfish-heart', star, [0.16, 0.08, 0.16], [0, 0, 0], orange);
}

/**
 * One half of a scallop shell: a ribbed fan from the hinge (at the origin, towards +z) to a wavy rim
 * (towards -z), bulging along `side` (1 up, -1 down).
 */
function shellHalf(kit: Kit, parent: TransformNode, side: 1 | -1, inset: number, material: StandardMaterial): Mesh {
  const paths: Vector3[][] = [];
  const ribs = 7;
  for (let j = 0; j <= 28; j++) {
    const theta = -1.25 + (j / 28) * 2.5;
    const rib = Math.abs(Math.cos(theta * ribs * 1.26));
    const path: Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const r = (i / 8) * (1 + rib * 0.05);
      const bulge = Math.sin(Math.min(1, r) * Math.PI * 0.85) * 0.3 + rib * r * 0.06;
      path.push(new Vector3(Math.sin(theta) * r * 0.62, side * (bulge - inset), -Math.cos(theta) * r * 0.7));
    }
    paths.push(path);
  }
  const mesh = MeshBuilder.CreateRibbon('shell-half', { pathArray: paths, sideOrientation: Mesh.DOUBLESIDE }, kit.scene);
  mesh.parent = parent;
  mesh.material = material;
  return mesh;
}

/** An open scallop, pastel on the outside and pearly inside, with a shiny pearl. */
function buildShell(kit: Kit, parts: TransformNode, outside: Color3, variant: number): void {
  const outer = shiny(kit, `shell-${variant}`, outside, 0.3, 0.25, 16);
  const inner = shiny(kit, 'shell-inside', COLORS.shellInside, 0.35, 0.9, 48);
  const hinge = pivot(kit, parts, [0, 0.3, 0.45], [0, 0, 0]);
  shellHalf(kit, hinge, -1, 0, outer);
  shellHalf(kit, hinge, -1, 0.03, inner);
  const lid = pivot(kit, hinge, [0, 0.02, 0], [0.55, 0, 0]);
  shellHalf(kit, lid, 1, 0, outer);
  shellHalf(kit, lid, 1, 0.03, inner);
  kit.sphere('shell-ear', hinge, [0.3, 0.12, 0.18], [0, 0, 0.04], outer);
  kit.sphere('pearl', parts, [0.34, 0.34, 0.34], [0, 0.2, 0.0], shiny(kit, 'pearl', COLORS.pearl, 0.35, 1, 64));
}

/** A wooden chest with golden bands, the lid ajar, a heap of coins and two gems. */
function buildChest(kit: Kit, parts: TransformNode): void {
  const wood = kit.mat('chest-wood', COLORS.chestWood, 0.3);
  const gold = shiny(kit, 'coin-gold', COLORS.coin, 0.45, 0.9, 24);
  kit.box('chest', parts, [1.3, 0.7, 0.85], [0, 0.35, 0], wood);
  kit.box('rim', parts, [1.34, 0.08, 0.89], [0, 0.68, 0], gold);
  kit.box('foot', parts, [1.34, 0.08, 0.89], [0, 0.04, 0], gold);
  for (const x of [-0.45, 0.45]) kit.box('band', parts, [0.1, 0.72, 0.89], [x, 0.36, 0], gold);
  kit.box('lock', parts, [0.22, 0.26, 0.06], [0, 0.55, -0.45], gold);
  kit.sphere('keyhole', parts, [0.06, 0.06, 0.04], [0, 0.56, -0.48], kit.mat('keyhole', COLORS.black, 0));
  kit.sphere('coins', parts, [1.15, 0.5, 0.75], [0, 0.7, 0], gold);
  for (const [x, y, z, tilt] of [
    [-0.3, 0.9, -0.12, 0.5],
    [0.28, 0.9, -0.2, -0.4],
    [0.05, 0.95, 0.1, 0.3],
    [-0.1, 0.9, -0.28, -0.7],
    [0.4, 0.82, 0.12, 0.2],
    [-0.62, 0.02, -0.62, 0],
    [0.45, 0.02, -0.7, 0],
    [0.62, 0.06, -0.56, 0],
  ] as const) {
    const coin = kit.cylinder('coin', parts, 0.05, 0.24, [x, y, z], gold, 12);
    coin.rotation.x = tilt;
    coin.rotation.z = tilt * 0.6;
  }
  kit.sphere('ruby', parts, [0.16, 0.16, 0.16], [0.3, 0.86, 0.05], shiny(kit, 'ruby', COLORS.red, 0.4, 1, 48));
  kit.sphere('sapphire', parts, [0.14, 0.14, 0.14], [-0.15, 0.88, -0.22], shiny(kit, 'sapphire', COLORS.roofBlue, 0.4, 1, 48));
  const lid = pivot(kit, parts, [0, 0.72, 0.43], [0.85, 0, 0]);
  const top = MeshBuilder.CreateCylinder('lid', { height: 1.3, diameter: 0.86, arc: 0.5, enclose: true, tessellation: 16 }, kit.scene);
  top.parent = lid;
  top.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  top.position.set(0, 0, -0.43);
  top.material = wood;
  for (const x of [-0.45, 0.45]) {
    const band = MeshBuilder.CreateCylinder('lid-band', { height: 0.1, diameter: 0.9, arc: 0.5, enclose: true, tessellation: 16 }, kit.scene);
    band.parent = lid;
    band.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    band.position.set(x, 0, -0.43);
    band.material = gold;
  }
}

const BLOSSOMS = [COLORS.blossomPink, COLORS.blossomLilac, COLORS.blossomCoral];
const SHELLS = [COLORS.shellPink, COLORS.shellPeach];

/** The template for a decoration; plants and shells come in a few colours. */
function templateFor(kit: Kit, decor: Decoration): Mesh {
  switch (decor.kind) {
    case 'plant': {
      const variant = decor.id % BLOSSOMS.length;
      return template(kit, `plant-${variant}`, (parts) => {
        buildPlant(kit, parts, BLOSSOMS[variant] ?? COLORS.blossomPink, variant);
      });
    }
    case 'shell': {
      const variant = decor.id % SHELLS.length;
      return template(kit, `shell-${variant}`, (parts) => {
        buildShell(kit, parts, SHELLS[variant] ?? COLORS.shellPink, variant);
      });
    }
    case 'rock':
      return template(kit, 'rock', (parts) => {
        buildRock(kit, parts);
      });
    case 'chest':
      return template(kit, 'chest', (parts) => {
        buildChest(kit, parts);
      });
    case 'castle':
      return template(kit, 'castle', (parts) => {
        buildCastle(kit, parts);
      });
  }
}

/** A see-through bubble rising from the castle. */
function bubbleTemplate(kit: Kit): Mesh {
  return template(kit, 'bubble', (parts) => {
    const material = shiny(kit, 'decor-bubble', COLORS.bubble, 0.5, 1, 64);
    material.alpha = 0.45;
    kit.sphere('bubble', parts, [0.18, 0.18, 0.18], [0, 0, 0], material);
  });
}

/** A four-pointed twinkle for the chest's coins. */
function glintTemplate(kit: Kit): Mesh {
  return template(kit, 'glint', (parts) => {
    const material = kit.mat('glint', COLORS.white, 1);
    kit.sphere('glint', parts, [0.55, 0.07, 0.02], [0, 0, 0], material);
    kit.sphere('glint', parts, [0.07, 0.55, 0.02], [0, 0, 0], material);
    kit.sphere('glint-heart', parts, [0.1, 0.1, 0.04], [0, 0, 0], material);
  });
}

const BUBBLE_RISE = 3.2;
/** Shells and chests are small things; they are drawn a bit larger so children can see them. */
const SIZE: Record<Decoration['kind'], number> = { castle: 1, chest: 1.2, plant: 1, rock: 1, shell: 1.6 };

/** Plants sway, rocks and shells lie, the castle bubbles, the treasure chest glints. */
export class DecorView {
  readonly root: InstancedMesh;
  private readonly kind: Decoration['kind'];
  private readonly phase: number;
  private readonly still = stillness();
  private readonly bubbles: InstancedMesh[] = [];
  private readonly glint: InstancedMesh | null = null;

  constructor(kit: Kit, decor: Decoration) {
    this.kind = decor.kind;
    this.phase = scatter(decor.id, 1) * Math.PI * 2;
    this.root = templateFor(kit, decor).createInstance(`decor-${decor.id}`);
    this.root.isPickable = false;
    this.root.position.set(decor.x, SAND_TOP, decor.z);
    // A little turn and size of its own, but always roughly facing the child.
    this.root.rotation.y = (scatter(decor.id, 2) - 0.5) * 0.7;
    this.root.scaling.setAll(SIZE[decor.kind] * (0.92 + scatter(decor.id, 3) * 0.16));
    const still = this.still;
    if (!still && decor.kind === 'castle') {
      for (let i = 0; i < 3; i++) {
        const bubble = bubbleTemplate(kit).createInstance('castle-bubble');
        bubble.parent = this.root;
        bubble.isPickable = false;
        this.bubbles.push(bubble);
      }
    }
    if (!still && decor.kind === 'chest') {
      this.glint = glintTemplate(kit).createInstance('chest-glint');
      this.glint.parent = this.root;
      this.glint.isPickable = false;
      this.glint.position.set(0.2, 1.0, -0.2);
    }
    if (still || decor.kind === 'rock' || decor.kind === 'shell') this.root.freezeWorldMatrix();
  }

  update(time: number): void {
    const t = time + this.phase;
    if (this.kind === 'plant' && !this.still) {
      this.root.rotation.z = Math.sin(t * 1.2) * 0.08;
      this.root.rotation.x = Math.sin(t * 0.9) * 0.05;
    }
    this.bubbles.forEach((bubble, i) => {
      const rise = (t * 0.45 + i / 3) % 1;
      const x = i === 1 ? -1.1 : i === 2 ? 0 : 1.1;
      bubble.position.set(x + Math.sin(t * 3 + i) * 0.08, 3.4 + rise * BUBBLE_RISE, 0);
      // Instances share their template's transparency, so a bubble pops by shrinking at the top.
      bubble.scaling.setAll((0.6 + rise * 0.8) * Math.min(1, (1 - rise) * 6));
    });
    if (this.glint) {
      const flash = Math.max(0, Math.sin(t * 1.3)) ** 12;
      this.glint.scaling.setAll(flash);
      this.glint.rotation.z = t * 0.8;
      this.glint.setEnabled(flash > 0.01);
    }
  }

  dispose(): void {
    this.root.dispose();
  }
}
