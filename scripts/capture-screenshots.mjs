// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Take the README screenshots from a running build of the game.
 *
 *   npm run build && npm run preview &          # or: docker run -p 4173:8080 …
 *   node scripts/capture-screenshots.mjs [base-url]   (default http://localhost:4173)
 *
 * Writes docs/screenshots/aquarium.png (desktop, animals eating), shop.png (the shop), sell.png
 * (selling animals) and phone.png (a phone held upright). Drives the game through the `window.__aquarium` test hook,
 * so the pictures are real renders of real game states. Needs Google Chrome (Playwright channel).
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const out = 'docs/screenshots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function openGame(viewport, options = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, ...options });
  const page = await context.newPage();
  await page.goto(base);
  await page.waitForFunction(() => window.__aquarium !== undefined);
  // Hatch the eggs, decorate with the starting coins and put some food in.
  await page.evaluate(() => {
    const hook = window.__aquarium;
    hook.advance(8);
    hook.buy('plant');
    hook.buy('rock');
    hook.advance(6);
  });
  return { context, page };
}

/** Let a few real frames render so animations and fades settle before the picture. */
async function settle(page, ms = 2500) {
  await page.waitForTimeout(ms);
}

{
  const { context, page } = await openGame({ width: 1280, height: 720 });
  await page.evaluate(() => {
    window.__aquarium.command('treat');
    window.__aquarium.advance(3.2);
    window.__aquarium.command('feed');
    window.__aquarium.advance(4);
  });
  await settle(page);
  await page.screenshot({ path: `${out}/aquarium.png` });
  await page.click('[data-cmd="shop"]');
  await settle(page, 800);
  await page.screenshot({ path: `${out}/shop.png` });
  await page.click('[data-tab="sell"]');
  await settle(page, 800);
  await page.screenshot({ path: `${out}/sell.png` });
  await context.close();
}

{
  const { context, page } = await openGame({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await page.evaluate(() => {
    window.__aquarium.command('feed');
    window.__aquarium.advance(3);
  });
  await settle(page);
  await page.screenshot({ path: `${out}/phone.png` });
  await context.close();
}

await browser.close();
console.log(`screenshots written to ${out}/`);
