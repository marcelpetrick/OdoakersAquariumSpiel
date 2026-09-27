// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/** Everything a button or a key can ask for. */
export type Command =
  'blue' | 'clean' | 'close' | 'feed' | 'menu' | 'mute' | 'nextTank' | 'prevTank' | 'red' | 'shop' | 'treat' | 'water' | 'zoomIn' | 'zoomOut';

/**
 * The game is played by touch; these keys are a shortcut on a computer. Letters follow the German
 * words (F Füttern, L Leckerli, R Rot, H Hai, P Putzen, W Wasser, E Einkaufen, M Mute); the arrow
 * keys look at the aquarium to the left or right.
 */
export const HOTKEYS: Readonly<Record<string, Command>> = {
  f: 'feed',
  l: 'treat',
  r: 'red',
  h: 'blue',
  p: 'clean',
  w: 'water',
  e: 'shop',
  m: 'mute',
  '+': 'zoomIn',
  '=': 'zoomIn',
  '-': 'zoomOut',
  escape: 'close',
  arrowleft: 'prevTank',
  arrowright: 'nextTank',
};

/** The key shown on each button. */
export function keyFor(command: Command): string | undefined {
  const key = Object.keys(HOTKEYS).find((k) => HOTKEYS[k] === command);
  const names: Record<string, string> = { escape: 'Esc', arrowleft: '←', arrowright: '→' };
  return key === undefined ? undefined : (names[key] ?? key.toUpperCase());
}

export interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

/** The command for a key press, ignoring browser shortcuts such as Ctrl+R. */
export function commandFor(event: KeyPress): Command | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  return HOTKEYS[event.key.toLowerCase()] ?? null;
}
