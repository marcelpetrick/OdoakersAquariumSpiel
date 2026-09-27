// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, type Page } from '@playwright/test';
import type { GameState } from '../src/core/state';

/**
 * Headless Chrome renders with SwiftShader at a few frames per second, so the tests drive time
 * through the `window.__aquarium` hook instead of waiting for it.
 */
export async function open(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await page.waitForFunction(() => window.__aquarium !== undefined);
}

export function state(page: Page): Promise<GameState> {
  return page.evaluate(() => window.__aquarium!.state());
}

export async function advance(page: Page, seconds: number): Promise<void> {
  await page.evaluate((s) => {
    window.__aquarium!.advance(s);
  }, seconds);
}

/**
 * Advance in one-second steps until `check` holds, so animals really swim instead of teleporting.
 * `each` runs before every step, e.g. to keep feeding.
 */
export async function advanceUntil(page: Page, check: (s: GameState) => boolean, limit = 120, each?: () => Promise<void>): Promise<GameState> {
  for (let t = 0; t < limit; t += 1) {
    if (each) await each();
    await advance(page, 1);
    const current = await state(page);
    if (check(current)) return current;
  }
  throw new Error('condition not reached');
}

export async function hatchAll(page: Page): Promise<GameState> {
  return advanceUntil(page, (s) => s.eggs.length === 0 && s.animals.length === 3, 20);
}

export async function expectHint(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.locator('.hints .hint').filter({ hasText: text }).first()).toBeVisible();
}
