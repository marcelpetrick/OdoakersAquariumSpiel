// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from '../support/browser';
import { look, material, newKit, palette, part, parts, xyz } from '../support/stage';
import { stride, wildShark } from '../support/pets';
import { afterEach, describe, expect, it } from 'vitest';
import { SHARK } from '../../src/core/balance';
import type { Shark } from '../../src/core/state';
import { SharkView } from '../../src/render/sharks';

/** Long enough to finish a turn (a quarter second) or rolling over (half a second). */
const TURNED = 0.25;
const ROLLED = 0.5;
const DEAD = SHARK.swell + SHARK.shrink;

function meet(more: Partial<Shark> = {}) {
  const kit = newKit();
  const shark = wildShark(more);
  return { kit, shark, view: new SharkView(kit, shark) };
}

afterEach(() => {
  reduceMotion(false);
});

describe('the shark', () => {
  it('is grey-blue with a white belly, fins, big eyes and a toothy grin', () => {
    const { kit, view } = meet();
    expect(look(view.root)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
  });

  it('swims where the rules send it, bigger than the fish, beating its tail', () => {
    const { shark, view } = meet({ id: 0 });
    shark.pos = { x: 2, y: 5, z: 1 };
    view.update(shark, 0, Math.PI / 12);
    expect(xyz(view.root.position)).toEqual([2, 8, 1]);
    expect(xyz(view.root.scaling)).toEqual([1.35, 1.35, 1.35]);
    expect(part(view.root, 'tail').rotation.y).toBeCloseTo(0.45);
    expect(part(view.root, 'body').position.y).toBeCloseTo(Math.sin(Math.PI / 6) * 0.1);
  });

  it('two sharks do not move in step', () => {
    const a = meet({ id: 1 });
    const b = meet({ id: 2 });
    a.view.update(a.shark, 0, 1);
    b.view.update(b.shark, 0, 1);
    expect(part(a.view.root, 'tail').rotation.y).toBeCloseTo(Math.sin(7) * 0.45);
    expect(part(b.view.root, 'tail').rotation.y).toBeCloseTo(Math.sin(8) * 0.45);
    expect(part(a.view.root, 'body').position.y).toBeCloseTo(Math.sin(3) * 0.1);
    expect(part(b.view.root, 'body').position.y).toBeCloseTo(Math.sin(4) * 0.1);
  });

  it('turns towards where it swims, the short way round, in either direction and any number of times', () => {
    for (const turn of [1, -1]) {
      const { shark, view } = meet();
      let heading = 0;
      for (let i = 0; i < 20; i++) {
        heading += turn;
        stride(shark.pos, heading);
        view.update(shark, TURNED, 0);
        expect(view.root.rotation.y).toBeCloseTo(heading);
      }
      // Half the time, half the turn; standing still it keeps its heading.
      stride(shark.pos, heading + turn);
      view.update(shark, TURNED / 2, 0);
      expect(view.root.rotation.y).toBeCloseTo(heading + turn / 2);
      view.update(shark, TURNED, 0);
      expect(view.root.rotation.y).toBeCloseTo(heading + turn / 2);
    }
  });

  it('jumps back after many turns without spinning them all back', () => {
    for (const turn of [1, -1]) {
      const { shark, view } = meet();
      for (let i = 1; i <= 12; i++) {
        stride(shark.pos, i * turn);
        view.update(shark, TURNED, 0);
      }
      // Four full turns lie between here and heading 0; the shortest way there is about half a radian.
      stride(shark.pos, 0);
      view.update(shark, TURNED, 0);
      expect(view.root.rotation.y).toBeCloseTo(Math.PI * 4 * turn);
    }
  });

  it('swells on blue food, turns pale, shrinks and rolls belly up with closed eyes', () => {
    const { kit, shark, view } = meet({ id: 0 });
    const skin = material(kit.scene, 'shark-0');
    view.update(shark, ROLLED, 0);
    expect(skin.diffuseColor.toHexString()).toBe('#4F6F8F');

    shark.poisoned = SHARK.swell / 2;
    view.update(shark, ROLLED, Math.PI / 3);
    expect(view.root.scaling.x).toBeCloseTo(1.35 * 1.25);
    // It stops hunting: the tail only drifts.
    expect(part(view.root, 'tail').rotation.y).toBeCloseTo(0.08);
    expect(view.root.rotation.x).toBe(0);
    shark.poisoned = 1.5;
    view.update(shark, ROLLED, 0);
    // Halfway between its own grey-blue and the poisoned blue.
    expect(skin.diffuseColor.r * 255).toBeCloseTo((0x4f + 0x8f) / 2);
    expect(skin.diffuseColor.g * 255).toBeCloseTo((0x6f + 0xb8) / 2);
    expect(skin.diffuseColor.b * 255).toBeCloseTo((0x8f + 0xff) / 2);
    expect(skin.emissiveColor.b).toBeCloseTo(skin.diffuseColor.b * 0.15);

    shark.poisoned = DEAD;
    view.update(shark, ROLLED / 2, Math.PI / 2.4);
    expect(view.root.rotation.x).toBeCloseTo(Math.PI / 2);
    expect(part(view.root, 'body').position.y).toBeCloseTo(0.06);
    view.update(shark, ROLLED, 0);
    expect(view.root.rotation.x).toBeCloseTo(Math.PI);
    expect(view.root.scaling.x).toBeCloseTo(1.35 * 0.5);
    expect(skin.diffuseColor.toHexString()).toBe('#8FB8FF');
    expect(parts(view.root, 'pupil').map((p) => p.scaling.y)).toEqual([0.15, 0.15]);
  });

  it('keeps its eyes open until it floats belly up', () => {
    const { shark, view } = meet({ poisoned: SHARK.swell + 1 });
    view.update(shark, ROLLED, 0);
    expect(parts(view.root, 'pupil').map((p) => p.scaling.y)).toEqual([1, 1]);
    expect(view.root.rotation.x).toBe(0);
  });

  it('closes only its own eyes', () => {
    const { kit, shark, view } = meet({ poisoned: DEAD });
    const hunter = wildShark({ id: 2 });
    const hunterView = new SharkView(kit, hunter);
    view.update(shark, ROLLED, 0);
    hunterView.update(hunter, ROLLED, 0);
    const pupils = (it: SharkView) => parts(it.root, 'pupil').map((p) => xyz(p.scaling));
    expect(pupils(view)).toEqual(Array(2).fill([1, 0.15, 1]));
    expect(pupils(hunterView)).toEqual(Array(2).fill([1, 1, 1]));
  });

  it('does not wiggle on devices that ask for less motion', () => {
    reduceMotion(true);
    const { shark, view } = meet();
    shark.pos.x = 3;
    view.update(shark, TURNED, 0.3);
    expect(part(view.root, 'tail').rotation.y).toBeCloseTo(0);
    expect(part(view.root, 'body').position.y).toBeCloseTo(0);
    expect(view.root.position.x).toBe(3);
  });

  it('leaves nothing behind when it is gone', () => {
    const { kit, view } = meet();
    view.dispose();
    expect(kit.scene.meshes).toEqual([]);
    expect(kit.scene.transformNodes).toEqual([]);
    expect(kit.scene.getMaterialByName('shark-1')).toBeNull();
  });
});
