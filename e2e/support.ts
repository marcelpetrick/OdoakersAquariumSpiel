// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, type Page } from '@playwright/test';
import type { GameState } from '../src/core/state';

declare global {
  interface Window {
    /** The browser's own frame functions, see holdClock. */
    __frames?: Pick<Window, 'cancelAnimationFrame' | 'requestAnimationFrame'>;
  }
}

/**
 * Headless Chrome renders with SwiftShader at a few frames per second, so the tests drive time
 * through the `window.__aquarium` hook instead of waiting for it.
 *
 * The page's clock stands still: no egg hatches, no hint fades and no "tap again" runs out between
 * two steps of a test, however slow the machine is. Frames are still drawn all the time. A test
 * about time itself lets it pass with `pass`, or opens the game with a running clock.
 */
export async function open(page: Page, path = '/', { clock = 'held' }: { clock?: 'held' | 'running' } = {}): Promise<void> {
  if (clock === 'held') await holdClock(page);
  await page.goto(path);
  await page.waitForFunction(() => window.__aquarium !== undefined);
}

async function holdClock(page: Page): Promise<void> {
  const context = page.context();
  // Playwright's clock also stops requestAnimationFrame. The game has to go on drawing, so the
  // browser's own functions are put back; these scripts run in this order on every page load.
  await context.addInitScript(() => {
    window.__frames = { requestAnimationFrame: requestAnimationFrame.bind(window), cancelAnimationFrame: cancelAnimationFrame.bind(window) };
  });
  // The clock can only be stopped ahead of the time it shows: an hour, so that no machine is too slow.
  await page.clock.install({ time: '2026-01-01T11:00:00Z' });
  await page.clock.pauseAt('2026-01-01T12:00:00Z');
  await context.addInitScript(() => {
    Object.assign(window, window.__frames);
  });
}

/** Let `seconds` pass on the held clock at once, as after a very long frame. */
export async function pass(page: Page, seconds: number): Promise<void> {
  await page.clock.fastForward(seconds * 1000);
}

/** Wait until the game has drawn what just happened, however long one frame takes. */
export async function drawn(page: Page): Promise<void> {
  // The game asked for its next frame before this does, so it is served first.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      }),
  );
}

export function state(page: Page): Promise<GameState> {
  return page.evaluate(() => window.__aquarium!.state());
}

async function step(page: Page, seconds: number): Promise<void> {
  await page.evaluate((s) => {
    window.__aquarium!.advance(s);
  }, seconds);
}

/** Advance the game and wait until the result is on screen. */
export async function advance(page: Page, seconds: number): Promise<void> {
  await step(page, seconds);
  await drawn(page);
}

/**
 * Advance in one-second steps until `check` holds, so animals really swim instead of teleporting,
 * then wait until the result is on screen.
 * `each` runs before every step, e.g. to keep feeding.
 */
export async function advanceUntil(page: Page, check: (s: GameState) => boolean, limit = 120, each?: () => Promise<void>): Promise<GameState> {
  for (let t = 0; t < limit; t += 1) {
    if (each) await each();
    await step(page, 1);
    const current = await state(page);
    if (check(current)) {
      await drawn(page);
      return current;
    }
  }
  throw new Error('condition not reached');
}

export async function hatchAll(page: Page): Promise<GameState> {
  return advanceUntil(page, (s) => s.eggs.length === 0 && s.animals.length === 3, 20);
}

export async function expectHint(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.locator('.hints .hint').filter({ hasText: text }).first()).toBeVisible();
}
