// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from '../support/browser';
import { look, material, newKit, painting, palette, part, parts, xyz } from '../support/stage';
import { decoration, egg, pet, piece, wildShark } from '../support/pets';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { afterEach, describe, expect, it } from 'vitest';
import { emptyTank } from '../../src/core/state';
import { Sparkles } from '../../src/render/effects';
import { Room } from '../../src/render/room';
import { Scenery } from '../../src/render/scenery';
import { TankStand } from '../../src/render/tank';

afterEach(() => {
  reduceMotion(false);
});

describe('the room', () => {
  it('has a floor and a wall long enough for every aquarium, and the shop door on the left', () => {
    const kit = newKit();
    new Room(kit);
    expect(look(kit.scene.getTransformNodeByName('room')!)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
    expect(painting(kit.scene, 'shop-sign')).toMatchSnapshot();
  });
});

describe('sparkles', () => {
  const party = () => {
    const kit = newKit();
    const sparkles = new Sparkles(kit);
    const sparks = () => kit.scene.meshes.filter((m) => m.name === 'spark');
    return { kit, sparkles, sparks };
  };

  it('burst in a golden ring, fly up and out, fall, grow and fade', () => {
    const { kit, sparkles, sparks } = party();
    sparkles.burst(new Vector3(1, 2, 3), 4);
    expect(sparks().map((s) => xyz(s.position))).toEqual(Array(4).fill([1, 2, 3]));
    expect(palette(kit.scene)).toMatchInlineSnapshot(`
      [
        "sparkle: #f5c542, glow #f5c542, shine #262626 64",
      ]
    `);
    sparkles.update(0.5);
    // Four sparks fly right, back, left and front; every third one starts steeper.
    expect(sparks().map((s) => xyz(s.position))).toMatchInlineSnapshot(`
      [
        [
          2.1,
          2.375,
          3,
        ],
        [
          1,
          2.675,
          3.6,
        ],
        [
          -0.1,
          2.975,
          3,
        ],
        [
          1,
          2.375,
          2.4,
        ],
      ]
    `);
    expect(sparks()[0]!.visibility).toBeCloseTo(1 - 0.5 / 1.2);
    expect(xyz(sparks()[0]!.scaling)).toEqual([1.5, 1.5, 1.5]);
    const before = sparks()[0]!.position.y;
    sparkles.update(0.6);
    // Gravity slows the climb.
    expect(sparks()[0]!.position.y - before).toBeCloseTo((1.5 - 0.75 - 0.9) * 0.6);
  });

  it('are gone after a moment, all fourteen of them', () => {
    const { sparkles, sparks } = party();
    sparkles.burst(Vector3.Zero());
    expect(sparks()).toHaveLength(14);
    sparkles.update(1.1);
    expect(sparks()).toHaveLength(14);
    sparkles.burst(Vector3.Zero(), 1);
    sparkles.update(0.1);
    expect(sparks()).toHaveLength(1);
    sparkles.update(1.1);
    expect(sparks()).toEqual([]);
  });

  it('do not fly on devices that ask for less motion', () => {
    reduceMotion(true);
    const { sparkles, sparks } = party();
    sparkles.burst(Vector3.Zero());
    expect(sparks()).toEqual([]);
  });
});

describe('the scenery', () => {
  const build = (sunny: boolean) => {
    const kit = newKit();
    const stand = new TransformNode('stand', kit.scene);
    return { kit, stand, scenery: new Scenery(kit, stand, sunny) };
  };

  it('stands where it always stood', () => {
    const { kit, stand } = build(true);
    expect(look(stand)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
  });

  it.each(['backdrop', 'caustics-0', 'caustics-1', 'surface', 'window-sky-sun', 'picture', 'rug'])('paints the %s', (name) => {
    expect(painting(build(true).kit.scene, name)).toMatchSnapshot();
  });

  it('shows the sun in the first window only', () => {
    const { kit, stand } = build(false);
    expect(part(stand, 'window')).toHaveProperty('material.name', 'window-sky-clouds');
    const clouds = painting(kit.scene, 'window-sky-clouds');
    expect(clouds).toMatchSnapshot();
    expect(clouds).not.toContain('fillStyle = #ffd84a');
    expect(painting(build(true).kit.scene, 'window-sky-sun')).toContain('fillStyle = #ffd84a');
  });

  it('lets the light dance and the plants sway', () => {
    const { kit, stand, scenery } = build(true);
    const drift = (name: string) => {
      const texture = material(kit.scene, name).diffuseTexture as Texture;
      return [texture.uOffset, texture.vOffset];
    };
    scenery.update(10);
    expect(drift('caustics-0')).toEqual([expect.closeTo(0.2), expect.closeTo(0.13)]);
    expect(drift('caustics-1')).toEqual([expect.closeTo(-0.15), expect.closeTo(0.2)]);
    expect(drift('surface')).toEqual([expect.closeTo(0.1), expect.closeTo(0.06)]);
    const blades = parts(stand, 'starter-blade');
    expect(blades).toHaveLength(22);
    blades.forEach((blade, i) => {
      expect(blade.rotation.z).toBeCloseTo(Math.sin(11 + i * 0.7) * 0.12);
      expect(blade.rotation.x).toBeCloseTo(Math.sin(8 + i) * 0.06);
    });
  });

  it('keeps still on devices that ask for less motion', () => {
    reduceMotion(true);
    const { kit, stand, scenery } = build(true);
    scenery.update(10);
    expect((material(kit.scene, 'surface').diffuseTexture as Texture).uOffset).toBe(0);
    expect(parts(stand, 'starter-blade').every((b) => b.rotation.z === 0 && b.rotation.x === 0)).toBe(true);
  });
});

describe('an aquarium on its table', () => {
  const build = (index = 0) => {
    const kit = newKit();
    const stand = new TankStand(kit, index, new Sparkles(kit));
    const sparks = () => kit.scene.meshes.filter((m) => m.name === 'spark');
    return { kit, stand, tank: emptyTank(), sparks };
  };

  it('is made of a table, a tap, glass, sand, pebbles and water', () => {
    const { kit, stand } = build();
    const own = look(stand.root).filter((line) => !line.includes('starter-'));
    expect(own).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
    expect(painting(kit.scene, 'algae')).toMatchSnapshot();
  });

  it('further ones stand to the right, with water of their own and clouds in the window', () => {
    const { kit, stand } = build(2);
    expect(stand.root.position.x).toBe(64);
    expect(stand.root.name).toBe('stand-2');
    expect(kit.scene.getMaterialByName('water-2')).not.toBeNull();
    expect(kit.scene.getMaterialByName('sand-2')).not.toBeNull();
    expect(kit.scene.getMaterialByName('window-sky-clouds')).not.toBeNull();
  });

  it('dirt clouds the water, darkens the sand and grows algae on the glass', () => {
    const { kit, stand, tank } = build();
    const water = material(kit.scene, 'water-0');
    const sand = material(kit.scene, 'sand-0');
    const algae = part(stand.root, 'algae') as TransformNode & { visibility: number };
    stand.update(tank, 0, 0);
    expect(water.diffuseColor.toHexString()).toBe('#2F8FD8');
    expect(water.emissiveColor.b).toBeCloseTo((0xd8 / 255) * 0.35);
    expect(water.alpha).toBeCloseTo(0.3);
    expect(sand.diffuseColor.toHexString()).toBe('#F2D48A');
    expect(algae.isEnabled()).toBe(false);
    tank.care = { glass: 0.5, sand: 1, water: 1 };
    stand.update(tank, 0, 0);
    expect(water.diffuseColor.toHexString()).toBe('#6F7D3A');
    expect(water.emissiveColor.b).toBeCloseTo((0x3a / 255) * 0.35 * 0.4);
    expect(water.alpha).toBeCloseTo(0.6);
    expect(sand.diffuseColor.toHexString()).toBe('#8A6B3C');
    expect(algae.isEnabled()).toBe(true);
    expect(algae.visibility).toBeCloseTo(0.5 ** 1.6 * 0.55);
    tank.care.glass = 0.1;
    stand.update(tank, 0, 0);
    expect(algae.isEnabled()).toBe(false);
  });

  it('bubbles rise from the air stone to the surface, over and over', () => {
    const { stand, tank } = build();
    stand.update(tank, 0, 1);
    const bubbles = parts(stand.root, 'bubble');
    expect(bubbles).toHaveLength(10);
    bubbles.forEach((bubble, i) => {
      expect(bubble.isEnabled()).toBe(true);
      expect(bubble.position.x).toBeCloseTo(-8 + Math.sin(3 + i) * 0.15);
      expect(bubble.position.y).toBeCloseTo(0.5 + ((0.9 + i * 0.8) % 7.5));
      expect(bubble.position.z).toBeCloseTo(1.5);
    });
  });

  it('is calm on devices that ask for less motion', () => {
    reduceMotion(true);
    const { stand, tank } = build();
    stand.update(tank, 0, 1);
    expect(parts(stand.root, 'bubble').some((b) => b.isEnabled())).toBe(false);
  });

  it('shows everything that lives and lies in it, and takes away what is gone', () => {
    const { kit, stand, tank } = build(1);
    tank.animals = [pet('fish', { id: 1 }), pet('crab', { id: 2 })];
    tank.eggs = [egg('turtle', { id: 3 })];
    tank.food = [piece('pellet', { id: 4 }), piece('red', { id: 5 }), piece('treat', { id: 6 })];
    tank.decor = [decoration('rock', { id: 7 }), decoration('castle', { id: 8 }), decoration('plant', { id: 9 }), decoration('shell', { id: 10 })];
    tank.sharks = [wildShark({ id: 11 })];
    stand.update(tank, 0.1, 1);
    expect(stand.counts()).toEqual({ animals: 2, eggs: 1, food: 3, decor: 4, sharks: 1 });
    for (const name of ['animal-1', 'animal-2', 'egg-3', 'food-4', 'shark-11']) expect(kit.scene.getTransformNodeByName(name)?.parent).toBe(stand.root);
    expect(kit.scene.getMeshByName('decor-7')?.parent).toBe(stand.root);

    // The same views move on with the game: nothing is built twice.
    const fish = kit.scene.getTransformNodeByName('animal-1');
    tank.animals[0]!.pos.x = 5;
    tank.eggs[0]!.pos.x = 2;
    tank.food[0]!.pos.x = -3;
    tank.sharks[0]!.pos.x = -6;
    stand.update(tank, 0.1, 2);
    expect(kit.scene.getTransformNodeByName('animal-1')).toBe(fish);
    expect(fish?.position.x).toBe(5);
    expect(fish?.scaling.x).toBeCloseTo(0.3 + (0.7 * 0.2) / 1.5);
    expect(kit.scene.getTransformNodeByName('egg-3')?.position.x).toBe(2);
    expect(kit.scene.getTransformNodeByName('food-4')?.position.x).toBe(-3);
    expect(kit.scene.getTransformNodeByName('shark-11')?.position.x).toBe(-6);
    expect(kit.scene.getMeshByName('decor-9')?.rotation.z).not.toBe(0);

    tank.animals.pop();
    tank.eggs = [];
    tank.food = [tank.food[1]!];
    tank.sharks = [];
    stand.update(tank, 0.1, 3);
    expect(stand.counts()).toEqual({ animals: 1, eggs: 0, food: 1, decor: 4, sharks: 0 });
    expect(kit.scene.getTransformNodeByName('animal-2')).toBeNull();
    expect(kit.scene.getTransformNodeByName('food-4')).toBeNull();
    expect(kit.scene.getTransformNodeByName('food-5')).not.toBeNull();
  });

  it('greets a freshly hatched animal with sparkles, in the right aquarium', () => {
    const { stand, tank, sparks } = build(1);
    tank.animals = [pet('fish', { id: 1, age: 0.5, pos: { x: 2, y: 1, z: 0 } })];
    stand.update(tank, 0.1, 0);
    expect(sparks()).toHaveLength(14);
    expect(xyz(sparks()[0]!.position)).toEqual([34, 4, 0]);
    // Only once, not in every frame.
    stand.update(tank, 0.1, 0);
    expect(sparks()).toHaveLength(14);
  });

  it('no sparkles for animals from a save or for thieves that sneak in', () => {
    const { stand, tank, sparks } = build();
    tank.animals = [pet('fish', { id: 1, age: 1 }), pet('crab', { id: 2, age: 0, wild: true, temper: 'thief' })];
    stand.update(tank, 0.1, 0);
    expect(stand.counts().animals).toBe(2);
    expect(sparks()).toEqual([]);
  });

  it('is cleared away with everything in it', () => {
    const { kit, stand, tank } = build();
    tank.animals = [pet('fish', { id: 1 })];
    tank.eggs = [egg('crab', { id: 2 })];
    tank.food = [piece('blue', { id: 3 })];
    tank.decor = [decoration('chest', { id: 4 })];
    tank.sharks = [wildShark({ id: 5 })];
    stand.update(tank, 0.1, 0);
    stand.dispose();
    expect(stand.counts()).toEqual({ animals: 0, eggs: 0, food: 0, decor: 0, sharks: 0 });
    // Only the hidden template of the chest waits for the next one.
    expect(kit.scene.meshes.map((m) => m.name)).toEqual(['chest-template', 'glint-template']);
    expect(kit.scene.getMaterialByName('fish-1')).toBeNull();
    expect(kit.scene.getMaterialByName('shark-5')).toBeNull();
  });
});
