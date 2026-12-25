// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { look, newKit, palette, part, parts, xyz } from '../support/stage';
import { helper } from '../support/pets';
import { describe, expect, it } from 'vitest';
import type { Boy, Carry } from '../../src/core/state';
import { BoyView } from '../../src/render/boy';

/** Long enough that he has finished turning. */
const TURNED = 0.125;
/** The moment his legs are furthest apart: ten radians per second, a quarter swing. */
const STRIDE = Math.PI / 20;

function meet(more: Partial<Boy> = {}) {
  const kit = newKit();
  const boy = helper(more);
  const view = new BoyView(kit, boy);
  const limbs = () => {
    const [left, right] = parts(view.root, 'hip');
    const [leftArm, rightArm] = parts(view.root, 'shoulder');
    return { left: left!, right: right!, leftArm: leftArm!, rightArm: rightArm! };
  };
  return { kit, boy, view, limbs };
}

const ITEMS = ['food-box', 'treat-stick', 'red-jar', 'blue-jar', 'sponge', 'bucket', 'bag'];

describe('the boy', () => {
  it('looks like Odoaker: brown hair, yellow shirt, blue trousers, everything he may carry still hidden', () => {
    const { kit, view } = meet({ x: 3 });
    expect(look(view.root)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
  });

  it('stands still and looks at the child when he has nothing to do', () => {
    const { boy, view, limbs } = meet({ x: 3 });
    view.update(boy, TURNED, STRIDE);
    expect(xyz(view.root.position)).toEqual([3, 0, -7.5]);
    expect(view.root.rotation.y).toBe(0);
    const { left, right, leftArm, rightArm } = limbs();
    for (const limb of [left, right, leftArm, rightArm]) expect(limb.rotation.x).toBeCloseTo(0);
    for (const name of ITEMS) expect(part(view.root, name).isEnabled()).toBe(false);
  });

  it.each([
    ['right', 1, -Math.PI / 2],
    ['left', -1, Math.PI / 2],
  ])('walks to the %s: turns that way, swings legs and arms against each other and hops', (_, step, facing) => {
    const { boy, view, limbs } = meet();
    boy.x += step;
    view.update(boy, TURNED, STRIDE);
    expect(view.root.rotation.y).toBeCloseTo(facing);
    expect(xyz(view.root.position)).toEqual([step, 0.12, -7.5]);
    const { left, right, leftArm, rightArm } = limbs();
    expect(left.rotation.x).toBeCloseTo(0.6);
    expect(right.rotation.x).toBeCloseTo(-0.6);
    expect(leftArm.rotation.x).toBeCloseTo(-0.42);
    expect(rightArm.rotation.x).toBeCloseTo(0.42);
    // Half a swing later he hops again, with the other leg in front.
    boy.x += step;
    view.update(boy, TURNED, STRIDE * 3);
    expect(left.rotation.x).toBeCloseTo(-0.6);
    expect(view.root.position.y).toBeCloseTo(0.12);
  });

  it('turns smoothly and never past his goal', () => {
    const { boy, view } = meet();
    boy.x = 1;
    view.update(boy, 0.0625, 0);
    expect(view.root.rotation.y).toBeCloseTo(-Math.PI / 4);
    boy.x = 2;
    view.update(boy, 10, 0);
    expect(view.root.rotation.y).toBeCloseTo(-Math.PI / 2);
  });

  it('does not take a tiny wobble of his place for walking', () => {
    const { boy, view } = meet();
    boy.x = 0.00005;
    view.update(boy, TURNED, STRIDE);
    expect(view.root.rotation.y).toBe(0);
    boy.x = 0.0003;
    view.update(boy, TURNED, STRIDE);
    expect(view.root.rotation.y).toBeCloseTo(-Math.PI / 2);
  });

  it('works at the tank with his back to the child and his arm up', () => {
    const { boy, view, limbs } = meet({ task: 'feed', carry: 'food' });
    view.update(boy, TURNED, 1);
    expect(view.root.rotation.y).toBeCloseTo(Math.PI);
    expect(limbs().rightArm.rotation.x).toBeCloseTo(-2.4);
    expect(limbs().rightArm.rotation.z).toBe(0);
    // On the way there he still swings his arm.
    boy.x = 1;
    view.update(boy, TURNED, STRIDE);
    expect(limbs().rightArm.rotation.x).toBeCloseTo(0.42);
  });

  it('scrubs with the sponge and tips the bucket', () => {
    const { boy, view, limbs } = meet({ task: 'clean', carry: 'sponge' });
    view.update(boy, TURNED, Math.PI / 24);
    expect(limbs().rightArm.rotation.x).toBeCloseTo(-1.9);
    expect(limbs().rightArm.rotation.z).toBe(0);
    boy.task = 'water';
    boy.carry = 'bucket';
    view.update(boy, TURNED, Math.PI / 6);
    expect(limbs().rightArm.rotation.x).toBeCloseTo(-2.4);
    expect(limbs().rightArm.rotation.z).toBeCloseTo(0.3);
    // Walking with the bucket he does not spill.
    boy.x = 1;
    view.update(boy, TURNED, Math.PI / 6);
    expect(limbs().rightArm.rotation.z).toBe(0);
  });

  it.each<[Carry, string]>([
    ['food', 'food-box'],
    ['treat', 'treat-stick'],
    ['red', 'red-jar'],
    ['blue', 'blue-jar'],
    ['sponge', 'sponge'],
    ['bucket', 'bucket'],
    ['bag', 'bag'],
  ])('shows only what he carries: %s', (carry, name) => {
    const { boy, view } = meet({ carry });
    view.update(boy, TURNED, 0);
    expect(ITEMS.filter((item) => part(view.root, item).isEnabled())).toEqual([name]);
    boy.carry = 'none';
    view.update(boy, TURNED, 0);
    expect(ITEMS.filter((item) => part(view.root, item).isEnabled())).toEqual([]);
  });
});
