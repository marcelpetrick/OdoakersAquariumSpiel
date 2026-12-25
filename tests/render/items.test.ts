// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from '../support/browser';
import { look, newKit, painting, palette, pieces, xyz } from '../support/stage';
import { decoration, piece } from '../support/pets';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import { afterEach, describe, expect, it } from 'vitest';
import type { DecorKind, Decoration, FoodKind } from '../../src/core/state';
import { DecorView, FoodView } from '../../src/render/items';
import type { Kit } from '../../src/render/kit';

afterEach(() => {
  reduceMotion(false);
});

describe('food', () => {
  it.each<FoodKind>(['pellet', 'treat', 'red', 'blue'])('%s has its own shape and colour', (kind) => {
    const kit = newKit();
    expect(look(new FoodView(kit, piece(kind)).root)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
  });

  it('sinks and turns slowly, every piece at its own angle', () => {
    const food = piece('pellet', { id: 2 });
    const view = new FoodView(newKit(), food);
    expect(xyz(view.root.position)).toEqual([1, 5, -1]);
    expect(view.root.rotation.y).toBeCloseTo(2);
    food.pos.y = 1;
    view.update(food, 5);
    expect(xyz(view.root.position)).toEqual([1, 4, -1]);
    expect(view.root.rotation.y).toBeCloseTo(6);
  });

  it('fades to half while it lies on the sand, and is cleared away', () => {
    const kit = newKit();
    const food = piece('treat', { onSandFor: 12.5 });
    const view = new FoodView(kit, food);
    const seen = () => view.root.getChildMeshes().map((m) => m.visibility);
    expect(seen()).toEqual([0.75]);
    food.onSandFor = 60;
    view.update(food, 0);
    expect(seen()).toEqual([0.5]);
    view.dispose();
    expect(kit.scene.meshes).toEqual([]);
  });
});

describe('decorations', () => {
  const place = (kind: DecorKind, more: Partial<Decoration> = {}, kit: Kit = newKit()) => {
    const view = new DecorView(kit, decoration(kind, more));
    return { kit, view };
  };
  const extras = (view: DecorView) => view.root.getChildMeshes<InstancedMesh>(true);

  it.each<[DecorKind, number]>([
    ['castle', 1],
    ['chest', 1],
    ['rock', 1],
    ['plant', 0],
    ['plant', 1],
    ['plant', 2],
    ['shell', 0],
    ['shell', 1],
  ])('the %s (%i) is made of these pieces', (kind, id) => {
    const { kit, view } = place(kind, { id });
    expect(pieces(view.root.sourceMesh)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
    expect(view.root.sourceMesh.isVisible).toBe(false);
    expect(view.root.sourceMesh.isPickable).toBe(false);
    expect(view.root.isPickable).toBe(false);
    // The single parts are gone, only the merged decoration stays.
    expect(kit.scene.transformNodes).toEqual([]);
  });

  it('the castle is built from painted bricks in two shades', () => {
    const { kit } = place('castle');
    expect(painting(kit.scene, 'castle-wall')).toMatchSnapshot();
    expect(painting(kit.scene, 'castle-tower')).toMatchSnapshot();
  });

  it('a hundred of a kind share one template; plants come in three colours and shells in two', () => {
    const kit = newKit();
    const templates = (kind: DecorKind) => new Set(Array.from({ length: 12 }, (_, id) => place(kind, { id }, kit).view.root.sourceMesh.name));
    expect(templates('rock')).toEqual(new Set(['rock-template']));
    expect(templates('chest')).toEqual(new Set(['chest-template']));
    expect(templates('castle')).toEqual(new Set(['castle-template']));
    expect(templates('plant')).toEqual(new Set(['plant-0-template', 'plant-1-template', 'plant-2-template']));
    expect(templates('shell')).toEqual(new Set(['shell-0-template', 'shell-1-template']));
    expect(kit.scene.meshes.filter((m) => m.name.endsWith('-template')).map((m) => m.name)).toHaveLength(10);
  });

  it('two aquarium rooms do not share templates', () => {
    expect(place('rock').view.root.sourceMesh).not.toBe(place('rock').view.root.sourceMesh);
  });

  it('stand on the sand, each a little turned and of its own size, but the same every time', () => {
    const pose = (kind: DecorKind, id: number) => {
      const { root } = place(kind, { id }).view;
      return [...xyz(root.position), root.rotation.y, root.scaling.x].map((n) => Math.round(n * 1000) / 1000);
    };
    expect([1, 2, 3].map((id) => pose('rock', id))).toMatchInlineSnapshot(`
      [
        [
          3,
          3.5,
          1,
          -0.298,
          0.987,
        ],
        [
          3,
          3.5,
          1,
          -0.095,
          0.967,
        ],
        [
          3,
          3.5,
          1,
          -0.115,
          1.065,
        ],
      ]
    `);
    expect((['castle', 'chest', 'plant', 'shell'] as const).map((kind) => pose(kind, 1))).toMatchInlineSnapshot(`
      [
        [
          3,
          3.5,
          1,
          -0.298,
          0.987,
        ],
        [
          3,
          3.5,
          1,
          -0.298,
          1.185,
        ],
        [
          3,
          3.5,
          1,
          -0.298,
          0.987,
        ],
        [
          3,
          3.5,
          1,
          -0.298,
          1.579,
        ],
      ]
    `);
    expect(pose('rock', 7)).toEqual(pose('rock', 7));
  });

  it('plants sway', () => {
    const { view } = place('plant');
    const sway = (time: number) => {
      view.update(time);
      return [view.root.rotation.x, view.root.rotation.z];
    };
    const samples = Array.from({ length: 200 }, (_, i) => sway(i / 10));
    expect(Math.max(...samples.map(([x]) => x!))).toBeCloseTo(0.05, 3);
    expect(Math.max(...samples.map(([, z]) => z!))).toBeCloseTo(0.08, 3);
    expect(Math.min(...samples.map(([, z]) => z!))).toBeCloseTo(-0.08, 3);
    // One full sway takes 2π/1.2 seconds sideways and 2π/0.9 seconds back and forth.
    expect(sway(1 + (Math.PI * 2) / 1.2)[1]).toBeCloseTo(sway(1)[1]!);
    expect(sway(1 + (Math.PI * 2) / 0.9)[0]).toBeCloseTo(sway(1)[0]!);
    // Another plant sways at another moment.
    const other = place('plant', { id: 2 }).view;
    other.update(1);
    expect(other.root.rotation.z).not.toBeCloseTo(sway(1)[1]!, 3);
  });

  it('rocks and shells lie still and cost nothing per frame', () => {
    for (const kind of ['rock', 'shell'] as const) {
      const { view } = place(kind);
      view.update(1);
      expect([view.root.rotation.x, view.root.rotation.z]).toEqual([0, 0]);
      expect(view.root.isWorldMatrixFrozen).toBe(true);
      expect(extras(view)).toEqual([]);
    }
    for (const kind of ['plant', 'castle', 'chest'] as const) expect(place(kind).view.root.isWorldMatrixFrozen).toBe(false);
  });

  it('three bubbles rise from the castle, grow, and pop at the top', () => {
    const { kit, view } = place('castle');
    const bubbles = extras(view);
    expect(bubbles.map((b) => [b.name, b.sourceMesh.name, b.isPickable])).toEqual(Array(3).fill(['castle-bubble', 'bubble-template', false]));
    expect(pieces(bubbles[0]!.sourceMesh)).toMatchSnapshot();
    expect(palette(kit.scene).filter((line) => line.startsWith('decor-bubble'))).toMatchSnapshot();
    const at = (time: number) => {
      view.update(time);
      return bubbles.map((b) => [...xyz(b.position), Math.round(b.scaling.x * 1000) / 1000]);
    };
    expect(at(0)).toMatchInlineSnapshot(`
      [
        [
          1.179,
          3.696,
          0,
          0.674,
        ],
        [
          -1.045,
          4.763,
          0,
          0.941,
        ],
        [
          -0.019,
          5.829,
          0,
          1.207,
        ],
      ]
    `);
    expect(at(1.7)).toMatchInlineSnapshot(`
      [
        [
          1.116,
          6.144,
          0,
          1.099,
        ],
        [
          -1.025,
          4.011,
          0,
          0.753,
        ],
        [
          0.065,
          5.077,
          0,
          1.019,
        ],
      ]
    `);
    for (let time = 0; time < 5; time += 0.05)
      for (const [, y, , size] of at(time)) {
        expect(y).toBeGreaterThanOrEqual(3.4);
        expect(y).toBeLessThanOrEqual(6.6);
        expect(size).toBeGreaterThanOrEqual(0);
        expect(size).toBeLessThanOrEqual(1.3);
      }
  });

  it('the treasure chest glints now and then', () => {
    const { view } = place('chest');
    const [glint] = extras(view);
    expect([glint!.name, glint!.sourceMesh.name, glint!.isPickable, xyz(glint!.position)]).toEqual(['chest-glint', 'glint-template', false, [0.2, 1, -0.2]]);
    expect(pieces(glint!.sourceMesh)).toMatchSnapshot();
    const flash = (time: number) => {
      view.update(time);
      return { on: glint!.isEnabled(), size: glint!.scaling.x, turn: glint!.rotation.z };
    };
    const period = (Math.PI * 2) / 1.3;
    const samples = Array.from({ length: 100 }, (_, i) => flash((i / 100) * period));
    expect(Math.max(...samples.map((s) => s.size))).toBeCloseTo(1, 1);
    // A short flash, then a long pause.
    expect(samples.filter((s) => s.on).length).toBeGreaterThan(20);
    expect(samples.filter((s) => s.on).length).toBeLessThan(35);
    for (const s of samples) expect(s.on).toBe(s.size > 0.01);
    expect(flash(3).size).toBeCloseTo(flash(3 + period).size);
    expect(flash(4).turn - flash(3).turn).toBeCloseTo(0.8);
  });

  it('stand completely still on devices that ask for less motion', () => {
    reduceMotion(true);
    for (const kind of ['castle', 'chest', 'plant'] as const) {
      const { view } = place(kind);
      view.update(1);
      expect(extras(view)).toEqual([]);
      expect([view.root.rotation.x, view.root.rotation.z]).toEqual([0, 0]);
      expect(view.root.isWorldMatrixFrozen).toBe(true);
    }
  });

  it('can be taken away without touching the others of the same kind', () => {
    const kit = newKit();
    const first = place('castle', { id: 1 }, kit).view;
    const second = place('castle', { id: 2 }, kit).view;
    first.dispose();
    expect(kit.scene.getMeshByName('decor-1')).toBeNull();
    expect(kit.scene.getMeshByName('decor-2')).toBe(second.root);
    expect(kit.scene.meshes.filter((m) => m.name === 'castle-bubble')).toHaveLength(3);
  });
});
