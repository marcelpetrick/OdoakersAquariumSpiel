// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { SHARK, SHOP } from '../core/balance';
import { sellable, sellableSharks, valueOf } from '../core/money';
import { blocker, priceOf, type ShopItem } from '../core/shop';
import type { Animal, GameState } from '../core/state';
import { keyFor, type Command } from '../logic/hotkeys';
import { type Hint, type HudModel } from '../logic/hud';
import { t, type TextKey } from '../logic/i18n';
import { el, query } from './dom';

/** The big buttons at the bottom: picture, word and hotkey. */
const ACTIONS: { command: Command; icon: string; label: TextKey; stock?: keyof HudModel['stock'] }[] = [
  { command: 'feed', icon: '🟤', label: 'btn.feed', stock: 'pellet' },
  { command: 'treat', icon: '🥖', label: 'btn.treat', stock: 'treat' },
  { command: 'red', icon: '🔴', label: 'btn.red', stock: 'red' },
  { command: 'blue', icon: '🔵', label: 'btn.blue', stock: 'blue' },
  { command: 'clean', icon: '🧽', label: 'btn.clean' },
  { command: 'water', icon: '🪣', label: 'btn.water' },
  { command: 'shop', icon: '🛒', label: 'btn.shop' },
];

const SHOP_SECTIONS: { title: TextKey; items: ShopItem[] }[] = [
  { title: 'shop.food', items: ['pellet', 'treat', 'red', 'blue'] },
  { title: 'shop.eggs', items: ['crabEgg', 'fishEgg', 'turtleEgg'] },
  { title: 'shop.decor', items: ['plant', 'rock', 'shell', 'chest', 'castle'] },
  { title: 'shop.tanks', items: ['tank'] },
];

/** Shop pictures: emoji for most, painted eggs that look exactly like the ones in the tank. */
function itemIcon(item: ShopItem): HTMLElement {
  const eggs: Partial<Record<ShopItem, string>> = { crabEgg: 'crab', fishEgg: 'fish', turtleEgg: 'turtle' };
  const egg = eggs[item];
  if (egg) return el('span', { class: `egg egg-${egg}`, 'aria-hidden': 'true' });
  const emoji: Partial<Record<ShopItem, string>> = {
    pellet: '🟤',
    treat: '🥖',
    red: '🔴',
    blue: '🔵',
    plant: '🌿',
    rock: '🪨',
    shell: '🐚',
    chest: '🧰',
    castle: '🏰',
    tank: '🐠',
  };
  return el('span', { class: 'icon', 'aria-hidden': 'true' }, emoji[item] ?? '');
}

const ANIMAL_ICONS: Record<Animal['species'], string> = { crab: '🦀', fish: '🐟', turtle: '🐢' };
/**
 * A painted crab instead of the 🦀 emoji, whose colour differs per device and cannot show light red
 * (nice) versus red (thief). CSS colours it from the card's `data-temper`, like the crab in the tank.
 */
const CRAB_SVG =
  '<svg viewBox="0 0 48 36" width="44" height="34" fill="currentColor">' +
  '<g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 24 5 30M14 27 9 33M36 24l7 6M34 27l5 6M15 18 9 11M33 18l6-7"/></g>' +
  '<path d="M9 13a6 6 0 1 1 3-9l-4 4z"/><path d="M39 13a6 6 0 1 0-3-9l4 4z"/>' +
  '<ellipse cx="24" cy="22" rx="13" ry="9"/>' +
  '<g fill="#fff"><circle cx="19" cy="15" r="4"/><circle cx="29" cy="15" r="4"/></g>' +
  '<g fill="#222"><circle cx="19.5" cy="15.5" r="2"/><circle cx="29.5" cy="15.5" r="2"/></g>' +
  '<g class="brows" stroke="#222" stroke-width="2" stroke-linecap="round"><path d="M15 9l7 3M33 9l-7 3"/></g>' +
  '<circle cx="16" cy="23" r="2.5" fill="#ff8fb1"/><circle cx="32" cy="23" r="2.5" fill="#ff8fb1"/>' +
  '</svg>';

function animalIcon(species: Animal['species']): HTMLElement {
  const icon = el('span', { class: 'icon', 'aria-hidden': 'true' }, species === 'crab' ? '' : ANIMAL_ICONS[species]);
  if (species === 'crab') icon.innerHTML = CRAB_SVG;
  return icon;
}

function animalName(animal: Animal): string {
  return animal.species === 'crab' ? t(animal.temper === 'thief' ? 'animal.crabThief' : 'animal.crabNice') : t(`animal.${animal.species}`);
}
function withBadge(button: HTMLButtonElement): HTMLButtonElement {
  button.append(el('span', { class: 'badge' }));
  return button;
}

/** A first tap on "sell" only asks; a second tap within this time sells. */
const CONFIRM_MS = 3000;

function meter(name: string, icon: string, label: TextKey): HTMLElement {
  return el(
    'div',
    { class: 'meter', 'data-meter': name, title: t(label), role: 'meter', 'aria-label': t(label), 'aria-valuemin': 0, 'aria-valuemax': 100 },
    el('span', { class: 'icon', 'aria-hidden': 'true' }, icon),
    el('span', { class: 'bar' }, el('span', { class: 'fill' })),
  );
}

/**
 * The HTML layer over the 3D scene: status bar, warnings, hints, action buttons, shop and menu.
 * It only shows state and reports commands; the app decides what they do.
 */
export class View {
  private readonly root: HTMLElement;
  private readonly hints: HTMLElement;
  private readonly shop: HTMLDialogElement;
  private readonly menu: HTMLDialogElement;
  private lastWarnings = '';
  private lastCoins: number | null = null;
  /** Ids of the animals the sell list shows; null forces a rebuild (an empty tank is '' too). */
  private sellIds: string | null = null;
  private confirming: { id: number; until: number } | null = null;

  constructor(
    host: HTMLElement,
    private readonly onCommand: (command: Command) => void,
    private readonly onBuy: (item: ShopItem) => void,
    private readonly onNewGame: () => void,
    private readonly onSell: (id: number) => void,
  ) {
    this.root = host;
    this.hints = el('div', { class: 'hints', 'aria-live': 'polite' });
    this.shop = this.buildShop();
    this.menu = this.buildMenu();
    host.append(
      this.buildTop(),
      el('div', { class: 'warnings', 'aria-live': 'polite' }),
      this.hints,
      this.buildTankNav(),
      this.buildActions(),
      this.shop,
      this.menu,
    );
  }

  private button(command: Command, icon: string, label: string, extraClass = ''): HTMLButtonElement {
    const key = keyFor(command);
    const round = extraClass.includes('round');
    // A button with a visible label takes its accessible name from that label (WCAG 2.5.3, label in
    // name); only the round icon buttons need an aria-label.
    const button = el(
      'button',
      {
        type: 'button',
        class: `btn ${extraClass}`.trim(),
        'data-cmd': command,
        'aria-label': round ? label : undefined,
        title: key ? `${label} (${key})` : label,
      },
      el('span', { class: 'icon', 'aria-hidden': 'true' }, icon),
      round ? null : el('span', { class: 'label' }, label),
      key && !round ? el('kbd', { 'aria-hidden': 'true' }, key) : null,
    );
    button.addEventListener('click', () => {
      this.onCommand(command);
    });
    return button;
  }

  private buildTop(): HTMLElement {
    return el(
      'header',
      { class: 'top' },
      el(
        'div',
        { class: 'status' },
        el(
          'div',
          { class: 'coins', title: t('hud.coins') },
          el('span', { class: 'icon', 'aria-hidden': 'true' }, '🪙'),
          el('span', { class: 'value', 'data-testid': 'coins' }, '0'),
        ),
        el(
          'div',
          { class: 'allowance', role: 'progressbar', 'aria-label': t('hud.allowance'), title: t('hud.allowance'), 'aria-valuemin': 0, 'aria-valuemax': 100 },
          el('span', { class: 'fill' }),
        ),
        meter('clean', '🧽', 'hud.clean'),
        meter('water', '💧', 'hud.water'),
        meter('happy', '😊', 'hud.happy'),
      ),
      el(
        'div',
        { class: 'tools' },
        this.button('zoomOut', '➖', t('btn.zoomOut'), 'round'),
        this.button('zoomIn', '➕', t('btn.zoomIn'), 'round'),
        this.button('mute', '🔊', t('btn.soundOff'), 'round'),
        this.button('menu', '☰', t('btn.menu'), 'round'),
      ),
    );
  }

  /** Arrows to the aquarium on the left and right (F-32), shown once there is more than one. */
  private buildTankNav(): HTMLElement {
    return el(
      'nav',
      { class: 'tank-nav', hidden: true },
      withBadge(this.button('prevTank', '◀', t('btn.prevTank'), 'round big')),
      el('span', { class: 'tank-label', 'aria-live': 'polite' }),
      withBadge(this.button('nextTank', '▶', t('btn.nextTank'), 'round big')),
    );
  }

  private buildActions(): HTMLElement {
    const bar = el('nav', { class: 'actions' });
    for (const action of ACTIONS) {
      const button = this.button(action.command, action.icon, t(action.label));
      if (action.stock) button.append(el('span', { class: 'badge', 'data-stock': action.stock }, '0'));
      bar.append(button);
    }
    return bar;
  }

  private buildShop(): HTMLDialogElement {
    const body = el('div', { class: 'shop-body' });
    for (const section of SHOP_SECTIONS) {
      const grid = el('div', { class: 'shop-grid' });
      for (const item of section.items) {
        const offer: { price: number; amount?: number } = SHOP[item];
        const amount = offer.amount ?? 1;
        const name = amount > 1 ? `${t(`shop.${item}`)} ×${amount}` : t(`shop.${item}`);
        // The amount sits in the corner (absolutely positioned) but follows the name in the DOM, so the
        // visible text reads in the same order as the accessible name (WCAG 2.5.3, label in name).
        const card = el(
          'button',
          { type: 'button', class: 'shop-item', 'data-item': item, 'aria-label': `${name}: ${SHOP[item].price} ${t('hud.coins')}` },
          itemIcon(item),
          el('span', { class: 'name' }, t(`shop.${item}`)),
          amount > 1 ? el('span', { class: 'amount' }, `×${amount}`) : null,
          el('span', { class: 'price' }, `🪙 ${SHOP[item].price}`),
        );
        card.addEventListener('click', () => {
          this.onBuy(item);
        });
        grid.append(card);
      }
      body.append(el('h3', {}, t(section.title)), grid);
    }
    const sell = el('div', { class: 'sell-body', hidden: true }, el('p', { class: 'sell-hint' }, t('sell.hint')), el('div', { class: 'sell-list' }));
    const tabs = el('div', { class: 'tabs', role: 'tablist' });
    for (const [tab, label, icon] of [
      ['buy', t('shop.buy'), '🛍️'],
      ['sell', t('shop.sell'), '💰'],
    ] as const) {
      const button = el(
        'button',
        { type: 'button', class: 'tab', role: 'tab', 'data-tab': tab, 'aria-selected': tab === 'buy' ? 'true' : 'false' },
        `${icon} ${label}`,
      );
      button.addEventListener('click', () => {
        this.showTab(tab);
      });
      tabs.append(button);
    }
    return el(
      'dialog',
      { class: 'panel shop', 'aria-label': t('shop.title') },
      el(
        'div',
        { class: 'panel-head' },
        el('h2', {}, `🛒 ${t('shop.title')}`),
        el('span', { class: 'wallet' }, '🪙 ', el('span', { 'data-testid': 'shop-coins' }, '0')),
      ),
      tabs,
      body,
      sell,
      this.closeButton(t('shop.close')),
    );
  }

  /** Switch the shop between buying and selling. */
  showTab(tab: 'buy' | 'sell'): void {
    for (const button of this.shop.querySelectorAll<HTMLElement>('.tab')) button.setAttribute('aria-selected', String(button.dataset.tab === tab));
    query('.shop-body', this.shop).hidden = tab !== 'buy';
    query('.sell-body', this.shop).hidden = tab !== 'sell';
    this.sellIds = null;
    this.confirming = null;
  }

  /** One card per own animal with its price; rebuilt only when the set of animals changes. */
  private updateSellList(state: GameState): void {
    const animals = sellable(state);
    const sharks = sellableSharks(state);
    const list = query('.sell-list', this.shop);
    const ids = [...sharks, ...animals].map((a) => a.id).join(',');
    if (ids !== this.sellIds) {
      this.sellIds = ids;
      const card = (id: number, species: Animal['species'] | 'shark', icon: HTMLElement): HTMLElement => {
        const button = el(
          'button',
          { type: 'button', class: 'shop-item sell-item', 'data-animal': id, 'data-species': species },
          icon,
          el('span', { class: 'name' }),
          el('span', { class: 'info' }),
          el('span', { class: 'price' }),
        );
        button.addEventListener('click', () => {
          this.tapSell(id);
        });
        return button;
      };
      list.replaceChildren(
        ...(ids === ''
          ? [el('p', { class: 'sell-empty' }, t('sell.empty'))]
          : [
              // A shark floating belly up is shown upside down, like in the tank.
              ...sharks.map((shark) => card(shark.id, 'shark', el('span', { class: 'icon belly-up', 'aria-hidden': 'true' }, '🦈'))),
              ...animals.map((animal) => card(animal.id, animal.species, animalIcon(animal.species))),
            ]),
      );
    }
    const now = Date.now();
    if (this.confirming && this.confirming.until < now) this.confirming = null;
    const show = (id: number, name: string, info: string, price: number): HTMLElement => {
      // No aria-label: the card's name is its visible text, so a screen reader also hears the age, the
      // food eaten and the "tap again" confirmation (WCAG 2.5.3, label in name).
      const card = query(`[data-animal="${id}"]`, list);
      const confirm = this.confirming?.id === id;
      card.classList.toggle('confirm', confirm);
      query('.name', card).textContent = name;
      query('.info', card).textContent = info;
      query('.price', card).textContent = confirm ? t('sell.confirm') : `🪙 ${price}`;
      return card;
    };
    for (const shark of sharks) show(shark.id, t('animal.shark'), '🙃', SHARK.value);
    for (const animal of animals) {
      const info = `${animal.mood === 'happy' ? '' : '😢 '}⏱ ${t('sell.age', { minutes: Math.floor(animal.age / 60) })} · 🍽 ${animal.eaten}`;
      const card = show(animal.id, animalName(animal), info, valueOf(animal));
      card.classList.toggle('sad', animal.mood !== 'happy');
      // Own crabs change their mind now and then, so their colour follows every frame.
      card.dataset.temper = animal.temper;
    }
  }

  private tapSell(id: number): void {
    if (this.confirming?.id === id && this.confirming.until >= Date.now()) {
      this.confirming = null;
      this.onSell(id);
      return;
    }
    this.confirming = { id, until: Date.now() + CONFIRM_MS };
  }

  private buildMenu(): HTMLDialogElement {
    const confirm = el(
      'div',
      { class: 'confirm', hidden: true },
      el('p', {}, t('menu.confirm')),
      el('button', { type: 'button', class: 'btn danger', 'data-action': 'confirm-new' }, t('menu.yes')),
      el('button', { type: 'button', class: 'btn', 'data-action': 'cancel-new' }, t('menu.no')),
    );
    const newGame = el('button', { type: 'button', class: 'btn', 'data-action': 'new-game' }, `🥚 ${t('menu.newGame')}`);
    newGame.addEventListener('click', () => {
      confirm.hidden = false;
    });
    query('[data-action="cancel-new"]', confirm).addEventListener('click', () => {
      confirm.hidden = true;
    });
    query('[data-action="confirm-new"]', confirm).addEventListener('click', () => {
      confirm.hidden = true;
      this.menu.close();
      this.onNewGame();
    });
    return el(
      'dialog',
      { class: 'panel menu', 'aria-label': t('menu.title') },
      el('div', { class: 'panel-head' }, el('h2', {}, `🐠 ${t('title')}`)),
      newGame,
      confirm,
      el('p', { class: 'keys' }, t('menu.hotkeys')),
      this.closeButton(t('menu.close')),
    );
  }

  private closeButton(label: string): HTMLButtonElement {
    const button = el('button', { type: 'button', class: 'btn close', 'data-action': 'close' }, `✔ ${label}`);
    button.addEventListener('click', () => {
      this.closeDialogs();
    });
    return button;
  }

  openShop(): void {
    this.closeDialogs();
    this.showTab('buy');
    this.shop.showModal();
  }

  openMenu(): void {
    this.closeDialogs();
    query('.confirm', this.menu).hidden = true;
    this.menu.showModal();
  }

  /** Returns true when a dialog was open. */
  closeDialogs(): boolean {
    const open = this.shop.open || this.menu.open;
    if (this.shop.open) this.shop.close();
    if (this.menu.open) this.menu.close();
    return open;
  }

  get dialogOpen(): boolean {
    return this.shop.open || this.menu.open;
  }

  setMuted(muted: boolean): void {
    const button = query('[data-cmd="mute"]', this.root);
    query('.icon', button).textContent = muted ? '🔇' : '🔊';
    const label = muted ? t('btn.soundOn') : t('btn.soundOff');
    button.setAttribute('aria-label', label);
    button.title = `${label} (M)`;
  }

  update(model: HudModel, state: GameState): void {
    query('[data-testid="coins"]', this.root).textContent = String(model.coins);
    if (this.lastCoins !== null && model.coins > this.lastCoins) this.celebrateCoins(model.coins - this.lastCoins);
    this.lastCoins = model.coins;
    query('[data-testid="shop-coins"]', this.root).textContent = String(model.coins);
    for (const [name, value] of [
      ['clean', model.clean],
      ['water', model.water],
      ['happy', model.happy],
    ] as const) {
      const meterEl = query(`[data-meter="${name}"]`, this.root);
      const percent = Math.round(value * 100);
      meterEl.setAttribute('aria-valuenow', String(percent));
      meterEl.classList.toggle('low', value < 0.35);
      query('.fill', meterEl).style.width = `${percent}%`;
    }
    for (const food of ['pellet', 'treat', 'red', 'blue'] as const) {
      const badge = query(`[data-stock="${food}"]`, this.root);
      badge.textContent = String(model.stock[food]);
      badge.classList.toggle('empty', model.stock[food] === 0);
    }
    const warnings = [...model.warnings, ...model.calling].join(',');
    if (warnings !== this.lastWarnings) {
      this.lastWarnings = warnings;
      query('.warnings', this.root).replaceChildren(
        ...model.warnings.map((key) => el('span', { class: 'warning', 'data-warning': key }, `⚠️ ${t(key)}`)),
        ...model.calling.map((n) => el('span', { class: 'warning', 'data-warning': 'warn.otherTank' }, `⚠️ ${t('warn.otherTank', { n })}`)),
      );
    }
    this.updateTankNav(model);
    const allowance = query('.allowance', this.root);
    allowance.setAttribute('aria-valuenow', String(Math.round(model.allowance * 100)));
    query('.fill', allowance).style.width = `${model.allowance * 100}%`;
    if (this.shop.open) {
      this.updateSellList(state);
      for (const card of this.shop.querySelectorAll<HTMLButtonElement>('.shop-body .shop-item')) {
        const item = card.dataset.item as ShopItem;
        card.disabled = blocker(state, item) !== null;
        if (item === 'tank') {
          const price = priceOf(item, state);
          query('.price', card).textContent = `🪙 ${price}`;
          card.setAttribute('aria-label', `${t('shop.tank')}: ${price} ${t('hud.coins')}`);
        }
      }
    }
  }

  /** Which aquarium is in view; an arrow towards one that needs help blinks. */
  private updateTankNav(model: HudModel): void {
    const nav = query('.tank-nav', this.root);
    nav.hidden = model.tank.count < 2;
    if (nav.hidden) return;
    const { index, count } = model.tank;
    // Only on a change: the label is read out (aria-live), and a new text node would be read again.
    const label = query('.tank-label', nav);
    const text = t('hud.tank', { n: index + 1, count });
    if (label.textContent !== text) label.textContent = text;
    const prev = query('[data-cmd="prevTank"]', nav) as HTMLButtonElement;
    const next = query('[data-cmd="nextTank"]', nav) as HTMLButtonElement;
    prev.disabled = index === 0;
    next.disabled = index === count - 1;
    // Each arrow shows the number of the aquarium it leads to.
    query('.badge', prev).textContent = String(index);
    query('.badge', next).textContent = String(index + 2);
    prev.classList.toggle(
      'calling',
      model.calling.some((n) => n - 1 < index),
    );
    next.classList.toggle(
      'calling',
      model.calling.some((n) => n - 1 > index),
    );
  }

  /** The coin counter hops and a "+N" floats up from it. */
  private celebrateCoins(amount: number): void {
    const coins = query('.coins', this.root);
    coins.classList.remove('bump');
    coins.getBoundingClientRect();
    coins.classList.add('bump');
    const plus = el('span', { class: 'plus', 'aria-hidden': 'true' }, `+${amount}`);
    coins.append(plus);
    window.setTimeout(() => {
      plus.remove();
    }, 900);
  }

  /** A short message that fades away on its own. */
  showHint(hint: Hint): void {
    const node = el('div', { class: `hint ${hint.tone}` }, hint.text);
    this.hints.prepend(node);
    while (this.hints.children.length > 3) this.hints.lastElementChild?.remove();
    window.setTimeout(() => {
      node.classList.add('gone');
      window.setTimeout(() => {
        node.remove();
      }, 400);
    }, 3200);
  }

  /** Point at the shop button, e.g. when food ran out. */
  nudgeShop(): void {
    const button = query('[data-cmd="shop"]', this.root);
    // Restart the animation even when it is still running.
    button.classList.remove('nudge');
    button.getBoundingClientRect();
    button.classList.add('nudge');
  }
}
