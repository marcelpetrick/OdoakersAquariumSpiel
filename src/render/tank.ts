// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { SAND_Y, STATIONS, TANK, TANK_SPACING } from '../core/balance';
import type { Care, Tank } from '../core/state';
import { AnimalView, EggView } from './animals';
import type { Sparkles } from './effects';
import { DecorView, FoodView } from './items';
import { COLORS, cycle, type Kit, stillness, TANK_BASE, toWorld } from './kit';
import { Scenery } from './scenery';
import { SharkView } from './sharks';

const GLASS = 0.15;
const WIDTH = TANK.maxX - TANK.minX + GLASS * 2;
const DEPTH = TANK.maxZ - TANK.minZ + GLASS * 2;
const HEIGHT = TANK.maxY + 0.6;

/** Keeps one view per game object: creates new ones, updates the rest, removes the gone. */
class ViewSet<T extends { id: number }, V extends { root: TransformNode; dispose(): void }> {
  readonly views = new Map<number, V>();

  constructor(
    private readonly parent: TransformNode,
    private readonly create: (item: T) => V,
  ) {}

  sync(items: readonly T[], update: (view: V, item: T) => void): void {
    const seen = new Set<number>();
    for (const item of items) {
      seen.add(item.id);
      let view = this.views.get(item.id);
      if (!view) {
        view = this.create(item);
        // Views place themselves in tank coordinates; the stand moves them to their aquarium.
        view.root.parent = this.parent;
        this.views.set(item.id, view);
      }
      update(view, item);
    }
    for (const [id, view] of this.views) {
      if (seen.has(id)) continue;
      view.dispose();
      this.views.delete(id);
    }
  }

  clear(): void {
    for (const view of this.views.values()) view.dispose();
    this.views.clear();
  }
}

/**
 * One aquarium on its table (F-32), with its tap, its scenery and everything swimming in it. The
 * first stands in the middle of the room, further ones TANK_SPACING to the right each.
 */
export class TankStand {
  readonly root: TransformNode;
  private readonly water: StandardMaterial;
  private readonly sand: StandardMaterial;
  private readonly algae: Mesh;
  private readonly bubbles: InstancedMesh[] = [];
  private readonly scenery: Scenery;
  private readonly animals: ViewSet<Tank['animals'][number], AnimalView>;
  private readonly eggs: ViewSet<Tank['eggs'][number], EggView>;
  private readonly food: ViewSet<Tank['food'][number], FoodView>;
  private readonly decor: ViewSet<Tank['decor'][number], DecorView>;
  private readonly sharks: ViewSet<Tank['sharks'][number], SharkView>;

  constructor(
    private readonly kit: Kit,
    index: number,
    sparkles: Sparkles,
  ) {
    const scene = kit.scene;
    const root = new TransformNode(`stand-${index}`, scene);
    root.position.x = index * TANK_SPACING;
    this.root = root;
    this.buildTable(root);
    this.buildTap(root);
    this.scenery = new Scenery(kit, root, index === 0);

    const tank = new TransformNode(`tank-${index}`, scene);
    tank.parent = root;
    tank.position.y = TANK_BASE;
    // Every aquarium gets dirty on its own, so water and sand have a material each.
    this.sand = kit.mat(`sand-${index}`, COLORS.sand.clone(), 0.3);
    kit.box('sand', tank, [WIDTH - GLASS * 2, SAND_Y, DEPTH - GLASS * 2], [0, SAND_Y / 2, 0], this.sand);
    for (let i = 0; i < 26; i++) {
      const x = TANK.minX + 0.4 + ((i * 7.3) % (WIDTH - 1));
      const z = TANK.minZ + 0.3 + ((i * 3.1) % (DEPTH - 0.8));
      kit.stamp('pebble', tank, [0.3, 0.18, 0.26], [x, SAND_Y, z], kit.mat(`pebble-${i % 3}`, cycle([COLORS.rock, COLORS.shell, COLORS.white], i), 0.2));
    }
    this.water = kit.mat(`water-${index}`, COLORS.water.clone(), 0.35);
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
    algae.diffuseTexture.hasAlpha = true;
    algae.useAlphaFromDiffuseTexture = true;
    this.algae = kit.box('algae', tank, [WIDTH - 0.1, HEIGHT - 0.2, 0.02], [0, HEIGHT / 2, -DEPTH / 2 - 0.02], algae);
    this.algae.alphaIndex = 3;

    for (let i = 0; i < 10; i++)
      this.bubbles.push(kit.stamp('bubble', tank, [0.2, 0.2, 0.2], [TANK.minX + 1, SAND_Y, 1.5], kit.mat('bubble', COLORS.white, 0.8)));
    kit.cylinder('air-stone', tank, 0.3, 0.5, [TANK.minX + 1, SAND_Y + 0.1, 1.5], kit.mat('rock', COLORS.rock, 0.1));
    this.animals = new ViewSet(root, (a) => {
      // A freshly hatched animal arrives with a sparkle; restored ones from a save do not.
      if (a.age < 1 && !a.wild) sparkles.burst(toWorld(a.pos).add(new Vector3(root.position.x, 0, 0)));
      return new AnimalView(kit, a);
    });
    this.eggs = new ViewSet(root, (e) => new EggView(kit, e));
    this.food = new ViewSet(root, (f) => new FoodView(kit, f));
    this.decor = new ViewSet(root, (d) => new DecorView(kit, d));
    this.sharks = new ViewSet(root, (s) => new SharkView(kit, s));
  }

  private buildTable(root: TransformNode): void {
    const wood = this.kit.mat('table', COLORS.wood, 0.25);
    this.kit.box('table-top', root, [WIDTH + 2, 0.4, DEPTH + 1.5], [0, TANK_BASE - 0.5, 0], wood);
    for (const x of [-WIDTH / 2, WIDTH / 2])
      for (const z of [-DEPTH / 2, DEPTH / 2]) this.kit.box('table-leg', root, [0.4, TANK_BASE - 0.6, 0.4], [x, (TANK_BASE - 0.6) / 2, z], wood);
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
  private updateTank(care: Care, time: number): void {
    this.scenery.update(time);
    this.water.diffuseColor = Color3.Lerp(COLORS.water, COLORS.murk, care.water);
    this.water.emissiveColor = this.water.diffuseColor.scale(0.35 * (1 - care.water * 0.6));
    this.water.alpha = 0.3 + care.water * 0.3;
    this.sand.diffuseColor = Color3.Lerp(COLORS.sand, COLORS.mud, care.sand);
    // Algae stay invisible while the glass is only a little dirty, then grow in quickly — but never
    // so thick that the animals disappear behind them.
    this.algae.visibility = Math.pow(care.glass, 1.6) * 0.55;
    this.algae.setEnabled(care.glass > 0.1);
    const still = stillness();
    this.bubbles.forEach((bubble, i) => {
      bubble.setEnabled(!still);
      const rise = (time * 0.9 + i * 0.8) % (TANK.maxY - SAND_Y);
      bubble.position.set(TANK.minX + 1 + Math.sin(time * 3 + i) * 0.15, SAND_Y + rise, 1.5);
    });
  }

  /** Bring the aquarium and everything in it in line with the game. */
  update(tank: Tank, dt: number, time: number): void {
    this.updateTank(tank.care, time);
    this.animals.sync(tank.animals, (view, animal) => {
      view.update(animal, dt, time);
    });
    this.eggs.sync(tank.eggs, (view, egg) => {
      view.update(egg, time);
    });
    this.food.sync(tank.food, (view, food) => {
      view.update(food, time);
    });
    this.decor.sync(tank.decor, (view) => {
      view.update(time);
    });
    this.sharks.sync(tank.sharks, (view, shark) => {
      view.update(shark, dt, time);
    });
  }

  /** Counts of drawn objects, for the end-to-end tests. */
  counts(): { animals: number; eggs: number; food: number; decor: number; sharks: number } {
    return {
      animals: this.animals.views.size,
      eggs: this.eggs.views.size,
      food: this.food.views.size,
      decor: this.decor.views.size,
      sharks: this.sharks.views.size,
    };
  }

  dispose(): void {
    for (const set of [this.animals, this.eggs, this.food, this.decor, this.sharks]) set.clear();
    this.root.dispose();
  }
}
