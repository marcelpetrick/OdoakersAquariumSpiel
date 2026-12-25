// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * The parts of a browser that happy-dom does not have, as recordings the tests can read:
 * a 2D canvas that writes down what is painted on it, and the reduced motion preference.
 *
 * Import this before anything from `src/render`: `kit.ts` asks for the motion preference once, when
 * it is loaded.
 */

const motion = { matches: false };

Object.defineProperty(globalThis, 'matchMedia', {
  configurable: true,
  value: (query: string) => {
    if (query !== '(prefers-reduced-motion: reduce)') throw new Error(`unexpected media query: ${query}`);
    return motion;
  },
});

/** Pretend the device asks for less motion, or not. */
export function reduceMotion(on: boolean): void {
  motion.matches = on;
}

/** Numbers short enough to read and free of the last digits that differ between processors. */
export function short(value: number): number {
  const rounded = Math.round(value * 1000) / 1000;
  return rounded === 0 ? 0 : rounded;
}

function show(value: unknown): string {
  if (typeof value === 'number') return String(short(value));
  return typeof value === 'object' && value !== null ? '[gradient]' : String(value);
}

const paintings = new WeakMap<HTMLCanvasElement, string[]>();

/** What was painted on a canvas, one line per call or property. */
export function painted(canvas: HTMLCanvasElement): string[] {
  return paintings.get(canvas) ?? [];
}

function recorder(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const log = paintings.get(canvas) ?? [];
  paintings.set(canvas, log);
  const call =
    (name: string) =>
    (...args: unknown[]): unknown => {
      log.push(`${name}(${args.map(show).join(', ')})`);
      return name === 'createLinearGradient' ? { addColorStop: call('addColorStop') } : undefined;
    };
  return new Proxy({} as CanvasRenderingContext2D, {
    get: (_, name) => (name === 'canvas' ? canvas : call(String(name))),
    set: (_, name, value) => {
      log.push(`${String(name)} = ${show(value)}`);
      return true;
    },
  });
}

if (typeof HTMLCanvasElement !== 'undefined') {
  const contexts = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value(this: HTMLCanvasElement) {
      const context = contexts.get(this) ?? recorder(this);
      contexts.set(this, context);
      return context;
    },
  });
}
