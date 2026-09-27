// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Take the README screenshots from a running build of the game.
 *
 *   npm run build && npm run preview &          # or: docker run -p 4187:8080 …
 *   node scripts/capture-screenshots.mjs [base-url]   (default http://localhost:4187)
 *
 * Writes docs/screenshots/aquarium.png (desktop, decorated tank, animals eating), shark.png (a
 * shark on the hunt), tanks.png (a second aquarium next to the first), shop.png (the shop),
 * sell.png (selling animals) and phone.png (a phone held upright). Drives the game through the
 * `window.__aquarium` test hook, so the pictures are real renders of real game states. Needs Google
 * Chrome (Playwright channel).
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4187';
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

/**
 * Play for a while with good care, so there are coins to spend and the animals stay happy: feed
 * every minute, clean or change the water, and poison any shark with blue food before it bites.
 */
async function play(page, rounds) {
  for (let i = 0; i < rounds; i++) {
    await page.evaluate((round) => {
      const hook = window.__aquarium;
      const tanks = hook.state().tanks.length;
      for (let step = 0; step < 3; step++) {
        // A shark gets blue food well before it may bite, in whichever aquarium it is.
        for (let tank = 0; tank < tanks; tank++) {
          const sharks = hook.state().tanks[tank].sharks;
          if (sharks.some((shark) => shark.poisoned === null) && hook.state().stock.blue === 0) hook.buy('blue');
        }
        if (hook.state().sharks.some((shark) => shark.poisoned === null)) hook.command('blue');
        for (const shark of hook.state().sharks) if (shark.poisoned !== null && shark.poisoned > 8) hook.sell(shark.id);
        if (hook.state().stock.pellet < 3) hook.buy('pellet');
        hook.command('feed');
        if (step === 0) hook.command(round % 2 ? 'clean' : 'water');
        hook.advance(20);
      }
      // Keep one animal of each kind and sell the young ones: fewer mouths, more coins.
      const kept = new Set();
      for (const animal of hook.state().animals) {
        if (animal.wild) continue;
        if (kept.has(animal.species)) hook.sell(animal.id);
        else kept.add(animal.species);
      }
    }, i);
  }
}

/** Let a few real frames render so animations and fades settle before the picture. */
async function settle(page, ms = 2500) {
  await page.waitForTimeout(ms);
}

{
  const { context, page } = await openGame({ width: 1280, height: 720 });
  await play(page, 16);
  await page.evaluate(() => {
    const hook = window.__aquarium;
    for (const item of ['castle', 'shell', 'chest', 'plant']) hook.buy(item);
    hook.command('clean');
    hook.command('water');
    hook.advance(12);
    hook.command('treat');
    hook.advance(3.2);
    hook.command('feed');
    hook.advance(4);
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
  const { context, page } = await openGame({ width: 1280, height: 720 });
  await play(page, 5);
  // Wait for the first shark and let it swim into the middle.
  await page.evaluate(() => {
    const hook = window.__aquarium;
    for (let t = 0; t < 120 && hook.state().sharks.length === 0; t++) hook.advance(1);
    hook.advance(6);
  });
  await settle(page);
  await page.screenshot({ path: `${out}/shark.png` });
  await context.close();
}

{
  const { context, page } = await openGame({ width: 1280, height: 720 });
  await play(page, 20);
  await page.evaluate(() => {
    const hook = window.__aquarium;
    hook.buy('castle');
    hook.buy('tank');
    hook.advance(10);
    for (let i = 0; i < 5; i++) hook.command('zoomOut');
  });
  await settle(page, 3500);
  await page.screenshot({ path: `${out}/tanks.png` });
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
