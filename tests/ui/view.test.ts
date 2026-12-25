// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHOP, TANK_PRICES } from '../../src/core/balance';
import { Game } from '../../src/core/game';
import { createGame } from '../../src/core/state';
import type { Command } from '../../src/logic/hotkeys';
import { hudModel, type HudModel } from '../../src/logic/hud';
import { setLanguage } from '../../src/logic/i18n';
import { el, query } from '../../src/ui/dom';
import { View } from '../../src/ui/view';
import { pet, wildShark } from '../support/pets';

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
});

afterEach(() => {
  setLanguage('de');
  document.body.replaceChildren();
  vi.useRealTimers();
});

function open(game = new Game(createGame(1))) {
  const host = el('div', { id: 'ui' });
  document.body.append(host);
  const on = { command: vi.fn<(command: Command) => void>(), buy: vi.fn(), newGame: vi.fn(), sell: vi.fn() };
  const view = new View(host, on.command, on.buy, on.newGame, on.sell);
  const $ = (selector: string) => query(selector, host);
  const all = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)];
  const update = (more: Partial<HudModel> = {}) => {
    view.update({ ...hudModel(game.state), ...more }, game.state);
  };
  return { game, host, view, on, $, all, update };
}

/** The structure of the page in short: tag, attributes, own text. */
function outline(node: Element, depth = 0): string[] {
  const attributes = [...node.attributes].map((a) => (a.value === '' ? a.name : `${a.name}="${a.value}"`)).join(' ');
  const text = [...node.childNodes]
    .filter((n) => n.nodeType === 3)
    .map((n) => n.textContent)
    .join('');
  const line = `${'  '.repeat(depth)}<${node.tagName.toLowerCase()}${attributes ? ` ${attributes}` : ''}>${text}`;
  return [line, ...[...node.children].flatMap((child) => outline(child, depth + 1))];
}

describe('dom helpers', () => {
  it('build an element with attributes and children, leaving out what is not there', () => {
    const node = el('button', { type: 'button', hidden: true, disabled: false, title: undefined, 'data-n': 0 }, 'a', null, undefined, false, el('b', {}, 'c'));
    expect(node.outerHTML).toBe('<button type="button" hidden="" data-n="0">a<b>c</b></button>');
    expect(el('p').outerHTML).toBe('<p></p>');
  });

  it('find an element in the page or in a part of it, and complain when it is missing', () => {
    const inner = el('i', { class: 'x' });
    const outer = el('div', {}, inner);
    expect(query('.x', outer)).toBe(inner);
    expect(() => query('.x')).toThrow('missing element: .x');
    document.body.append(outer);
    expect(query('.x')).toBe(inner);
  });
});

describe('the interface', () => {
  it('has the same buttons, meters, shop and menu as ever', () => {
    expect(outline(open().host)).toMatchSnapshot();
  });

  it('speaks English when asked to', () => {
    setLanguage('en');
    const { $, all } = open();
    expect(all('.actions .label').map((n) => n.textContent)).toEqual(['Feed', 'Treat', 'Red food', 'Shark food', 'Clean', 'Water', 'Shop']);
    expect($('.shop h2').textContent).toBe('🛒 Shop');
  });

  it('every button reports its command', () => {
    const { on, all } = open();
    for (const button of all('[data-cmd]')) button.click();
    expect(on.command.mock.calls.map(([command]) => command)).toEqual([
      'zoomOut',
      'zoomIn',
      'mute',
      'menu',
      'prevTank',
      'nextTank',
      'feed',
      'treat',
      'red',
      'blue',
      'clean',
      'water',
      'shop',
    ]);
  });

  it('shows whether the sound is on', () => {
    const { view, $ } = open();
    view.setMuted(true);
    const button = $('[data-cmd="mute"]');
    expect([$('[data-cmd="mute"] .icon').textContent, button.getAttribute('aria-label'), button.title]).toEqual(['🔇', 'Ton an', 'Ton an (M)']);
    view.setMuted(false);
    expect([$('[data-cmd="mute"] .icon').textContent, button.getAttribute('aria-label'), button.title]).toEqual(['🔊', 'Ton aus', 'Ton aus (M)']);
  });
});

describe('the status bar', () => {
  it('shows coins, stock, meters and pocket money', () => {
    const { $, update } = open();
    update({ coins: 42, stock: { pellet: 3, treat: 0, red: 1, blue: 2 }, clean: 0.504, water: 0.35, happy: 0.34, allowance: 0.456 });
    expect($('[data-testid="coins"]').textContent).toBe('42');
    expect($('[data-testid="shop-coins"]').textContent).toBe('42');
    const meter = (name: string) => {
      const node = $(`[data-meter="${name}"]`);
      return [node.getAttribute('aria-valuenow'), query('.fill', node).style.width, node.classList.contains('low')];
    };
    expect(meter('clean')).toEqual(['50', '50%', false]);
    expect(meter('water')).toEqual(['35', '35%', false]);
    expect(meter('happy')).toEqual(['34', '34%', true]);
    const badge = (food: string) => [$(`[data-stock="${food}"]`).textContent, $(`[data-stock="${food}"]`).classList.contains('empty')];
    expect(['pellet', 'treat', 'red', 'blue'].map(badge)).toEqual([
      ['3', false],
      ['0', true],
      ['1', false],
      ['2', false],
    ]);
    expect($('.allowance').getAttribute('aria-valuenow')).toBe('46');
    expect($('.allowance .fill').style.width).toBe('45.6%');
    update({ stock: { pellet: 3, treat: 1, red: 1, blue: 2 }, happy: 1 });
    expect(badge('treat')).toEqual(['1', false]);
    expect(meter('happy')).toEqual(['100', '100%', false]);
  });

  it('celebrates earned coins with a hop and a "+N" that floats away', () => {
    const { $, all, update } = open();
    update({ coins: 20 });
    expect(all('.plus')).toEqual([]);
    update({ coins: 23 });
    expect(all('.plus').map((n) => n.textContent)).toEqual(['+3']);
    expect($('.coins').classList.contains('bump')).toBe(true);
    update({ coins: 23 });
    update({ coins: 10 });
    expect(all('.plus')).toHaveLength(1);
    vi.advanceTimersByTime(899);
    expect(all('.plus')).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(all('.plus')).toEqual([]);
    update({ coins: 11 });
    expect(all('.plus').map((n) => n.textContent)).toEqual(['+1']);
  });

  it('lists warnings, also from the other aquariums, and touches them only when they change', () => {
    const { $, all, update } = open();
    update();
    expect(all('.warning')).toEqual([]);
    update({ warnings: ['warn.hungry', 'warn.shark'], calling: [2, 3] });
    expect(all('.warning').map((n) => [n.dataset.warning, n.textContent])).toEqual([
      ['warn.hungry', '⚠️ Die Tiere haben Hunger!'],
      ['warn.shark', '⚠️ Ein Hai ist im Aquarium!'],
      ['warn.otherTank', '⚠️ Aquarium 2 braucht Hilfe!'],
      ['warn.otherTank', '⚠️ Aquarium 3 braucht Hilfe!'],
    ]);
    const first = $('.warning');
    update({ warnings: ['warn.hungry', 'warn.shark'], calling: [2, 3] });
    expect($('.warning')).toBe(first);
    update({ warnings: ['warn.hungry'], calling: [] });
    expect(all('.warning').map((n) => n.dataset.warning)).toEqual(['warn.hungry']);
    update({ warnings: [], calling: [] });
    expect(all('.warning')).toEqual([]);
  });
});

describe('the arrows between aquariums', () => {
  it('appear with the second aquarium and show where they lead', () => {
    const { $, update } = open();
    const nav = $('.tank-nav');
    const arrow = (cmd: string) => {
      const button = $(`[data-cmd="${cmd}"]`) as HTMLButtonElement;
      return { to: query('.badge', button).textContent, off: button.disabled, calling: button.classList.contains('calling') };
    };
    update({ tank: { index: 0, count: 1 } });
    expect(nav.hidden).toBe(true);
    expect($('.tank-label').textContent).toBe('');
    update({ tank: { index: 0, count: 2 } });
    expect(nav.hidden).toBe(false);
    expect($('.tank-label').textContent).toBe('Aquarium 1 von 2');
    expect(arrow('prevTank')).toEqual({ to: '0', off: true, calling: false });
    expect(arrow('nextTank')).toEqual({ to: '2', off: false, calling: false });
    update({ tank: { index: 1, count: 3 } });
    expect($('.tank-label').textContent).toBe('Aquarium 2 von 3');
    expect(arrow('prevTank')).toEqual({ to: '1', off: false, calling: false });
    expect(arrow('nextTank')).toEqual({ to: '3', off: false, calling: false });
    update({ tank: { index: 2, count: 3 } });
    expect(arrow('nextTank').off).toBe(true);
  });

  it('blink towards an aquarium that needs help', () => {
    const { $, update } = open();
    const calling = () => ['prevTank', 'nextTank'].map((cmd) => $(`[data-cmd="${cmd}"]`).classList.contains('calling'));
    const tank = { index: 1, count: 3 };
    update({ tank, calling: [1] });
    expect(calling()).toEqual([true, false]);
    update({ tank, calling: [3] });
    expect(calling()).toEqual([false, true]);
    update({ tank, calling: [1, 3] });
    expect(calling()).toEqual([true, true]);
    // The aquarium in view is in neither direction.
    update({ tank, calling: [2] });
    expect(calling()).toEqual([false, false]);
  });

  it('does not read the label out again when nothing changed', () => {
    const { $, update } = open();
    update({ tank: { index: 0, count: 2 } });
    const text = $('.tank-label').firstChild;
    update({ tank: { index: 0, count: 2 } });
    expect($('.tank-label').firstChild).toBe(text);
  });
});

describe('hints', () => {
  it('show the newest first, at most three, and fade away on their own', () => {
    const { view, all } = open();
    const texts = () => all('.hint').map((n) => n.textContent);
    view.showHint({ text: 'eins', tone: 'good' });
    expect(all('.hint')[0]?.className).toBe('hint good');
    for (const text of ['zwei', 'drei']) view.showHint({ text, tone: 'bad' });
    expect(texts()).toEqual(['drei', 'zwei', 'eins']);
    view.showHint({ text: 'vier', tone: 'info' });
    expect(texts()).toEqual(['vier', 'drei', 'zwei']);
    vi.advanceTimersByTime(3199);
    expect(all('.gone')).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(all('.gone')).toHaveLength(3);
    vi.advanceTimersByTime(399);
    expect(texts()).toHaveLength(3);
    vi.advanceTimersByTime(1);
    expect(texts()).toEqual([]);
  });

  it('point at the shop again and again', () => {
    const { view, $ } = open();
    const button = $('[data-cmd="shop"]');
    const remove = vi.spyOn(button.classList, 'remove');
    view.nudgeShop();
    expect(button.classList.contains('nudge')).toBe(true);
    view.nudgeShop();
    expect(remove).toHaveBeenCalledTimes(2);
    expect(remove).toHaveBeenCalledWith('nudge');
    expect(button.classList.contains('nudge')).toBe(true);
  });
});

describe('the shop', () => {
  it('opens on the buying side and closes with its button', () => {
    const { view, $ } = open();
    const shop = $('.shop') as HTMLDialogElement;
    expect([shop.open, view.dialogOpen]).toEqual([false, false]);
    view.showTab('sell');
    view.openShop();
    expect([shop.open, view.dialogOpen]).toEqual([true, true]);
    expect([$('.shop-body').hidden, $('.sell-body').hidden]).toEqual([false, true]);
    query('[data-action="close"]', shop).click();
    expect([shop.open, view.dialogOpen]).toEqual([false, false]);
  });

  it('switches between buying and selling', () => {
    const { $, view } = open();
    view.openShop();
    const selected = () => ['buy', 'sell'].map((tab) => $(`[data-tab="${tab}"]`).getAttribute('aria-selected'));
    expect(selected()).toEqual(['true', 'false']);
    $('[data-tab="sell"]').click();
    expect(selected()).toEqual(['false', 'true']);
    expect([$('.shop-body').hidden, $('.sell-body').hidden]).toEqual([true, false]);
    $('[data-tab="buy"]').click();
    expect(selected()).toEqual(['true', 'false']);
    expect([$('.shop-body').hidden, $('.sell-body').hidden]).toEqual([false, true]);
  });

  it('reports what was tapped, for every item', () => {
    const { on, all } = open();
    for (const card of all('.shop-body .shop-item')) card.click();
    expect(on.buy.mock.calls.map(([item]) => item as string)).toEqual(Object.keys(SHOP));
  });

  it('greys out what the coins do not cover', () => {
    const { game, view, all, update } = open();
    const affordable = () =>
      all('.shop-body .shop-item')
        .filter((card) => !(card as HTMLButtonElement).disabled)
        .map((card) => card.dataset.item);
    game.state.coins = 9;
    update();
    // Closed, the shop does not follow along.
    expect(affordable()).toHaveLength(13);
    view.openShop();
    update();
    expect(affordable()).toEqual(['pellet', 'treat', 'red']);
    game.state.coins = 25;
    update();
    expect(affordable()).toEqual(['pellet', 'treat', 'red', 'blue', 'crabEgg', 'fishEgg', 'turtleEgg', 'plant', 'rock', 'shell']);
  });

  it('shows the rising price of the next aquarium', () => {
    const { game, view, $, update } = open();
    const card = $('[data-item="tank"]');
    const price = () => [query('.price', card).textContent, card.getAttribute('aria-label')];
    view.openShop();
    update();
    expect(price()).toEqual([`🪙 ${TANK_PRICES[0]}`, `Neues Aquarium: ${TANK_PRICES[0]} Münzen`]);
    game.state.coins = 1000;
    game.buy('tank');
    update();
    expect(price()).toEqual([`🪙 ${TANK_PRICES[1]}`, `Neues Aquarium: ${TANK_PRICES[1]} Münzen`]);
    // Only the aquarium changes its price.
    expect(query('.price', $('[data-item="castle"]')).textContent).toBe('🪙 40');
  });
});

describe('selling', () => {
  function market() {
    const it = open();
    const { state } = it.game;
    state.animals = [
      pet('fish', { id: 5, age: 125, eaten: 4 }),
      pet('crab', { id: 6, temper: 'thief', age: 59 }),
      pet('turtle', { id: 7, mood: 'sad' }),
      pet('crab', { id: 8, wild: true, temper: 'thief' }),
    ];
    it.view.openShop();
    it.view.showTab('sell');
    it.update();
    const card = (id: number) => it.$(`[data-animal="${id}"]`);
    const says = (id: number) => ['.name', '.info', '.price'].map((part) => query(part, card(id)).textContent);
    return { ...it, card, says };
  }

  it('offers every own animal with name, age, food eaten and price', () => {
    const { all, card, says } = market();
    expect(all('.sell-item').map((n) => [n.dataset.animal, n.dataset.species, n.className])).toEqual([
      ['5', 'fish', 'shop-item sell-item'],
      ['6', 'crab', 'shop-item sell-item'],
      ['7', 'turtle', 'shop-item sell-item sad'],
    ]);
    expect(says(5)).toEqual(['Fisch', '⏱ 2 Min. · 🍽 4', '🪙 10']);
    expect(says(6)).toEqual(['Frecher Krebs', '⏱ 0 Min. · 🍽 0', '🪙 5']);
    expect(says(7)).toEqual(['Schildkröte', '😢 ⏱ 0 Min. · 🍽 0', '🪙 8']);
    expect(query('.icon', card(5)).textContent).toBe('🐟');
    expect(query('.icon', card(7)).textContent).toBe('🐢');
    expect(outline(query('.icon', card(6)))).toMatchSnapshot();
  });

  it('the painted crab follows its temper', () => {
    const { game, card, says, update } = market();
    expect(card(6).dataset.temper).toBe('thief');
    game.state.animals[1]!.temper = 'nice';
    const before = card(6);
    update();
    expect(card(6)).toBe(before);
    expect(card(6).dataset.temper).toBe('nice');
    expect(says(6)[0]).toBe('Lieber Krebs');
  });

  it('buys dead sharks too, shown first and upside down', () => {
    const { game, all, card, says, update } = market();
    game.state.sharks = [wildShark({ id: 9, poisoned: 100 })];
    update();
    expect(all('.sell-item').map((n) => n.dataset.animal)).toEqual(['9', '5', '6', '7']);
    expect(card(9).dataset.species).toBe('shark');
    expect(says(9)).toEqual(['Hai', '🙃', '🪙 30']);
    expect(query('.icon', card(9)).outerHTML).toBe('<span class="icon belly-up" aria-hidden="true">🦈</span>');
  });

  it('asks before it sells: the second tap counts', () => {
    const { on, card, says, update } = market();
    card(5).click();
    expect(on.sell).not.toHaveBeenCalled();
    update();
    expect(says(5)[2]).toBe('Nochmal tippen!');
    expect(card(5).classList.contains('confirm')).toBe(true);
    expect(card(6).classList.contains('confirm')).toBe(false);
    card(5).click();
    expect(on.sell.mock.calls).toEqual([[5]]);
    update();
    expect(card(5).classList.contains('confirm')).toBe(false);
    // The next sale asks again.
    card(5).click();
    expect(on.sell).toHaveBeenCalledTimes(1);
  });

  it('forgets the question after three seconds, for another animal, or on another tab', () => {
    const { view, on, card, says, update } = market();
    card(5).click();
    vi.advanceTimersByTime(3000);
    update();
    expect(says(5)[2]).toBe('Nochmal tippen!');
    vi.advanceTimersByTime(1);
    update();
    expect(says(5)[2]).toBe('🪙 10');
    card(5).click();
    expect(on.sell).not.toHaveBeenCalled();
    card(6).click();
    expect(on.sell).not.toHaveBeenCalled();
    update();
    expect([says(5)[2], says(6)[2]]).toEqual(['🪙 10', 'Nochmal tippen!']);
    view.showTab('sell');
    update();
    card(6).click();
    expect(on.sell).not.toHaveBeenCalled();
  });

  it('a second tap just in time still sells, one too late does not', () => {
    const { on, card } = market();
    card(5).click();
    vi.advanceTimersByTime(3000);
    card(5).click();
    expect(on.sell).toHaveBeenCalledTimes(1);
    card(6).click();
    vi.advanceTimersByTime(3001);
    card(6).click();
    expect(on.sell).toHaveBeenCalledTimes(1);
  });

  it('says so when there is nothing to sell, and fills up again', () => {
    const { game, $, all, update } = market();
    const animals = game.state.animals;
    game.state.animals = [];
    update();
    expect(all('.sell-item')).toEqual([]);
    expect($('.sell-list').innerHTML).toBe('<p class="sell-empty">Noch keine Tiere zum Verkaufen.</p>');
    game.state.animals = animals;
    update();
    expect(all('.sell-item')).toHaveLength(3);
    expect(all('.sell-empty')).toEqual([]);
  });

  it('an empty aquarium says so right away', () => {
    const { view, all, update } = open();
    view.openShop();
    view.showTab('sell');
    update();
    expect(all('.sell-empty')).toHaveLength(1);
  });
});

describe('the menu', () => {
  it('asks before it starts a new game', () => {
    const { view, on, $ } = open();
    view.openMenu();
    const menu = $('.menu') as HTMLDialogElement;
    const question = $('.menu .confirm');
    expect([menu.open, view.dialogOpen, question.hidden]).toEqual([true, true, true]);
    $('[data-action="new-game"]').click();
    expect(question.hidden).toBe(false);
    $('[data-action="cancel-new"]').click();
    expect([question.hidden, menu.open]).toEqual([true, true]);
    expect(on.newGame).not.toHaveBeenCalled();
    $('[data-action="new-game"]').click();
    $('[data-action="confirm-new"]').click();
    expect(on.newGame).toHaveBeenCalledTimes(1);
    expect([question.hidden, menu.open, view.dialogOpen]).toEqual([true, false, false]);
  });

  it('forgets an unanswered question when it opens again', () => {
    const { view, $ } = open();
    view.openMenu();
    $('[data-action="new-game"]').click();
    view.openMenu();
    expect($('.menu .confirm').hidden).toBe(true);
  });

  it('only one window is open at a time, and closing says whether there was one', () => {
    const { view, $ } = open();
    const windows = () => ['.shop', '.menu'].map((name) => ($(name) as HTMLDialogElement).open);
    view.openShop();
    view.openMenu();
    expect(windows()).toEqual([false, true]);
    view.openShop();
    expect(windows()).toEqual([true, false]);
    expect(view.closeDialogs()).toBe(true);
    expect(windows()).toEqual([false, false]);
    expect(view.closeDialogs()).toBe(false);
    view.openMenu();
    expect(view.closeDialogs()).toBe(true);
    expect(windows()).toEqual([false, false]);
  });
});
