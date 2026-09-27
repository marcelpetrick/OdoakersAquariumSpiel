// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { GAME_TITLE } from '../src/core/config';

describe('config', () => {
  it('names the game', () => {
    expect(GAME_TITLE).toBe('Odoakers Aquarium');
  });
});
