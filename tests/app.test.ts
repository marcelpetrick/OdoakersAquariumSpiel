// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from './support/browser';
import { TestEngine } from './support/engine';
import { Speaker } from './support/speaker';
import { pet, wildShark } from './support/pets';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app';
import { Audio, type Sound } from '../src/audio';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { AUTOSAVE_SECONDS, loadGame, SAVE_KEY, saveGame } from '../src/core/save';
import { createGame, emptyTank } from '../src/core/state';
import { setLanguage } from '../src/logic/i18n';
import { World } from '../src/render/world';
import { el, query } from '../src/ui/dom';
import { View } from '../src/ui/view';

vi.mock('@babylonjs/core/Engines/engine', async () => ({ Engine: (await import('./support/engine')).TestEngine }));

/** Every listener an app put on the page, so the next test starts without the old app reacting too. */
let forget: (() => void)[] = [];
let clock = 0;
let visibility: DocumentVisibilityState = 'visible';

beforeEach(() => {
  localStorage.clear();
  Speaker.made.length = 0;
  vi.stubGlobal('AudioContext', Speaker);
  clock = 1000;
  // Hints fade after seconds. With real timers that could happen when the page of this file is gone already.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    vi.spyOn(target, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject) => {
      add(type, listener);
      forget.push(() => {
        target.removeEventListener(type, listener);
      });
    });
  }
});

afterEach(() => {
  for (const remove of forget) remove();
  forget = [];
  history.replaceState(null, '', '/');
  Reflect.deleteProperty(document, 'visibilityState');
  document.body.replaceChildren();
  reduceMotion(false);
  setLanguage('de');
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function play() {
  const canvas = el('canvas');
  const ui = el('div', { id: 'ui' });
  document.body.replaceChildren(canvas, ui);
  const app = new App(canvas, ui);
  const hook = window.__aquarium!;
  /** Let `seconds` pass and draw a frame. */
  const frame = (seconds = 0) => {
    clock += seconds * 1000;
    TestEngine.latest.frame();
  };
  const tap = (selector: string) => {
    query(selector, ui).click();
  };
  const press = (key: string, more: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...more });
    window.dispatchEvent(event);
    return event;
  };
  const dialogs = () => ['.shop', '.menu'].filter((name) => (query(name, ui) as HTMLDialogElement).open);
  return { app, ui, hook, frame, tap, press, dialogs };
}

function saved() {
  return loadGame(localStorage);
}

describe('starting', () => {
  it('begins with three eggs, a German page and the test hook', () => {
    const { hook } = play();
    expect(document.title).toBe('Odoakers Aquarium');
    expect(document.documentElement.lang).toBe('de');
    expect(hook.state().eggs.map((e) => e.species)).toEqual(['crab', 'fish', 'turtle']);
    expect(hook.counts().tanks).toBe(0);
    expect(hook.distance()).toBe(28);
    expect(hook.lookingAt()).toBe(0);
    expect(hook.hints()).toEqual([]);
  });

  it('speaks English with ?lang=en', () => {
    history.replaceState(null, '', '/?lang=en');
    const { ui } = play();
    expect(document.title).toBe("Odoaker's Aquarium");
    expect(document.documentElement.lang).toBe('en');
    expect(query('[data-cmd="feed"] .label', ui).textContent).toBe('Feed');
  });

  it('continues the saved game', () => {
    const old = createGame(5);
    old.coins = 77;
    saveGame(localStorage, old);
    expect(play().hook.state().coins).toBe(77);
  });

  it('starts afresh when the save is broken', () => {
    localStorage.setItem(SAVE_KEY, '{broken');
    expect(play().hook.state().coins).toBe(20);
  });

  it('remembers that the sound was off', () => {
    localStorage.setItem('odoakers-aquarium/muted', '1');
    expect(query('[data-cmd="mute"] .icon', play().ui).textContent).toBe('🔇');
  });

  it('hands out copies: looking at the state cannot change the game', () => {
    const { hook } = play();
    hook.state().coins = 999;
    expect(hook.state().coins).toBe(20);
  });
});

describe('the frame loop', () => {
  it('lets as much time pass in the aquarium as in front of it, and draws it', () => {
    const { app, ui, hook, frame } = play();
    const draw = vi.spyOn(World.prototype, 'render');
    app.start();
    frame(0.05);
    expect(hook.state().time).toBeCloseTo(0.05);
    expect(draw.mock.lastCall?.[1]).toBeCloseTo(0.05);
    frame(2);
    expect(hook.state().time).toBeCloseTo(2.05);
    // The picture never jumps more than a tenth of a second at once.
    expect(draw.mock.lastCall?.[1]).toBe(0.1);
    expect(hook.counts()).toMatchObject({ tanks: 1, eggs: 3 });
    expect(query('[data-testid="coins"]', ui).textContent).toBe('20');
    frame(8);
    expect(query('[data-testid="coins"]', ui).textContent).toBe('21');
    expect(hook.hints()).toContain('Ein Krebs ist geschlüpft!');
  });

  it('ignores a clock that runs backwards', () => {
    const { app, hook, frame } = play();
    app.start();
    frame(1);
    frame(-5);
    expect(hook.state().time).toBeCloseTo(1);
    frame(1);
    expect(hook.state().time).toBeCloseTo(2);
  });

  it('stops time while the page is hidden, and does not make up for it afterwards', () => {
    const { app, hook, frame } = play();
    app.start();
    frame(1);
    const draw = vi.spyOn(World.prototype, 'render');
    visibility = 'hidden';
    frame(100);
    expect(draw).not.toHaveBeenCalled();
    visibility = 'visible';
    frame(100);
    expect(hook.state().time).toBeCloseTo(1);
    frame(1);
    expect(hook.state().time).toBeCloseTo(2);
  });

  it('counts from the moment the page is shown again', () => {
    const { app, hook, frame } = play();
    app.start();
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    clock += 60_000;
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    frame(0.5);
    expect(hook.state().time).toBeCloseTo(0.5);
  });

  it('starts counting with the first frame after a pause without a message from the browser', () => {
    const { app, hook, frame } = play();
    app.start();
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    visibility = 'visible';
    frame(60);
    expect(hook.state().time).toBe(0);
  });

  it('adapts to a new window size', () => {
    play();
    const before = TestEngine.latest.resized;
    window.dispatchEvent(new Event('resize'));
    expect(TestEngine.latest.resized).toBe(before + 1);
  });
});

describe('saving', () => {
  it('saves every few seconds on its own', () => {
    const { app, frame } = play();
    app.start();
    frame(AUTOSAVE_SECONDS - 0.5);
    expect(saved()).toBeNull();
    frame(0.5);
    expect(saved()?.time).toBeCloseTo(AUTOSAVE_SECONDS);
    // Then it waits just as long again.
    localStorage.clear();
    frame(AUTOSAVE_SECONDS - 0.5);
    expect(saved()).toBeNull();
    frame(0.5);
    expect(saved()).not.toBeNull();
  });

  it('saves when the page is hidden or closed', () => {
    const { hook } = play();
    hook.advance(3);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(saved()).toBeNull();
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(saved()?.time).toBeCloseTo(3);
    hook.advance(2);
    window.dispatchEvent(new Event('pagehide'));
    expect(saved()?.time).toBeCloseTo(5);
    hook.advance(1);
    hook.save();
    expect(saved()?.time).toBeCloseTo(6);
  });

  it('plays without storage when the browser forbids it', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError');
    });
    const { hook, tap } = play();
    hook.save();
    hook.advance(30);
    tap('[data-cmd="menu"]');
    tap('[data-action="new-game"]');
    tap('[data-action="confirm-new"]');
    expect(hook.state().time).toBe(0);
  });

  it('a new game replaces the old one, on screen and in the browser', () => {
    const { app, hook, frame, tap } = play();
    app.start();
    hook.advance(30);
    frame(0.1);
    expect(hook.counts()).toMatchObject({ animals: 3, eggs: 0 });
    hook.save();
    tap('[data-cmd="menu"]');
    tap('[data-action="new-game"]');
    tap('[data-action="confirm-new"]');
    expect(hook.state().animals).toEqual([]);
    expect(saved()).toMatchObject({ time: 0 });
    expect(hook.counts().tanks).toBe(0);
    frame(0.1);
    expect(hook.counts()).toMatchObject({ tanks: 1, animals: 0, eggs: 3 });
  });
});

describe('commands', () => {
  it.each([
    ['feed', 'feed'],
    ['clean', 'clean'],
    ['water', 'water'],
    ['treat', 'treat'],
    ['red', 'red'],
  ] as const)('the button "%s" sends the boy off with a click sound', (command, task) => {
    const sound = vi.spyOn(Audio.prototype, 'play');
    const { hook, tap } = play();
    tap(`[data-cmd="${command}"]`);
    hook.advance(0.1);
    expect(hook.state().boy.task).toBe(task);
    expect(sound.mock.calls[0]).toEqual(['click']);
  });

  it('blue food needs a shark', () => {
    const old = createGame(5);
    old.stock.blue = 1;
    saveGame(localStorage, old);
    const { hook } = play();
    hook.command('blue');
    hook.advance(0.1);
    expect(hook.hints()).toEqual(['Hier ist gerade kein Hai. Das Haifutter bleibt im Vorrat.']);
    expect(hook.state().boy.task).toBeNull();
    expect(hook.state().stock.blue).toBe(1);
  });

  it('with a shark and blue food in stock the boy sets off', () => {
    const old = createGame(5);
    old.stock.blue = 1;
    old.sharks = [wildShark({ id: 90 })];
    saveGame(localStorage, old);
    const { hook } = play();
    hook.command('blue');
    hook.advance(0.1);
    expect(hook.hints()).toEqual([]);
    expect(hook.state().boy.task).toBe('blue');
  });

  it('blue food that has run out sends nobody off', () => {
    const { hook } = play();
    hook.command('blue');
    expect(hook.hints()).toEqual(['Kein Haifutter mehr – ab in den Laden!']);
    expect(hook.state().boy.task).toBeNull();
  });

  it('opens and closes shop and menu', () => {
    const { hook, dialogs } = play();
    hook.command('shop');
    expect(dialogs()).toEqual(['.shop']);
    hook.command('menu');
    expect(dialogs()).toEqual(['.menu']);
    hook.command('close');
    expect(dialogs()).toEqual([]);
  });

  it('zooms', () => {
    const { hook } = play();
    hook.command('zoomIn');
    expect(hook.distance()).toBe(24);
    hook.command('zoomOut');
    hook.command('zoomOut');
    expect(hook.distance()).toBe(32);
  });

  it('switches the sound off and on', () => {
    const { ui, tap } = play();
    const icon = () => query('[data-cmd="mute"] .icon', ui).textContent;
    tap('[data-cmd="mute"]');
    expect(icon()).toBe('🔇');
    tap('[data-cmd="mute"]');
    expect(icon()).toBe('🔊');
  });

  it('goes to the aquarium next door, but not while the shop is open', () => {
    const old = createGame(5);
    old.coins = 1000;
    saveGame(localStorage, old);
    const { hook } = play();
    expect(hook.buy('tank')).toBe(true);
    expect(hook.state().active).toBe(1);
    hook.command('prevTank');
    expect(hook.state().active).toBe(0);
    hook.command('prevTank');
    expect(hook.state().active).toBe(0);
    hook.command('shop');
    hook.command('nextTank');
    expect(hook.state().active).toBe(0);
    hook.command('close');
    hook.command('nextTank');
    expect(hook.state().active).toBe(1);
  });

  it('buys and sells in the shop', () => {
    const { app, hook, frame, tap } = play();
    app.start();
    expect(hook.buy('castle')).toBe(false);
    expect(hook.hints()).toEqual(['Dafür reichen die Münzen noch nicht.']);
    tap('[data-cmd="shop"]');
    tap('[data-item="rock"]');
    expect(hook.state().coins).toBe(10);
    expect(hook.hints().at(-1)).toBe('Gekauft: Stein');
    hook.advance(9);
    tap('[data-tab="sell"]');
    frame(0);
    const fish = hook.state().animals.find((a) => a.species === 'fish')!;
    const before = hook.state().coins;
    tap(`[data-animal="${fish.id}"]`);
    tap(`[data-animal="${fish.id}"]`);
    expect(hook.state().animals.map((a) => a.id)).not.toContain(fish.id);
    expect(hook.state().coins).toBeGreaterThan(before);
    expect(hook.hints().at(-1)).toMatch(/^Verkauft!/);
    const turtle = hook.state().animals.find((a) => a.species === 'turtle')!;
    expect(hook.sell(turtle.id)).toBeGreaterThan(0);
    expect(hook.sell(turtle.id)).toBe(0);
  });
});

describe('hotkeys', () => {
  it('do what the buttons do, and keep the browser out of it', () => {
    const { hook, press } = play();
    const event = press('f');
    hook.advance(0.1);
    expect(hook.state().boy.task).toBe('feed');
    expect(event.defaultPrevented).toBe(true);
  });

  it('leave other keys and browser shortcuts alone', () => {
    const sound = vi.spyOn(Audio.prototype, 'play');
    const { hook, press } = play();
    expect(press('x').defaultPrevented).toBe(false);
    expect(press('r', { ctrlKey: true }).defaultPrevented).toBe(false);
    hook.advance(0.1);
    expect(hook.state().boy.task).toBeNull();
    expect(sound).not.toHaveBeenCalled();
    expect(Speaker.made).toEqual([]);
  });

  it('rest while a window is open; only Escape works, and closes it', () => {
    const { hook, press, dialogs } = play();
    press('e');
    expect(dialogs()).toEqual(['.shop']);
    expect(press('f').defaultPrevented).toBe(false);
    hook.advance(0.1);
    expect(hook.state().boy.task).toBeNull();
    press('Escape');
    expect(dialogs()).toEqual([]);
  });
});

describe('sound', () => {
  it('starts with the first tap or key, as browsers demand', () => {
    play();
    expect(Speaker.made).toEqual([]);
    document.dispatchEvent(new Event('pointerdown'));
    expect(Speaker.made).toHaveLength(1);
    const { press } = play();
    press('f');
    expect(Speaker.made).toHaveLength(2);
    expect(Speaker.made[1]!.played).toBe(1);
  });

  const quiet: [GameEvent, Sound | null][] = [
    [{ type: 'ate', id: 1, food: 'pellet', coins: 1 }, 'coin'],
    [{ type: 'ate', id: 1, food: 'pellet', coins: 0 }, 'plop'],
    [{ type: 'stolen', id: 1, food: 'pellet' }, 'plop'],
    [{ type: 'hatched', id: 1, species: 'fish' }, 'hatch'],
    [{ type: 'eggLaid', id: 1, species: 'fish' }, 'hatch'],
    [{ type: 'thiefArrived', id: 1 }, 'thief'],
    [{ type: 'sharkArrived', id: 1, hasBlue: true }, 'shark'],
    [{ type: 'sharkAte', id: 1, fish: 2 }, 'gulp'],
    [{ type: 'sharkPoisoned', id: 1 }, 'plop'],
    [{ type: 'sharkDied', id: 1 }, 'bought'],
    [{ type: 'thievesFled', count: 1 }, 'bought'],
    [{ type: 'bought', item: 'rock' }, 'bought'],
    [{ type: 'sold', id: 1, species: 'fish', coins: 5 }, 'bought'],
    [{ type: 'allowance', coins: 1 }, 'coin'],
    [{ type: 'taskStarted', task: 'clean' }, 'scrub'],
    [{ type: 'taskStarted', task: 'feed' }, null],
    [{ type: 'waterChanged' }, 'splash'],
    [{ type: 'noStock', food: 'pellet' }, 'warn'],
    [{ type: 'noMoney', item: 'rock' }, 'warn'],
    [{ type: 'full', item: 'fishEgg' }, 'warn'],
    [{ type: 'moodChanged', id: 1, mood: 'verySad' }, 'warn'],
    [{ type: 'moodChanged', id: 1, mood: 'sad' }, null],
    [{ type: 'died', id: 1, species: 'fish' }, 'died'],
    [{ type: 'foodRotted', id: 1 }, null],
  ];
  it.each(quiet)('%j sounds like %s', (event, sound) => {
    const { hook } = play();
    const heard = vi.spyOn(Audio.prototype, 'play');
    vi.spyOn(Game.prototype, 'drainEvents').mockReturnValueOnce([event]);
    hook.advance(0);
    expect(heard.mock.calls.map(([name]) => name)).toEqual(sound === null ? [] : [sound]);
  });
});

describe('hints', () => {
  it('point at the shop when food runs out, and only then', () => {
    const nudge = vi.spyOn(View.prototype, 'nudgeShop');
    const { ui, hook } = play();
    hook.buy('castle');
    expect(nudge).not.toHaveBeenCalled();
    hook.command('blue');
    expect(nudge).toHaveBeenCalledTimes(1);
    expect(query('.hint', ui).textContent).toBe('Kein Haifutter mehr – ab in den Laden!');
  });

  it('say which aquarium they come from when it is another one', () => {
    const old = createGame(5);
    old.coins = 1000;
    saveGame(localStorage, old);
    const { hook } = play();
    hook.buy('tank');
    hook.command('prevTank');
    hook.advance(4);
    expect(hook.hints()).toContain('Ein Krebs ist geschlüpft!');
    expect(hook.hints()).toContain('Aquarium 2: Ein Krebs ist geschlüpft!');
  });

  it('the hook remembers the last twenty', () => {
    const { hook } = play();
    const drain = vi.spyOn(Game.prototype, 'drainEvents');
    const cleaned = Array.from({ length: 20 }, (): GameEvent => ({ type: 'cleaned' }));
    drain.mockReturnValueOnce([{ type: 'waterChanged' }, ...cleaned.slice(1)]);
    hook.advance(0);
    expect(hook.hints()).toHaveLength(20);
    expect(hook.hints()[0]).toBe('Frisches Wasser!');
    drain.mockReturnValueOnce([{ type: 'cleaned' }]);
    hook.advance(0);
    expect(hook.hints()).toEqual(Array(20).fill('Blitzblank!'));
    // A list handed out is a copy.
    hook.hints().push('x');
    expect(hook.hints()).toHaveLength(20);
  });

  it('events without words stay silent on screen', () => {
    const { ui, hook } = play();
    vi.spyOn(Game.prototype, 'drainEvents').mockReturnValueOnce([{ type: 'foodRotted', id: 1 }]);
    hook.advance(0);
    expect(ui.querySelector('.hint')).toBeNull();
    expect(hook.hints()).toEqual([]);
  });
});

describe('the whole game', () => {
  it('plays a round: hatch, feed, earn coins, all of it visible', () => {
    const { app, ui, hook, frame, tap } = play();
    app.start();
    frame(9);
    expect(hook.counts()).toMatchObject({ animals: 3, eggs: 0 });
    tap('[data-cmd="feed"]');
    frame(0.1);
    expect(hook.state().boy.carry).toBe('food');
    for (let i = 0; i < 300 && hook.state().food.length === 0; i++) hook.advance(0.1);
    frame();
    expect(hook.counts().food).toBe(4);
    expect(query('[data-stock="pellet"]', ui).textContent).toBe('9');
    for (let i = 0; i < 300 && hook.state().food.length > 0; i++) hook.advance(0.1);
    frame();
    expect(hook.state().coins).toBeGreaterThan(21);
    expect(query('[data-testid="coins"]', ui).textContent).toBe(String(hook.state().coins));
  });

  it('a saved shark, thief and further aquarium come back on screen', () => {
    const old = createGame(9);
    old.animals = [pet('crab', { id: 90, wild: true, temper: 'thief' })];
    old.sharks = [wildShark({ id: 91 })];
    old.tanks.push({ ...emptyTank(), animals: [pet('turtle', { id: 92 }), pet('fish', { id: 93 })] });
    saveGame(localStorage, old);
    const { app, hook, frame } = play();
    app.start();
    frame(0.1);
    expect(hook.counts()).toMatchObject({ tanks: 2, sharks: 1, animals: 3, eggs: 3 });
    const [first, second] = hook.state().tanks;
    expect(first!.animals).toMatchObject([{ species: 'crab', temper: 'thief', wild: true }]);
    expect(first!.sharks).toHaveLength(1);
    expect(second!.animals.map((a) => a.species)).toEqual(['turtle', 'fish']);
    expect(second!.sharks).toEqual([]);
  });
});
