// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Vec3 } from './state';

export function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Move `pos` towards `target` by at most `step`; returns true once it has arrived. */
export function moveTowards(pos: Vec3, target: Vec3, step: number): boolean {
  const d = distance(pos, target);
  if (d <= step) {
    pos.x = target.x;
    pos.y = target.y;
    pos.z = target.z;
    return true;
  }
  const k = step / d;
  pos.x += (target.x - pos.x) * k;
  pos.y += (target.y - pos.y) * k;
  pos.z += (target.z - pos.z) * k;
  return false;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
