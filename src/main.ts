// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import './ui/styles.css';
import { App } from './app';
import { languageFrom, setLanguage, t } from './logic/i18n';
import { el, query } from './ui/dom';

setLanguage(languageFrom(window.location.search));
try {
  new App(query('#stage') as HTMLCanvasElement, query('#ui')).start();
} catch (error) {
  // Without WebGL there is no aquarium; say so kindly instead of showing a blank page.
  console.error(error);
  query('#ui').replaceChildren(el('div', { class: 'fallback' }, el('p', {}, '🐠'), el('p', {}, t('error.noWebgl'))));
}
