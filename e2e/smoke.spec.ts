// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, test } from '@playwright/test';

test('the page loads with the game title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Odoakers Aquarium');
});
