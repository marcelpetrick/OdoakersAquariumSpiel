// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { pick, random, range } from '../src/core/rng';

describe('rng', () => {
  it('is deterministic for a seed and stays in [0, 1)', () => {
    const a = { seed: 42 };
    const b = { seed: 42 };
    const values = Array.from({ length: 100 }, () => random(a));
    expect(values).toEqual(Array.from({ length: 100 }, () => random(b)));
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('draws ranges and picks from lists', () => {
    const h = { seed: 7 };
    for (let i = 0; i < 50; i++) {
      const v = range(h, 2, 5);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThan(5);
      expect(['a', 'b']).toContain(pick(h, ['a', 'b']));
    }
  });

  it('refuses to pick from an empty list', () => {
    expect(() => pick({ seed: 1 }, [])).toThrow('non-empty');
  });
});
