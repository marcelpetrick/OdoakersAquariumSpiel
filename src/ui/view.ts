// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { SHOP } from '../core/balance';
import { blocker, type ShopItem } from '../core/shop';
import type { GameState } from '../core/state';
import { keyFor, type Command } from '../logic/hotkeys';
import { type Hint, type HudModel } from '../logic/hud';
import { t, type TextKey } from '../logic/i18n';
import { el, query } from './dom';

/** The big buttons at the bottom: picture, word and hotkey. */
const ACTIONS: { command: Command; icon: string; label: TextKey; stock?: 'pellet' | 'treat' | 'red' }[] = [
  { command: 'feed', icon: '🟤', label: 'btn.feed', stock: 'pellet' },
  { command: 'treat', icon: '🥖', label: 'btn.treat', stock: 'treat' },
  { command: 'red', icon: '🔴', label: 'btn.red', stock: 'red' },
  { command: 'clean', icon: '🧽', label: 'btn.clean' },
  { command: 'water', icon: '🪣', label: 'btn.water' },
  { command: 'shop', icon: '🛒', label: 'btn.shop' },
];

const SHOP_SECTIONS: { title: TextKey; items: ShopItem[] }[] = [
  { title: 'shop.food', items: ['pellet', 'treat', 'red'] },
  { title: 'shop.eggs', items: ['crabEgg', 'fishEgg', 'turtleEgg'] },
  { title: 'shop.decor', items: ['plant', 'rock', 'shell', 'chest', 'castle'] },
];

/** Shop pictures: emoji for most, painted eggs that look exactly like the ones in the tank. */
function itemIcon(item: ShopItem): HTMLElement {
  const eggs: Partial<Record<ShopItem, string>> = { crabEgg: 'crab', fishEgg: 'fish', turtleEgg: 'turtle' };
  const egg = eggs[item];
  if (egg) return el('span', { class: `egg egg-${egg}`, 'aria-hidden': 'true' });
  const emoji: Partial<Record<ShopItem, string>> = { pellet: '🟤', treat: '🥖', red: '🔴', plant: '🌿', rock: '🪨', shell: '🐚', chest: '🧰', castle: '🏰' };
  return el('span', { class: 'icon', 'aria-hidden': 'true' }, emoji[item] ?? '');
}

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

  constructor(
    host: HTMLElement,
    private readonly onCommand: (command: Command) => void,
    private readonly onBuy: (item: ShopItem) => void,
    private readonly onNewGame: () => void,
  ) {
    this.root = host;
    this.hints = el('div', { class: 'hints', 'aria-live': 'polite' });
    this.shop = this.buildShop();
    this.menu = this.buildMenu();
    host.append(this.buildTop(), el('div', { class: 'warnings', 'aria-live': 'polite' }), this.hints, this.buildActions(), this.shop, this.menu);
  }

  private button(command: Command, icon: string, label: string, extraClass = ''): HTMLButtonElement {
    const key = keyFor(command);
    const button = el(
      'button',
      { type: 'button', class: `btn ${extraClass}`.trim(), 'data-cmd': command, 'aria-label': label, title: key ? `${label} (${key})` : label },
      el('span', { class: 'icon', 'aria-hidden': 'true' }, icon),
      extraClass.includes('round') ? null : el('span', { class: 'label' }, label),
      key && !extraClass.includes('round') ? el('kbd', { 'aria-hidden': 'true' }, key) : null,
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
        const card = el(
          'button',
          { type: 'button', class: 'shop-item', 'data-item': item, 'aria-label': `${t(`shop.${item}`)}: ${SHOP[item].price} ${t('hud.coins')}` },
          itemIcon(item),
          el('span', { class: 'name' }, t(`shop.${item}`)),
          el('span', { class: 'price' }, `🪙 ${SHOP[item].price}`),
          amount > 1 ? el('span', { class: 'amount' }, `×${amount}`) : null,
        );
        card.addEventListener('click', () => {
          this.onBuy(item);
        });
        grid.append(card);
      }
      body.append(el('h3', {}, t(section.title)), grid);
    }
    const dialog = el(
      'dialog',
      { class: 'panel shop', 'aria-label': t('shop.title') },
      el(
        'div',
        { class: 'panel-head' },
        el('h2', {}, `🛒 ${t('shop.title')}`),
        el('span', { class: 'wallet' }, '🪙 ', el('span', { 'data-testid': 'shop-coins' }, '0')),
      ),
      body,
      this.closeButton(t('shop.close')),
    );
    return dialog;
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
    this.shop.showModal();
  }

  openMenu(): void {
    this.closeDialogs();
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
    for (const food of ['pellet', 'treat', 'red'] as const) {
      const badge = query(`[data-stock="${food}"]`, this.root);
      badge.textContent = String(model.stock[food]);
      badge.classList.toggle('empty', model.stock[food] === 0);
    }
    const warnings = model.warnings.join(',');
    if (warnings !== this.lastWarnings) {
      this.lastWarnings = warnings;
      query('.warnings', this.root).replaceChildren(...model.warnings.map((key) => el('span', { class: 'warning', 'data-warning': key }, `⚠️ ${t(key)}`)));
    }
    if (this.shop.open) {
      for (const card of this.shop.querySelectorAll<HTMLButtonElement>('.shop-item')) {
        const item = card.dataset.item as ShopItem;
        card.disabled = blocker(state, item) !== null;
      }
    }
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
