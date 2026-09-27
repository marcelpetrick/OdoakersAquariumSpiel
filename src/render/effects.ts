// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { COLORS, type Kit, stillness } from './kit';

const LIFETIME = 1.2;

interface Spark {
  mesh: Mesh;
  velocity: Vector3;
  age: number;
}

/** A golden sparkle burst, e.g. when an egg hatches. */
export class Sparkles {
  private readonly root: TransformNode;
  private sparks: Spark[] = [];

  constructor(private readonly kit: Kit) {
    this.root = new TransformNode('sparkles', kit.scene);
  }

  /** No burst for devices that asked for less motion. */
  burst(at: Vector3, count = 14): void {
    if (stillness()) return;
    const material = this.kit.mat('sparkle', COLORS.gold, 1);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const mesh = this.kit.sphere('spark', this.root, [0.18, 0.18, 0.18], [at.x, at.y, at.z], material);
      const up = 1.5 + (i % 3) * 0.6;
      this.sparks.push({ mesh, velocity: new Vector3(Math.cos(angle) * 2.2, up, Math.sin(angle) * 1.2), age: 0 });
    }
  }

  update(dt: number): void {
    this.sparks = this.sparks.filter((spark) => {
      spark.age += dt;
      if (spark.age >= LIFETIME) {
        spark.mesh.dispose();
        return false;
      }
      spark.velocity.y -= dt * 1.5;
      spark.mesh.position.addInPlace(spark.velocity.scale(dt));
      spark.mesh.visibility = 1 - spark.age / LIFETIME;
      spark.mesh.scaling.setAll(1 + spark.age);
      return true;
    });
  }
}
