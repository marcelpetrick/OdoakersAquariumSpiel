// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from '../support/browser';
import { look, material, mesh, newKit, painting, palette, part, parts, xyz } from '../support/stage';
import { egg, pet, stride } from '../support/pets';
import { afterEach, describe, expect, it } from 'vitest';
import { FADE_SECONDS } from '../../src/core/balance';
import type { Animal, Egg, Species } from '../../src/core/state';
import { AnimalView, EggView } from '../../src/render/animals';

/** Long enough to finish a turn. */
const TURNED = 0.2;

function meet(species: Species, more: Partial<Animal> = {}) {
  const kit = newKit();
  const animal = pet(species, more);
  return { kit, animal, view: new AnimalView(kit, animal) };
}

function skin(at: ReturnType<typeof meet>): string {
  return material(at.kit.scene, `${at.animal.species}-${at.animal.id}`).diffuseColor.toHexString().toLowerCase();
}

afterEach(() => {
  reduceMotion(false);
});

describe('eggs', () => {
  const lay = (species: Species, more: Partial<Egg> = {}) => {
    const kit = newKit();
    const it = egg(species, more);
    return { kit, egg: it, view: new EggView(kit, it) };
  };

  it.each<Species>(['crab', 'fish', 'turtle'])('the %s egg wears its colours', (species) => {
    const { kit, view } = lay(species);
    expect(look(view.root)).toMatchSnapshot();
    expect(painting(kit.scene, `egg-${species}`)).toMatchSnapshot();
  });

  it('wobble a little, and more and more in the last three seconds before they hatch', () => {
    const { egg: it, view } = lay('fish');
    const peak = Math.PI / 28;
    const wobble = (hatchIn: number): number => {
      it.hatchIn = hatchIn;
      view.update(it, peak);
      return mesh(view.root, 'shell').rotation.z;
    };
    expect(wobble(10)).toBeCloseTo(0.0125);
    expect(wobble(3)).toBeCloseTo(0.0125);
    expect(wobble(1.5)).toBeCloseTo(0.125);
    expect(wobble(0)).toBeCloseTo(0.25);
  });

  it('lie where the rules put them, still when less motion is asked for, and disappear completely', () => {
    reduceMotion(true);
    const { kit, egg: it, view } = lay('turtle', { hatchIn: 0.5 });
    it.pos.x = 5;
    view.update(it, 0.1);
    expect(mesh(view.root, 'shell').rotation.z).toBeCloseTo(0);
    expect(xyz(view.root.position)).toEqual([5, 3.5, 0.5]);
    view.dispose();
    expect(kit.scene.meshes).toEqual([]);
  });
});

describe('animals', () => {
  it.each<[Species, Animal['temper']]>([
    ['fish', 'nice'],
    ['turtle', 'nice'],
    ['crab', 'nice'],
    ['crab', 'thief'],
  ])('the %s (%s) is built from cute parts', (species, temper) => {
    const { kit, view } = meet(species, { temper });
    expect(look(view.root)).toMatchSnapshot();
    expect(palette(kit.scene)).toMatchSnapshot();
  });

  it('paints a striped shell for the turtle', () => {
    expect(painting(meet('turtle').kit.scene, 'turtle-shell')).toMatchSnapshot();
  });

  it('grow to full size in a second and a half after they appear', () => {
    const { animal, view } = meet('fish');
    expect(view.root.scaling.x).toBeCloseTo(0.3);
    view.update(animal, 0.75, 0);
    expect(xyz(view.root.scaling)).toEqual([0.65, 0.65, 0.65]);
    view.update(animal, 0.75, 0);
    expect(view.root.scaling.x).toBeCloseTo(1);
    view.update(animal, 5, 0);
    expect(view.root.scaling.x).toBe(1);
  });

  it.each<Species>(['fish', 'turtle'])('the %s turns towards where it swims, the short way round, any number of times', (species) => {
    for (const turn of [1, -1]) {
      const { animal, view } = meet(species);
      let heading = 0;
      for (let i = 0; i < 20; i++) {
        heading += turn;
        stride(animal.pos, heading);
        view.update(animal, TURNED, 0);
        expect(view.root.rotation.y).toBeCloseTo(heading);
      }
      stride(animal.pos, heading + turn);
      view.update(animal, TURNED / 2, 0);
      expect(view.root.rotation.y).toBeCloseTo(heading + turn / 2);
      view.update(animal, TURNED, 0);
      expect(view.root.rotation.y).toBeCloseTo(heading + turn / 2);
    }
  });

  it('jump back after many turns without spinning them all back', () => {
    for (const turn of [1, -1]) {
      const { animal, view } = meet('fish');
      for (let i = 1; i <= 12; i++) {
        stride(animal.pos, i * turn);
        view.update(animal, TURNED, 0);
      }
      stride(animal.pos, 0);
      view.update(animal, TURNED, 0);
      expect(view.root.rotation.y).toBeCloseTo(Math.PI * 4 * turn);
    }
  });

  it('crabs face the child and walk sideways', () => {
    const { animal, view } = meet('crab');
    animal.pos.x = 3;
    view.update(animal, TURNED, 0);
    expect(view.root.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(xyz(view.root.position)).toEqual([3, 5, 0]);
  });

  it('a fish beats its tail and bobs, slower when it is sad', () => {
    const { animal, view } = meet('fish', { id: 0 });
    view.update(animal, 0, Math.PI / 16);
    expect(part(view.root, 'tail').rotation.y).toBeCloseTo(0.5);
    view.update(animal, 0, Math.PI / 4);
    expect(part(view.root, 'body').position.y).toBeCloseTo(0.08);
    animal.mood = 'sad';
    view.update(animal, 0, Math.PI / 6.4);
    expect(part(view.root, 'tail').rotation.y).toBeCloseTo(0.5);
  });

  it('a turtle nods and paddles with crossed flippers', () => {
    const { animal, view } = meet('turtle', { id: 0 });
    view.update(animal, 0, Math.PI / 6);
    const flippers = parts(view.root, 'flipper').filter((n) => n.parent?.name === 'body');
    expect(flippers.map((f) => Math.round(f.rotation.x * 100) / 100)).toEqual([0.45, -0.45, -0.45, 0.45]);
    view.update(animal, 0, Math.PI / 3);
    expect(part(view.root, 'head').rotation.z).toBeCloseTo(0.12);
  });

  it('two animals of a kind do not move in step', () => {
    const a = meet('fish', { id: 1 });
    const b = meet('fish', { id: 2 });
    for (const it of [a, b]) it.view.update(it.animal, 0, 1);
    expect(part(a.view.root, 'tail').rotation.y).toBeCloseTo(Math.sin(9) * 0.5);
    expect(part(b.view.root, 'tail').rotation.y).toBeCloseTo(Math.sin(10) * 0.5);
    expect(part(b.view.root, 'body').position.y).toBeCloseTo(Math.sin(4) * 0.08);
  });

  it('a crab waves its claws and legs only while it walks, and never bobs', () => {
    const { animal, view } = meet('crab');
    view.update(animal, 0, 1);
    expect([...parts(view.root, 'arm'), ...parts(view.root, 'leg')].map((n) => n.rotation.z)).toEqual(Array(8).fill(0));
    animal.pos.x += 0.1;
    view.update(animal, 0, 1);
    expect(parts(view.root, 'arm').map((n) => n.rotation.z)).toEqual([expect.closeTo(Math.sin(3) * 0.3), expect.closeTo(Math.sin(5) * 0.3)]);
    expect(parts(view.root, 'leg').map((n) => n.rotation.z)).toEqual([9, 10, 11, 11, 12, 13].map((phase) => expect.closeTo(Math.sin(phase) * 0.35) as number));
    expect(part(view.root, 'body').position.y).toBe(0);
    // Sideways into the tank counts as walking, a rounding error does not.
    animal.pos.z += 0.1;
    view.update(animal, 0, 1);
    expect(parts(view.root, 'arm')[0]?.rotation.z).not.toBe(0);
    animal.pos.z += 0.00005;
    view.update(animal, 0, 1);
    expect(parts(view.root, 'arm')[0]?.rotation.z).toBe(0);
  });

  it('do not wiggle on devices that ask for less motion, but still swim', () => {
    reduceMotion(true);
    const { animal, view } = meet('fish');
    animal.pos.x = 4;
    view.update(animal, TURNED, 0.7);
    expect(part(view.root, 'tail').rotation.y).toBe(0);
    expect(part(view.root, 'body').position.y).toBe(0);
    expect(view.root.position.x).toBe(4);
  });

  it('turn greyer the sadder they are, with a frown and in the end a rolling tear', () => {
    const at = meet('fish');
    const { animal, view } = at;
    const face = () => {
      view.update(animal, 0, 0.5);
      return { skin: skin(at), smile: parts(view.root, 'mouth').map((m) => m.scaling.y), tear: part(view.root, 'tear').isEnabled() };
    };
    expect(face()).toEqual({ skin: '#1d3f8f', smile: [1, 1], tear: false });
    animal.mood = 'sad';
    expect(face()).toEqual({ skin: '#495f97', smile: [-1, -1], tear: false });
    animal.mood = 'verySad';
    expect(face()).toEqual({ skin: '#68769d', smile: [-1, -1], tear: true });
    // The tear rolls down and starts again at the eye.
    expect(part(view.root, 'tear').position.y).toBeCloseTo(-0.14);
    view.update(animal, 0, 1.25);
    expect(part(view.root, 'tear').position.y).toBeCloseTo(0.1);
    animal.mood = 'happy';
    expect(face()).toEqual({ skin: '#1d3f8f', smile: [1, 1], tear: false });
    expect(material(at.kit.scene, 'fish-1').emissiveColor.b).toBeCloseTo((0x8f / 255) * 0.2);
  });

  it('the own crab changes colour and eyebrows with its temper', () => {
    const at = meet('crab');
    const brows = part(at.view.root, 'brows');
    expect(brows.isEnabled()).toBe(false);
    at.view.update(at.animal, 0, 0);
    expect(skin(at)).toBe('#ff9a8f');
    at.animal.temper = 'thief';
    at.view.update(at.animal, 0, 0);
    expect(skin(at)).toBe('#d7261e');
    expect(brows.isEnabled()).toBe(true);
    at.animal.temper = 'nice';
    at.view.update(at.animal, 0, 0);
    expect(skin(at)).toBe('#ff9a8f');
    expect(brows.isEnabled()).toBe(false);
  });

  it('a dead animal turns grey, stops moving and fades away gently', () => {
    const at = meet('fish', { mood: 'verySad', deadFor: FADE_SECONDS / 4 });
    at.view.update(at.animal, 0, 0.7);
    expect(skin(at)).toBe('#9a9aa6');
    expect(part(at.view.root, 'tail').rotation.y).toBe(0);
    expect(part(at.view.root, 'body').position.y).toBe(0);
    expect(part(at.view.root, 'tear').isEnabled()).toBe(false);
    expect(parts(at.view.root, 'mouth').map((m) => m.scaling.y)).toEqual([-1, -1]);
    const seen = () => new Set(at.view.root.getChildMeshes().map((m) => m.visibility));
    expect(seen()).toEqual(new Set([0.75]));
    at.animal.deadFor = FADE_SECONDS * 2;
    at.view.update(at.animal, 0, 0.7);
    expect(seen()).toEqual(new Set([0]));
  });

  it.each<Species>(['fish', 'turtle', 'crab'])('a sad %s frowns', (species) => {
    const { animal, view } = meet(species, { mood: 'sad' });
    view.update(animal, 0, 0);
    const smiles = parts(view.root, 'mouth').map((m) => m.scaling.y);
    expect(new Set(smiles)).toEqual(new Set([-1]));
  });

  it('even a happy animal frowns once it died', () => {
    const { animal, view } = meet('fish', { deadFor: 0 });
    view.update(animal, 0, 0);
    expect(parts(view.root, 'mouth').map((m) => m.scaling.y)).toEqual([-1, -1]);
    expect(mesh(view.root, 'eye').visibility).toBe(1);
  });

  describe('share the balls of their eyes and cheeks', () => {
    const face = (view: AnimalView): string[] => look(view.root).filter((line) => /^ *(eye|pupil|glint|cheek),/.test(line));
    const visibilities = (view: AnimalView): number[] => [...new Set(view.root.getChildMeshes().map((m) => m.visibility))];

    it.each<Species>(['fish', 'turtle', 'crab'])('a dying %s fades alone, with its whole face in place', (species) => {
      const { kit, animal, view } = meet(species);
      const friend = pet(species, { id: 2 });
      const friendView = new AnimalView(kit, friend);
      const both = (deadFor: number | null): void => {
        animal.deadFor = deadFor;
        view.update(animal, 0, 0);
        friendView.update(friend, 0, 0);
      };
      both(null);
      const before = face(view);
      expect(before).toHaveLength(8);
      both(0);
      expect(face(view)).toEqual(before);
      for (const part of [1, 2, 3, 4]) {
        both((FADE_SECONDS * part) / 4);
        expect(visibilities(view)).toEqual([1 - part / 4]);
        expect(visibilities(friendView)).toEqual([1]);
      }
      view.dispose();
      expect(face(friendView)).toEqual(before);
      expect(visibilities(friendView)).toEqual([1]);
    });

    it('one that hatches while the last of its kind fades away gets a face of its own and keeps it', () => {
      const { kit, animal, view } = meet('fish');
      const fresh = face(view);
      animal.deadFor = FADE_SECONDS / 2;
      view.update(animal, 0, 0);
      const young = pet('fish', { id: 2 });
      const youngView = new AnimalView(kit, young);
      youngView.update(young, 0, 0);
      expect(visibilities(youngView)).toEqual([1]);
      view.dispose();
      expect(face(youngView)).toEqual(fresh);
      youngView.dispose();
      expect(kit.scene.meshes).toEqual([]);
      expect(kit.scene.geometries).toEqual([]);
    });
  });

  it('leave nothing behind but the shared paint', () => {
    const { kit, view } = meet('fish');
    view.dispose();
    expect(kit.scene.meshes).toEqual([]);
    expect(kit.scene.transformNodes).toEqual([]);
    expect(kit.scene.materials.map((m) => m.name).filter((name) => name.startsWith('fish'))).toEqual([]);
    expect(kit.scene.getMaterialByName('cheek')).not.toBeNull();
  });
});
