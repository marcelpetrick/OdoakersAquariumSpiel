// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, test } from '@playwright/test';
import { open, state } from './support';

test('runs without browser storage, including save and new game', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: () => {
        throw new DOMException('Storage blocked', 'SecurityError');
      },
    });
  });
  await open(page);
  expect((await state(page)).eggs).toHaveLength(3);
  await page.evaluate(() => {
    window.__aquarium!.save();
  });
  await page.click('[data-cmd="menu"]');
  await page.click('[data-action="new-game"]');
  await page.click('[data-action="confirm-new"]');
  expect((await state(page)).eggs).toHaveLength(3);
  await expect(page.locator('#stage')).toBeVisible();
});

test('a slow visible frame advances game time by its elapsed duration', async ({ page }) => {
  await open(page, '/', { clock: 'running' });
  const elapsed = await page.evaluate(async () => {
    const before = window.__aquarium!.state().time;
    const realNow = performance.now.bind(performance);
    Object.defineProperty(performance, 'now', { configurable: true, value: () => realNow() + 2000 });
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => {
          resolve();
        }),
      );
      return window.__aquarium!.state().time - before;
    } finally {
      Reflect.deleteProperty(performance, 'now');
    }
  });
  expect(elapsed).toBeGreaterThan(1.5);
});
