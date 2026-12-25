// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from '../support/browser';
import { look, material, newKit, painting, palette, xyz } from '../support/stage';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAND_TOP, stillness, TANK_BASE, toWorld } from '../../src/render/kit';

afterEach(() => {
  reduceMotion(false);
});

describe('the building kit', () => {
  it('shares one material per name, bright enough to glow a little in the water', () => {
    const kit = newKit();
    const red = kit.mat('red', new Color3(1, 0.5, 0));
    expect(kit.mat('red', new Color3(0, 0, 1))).toBe(red);
    expect(kit.mat('dark', new Color3(1, 1, 1), 0)).not.toBe(red);
    expect(palette(kit.scene)).toEqual(['red: #ff8000, glow #2e1700, shine #262626 64', 'dark: #ffffff, glow #000000, shine #262626 64']);
  });

  it('paints a material once and hands the same one out again', () => {
    const kit = newKit();
    const paint = vi.fn((ctx: CanvasRenderingContext2D, size: number) => {
      ctx.fillStyle = '#123456';
      ctx.fillRect(0, 0, size, size / 2);
    });
    const sign = kit.painted('sign', 64, paint);
    expect(kit.painted('sign', 64, paint)).toBe(sign);
    expect(paint).toHaveBeenCalledTimes(1);
    expect(painting(kit.scene, 'sign').slice(0, 2)).toEqual(['fillStyle = #123456', 'fillRect(0, 0, 64, 32)']);
    expect(palette(kit.scene)).toEqual(['sign: #ffffff, glow #404040, shine #1a1a1a 64, texture sign-tex 64x64 x1 y1']);
    // A painted and a plain material never mix under one name.
    expect(kit.mat('sign', Color3.Red())).toBe(sign);
  });

  it('builds spheres, boxes, cylinders and cones in the asked size, in place, and not in the way of taps', () => {
    const kit = newKit();
    const root = new TransformNode('root', kit.scene);
    const paint = kit.mat('paint', Color3.White());
    kit.sphere('ball', root, [2, 4, 6], [1, 2, 3], paint);
    kit.box('box', root, [2, 4, 6], [-1, 0, 0], paint);
    kit.cylinder('pillar', root, 4, 2, [0, 1, 0], paint, 4);
    kit.cylinder('cone', root, 4, 2, [0, 0, 1], paint, 4, 0);
    expect(look(root)).toMatchInlineSnapshot(`
      [
        "root, at 0 0 0",
        "  ball, at 1 2 3, from -1 -2 -3 to 1 2 3, corners 435, in paint",
        "  box, at -1 0 0, from -1 -2 -3 to 1 2 3, corners 24, in paint",
        "  pillar, at 0 1 0, from -1 -2 -1 to 1 2 1, corners 22, in paint",
        "  cone, at 0 0 1, from -1 -2 -1 to 1 2 1, corners 22, in paint",
      ]
    `);
    // The cone narrows to a point at the top, the pillar does not.
    const widthAtTop = (name: string): number => {
      const at = (kit.scene.getMeshByName(name)?.getVerticesData('position') ?? []) as number[];
      let width = 0;
      for (let i = 0; i < at.length; i += 3) if ((at[i + 1] ?? 0) > 1.9) width = Math.max(width, Math.abs(at[i] ?? 0));
      return width;
    };
    expect(widthAtTop('cone')).toBeCloseTo(0);
    expect(widthAtTop('pillar')).toBeCloseTo(1);
  });

  it('gives eyes a pupil and a glint each, looking forward and a little outward', () => {
    const kit = newKit();
    const head = new TransformNode('head', kit.scene);
    const pupils = kit.eyes(head, [1, 2, 3], 1, 0.5);
    expect(pupils.map((p) => p.name)).toEqual(['pupil', 'pupil']);
    expect(look(head)).toMatchInlineSnapshot(`
      [
        "head, at 0 0 0",
        "  eye, at 1 2 2.5, from -0.5 -0.5 -0.5 to 0.5 0.5 0.5, corners 435, in eye-white",
        "    pupil, at 0.2 0 -0.22, from -0.275 -0.275 -0.275 to 0.275 0.275 0.275, corners 435, in eye-black",
        "      glint, at 0.18 0.12 0, from -0.09 -0.09 -0.09 to 0.09 0.09 0.09, corners 435, in eye-glint",
        "  eye, at 1 2 3.5, from -0.5 -0.5 -0.5 to 0.5 0.5 0.5, corners 435, in eye-white",
        "    pupil, at 0.2 0 0.22, from -0.275 -0.275 -0.275 to 0.275 0.275 0.275, corners 435, in eye-black",
        "      glint, at 0.18 0.12 0, from -0.09 -0.09 -0.09 to 0.09 0.09 0.09, corners 435, in eye-glint",
      ]
    `);
    expect(material(kit.scene, 'eye-white').emissiveColor.r).toBeCloseTo(0.6);
    expect(material(kit.scene, 'eye-glint').emissiveColor.r).toBeCloseTo(1);
  });

  it('draws a mouth that smiles: its middle hangs lower than its corners', () => {
    const kit = newKit();
    const head = new TransformNode('head', kit.scene);
    const mouth = kit.mouth(head, [0, 1, 2], 2);
    expect(xyz(mouth.position)).toEqual([0, 1, 2]);
    expect(mouth.material?.name).toBe('mouth');
    const box = mouth.getRawBoundingInfo().boundingBox;
    // As wide as asked (plus the lips), curved downwards by a third of that.
    expect(box.maximum.z).toBeGreaterThan(0.95);
    expect(box.maximum.z).toBeLessThan(1.2);
    expect(box.minimum.y).toBeCloseTo(-0.84, 1);
    expect(box.maximum.y).toBeLessThan(0.15);
    expect(look(head)).toMatchInlineSnapshot(`
      [
        "head, at 0 0 0",
        "  mouth, at 0 1 2, from -0.14 -0.821 -1.119 to 0.14 0.022 1.119, corners 91, in mouth",
      ]
    `);
  });
});

describe('places and motion', () => {
  it('puts tank coordinates on top of the table', () => {
    expect(xyz(toWorld({ x: 1, y: 2, z: 3 }))).toEqual([1, 2 + TANK_BASE, 3]);
    expect(SAND_TOP).toBe(3.5);
  });

  it('follows the device setting for reduced motion', () => {
    expect(stillness()).toBe(false);
    reduceMotion(true);
    expect(stillness()).toBe(true);
  });

  it('moves when the browser cannot say whether motion should be reduced', async () => {
    vi.resetModules();
    vi.stubGlobal('matchMedia', undefined);
    const fresh = await import('../../src/render/kit');
    expect(fresh.stillness()).toBe(false);
    vi.unstubAllGlobals();
  });
});
