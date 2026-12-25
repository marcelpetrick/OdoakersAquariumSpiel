// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { phaseOf, sharkScale } from '../core/sharks';
import type { Shark } from '../core/state';
import { COLORS, type Kit, stillness, toWorld } from './kit';

const SKIN = Color3.FromHexString('#4f6f8f');
/** Sharks are drawn bigger than the fish, so children see at once who the hunter is. */
const SIZE = 1.35;
/** Blue food turns the shark's skin a pale, poisoned blue. */
const POISONED = Color3.FromHexString('#8fb8ff');

/**
 * A big cartoon shark (F-30): grey-blue with a white belly, a fin on its back and a toothy grin.
 * After blue food (F-31) it swells, shrinks, turns pale and floats belly up with closed eyes.
 */
export class SharkView {
  readonly root: TransformNode;
  private readonly body: TransformNode;
  private readonly tail: TransformNode;
  private readonly skin: StandardMaterial;
  private readonly pupils: InstancedMesh[];
  private heading = 0;
  private roll = 0;
  private last = { x: 0, z: 0 };
  private readonly still = stillness();

  constructor(kit: Kit, shark: Shark) {
    const scene = kit.scene;
    this.root = new TransformNode(`shark-${shark.id}`, scene);
    this.body = new TransformNode('body', scene);
    this.body.parent = this.root;
    this.skin = new StandardMaterial(`shark-${shark.id}`, scene);
    this.skin.diffuseColor = SKIN.clone();
    this.skin.specularColor = new Color3(0.25, 0.25, 0.25);
    this.skin.emissiveColor = SKIN.scale(0.15);
    const belly = kit.mat('shark-belly', COLORS.white, 0.3);

    kit.sphere('body', this.body, [3.0, 1.2, 1.1], [0, 0, 0], this.skin);
    kit.sphere('belly', this.body, [2.5, 0.7, 0.95], [0.1, -0.25, 0], belly);
    const fin = kit.cylinder('back-fin', this.body, 1.1, 1.1, [-0.1, 0.85, 0], this.skin, 3, 0);
    fin.scaling.z = 0.25;
    fin.rotation.z = -0.4;
    for (const side of [-1, 1]) {
      const flipper = kit.sphere('flipper', this.body, [0.8, 0.12, 0.4], [0.2, -0.4, side * 0.55], this.skin);
      flipper.rotation.x = side * 0.5;
    }
    this.tail = new TransformNode('tail', scene);
    this.tail.parent = this.body;
    this.tail.position.x = -1.4;
    for (const up of [-1, 1]) {
      const lobe = kit.sphere('tail-lobe', this.tail, [0.9, 0.3, 0.12], [-0.3, up * 0.3, 0], this.skin);
      lobe.rotation.z = up * 0.9;
    }
    this.pupils = kit.eyes(this.body, [0.95, 0.22, 0], 0.32, 0.36);
    // A wide grin with little white teeth: cheeky, not scary.
    for (const side of [-1, 1]) {
      const mouth = kit.mouth(this.body, [1.2, -0.2, side * 0.3], 0.34);
      mouth.rotation.y = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const tooth = kit.cylinder('tooth', this.body, 0.12, 0.08, [1.12 + i * 0.07, -0.25, side * (0.2 + i * 0.1)], belly, 3, 0);
        tooth.rotation.x = Math.PI;
      }
    }
    this.root.position = toWorld(shark.pos);
    this.last = { x: shark.pos.x, z: shark.pos.z };
  }

  update(shark: Shark, dt: number, time: number): void {
    this.root.position = toWorld(shark.pos);
    const phase = phaseOf(shark);
    this.root.scaling.setAll(SIZE * sharkScale(shark));

    const dx = shark.pos.x - this.last.x;
    const dz = shark.pos.z - this.last.z;
    this.last = { x: shark.pos.x, z: shark.pos.z };
    if (Math.hypot(dx, dz) > 1e-4) {
      const want = Math.atan2(-dz, dx);
      let diff = want - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 4);
      this.root.rotation.y = this.heading;
    }

    // Belly up: roll over slowly, stop wiggling, close the eyes.
    const bellyUp = phase === 'bellyUp';
    this.roll += ((bellyUp ? Math.PI : 0) - this.roll) * Math.min(1, dt * 2);
    this.root.rotation.x = this.roll;
    const swimming = phase === 'hunting';
    const calm = this.still ? 0 : 1;
    this.tail.rotation.y = calm * (swimming ? Math.sin(time * 6 + shark.id) * 0.45 : Math.sin(time * 1.5) * 0.08);
    this.body.position.y = calm * (bellyUp ? Math.sin(time * 1.2 + shark.id) * 0.06 : Math.sin(time * 2 + shark.id) * 0.1);
    for (const pupil of this.pupils) pupil.scaling.y = bellyUp ? 0.15 : 1;

    const pale = shark.poisoned === null ? 0 : Math.min(1, shark.poisoned / 3);
    const color = Color3.Lerp(SKIN, POISONED, pale);
    this.skin.diffuseColor = color;
    this.skin.emissiveColor = color.scale(0.15);
  }

  dispose(): void {
    this.skin.dispose();
    this.root.dispose();
  }
}
