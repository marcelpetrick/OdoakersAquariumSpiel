// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, describe, expect, it } from 'vitest';
import { SAD_AT } from '../src/core/balance';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { createGame } from '../src/core/state';
import { commandFor, HOTKEYS, keyFor } from '../src/logic/hotkeys';
import { spawnThief } from '../src/core/crabs';
import { spawnShark } from '../src/core/sharks';
import { hintFor, hudModel } from '../src/logic/hud';
import { CATALOGUES, language, languageFrom, setLanguage, t } from '../src/logic/i18n';
import { clampZoom, ZOOM, zoomStep } from '../src/logic/zoom';

afterEach(() => {
  setLanguage('de');
});

const press = (key: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('i18n', () => {
  it('speaks German by default and fills placeholders', () => {
    expect(language()).toBe('de');
    expect(t('hint.bought', { item: t('shop.castle') })).toBe('Gekauft: Burg');
    expect(t('hint.bought')).toBe('Gekauft: {item}');
  });

  it('has an English catalogue with the same keys and no empty texts', () => {
    expect(Object.keys(CATALOGUES.en).sort()).toEqual(Object.keys(CATALOGUES.de).sort());
    for (const catalogue of Object.values(CATALOGUES)) expect(Object.values(catalogue).every((text) => text.trim().length > 0)).toBe(true);
    setLanguage('en');
    expect(t('btn.feed')).toBe('Feed');
  });

  it('picks the language from the address', () => {
    expect(languageFrom('?lang=en')).toBe('en');
    expect(languageFrom('?lang=fr')).toBe('de');
    expect(languageFrom('')).toBe('de');
  });
});

describe('hotkeys', () => {
  it('maps the letters of the German words, case-insensitive', () => {
    expect(commandFor(press('f'))).toBe('feed');
    expect(commandFor(press('F'))).toBe('feed');
    expect(commandFor(press('P'))).toBe('clean');
    expect(commandFor(press('Escape'))).toBe('close');
    expect(commandFor(press('+'))).toBe('zoomIn');
    expect(commandFor(press('x'))).toBeNull();
  });

  it('leaves browser shortcuts alone', () => {
    expect(commandFor(press('r', { ctrlKey: true }))).toBeNull();
    expect(commandFor(press('r', { metaKey: true }))).toBeNull();
    expect(commandFor(press('r', { altKey: true }))).toBeNull();
  });

  it('labels buttons with their key', () => {
    expect(keyFor('feed')).toBe('F');
    expect(keyFor('close')).toBe('Esc');
    expect(keyFor('menu')).toBeUndefined();
    expect(new Set(Object.values(HOTKEYS)).size).toBeGreaterThanOrEqual(9);
  });
});

describe('hud', () => {
  it('shows coins, stock and full meters for a fresh game', () => {
    const model = hudModel(createGame(1));
    expect(model.coins).toBe(20);
    expect(model.clean).toBe(1);
    expect(model.water).toBe(1);
    expect(model.happy).toBe(1);
    expect(model.warnings).toEqual([]);
    expect(model.allowance).toBe(0);
  });

  it('shows the progress towards the next pocket-money coin', () => {
    const state = createGame(1);
    state.allowance = 2.5;
    expect(hudModel(state).allowance).toBeCloseTo(0.25);
  });

  it('warns about hunger, dirt, cloudy water and very sad animals', () => {
    const game = new Game(createGame(1));
    game.advance(8);
    const [a, b] = game.state.animals;
    a!.hunger = SAD_AT;
    a!.mood = 'verySad';
    b!.mood = 'sad';
    game.state.care.glass = SAD_AT;
    game.state.care.water = SAD_AT;
    const shark = spawnShark(game.state);
    const model = hudModel(game.state);
    expect(model.warnings).toEqual(['warn.verySad', 'warn.hungry', 'warn.dirty', 'warn.murky', 'warn.shark']);
    shark.poisoned = 0;
    expect(hudModel(game.state).warnings).not.toContain('warn.shark');
    expect(model.happy).toBeCloseTo(1 / 3);
    expect(model.water).toBeCloseTo(1 - SAD_AT);
  });

  it('does not worry about a hungry thief or an animal that has died', () => {
    const { state } = new Game(createGame(1));
    spawnThief(state);
    const dead = spawnThief(state);
    Object.assign(dead, { wild: false, mood: 'verySad', deadFor: 0 });
    expect(hudModel(state).warnings).toEqual([]);
  });

  it('has a hint for the events worth telling and none for the rest', () => {
    const events: GameEvent[] = [
      { type: 'hatched', id: 1, species: 'turtle' },
      { type: 'eggLaid', id: 1, species: 'fish' },
      { type: 'noStock', food: 'red' },
      { type: 'noMoney', item: 'castle' },
      { type: 'full', item: 'rock' },
      { type: 'thiefArrived', id: 1 },
      { type: 'thievesFled', count: 2 },
      { type: 'cleaned' },
      { type: 'waterChanged' },
      { type: 'bought', item: 'chest' },
      { type: 'died', id: 1, species: 'crab' },
      { type: 'sold', id: 1, species: 'fish', coins: 12 },
      { type: 'sharkArrived', id: 1, hasBlue: true },
      { type: 'sharkArrived', id: 1, hasBlue: false },
      { type: 'sharkAte', id: 1, fish: 2 },
      { type: 'sharkPoisoned', id: 1 },
      { type: 'sharkDied', id: 1 },
      { type: 'sharkLeft', id: 1 },
      { type: 'noShark' },
    ];
    for (const e of events) expect(hintFor(e)?.text.length).toBeGreaterThan(3);
    expect(hintFor(events[0]!)?.text).toBe('Eine Schildkröte ist geschlüpft!');
    expect(hintFor(events[10]!)?.text).toBe('Oh nein! Ein Krebs ist gestorben.');
    expect(hintFor(events[9]!)?.text).toBe('Gekauft: Schatztruhe');
    expect(hintFor(events[11]!)?.text).toBe('Verkauft! +12 Münzen');
    expect(hintFor(events[12]!)?.text).toContain('blaues Haifutter geben');
    expect(hintFor(events[13]!)?.text).toContain('im Laden kaufen');
    expect(hintFor(events[16]!)?.text).toContain('Bauch nach oben');
    expect(hintFor(events[4]!)?.text).toBe('Dafür ist kein Platz mehr im Aquarium.');
    expect(hintFor({ type: 'full', item: 'tank' })?.text).toBe('Mehr Aquarien passen nicht ins Zimmer.');
    expect(hintFor(events[9]!)?.tone).toBe('good');
    expect(hintFor({ type: 'thievesFled', count: 0 })).toBeNull();
    expect(hintFor({ type: 'allowance', coins: 1 })).toBeNull();
    expect(hintFor({ type: 'cleaned' })?.tone).toBe('good');
    expect(hintFor({ type: 'died', id: 1, species: 'fish' })?.tone).toBe('bad');
    expect(hintFor({ type: 'ate', id: 1, food: 'pellet', coins: 1 })).toBeNull();
  });
});

describe('zoom', () => {
  it('steps in and out within the limits', () => {
    expect(zoomStep(ZOOM.start, 'in')).toBe(ZOOM.start - ZOOM.step);
    expect(zoomStep(ZOOM.start, 'out')).toBe(ZOOM.start + ZOOM.step);
    expect(zoomStep(ZOOM.min, 'in')).toBe(ZOOM.min);
    expect(clampZoom(1000)).toBe(ZOOM.max);
  });
});
