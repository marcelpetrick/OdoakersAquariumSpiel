// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, test } from '@playwright/test';
import { advance, advanceUntil, expectHint, hatchAll, open, state } from './support';

test.describe('start', () => {
  test('shows the aquarium with three eggs that hatch into crab, fish and turtle @smoke', async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle('Odoakers Aquarium');
    await expect(page.locator('#stage')).toBeVisible();
    const start = await state(page);
    expect(start.eggs.map((e) => e.species)).toEqual(['crab', 'fish', 'turtle']);
    await expect.poll(() => page.evaluate(() => window.__aquarium!.counts().eggs)).toBe(3);
    const hatched = await hatchAll(page);
    expect(hatched.animals.map((a) => a.species).sort()).toEqual(['crab', 'fish', 'turtle']);
    await expectHint(page, 'Eine Schildkröte ist geschlüpft!');
    await expect.poll(() => page.evaluate(() => window.__aquarium!.counts().animals)).toBe(3);
  });

  test('every action has a big button with a picture and a word', async ({ page }) => {
    await open(page);
    for (const [cmd, label, key] of [
      ['feed', 'Füttern', 'F'],
      ['treat', 'Leckerli', 'L'],
      ['red', 'Rotes Futter', 'R'],
      ['blue', 'Haifutter', 'H'],
      ['clean', 'Putzen', 'P'],
      ['water', 'Wasser', 'W'],
      ['shop', 'Laden', 'E'],
    ] as const) {
      const button = page.locator(`.actions [data-cmd="${cmd}"]`);
      await expect(button).toBeVisible();
      await expect(button).toContainText(label);
      // The hotkey is printed on the button (F-18).
      await expect(button.locator('kbd')).toHaveText(key);
      const box = await button.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(64);
    }
  });
});

test.describe('caring', () => {
  test('feeding: the boy walks to the tank, the animals eat and pay coins @smoke', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    const before = await state(page);
    await page.click('[data-cmd="feed"]');
    await advance(page, 0.2);
    expect((await state(page)).boy.carry).toBe('food');
    const fed = await advanceUntil(page, (s) => s.coins > before.coins, 40);
    expect(fed.stock.pellet).toBe(before.stock.pellet - 1);
    // The real frame loop keeps running, so more pellets may be eaten meanwhile: at least this many.
    await expect.poll(async () => Number(await page.locator('[data-testid="coins"]').textContent())).toBeGreaterThanOrEqual(fed.coins);
    await expect(page.locator('[data-stock="pellet"]')).toHaveText(String(fed.stock.pellet));
  });

  test('treats are long sticks that pay more', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    const gain = async (cmd: 'feed' | 'treat', kind: 'pellet' | 'treat') => {
      const before = (await state(page)).coins;
      await page.click(`[data-cmd="${cmd}"]`);
      await advanceUntil(page, (s) => s.food.some((f) => f.kind === kind), 10);
      const after = await advanceUntil(page, (s) => !s.food.some((f) => f.kind === kind), 40);
      return after.coins - before;
    };
    const pellets = await gain('feed', 'pellet');
    const treat = await gain('treat', 'treat');
    // One treat stick pays more than a whole portion of four pellets.
    expect(treat).toBeGreaterThan(pellets);
  });

  test('cleaning scrubs glass and sand, fresh water clears the water', async ({ page }) => {
    await open(page);
    await advance(page, 200);
    const dirty = await state(page);
    expect(dirty.care.glass).toBeGreaterThan(0.9);
    await expect(page.locator('[data-warning="warn.dirty"]')).toBeVisible();
    await page.click('[data-cmd="clean"]');
    await advanceUntil(page, (s) => s.care.glass < 0.05, 20);
    await expectHint(page, 'Blitzblank!');
    await page.click('[data-cmd="water"]');
    await advance(page, 0.5);
    expect((await state(page)).boy.carry).toBe('bucket');
    await advanceUntil(page, (s) => s.care.water < 0.05, 30);
    await expectHint(page, 'Frisches Wasser!');
  });

  test('thief crabs sneak in and steal; red food chases them away', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advanceUntil(page, (s) => s.animals.some((a) => a.wild), 130);
    await expectHint(page, /frecher Krebs/);
    // Food that sinks to the sand ends up in the thief's claws.
    await advanceUntil(
      page,
      (s) => s.animals.some((a) => a.wild && a.eaten > 0),
      120,
      async () => {
        await page.evaluate(() => {
          window.__aquarium!.command('feed');
        });
      },
    );
    await page.click('[data-cmd="red"]');
    const after = await advanceUntil(page, (s) => !s.animals.some((a) => a.wild), 40);
    expect(after.stock.red).toBe(0);
    await expectHint(page, 'Die frechen Krebse laufen weg!');
  });

  test('without food the game points at the shop', async ({ page }) => {
    await open(page);
    await advanceUntil(
      page,
      (s) => s.stock.pellet === 0,
      120,
      async () => {
        await page.evaluate(() => {
          window.__aquarium!.command('feed');
        });
      },
    );
    await page.click('[data-cmd="feed"]');
    await expectHint(page, 'Kein Futter mehr – ab in den Laden!');
    await expect(page.locator('[data-cmd="shop"]')).toHaveClass(/nudge/);
    await expect(page.locator('[data-stock="pellet"]')).toHaveText('0');
    await expect(page.locator('[data-stock="pellet"]')).toHaveClass(/empty/);
  });

  test('much food brings a new egg', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    let laid = false;
    for (let round = 0; round < 12 && !laid; round++) {
      await page.evaluate(() => {
        window.__aquarium!.command('treat');
        window.__aquarium!.command('feed');
      });
      await advance(page, 25);
      await page.evaluate(() => {
        window.__aquarium!.buy('treat');
      });
      await advance(page, 5);
      laid = (await page.evaluate(() => window.__aquarium!.hints())).includes('Juhu, ein neues Ei!');
    }
    expect(laid).toBe(true);
  });
});

test.describe('shop', () => {
  test('buys food, eggs and decorations; refuses what the coins do not cover @smoke', async ({ page }) => {
    await open(page);
    await page.click('[data-cmd="shop"]');
    const shop = page.locator('dialog.shop');
    await expect(shop).toBeVisible();
    await expect(shop.locator('[data-item="castle"]')).toBeDisabled();
    await shop.locator('[data-item="plant"]').click();
    await expect(page.locator('[data-testid="shop-coins"]')).toHaveText('10');
    await shop.locator('[data-item="pellet"]').click();
    const s = await state(page);
    expect(s.decor.map((d) => d.kind)).toEqual(['plant']);
    expect(s.stock.pellet).toBe(15);
    await expect(shop.locator('[data-item="fishEgg"]')).toBeDisabled();
    await shop.locator('.close').click();
    await expect(shop).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.__aquarium!.counts().decor)).toBe(1);
    await advance(page, 0.5);
    expect((await state(page)).boy.carry).toBe('bag');
  });

  test('decorations have no limit: more than ten stay in the tank and after a reload', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    // Pocket money pays for fifteen plants.
    await advance(page, 1400);
    const bought = await page.evaluate(() => Array.from({ length: 15 }, () => window.__aquarium!.buy('plant')));
    expect(bought.every(Boolean)).toBe(true);
    await expect.poll(async () => (await page.evaluate(() => window.__aquarium!.counts())).decor).toBe(15);
    await page.evaluate(() => {
      window.__aquarium!.save();
    });
    await page.reload();
    await page.waitForFunction(() => window.__aquarium !== undefined);
    expect((await state(page)).decor).toHaveLength(15);
  });

  test('eggs bought in the shop hatch in the tank', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await page.evaluate(() => {
      // Earn enough for an egg the quick way.
      const hook = window.__aquarium!;
      for (let i = 0; i < 3; i++) hook.command('treat');
    });
    await advance(page, 40);
    const rich = await state(page);
    expect(rich.coins).toBeGreaterThanOrEqual(25);
    await page.click('[data-cmd="shop"]');
    await page.locator('dialog.shop [data-item="turtleEgg"]').click();
    await page.keyboard.press('Escape');
    expect((await state(page)).eggs.map((e) => e.species)).toEqual(['turtle']);
    await advance(page, 21);
    expect((await state(page)).animals.filter((a) => a.species === 'turtle' && !a.wild)).toHaveLength(2);
  });
});

test.describe('sharks', () => {
  test('a shark comes, blue food makes it swell, shrink and float belly up, and it sells for 30 @smoke', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advance(page, 285);
    await advanceUntil(page, (s) => s.sharks.length === 1, 30);
    await expectHint(page, 'Ein Hai! Er will die Fische fressen. Schnell blaues Haifutter im Laden kaufen!');
    await expect(page.locator('[data-warning="warn.shark"]')).toBeVisible();
    expect((await page.evaluate(() => window.__aquarium!.counts())).sharks).toBe(1);

    await page.click('[data-cmd="shop"]');
    await page.click('[data-item="blue"]');
    await page.click('dialog.shop .close');
    await expect(page.locator('[data-stock="blue"]')).toHaveText('1');
    await expect(page.locator('[data-cmd="blue"] kbd')).toHaveText('H');
    await page.locator('#stage').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('h');
    const poisoned = await advanceUntil(page, (s) => s.sharks[0]?.poisoned != null, 30);
    expect(poisoned.animals.filter((a) => a.species === 'fish')).toHaveLength(1);
    await advanceUntil(page, (s) => (s.sharks[0]?.poisoned ?? 0) >= 7, 15);
    await expectHint(page, 'Der Hai schwimmt mit dem Bauch nach oben. Verkauf ihn im Laden!');
    await expect(page.locator('[data-warning="warn.shark"]')).toBeHidden();

    await page.click('[data-cmd="shop"]');
    await page.click('[data-tab="sell"]');
    const card = page.locator('.sell-item[data-species="shark"]');
    await expect(card.locator('.name')).toHaveText('Hai');
    await expect(card.locator('.price')).toHaveText('🪙 30');
    const coins = (await state(page)).coins;
    await card.click();
    await card.click();
    await expect(card).toHaveCount(0);
    const after = await state(page);
    expect(after.sharks).toEqual([]);
    expect(after.coins).toBeGreaterThanOrEqual(coins + 30);
  });

  test('left alone, the shark eats the fish but not the turtle or the crab, then swims away', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advance(page, 285);
    await advanceUntil(page, (s) => s.sharks.length === 1, 30);
    const eaten = await advanceUntil(page, (s) => !s.animals.some((a) => a.species === 'fish'), 90);
    expect(
      eaten.animals
        .filter((a) => !a.wild)
        .map((a) => a.species)
        .sort(),
    ).toEqual(['crab', 'turtle']);
    await expectHint(page, 'Oh nein! Der Hai hat einen Fisch gefressen.');
    await advanceUntil(page, (s) => s.sharks.length === 0, 30);
    await expectHint(page, 'Der Hai ist weggeschwommen.');
  });
});

test.describe('aquariums', () => {
  test('a new game has one aquarium only; a further one must be bought and costs 150 coins', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    expect((await state(page)).tanks).toHaveLength(1);
    await expect.poll(async () => (await page.evaluate(() => window.__aquarium!.counts())).tanks).toBe(1);
    expect(await page.evaluate(() => window.__aquarium!.counts().windows)).toBe(1);
    expect(await page.evaluate(() => window.__aquarium!.counts().sunnyWindows)).toBe(1);
    await expect(page.locator('.tank-nav')).toBeHidden();
    await page.click('[data-cmd="shop"]');
    await expect(page.locator('[data-item="tank"]')).toBeDisabled();
    await page.click('dialog.shop .close');
    expect(await page.evaluate(() => window.__aquarium!.buy('tank'))).toBe(false);
    await expectHint(page, 'Dafür reichen die Münzen noch nicht.');
    await advance(page, 60);
    expect((await state(page)).tanks).toHaveLength(1);
    expect((await page.evaluate(() => window.__aquarium!.counts())).tanks).toBe(1);
  });

  test('"New game" after buying aquariums leaves exactly one in the room', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advance(page, 1400);
    expect(await page.evaluate(() => window.__aquarium!.buy('tank'))).toBe(true);
    await expect.poll(async () => (await page.evaluate(() => window.__aquarium!.counts())).tanks).toBe(2);
    await page.click('[data-cmd="menu"]');
    await page.click('[data-action="new-game"]');
    await page.click('[data-action="confirm-new"]');
    const fresh = await state(page);
    expect(fresh.tanks).toHaveLength(1);
    expect(fresh.active).toBe(0);
    await expect.poll(async () => (await page.evaluate(() => window.__aquarium!.counts())).tanks).toBe(1);
    expect(await page.evaluate(() => window.__aquarium!.counts().sunnyWindows)).toBe(1);
    await expect(page.locator('.tank-nav')).toBeHidden();
  });

  test('a further aquarium from the shop stands next to the first, starts afresh and is saved @smoke', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await expect(page.locator('.tank-nav')).toBeHidden();
    // Pocket money pays for the aquarium.
    await advance(page, 1400);
    await page.click('[data-cmd="shop"]');
    const offer = page.locator('[data-item="tank"]');
    await expect(offer.locator('.price')).toHaveText('🪙 150');
    await offer.click();
    await expect(offer.locator('.price')).toHaveText('🪙 300');
    await page.click('dialog.shop .close');
    await expectHint(page, 'Ein neues Aquarium! Hier fängst du neu an.');
    const s = await state(page);
    expect(s.tanks).toHaveLength(2);
    expect(s.active).toBe(1);
    expect(s.eggs.map((e) => e.species)).toEqual(['crab', 'fish', 'turtle']);
    await expect(page.locator('.tank-label')).toHaveText('Aquarium 2 von 2');
    await expect(page.locator('[data-cmd="prevTank"] .badge')).toHaveText('1');
    await expect(page.locator('[data-cmd="nextTank"]')).toBeHidden();
    await expect.poll(async () => (await page.evaluate(() => window.__aquarium!.counts())).tanks).toBe(2);
    expect(await page.evaluate(() => window.__aquarium!.counts().windows)).toBe(2);
    expect(await page.evaluate(() => window.__aquarium!.counts().sunnyWindows)).toBe(1);

    // The first aquarium was left alone for a long time and calls for help.
    await expect(page.locator('[data-warning="warn.otherTank"]')).toHaveText('⚠️ Aquarium 1 braucht Hilfe!');
    await expect(page.locator('[data-cmd="prevTank"]')).toHaveClass(/calling/);
    await page.locator('#stage').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.tank-label')).toHaveText('Aquarium 1 von 2');
    expect((await state(page)).active).toBe(0);
    await page.click('[data-cmd="nextTank"]');
    expect((await state(page)).active).toBe(1);
    // Not behind the open shop: what is bought there belongs to the aquarium it was opened for.
    await page.click('[data-cmd="shop"]');
    await page.keyboard.press('ArrowLeft');
    expect((await state(page)).active).toBe(1);
    await page.keyboard.press('Escape');

    await page.evaluate(() => {
      window.__aquarium!.save();
    });
    await page.reload();
    await page.waitForFunction(() => window.__aquarium !== undefined);
    const restored = await state(page);
    expect(restored.tanks).toHaveLength(2);
    expect(restored.active).toBe(1);
  });

  test('the buttons care for the aquarium in view: the boy runs over and feeds only that one', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advance(page, 1400);
    expect(await page.evaluate(() => window.__aquarium!.buy('tank'))).toBe(true);
    await advanceUntil(page, (s) => s.animals.length === 3, 20);
    const eatenBefore = (await state(page)).tanks[0]!.animals.map((a) => a.eaten);
    await page.click('[data-cmd="treat"]');
    const fed = await advanceUntil(page, (s) => s.animals.some((a) => a.eaten > 0), 30);
    expect(fed.boy.x).toBeGreaterThan(20);
    expect(fed.tanks[0]!.animals.map((a) => a.eaten)).toEqual(eatenBefore);
  });
});

test.describe('calm', () => {
  test('with reduced motion the camera jumps to another aquarium instead of gliding', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await hatchAll(page);
    await advance(page, 1400);
    expect(await page.evaluate(() => window.__aquarium!.buy('tank'))).toBe(true);
    await expect.poll(() => page.evaluate(() => window.__aquarium!.lookingAt())).toBe(32);
    await page.click('[data-cmd="prevTank"]');
    await expect.poll(() => page.evaluate(() => window.__aquarium!.lookingAt())).toBe(0);
  });
});

test.describe('money', () => {
  test('sells an own animal after a second tap; older, well fed animals pay more @smoke', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await page.click('[data-cmd="treat"]');
    await advance(page, 180);
    await page.click('[data-cmd="shop"]');
    await page.click('[data-tab="sell"]');
    const cards = page.locator('.sell-item');
    await expect(cards).toHaveCount(3);
    const s = await state(page);
    const fish = s.animals.find((a) => a.species === 'fish')!;
    const card = page.locator(`.sell-item[data-animal="${fish.id}"]`);
    const price = Number((await card.locator('.price').textContent())?.replace(/\D/g, ''));
    expect(price).toBeGreaterThan(6);
    await card.click();
    await expect(card).toContainText('Nochmal tippen!');
    expect((await state(page)).animals.some((a) => a.id === fish.id)).toBe(true);
    const coins = (await state(page)).coins;
    await card.click();
    await expect(cards).toHaveCount(2);
    const after = await state(page);
    expect(after.animals.some((a) => a.id === fish.id)).toBe(false);
    expect(after.coins).toBeGreaterThanOrEqual(coins + price);
    await expectHint(page, `Verkauft! +${price} Münzen`);
  });

  test('the sell tab paints the own crab light red when nice and red when it steals', async ({ page }) => {
    await open(page);
    const hatched = await hatchAll(page);
    const crab = hatched.animals.find((a) => a.species === 'crab' && !a.wild)!;
    await page.click('[data-cmd="shop"]');
    await page.click('[data-tab="sell"]');
    const card = page.locator(`.sell-item[data-animal="${crab.id}"]`);
    const look = async (temper: string) => {
      await expect(card).toHaveAttribute('data-temper', temper);
      await expect(card.locator('.name')).toHaveText(temper === 'thief' ? 'Frecher Krebs' : 'Lieber Krebs');
      await expect(card.locator('svg')).toHaveCSS('color', temper === 'thief' ? 'rgb(215, 38, 30)' : 'rgb(255, 154, 143)');
    };
    await look(crab.temper);
    // Own crabs change their mind now and then; the card follows.
    const changed = await advanceUntil(page, (s) => s.animals.find((a) => a.id === crab.id)?.temper !== crab.temper, 120);
    await look(changed.animals.find((a) => a.id === crab.id)!.temper);
  });

  test('without animals the sell tab says so', async ({ page }) => {
    await open(page);
    // Real frames keep running, so the eggs may already have hatched: sell whatever is there.
    const hatched = await hatchAll(page);
    await page.evaluate(
      (ids) => {
        for (const id of ids) window.__aquarium!.sell(id);
      },
      hatched.animals.map((a) => a.id),
    );
    await page.click('[data-cmd="shop"]');
    await page.click('[data-tab="sell"]');
    await expect(page.locator('.sell-empty')).toHaveText('Noch keine Tiere zum Verkaufen.');
    await page.click('[data-tab="buy"]');
    await expect(page.locator('.shop-body')).toBeVisible();
  });

  test('pays a coin every ten seconds and shows the progress', async ({ page }) => {
    await open(page);
    const start = await state(page);
    await advance(page, 5);
    await expect.poll(async () => Number(await page.locator('.allowance').getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(45);
    await advance(page, 25);
    expect((await state(page)).coins).toBeGreaterThanOrEqual(start.coins + 3);
  });
});

test.describe('controls', () => {
  test('hotkeys trigger the actions', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await page.locator('#stage').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('f');
    await advance(page, 0.2);
    expect((await state(page)).boy.task).toBe('feed');
    await advance(page, 5);
    await page.keyboard.press('p');
    await advance(page, 0.2);
    expect((await state(page)).boy.task).toBe('clean');
    await page.keyboard.press('e');
    await expect(page.locator('dialog.shop')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.shop')).toBeHidden();
    await page.keyboard.press('m');
    await expect(page.locator('[data-cmd="mute"]')).toHaveAttribute('aria-label', 'Ton an');
    await page.keyboard.press('m');
    await expect(page.locator('[data-cmd="mute"]')).toHaveAttribute('aria-label', 'Ton aus');
  });

  test('game hotkeys pause while a dialog is open', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    const stock = (await state(page)).stock.pellet;
    await page.click('[data-cmd="shop"]');
    await page.click('dialog.shop [data-tab="sell"]');
    await page.keyboard.press('f');
    await page.keyboard.press('e');
    await advance(page, 5);
    expect((await state(page)).stock.pellet).toBe(stock);
    expect((await state(page)).boy.queue).toEqual([]);
    await expect(page.locator('dialog.shop [data-tab="sell"]')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.shop')).toBeHidden();
    await page.keyboard.press('f');
    await advance(page, 5);
    expect((await state(page)).stock.pellet).toBe(stock - 1);
  });

  test('the other hotkeys: L treats, W water, R red food, H shark food', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await page.locator('#stage').click({ position: { x: 5, y: 300 } });
    for (const [key, task] of [
      ['l', 'treat'],
      ['w', 'water'],
      ['r', 'red'],
    ] as const) {
      await page.keyboard.press(key);
      await advance(page, 0.2);
      expect((await state(page)).boy.task).toBe(task);
      await advanceUntil(page, (s) => s.boy.task === null && s.boy.queue.length === 0, 30);
    }
    await page.keyboard.press('h');
    await expectHint(page, 'Kein Haifutter mehr – ab in den Laden!');
  });

  test('the mouse wheel zooms too, within the same limits', async ({ page }) => {
    await open(page);
    const distance = () => page.evaluate(() => window.__aquarium!.distance());
    const start = await distance();
    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, -400);
    await expect.poll(distance).toBeLessThan(start);
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 2000);
    await expect.poll(distance).toBeLessThanOrEqual(38);
    await expect.poll(distance).toBeGreaterThan(start);
  });

  test('zooms in and out with buttons and keys, within limits', async ({ page }) => {
    await open(page);
    const distance = () => page.evaluate(() => window.__aquarium!.distance());
    const start = await distance();
    await page.click('[data-cmd="zoomIn"]');
    expect(await distance()).toBeLessThan(start);
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    expect(await distance()).toBeGreaterThan(start);
    for (let i = 0; i < 15; i++) await page.click('[data-cmd="zoomIn"]');
    expect(await distance()).toBe(10);
    for (let i = 0; i < 15; i++) await page.click('[data-cmd="zoomOut"]');
    expect(await distance()).toBe(38);
  });

  test('plays on a phone held upright', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await open(page);
    for (const cmd of ['feed', 'treat', 'red', 'clean', 'water', 'shop']) {
      const box = await page.locator(`.actions [data-cmd="${cmd}"]`).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
      expect(box!.y + box!.height).toBeLessThanOrEqual(844);
      expect(box!.height).toBeGreaterThanOrEqual(56);
    }
    await hatchAll(page);
    await page.locator('[data-cmd="feed"]').tap();
    await advance(page, 0.2);
    expect((await state(page)).boy.task).toBe('feed');
    await context.close();
  });

  test('plays on a phone held sideways', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await open(page);
    for (const cmd of ['feed', 'treat', 'red', 'clean', 'water', 'shop']) {
      const box = await page.locator(`.actions [data-cmd="${cmd}"]`).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x + box!.width).toBeLessThanOrEqual(844);
      expect(box!.y + box!.height).toBeLessThanOrEqual(390);
      expect(box!.height).toBeGreaterThanOrEqual(48);
      // The buttons leave most of the screen to the aquarium.
      expect(box!.height).toBeLessThanOrEqual(70);
    }
    await context.close();
  });

  test('says so kindly when the device cannot draw 3D', async ({ page }) => {
    await page.addInitScript(() => {
      // eslint-disable-next-line @typescript-eslint/unbound-method -- re-bound with .call(this) below
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
        if (type.includes('webgl')) return null;
        return (original as (this: HTMLCanvasElement, t: string, o?: unknown) => RenderingContext | null).call(this, type, options);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await page.goto('/');
    await expect(page.locator('.fallback')).toContainText('Dieses Gerät kann das Aquarium leider nicht zeigen.');
  });

  test('speaks English with ?lang=en', async ({ page }) => {
    await open(page, '/?lang=en');
    await expect(page.locator('[data-cmd="feed"]')).toContainText('Feed');
    await expect(page).toHaveTitle("Odoaker's Aquarium");
  });
});

test.describe('mood', () => {
  test('neglected animals get sad first, with warnings, and die only much later', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advance(page, 300);
    const sad = await state(page);
    expect(sad.animals.filter((a) => !a.wild).every((a) => a.mood !== 'happy')).toBe(true);
    expect(sad.animals.filter((a) => !a.wild).every((a) => a.deadFor === null)).toBe(true);
    await expect(page.locator('[data-warning="warn.hungry"]')).toBeVisible();
    await expect(page.locator('[data-meter="happy"]')).toHaveClass(/low/);
    await advance(page, 900);
    await expect(page.locator('[data-warning="warn.verySad"]')).toBeVisible();
    await advance(page, 700);
    const gone = await state(page);
    expect(gone.animals.filter((a) => !a.wild)).toEqual([]);
    // The fish may be eaten by a shark meanwhile; the turtle is safe from sharks and dies of neglect.
    expect(await page.evaluate(() => window.__aquarium!.hints())).toContain('Oh nein! Eine Schildkröte ist gestorben.');
  });

  test('care makes sad animals happy again', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await advance(page, 250);
    await page.click('[data-cmd="clean"]');
    await advance(page, 10);
    await page.click('[data-cmd="water"]');
    await advance(page, 12);
    // A long neglect needs several meals; the boy feeds, the animals eat, again and again.
    const pets = (s: Awaited<ReturnType<typeof state>>) => s.animals.filter((a) => !a.wild && a.species !== 'crab');
    let happy = false;
    for (let round = 0; round < 8 && !happy; round++) {
      await page.click('[data-cmd="feed"]');
      await advance(page, 12);
      happy = pets(await state(page)).every((a) => a.mood === 'happy');
    }
    expect(happy).toBe(true);
    expect((await state(page)).care.water).toBeLessThan(0.2);
  });
});

test.describe('saving', () => {
  test('the game continues after closing and reopening the page @smoke', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await page.evaluate(() => {
      window.__aquarium!.buy('rock');
    });
    await advance(page, 6);
    const before = await state(page);
    await page.waitForFunction(() => localStorage.getItem('odoakers-aquarium/save') !== null);
    await page.reload();
    await page.waitForFunction(() => window.__aquarium !== undefined);
    const after = await state(page);
    expect(after.coins).toBe(before.coins);
    expect(after.stock).toEqual(before.stock);
    expect(after.care.glass).toBeCloseTo(before.care.glass, 1);
    expect(after.care.sand).toBeCloseTo(before.care.sand, 1);
    expect(after.care.water).toBeCloseTo(before.care.water, 1);
    expect(after.boy.x).toBeCloseTo(before.boy.x, 0);
    expect(after.decor.map((d) => d.kind)).toEqual(['rock']);
    expect(after.animals.map((a) => a.species).sort()).toEqual(before.animals.map((a) => a.species).sort());
    expect(after.eggs).toEqual([]);
  });

  test('saves every few seconds on its own', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      localStorage.removeItem('odoakers-aquarium/save');
    });
    await page.waitForFunction(() => localStorage.getItem('odoakers-aquarium/save') !== null, null, { timeout: 30_000 });
    const size = await page.evaluate(() => localStorage.getItem('odoakers-aquarium/save')?.length ?? 0);
    expect(size).toBeLessThan(1000);
  });

  test('a broken save starts a fresh game instead of crashing', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('odoakers-aquarium/save', '{"v":1,"broken":');
    });
    await open(page);
    expect((await state(page)).eggs).toHaveLength(3);
  });

  test('a new game from the menu asks first', async ({ page }) => {
    await open(page);
    await hatchAll(page);
    await page.click('[data-cmd="menu"]');
    await expect(page.locator('dialog.menu .confirm')).toBeHidden();
    await page.click('[data-action="new-game"]');
    await page.click('[data-action="cancel-new"]');
    expect((await state(page)).animals).toHaveLength(3);
    await page.click('[data-action="new-game"]');
    await page.click('dialog.menu .close');
    await page.click('[data-cmd="menu"]');
    await expect(page.locator('dialog.menu .confirm')).toBeHidden();
    await page.click('[data-action="new-game"]');
    await page.keyboard.press('Escape');
    await page.click('[data-cmd="menu"]');
    await expect(page.locator('dialog.menu .confirm')).toBeHidden();
    await page.click('[data-action="new-game"]');
    await page.click('[data-action="confirm-new"]');
    await expect(page.locator('dialog.menu')).toBeHidden();
    const fresh = await state(page);
    expect(fresh.animals).toEqual([]);
    expect(fresh.eggs).toHaveLength(3);
  });
});
