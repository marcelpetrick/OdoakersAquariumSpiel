// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { ALLOWANCE, SAD_AT } from '../core/balance';
import type { GameEvent } from '../core/events';
import type { GameState, Tank } from '../core/state';
import { t, type TextKey } from './i18n';

/** What the status bar shows, derived from the game state. Meters run from 0 (bad) to 1 (good). */
export interface HudModel {
  coins: number;
  stock: { pellet: number; treat: number; red: number; blue: number };
  clean: number;
  water: number;
  /** Share of the player's animals that are happy; 1 when there are none yet. */
  happy: number;
  warnings: TextKey[];
  /** Progress towards the next coin of pocket money, 0 to 1. */
  allowance: number;
  /** Which aquarium is in view (0-based) and how many there are (F-32). */
  tank: { index: number; count: number };
  /** Numbers (1-based) of the other aquariums that have a warning, so help can be sent there. */
  calling: number[];
}

/** What is wrong in one aquarium, most urgent first. */
function warningsOf(state: Tank): TextKey[] {
  const pets = state.animals.filter((a) => !a.wild && a.deadFor === null);
  const warnings: TextKey[] = [];
  if (pets.some((a) => a.mood === 'verySad')) warnings.push('warn.verySad');
  if (pets.some((a) => a.hunger >= SAD_AT)) warnings.push('warn.hungry');
  if (Math.max(state.care.glass, state.care.sand) >= SAD_AT) warnings.push('warn.dirty');
  if (state.care.water >= SAD_AT) warnings.push('warn.murky');
  if (state.sharks.some((s) => s.poisoned === null)) warnings.push('warn.shark');
  return warnings;
}

export function hudModel(state: GameState): HudModel {
  const pets = state.animals.filter((a) => !a.wild && a.deadFor === null);
  const calling = state.tanks.flatMap((tank, i) => (i !== state.active && warningsOf(tank).length > 0 ? [i + 1] : []));
  return {
    coins: state.coins,
    stock: { ...state.stock },
    clean: 1 - Math.max(state.care.glass, state.care.sand),
    water: 1 - state.care.water,
    happy: pets.length === 0 ? 1 : pets.filter((a) => a.mood === 'happy').length / pets.length,
    warnings: warningsOf(state),
    allowance: Math.min(1, state.allowance / ALLOWANCE.seconds),
    tank: { index: state.active, count: state.tanks.length },
    calling,
  };
}

type Tone = 'bad' | 'good' | 'info';

export interface Hint {
  text: string;
  tone: Tone;
}

/**
 * A short message for an event worth telling the player about, or null. Events from an aquarium
 * other than the one in view (`active`) say which aquarium they come from.
 */
export function hintFor(event: GameEvent, active = 0): Hint | null {
  const hint = plainHint(event);
  if (!hint || event.tank === undefined || event.tank === active) return hint;
  return { ...hint, text: t('hint.inTank', { n: event.tank + 1, text: hint.text }) };
}

function plainHint(event: GameEvent): Hint | null {
  switch (event.type) {
    case 'hatched':
      return { text: t(`hatched.${event.species}`), tone: 'good' };
    case 'eggLaid':
      return { text: t('hint.eggLaid'), tone: 'good' };
    case 'noStock':
      return { text: t('hint.noStock', { food: t(`food.${event.food}`) }), tone: 'info' };
    case 'noShark':
      return { text: t('hint.noShark'), tone: 'info' };
    case 'noMoney':
      return { text: t('hint.noMoney'), tone: 'info' };
    case 'full':
      return { text: t(event.item === 'tank' ? 'hint.fullRoom' : 'hint.full'), tone: 'info' };
    case 'thiefArrived':
      return { text: t('hint.thief'), tone: 'bad' };
    case 'thievesFled':
      return event.count > 0 ? { text: t('hint.fled'), tone: 'good' } : null;
    case 'cleaned':
      return { text: t('hint.cleaned'), tone: 'good' };
    case 'waterChanged':
      return { text: t('hint.water'), tone: 'good' };
    case 'bought':
      return event.item === 'tank' ? { text: t('hint.tankBought'), tone: 'good' } : { text: t('hint.bought', { item: t(`shop.${event.item}`) }), tone: 'good' };
    case 'sold':
      return { text: t('hint.sold', { coins: event.coins }), tone: 'good' };
    case 'sharkArrived':
      return { text: t(event.hasBlue ? 'hint.shark' : 'hint.sharkShop'), tone: 'bad' };
    case 'sharkAte':
      return { text: t('hint.sharkAte'), tone: 'bad' };
    case 'sharkPoisoned':
      return { text: t('hint.sharkPoisoned'), tone: 'good' };
    case 'sharkDied':
      return { text: t('hint.sharkDied'), tone: 'good' };
    case 'sharkLeft':
      return { text: t('hint.sharkLeft'), tone: 'info' };
    case 'died':
      return { text: t(`died.${event.species}`), tone: 'bad' };
    default:
      return null;
  }
}
