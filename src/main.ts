// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import './ui/styles.css';
import { App } from './app';
import { query } from './ui/dom';

try {
  new App(query('#stage') as HTMLCanvasElement, query('#ui')).start();
} catch (error) {
  // Without WebGL there is no aquarium; say so kindly instead of showing a blank page.
  console.error(error);
  query('#ui').innerHTML =
    '<div class="fallback"><p>🐠</p><p>Dieses Gerät kann das Aquarium leider nicht zeigen.<br>Bitte probiere einen anderen Browser.</p></div>';
}
