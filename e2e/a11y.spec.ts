// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { hatchAll, open } from './support';

/**
 * Accessibility with axe-core, which runs inside the page and needs no network. Serious and
 * critical violations fail; the 3D canvas itself is outside what axe can judge.
 */
async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)).toEqual([]);
}

/** axe waits with the page's timers, so the clock has to run; nothing here depends on the game's time. */
const openRunning = (page: Page) => open(page, '/', { clock: 'running' });

test.describe('accessibility @a11y', () => {
  test('the main screen', async ({ page }) => {
    await openRunning(page);
    await hatchAll(page);
    await expectAccessible(page);
  });

  test('the shop, buying and selling', async ({ page }) => {
    await openRunning(page);
    await hatchAll(page);
    await page.click('[data-cmd="shop"]');
    await expect(page.locator('dialog.shop')).toBeVisible();
    await expectAccessible(page);
    await page.click('[data-tab="sell"]');
    await expect(page.locator('.sell-item').first()).toBeVisible();
    await expectAccessible(page);
  });

  test('the menu', async ({ page }) => {
    await openRunning(page);
    await page.click('[data-cmd="menu"]');
    await expect(page.locator('dialog.menu')).toBeVisible();
    await expectAccessible(page);
  });
});
