// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import './support/browser';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  document.body.innerHTML = '<canvas id="stage"></canvas><div id="ui"></div>';
  delete window.__aquarium;
});

afterEach(() => {
  history.replaceState(null, '', '/');
  document.body.replaceChildren();
  vi.doUnmock('@babylonjs/core/Engines/engine');
  vi.restoreAllMocks();
});

function withoutWebGl(): void {
  vi.doMock('@babylonjs/core/Engines/engine', () => ({
    Engine: function () {
      throw new Error('WebGL not supported');
    },
  }));
}

it('starts the game on the page', async () => {
  vi.doMock('@babylonjs/core/Engines/engine', async () => ({ Engine: (await import('./support/engine')).TestEngine }));
  await import('../src/main');
  const { TestEngine } = await import('./support/engine');
  expect(TestEngine.latest.created[0]).toBe(document.querySelector('#stage'));
  // The render loop runs: a frame builds the first aquarium.
  TestEngine.latest.frame();
  expect(window.__aquarium?.counts().tanks).toBe(1);
  expect(document.querySelectorAll('#ui [data-cmd]').length).toBeGreaterThan(10);
  expect(document.querySelector('.fallback')).toBeNull();
});

it('says so kindly when the device cannot draw 3D', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  withoutWebGl();
  await import('../src/main');
  expect(document.querySelector('#ui')?.innerHTML).toBe(
    '<div class="fallback"><p>🐠</p><p>Dieses Gerät kann das Aquarium leider nicht zeigen. Bitte probiere einen anderen Browser.</p></div>',
  );
  expect(log).toHaveBeenCalledWith(new Error('WebGL not supported'));
});

it('says it in English, too', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  history.replaceState(null, '', '/?lang=en');
  withoutWebGl();
  await import('../src/main');
  expect(document.querySelector('.fallback')?.textContent).toBe('🐠This device cannot show the aquarium, sorry. Please try another browser.');
});
