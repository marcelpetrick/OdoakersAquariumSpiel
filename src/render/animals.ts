// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { FADE_SECONDS } from '../core/balance';
import type { Animal, Egg, Species } from '../core/state';
import { COLORS, type Kit, stillness, toWorld } from './kit';

/** A body colour that fades towards grey when the animal is sad, and fully when it died. */
interface Tint {
  material: StandardMaterial;
  base: Color3;
}

const GROW_SECONDS = 1.5;

/** Egg shells: red for the crab, dark blue with a green dot for the fish, light blue with green stripes for the turtle. */
function eggMaterial(kit: Kit, species: Species): StandardMaterial {
  return kit.painted(`egg-${species}`, 128, (ctx, size) => {
    if (species === 'crab') {
      ctx.fillStyle = '#e0302a';
      ctx.fillRect(0, 0, size, size);
      return;
    }
    if (species === 'fish') {
      ctx.fillStyle = '#12306e';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#47d16a';
      for (const u of [0.25, 0.75]) {
        ctx.beginPath();
        ctx.arc(size * u, size * 0.5, size * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    ctx.fillStyle = '#9fdcff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#2fae4f';
    for (let i = 0; i < 8; i++) ctx.fillRect((i / 8) * size, 0, size / 20, size);
  });
}

export class EggView {
  readonly root: TransformNode;
  private readonly shell: Mesh;
  private readonly still = stillness();

  constructor(kit: Kit, egg: Egg) {
    this.root = new TransformNode(`egg-${egg.id}`, kit.scene);
    this.shell = kit.sphere('shell', this.root, [0.8, 1.0, 0.8], [0, 0.45, 0], eggMaterial(kit, egg.species));
    this.root.position = toWorld(egg.pos);
  }

  /** Eggs wobble more and more just before they hatch. */
  update(egg: Egg, time: number): void {
    const excitement = this.still ? 0 : egg.hatchIn < 3 ? (3 - egg.hatchIn) / 3 : 0.05;
    this.shell.rotation.z = Math.sin(time * 14) * 0.25 * excitement;
    this.root.position = toWorld(egg.pos);
  }

  dispose(): void {
    this.root.dispose();
  }
}

export class AnimalView {
  readonly root: TransformNode;
  private readonly body: TransformNode;
  private readonly tints: Tint[] = [];
  private readonly mouths: Mesh[] = [];
  private readonly wiggle: { node: TransformNode; axis: 'x' | 'y' | 'z'; speed: number; amount: number; phase: number }[] = [];
  private readonly brows: TransformNode | null = null;
  private readonly tear: Mesh;
  private heading = 0;
  private fading = false;
  private age = 0;
  private last = { x: 0, z: 0 };
  private temper: Animal['temper'];
  private readonly still = stillness();

  constructor(
    private readonly kit: Kit,
    animal: Animal,
  ) {
    const scene = kit.scene;
    this.root = new TransformNode(`animal-${animal.id}`, scene);
    this.body = new TransformNode('body', scene);
    this.body.parent = this.root;
    this.temper = animal.temper;
    if (animal.species === 'fish') this.buildFish(animal.id);
    else if (animal.species === 'turtle') this.buildTurtle(animal.id);
    else this.brows = this.buildCrab(animal);
    this.tear = kit.sphere('tear', this.body, [0.14, 0.2, 0.14], [0.35, 0.1, -0.45], kit.mat('tear', COLORS.turtleStripe, 0.6));
    this.tear.setEnabled(false);
    this.root.position = toWorld(animal.pos);
    this.last = { x: animal.pos.x, z: animal.pos.z };
    this.root.scaling.setAll(0.3);
  }

  private tint(name: string, color: Color3): StandardMaterial {
    const material = new StandardMaterial(name, this.kit.scene);
    material.diffuseColor = color.clone();
    material.specularColor = new Color3(0.2, 0.2, 0.2);
    material.emissiveColor = color.scale(0.2);
    this.tints.push({ material, base: color });
    return material;
  }

  /** Rosy cheeks on both sides, for extra cuteness. */
  private cheeks(parent: TransformNode, at: [number, number, number], size: number, spread: number): void {
    const blush = this.kit.mat('cheek', Color3.FromHexString('#ff8fb1'), 0.5);
    for (const side of [-1, 1]) this.kit.stamp('cheek', parent, [size, size * 0.6, size * 0.3], [at[0], at[1], at[2] + side * spread], blush);
  }

  private buildFish(id: number): void {
    const kit = this.kit;
    const skin = this.tint(`fish-${id}`, COLORS.fish);
    const spot = this.tint(`fish-spot-${id}`, COLORS.fishSpot);
    kit.sphere('body', this.body, [1.6, 1.05, 0.7], [0, 0, 0], skin);
    for (const side of [-1, 1]) kit.sphere('spot', this.body, [0.42, 0.42, 0.1], [-0.15, 0.08, side * 0.31], spot);
    const tail = new TransformNode('tail', kit.scene);
    tail.parent = this.body;
    tail.position.x = -0.7;
    const fin = kit.cylinder('fin', tail, 0.08, 1.0, [-0.3, 0, 0], skin, 3);
    fin.rotation.x = Math.PI / 2;
    fin.rotation.y = Math.PI;
    kit.sphere('top-fin', this.body, [0.6, 0.35, 0.08], [-0.1, 0.5, 0], spot);
    this.wiggle.push({ node: tail, axis: 'y', speed: 8, amount: 0.5, phase: id });
    kit.eyes(this.body, [0.42, 0.16, 0], 0.3, 0.26);
    this.cheeks(this.body, [0.42, -0.1, 0], 0.18, 0.3);
    for (const side of [-1, 1]) {
      const mouth = kit.mouth(this.body, [0.62, -0.18, side * 0.26], 0.22);
      mouth.rotation.y = Math.PI / 2;
      this.mouths.push(mouth);
    }
  }

  private buildTurtle(id: number): void {
    const kit = this.kit;
    const skin = this.tint(`turtle-${id}`, COLORS.turtleSkin);
    const shell = kit.painted('turtle-shell', 128, (ctx, size) => {
      ctx.fillStyle = '#3fa34d';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#8fd8ff';
      for (let i = 0; i < 10; i++) ctx.fillRect((i / 10) * size, 0, size / 28, size);
      ctx.fillStyle = '#2f7f3a';
      ctx.fillRect(0, size * 0.48, size, size * 0.05);
    });
    kit.sphere('shell', this.body, [1.8, 1.0, 1.4], [0, 0.15, 0], shell);
    kit.sphere('belly', this.body, [1.7, 0.4, 1.3], [0, -0.12, 0], skin);
    const head = new TransformNode('head', kit.scene);
    head.parent = this.body;
    head.position.set(1.05, 0.12, 0);
    kit.sphere('head', head, [0.7, 0.62, 0.62], [0, 0, 0], skin);
    kit.eyes(head, [0.18, 0.12, 0], 0.26, 0.24);
    this.cheeks(head, [0.12, -0.1, 0], 0.16, 0.28);
    for (const side of [-1, 1]) {
      const mouth = kit.mouth(head, [0.2, -0.12, side * 0.25], 0.2);
      mouth.rotation.y = Math.PI / 2;
      this.mouths.push(mouth);
    }
    this.wiggle.push({ node: head, axis: 'z', speed: 1.5, amount: 0.12, phase: id });
    for (const [x, z, phase] of [
      [0.5, 0.7, 0],
      [0.5, -0.7, Math.PI],
      [-0.55, 0.65, Math.PI],
      [-0.55, -0.65, 0],
    ] as const) {
      const flipper = new TransformNode('flipper', kit.scene);
      flipper.parent = this.body;
      flipper.position.set(x, -0.1, z);
      kit.sphere('flipper', flipper, [0.7, 0.14, 0.4], [0, 0, Math.sign(z) * 0.1], skin);
      this.wiggle.push({ node: flipper, axis: 'x', speed: 3, amount: 0.45, phase });
    }
  }

  /** Crabs face the viewer and walk sideways, like real crabs. Returns the eyebrows thieves wear. */
  private buildCrab(animal: Animal): TransformNode {
    const kit = this.kit;
    const shell = this.tint(`crab-${animal.id}`, animal.temper === 'thief' ? COLORS.crabThief : COLORS.crabNice);
    kit.sphere('body', this.body, [1.0, 0.62, 1.4], [0, 0.1, 0], shell);
    for (const side of [-1, 1]) {
      kit.cylinder('stalk', this.body, 0.45, 0.1, [0.2, 0.5, side * 0.22], shell);
      const arm = new TransformNode('arm', kit.scene);
      arm.parent = this.body;
      arm.position.set(0.35, 0.05, side * 0.75);
      kit.sphere('claw', arm, [0.5, 0.42, 0.34], [0.25, 0.1, side * 0.15], shell);
      kit.sphere('pincer', arm, [0.3, 0.14, 0.2], [0.45, 0.28, side * 0.15], shell);
      this.wiggle.push({ node: arm, axis: 'z', speed: 4, amount: 0.3, phase: side });
      for (let i = 0; i < 3; i++) {
        const leg = kit.cylinder('leg', this.body, 0.6, 0.09, [-0.15 - i * 0.18, -0.15, side * 0.62], shell, 6);
        leg.rotation.x = side * 0.9;
        this.wiggle.push({ node: leg, axis: 'z', speed: 10, amount: 0.35, phase: i + side });
      }
    }
    kit.eyes(this.body, [0.25, 0.8, 0], 0.26, 0.22);
    this.cheeks(this.body, [0.45, 0.2, 0], 0.18, 0.3);
    const mouth = kit.mouth(this.body, [0.52, 0.08, 0], 0.3);
    this.mouths.push(mouth);
    // Thieves get cheeky slanted eyebrows, so children can tell them apart at a glance.
    const brows = new TransformNode('brows', kit.scene);
    brows.parent = this.body;
    for (const side of [-1, 1]) {
      const brow = kit.box('brow', brows, [0.06, 0.07, 0.3], [0.32, 1.02, side * 0.22], kit.mat('brow', COLORS.black, 0));
      brow.rotation.x = side * 0.5;
    }
    brows.setEnabled(animal.temper === 'thief');
    this.root.rotation.y = Math.PI / 2;
    return brows;
  }

  update(animal: Animal, dt: number, time: number): void {
    this.age += dt;
    const grow = Math.min(1, 0.3 + (0.7 * this.age) / GROW_SECONDS);
    this.root.scaling.setAll(grow);
    this.root.position = toWorld(animal.pos);

    const dx = animal.pos.x - this.last.x;
    const dz = animal.pos.z - this.last.z;
    this.last = { x: animal.pos.x, z: animal.pos.z };
    const moving = Math.hypot(dx, dz) > 1e-4;
    if (animal.species !== 'crab' && moving) {
      const want = Math.atan2(-dz, dx);
      let diff = want - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 5);
      this.root.rotation.y = this.heading;
    }

    const alive = animal.deadFor === null;
    const speed = animal.mood === 'happy' ? 1 : 0.4;
    const lively = alive && !this.still;
    for (const w of this.wiggle)
      w.node.rotation[w.axis] = lively && (moving || animal.species !== 'crab') ? Math.sin(time * w.speed * speed + w.phase) * w.amount : 0;
    this.body.position.y = lively && animal.species !== 'crab' ? Math.sin(time * 2 + animal.id) * 0.08 : 0;

    if (animal.species === 'crab' && animal.temper !== this.temper) {
      this.temper = animal.temper;
      // A crab has one paint only.
      for (const tint of this.tints) tint.base = animal.temper === 'thief' ? COLORS.crabThief : COLORS.crabNice;
      this.brows?.setEnabled(animal.temper === 'thief');
    }

    const grey = alive ? (animal.mood === 'happy' ? 0 : animal.mood === 'sad' ? 0.35 : 0.6) : 1;
    for (const tint of this.tints) {
      const color = Color3.Lerp(tint.base, COLORS.grey, grey);
      tint.material.diffuseColor = color;
      tint.material.emissiveColor = color.scale(0.2);
    }
    for (const mouth of this.mouths) mouth.scaling.y = animal.mood === 'happy' && alive ? 1 : -1;

    this.tear.setEnabled(alive && animal.mood === 'verySad');
    this.tear.position.y = 0.1 - ((time * 0.8) % 1) * 0.6;

    if (animal.deadFor !== null) {
      if (!this.fading) this.kit.separate(this.root);
      this.fading = true;
      const fade = 1 - animal.deadFor / FADE_SECONDS;
      for (const mesh of this.root.getChildMeshes()) mesh.visibility = Math.max(0, fade);
    }
  }

  dispose(): void {
    for (const tint of this.tints) tint.material.dispose();
    this.root.dispose();
  }
}
