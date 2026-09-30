// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { Audio, type Sound } from './audio';
import type { GameEvent } from './core/events';
import { Game } from './core/game';
import { AUTOSAVE_SECONDS, clearSave, loadGame, saveGame, type SaveStorage } from './core/save';
import type { ShopItem } from './core/shop';
import { createGame, type GameState, type Task } from './core/state';
import { commandFor, type Command } from './logic/hotkeys';
import { hintFor, hudModel } from './logic/hud';
import { languageFrom, setLanguage, t } from './logic/i18n';
import { World } from './render/world';
import { View } from './ui/view';

/** What the end-to-end tests can see and do, without waiting for real time to pass. */
interface TestHook {
  state(): GameState;
  advance(seconds: number): void;
  command(command: Command): void;
  buy(item: ShopItem): boolean;
  sell(id: number): number;
  save(): void;
  counts(): ReturnType<World['counts']>;
  distance(): number;
  /** Where the camera looks along the room, i.e. which aquarium is in view. */
  lookingAt(): number;
  hints(): string[];
}

declare global {
  interface Window {
    __aquarium?: TestHook;
  }
}

const TASKS: Partial<Record<Command, Task>> = { feed: 'feed', treat: 'treat', red: 'red', blue: 'blue', clean: 'clean', water: 'water' };

function availableStorage(): SaveStorage | null {
  try {
    return window.localStorage;
  } catch {
    // Some browsers deny access to the storage property itself.
    return null;
  }
}

function soundFor(event: GameEvent): Sound | null {
  switch (event.type) {
    case 'ate':
      return event.coins > 0 ? 'coin' : 'plop';
    case 'stolen':
      return 'plop';
    case 'hatched':
    case 'eggLaid':
      return 'hatch';
    case 'thiefArrived':
      return 'thief';
    case 'sharkArrived':
      return 'shark';
    case 'sharkAte':
      return 'gulp';
    case 'sharkPoisoned':
      return 'plop';
    case 'sharkDied':
      return 'bought';
    case 'thievesFled':
    case 'bought':
    case 'sold':
      return 'bought';
    case 'allowance':
      return 'coin';
    case 'taskStarted':
      return event.task === 'clean' ? 'scrub' : null;
    case 'waterChanged':
      return 'splash';
    case 'noStock':
    case 'noMoney':
    case 'full':
      return 'warn';
    case 'moodChanged':
      return event.mood === 'verySad' ? 'warn' : null;
    case 'died':
      return 'died';
    default:
      return null;
  }
}

/** Ties the rules, the 3D world, the HTML interface and the sounds together. */
export class App {
  private game: Game;
  private readonly world: World;
  private readonly view: View;
  private readonly audio = new Audio();
  private readonly storage: SaveStorage | null;
  private sinceSave = 0;
  private lastFrameAt: number | null = null;
  private readonly recentHints: string[] = [];

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    setLanguage(languageFrom(window.location.search));
    document.documentElement.lang = languageFrom(window.location.search);
    document.title = t('title');
    this.storage = availableStorage();
    this.game = new Game((this.storage ? loadGame(this.storage) : null) ?? createGame());
    this.world = new World(canvas);
    this.view = new View(
      ui,
      (command) => {
        this.command(command);
      },
      (item) => this.buy(item),
      () => {
        this.newGame();
      },
      (id) => {
        this.game.sell(id);
        this.handleEvents();
      },
    );
    this.view.setMuted(this.audio.isMuted);

    document.addEventListener('pointerdown', () => {
      this.audio.unlock();
    });
    window.addEventListener('keydown', (event) => {
      const command = commandFor(event);
      if (!command) return;
      if (this.view.dialogOpen && command !== 'close') return;
      event.preventDefault();
      this.audio.unlock();
      this.command(command);
    });
    window.addEventListener('resize', () => {
      this.world.engine.resize();
    });
    // Save when the page is hidden or closed, not only every few seconds.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.lastFrameAt = null;
        this.save();
      } else {
        this.lastFrameAt = performance.now();
      }
    });
    window.addEventListener('pagehide', () => {
      this.save();
    });

    window.__aquarium = {
      state: () => structuredClone(this.game.state),
      advance: (seconds) => {
        this.game.advance(seconds);
        this.handleEvents();
      },
      command: (command) => {
        this.command(command);
      },
      buy: (item) => this.buy(item),
      sell: (id) => {
        const coins = this.game.sell(id);
        this.handleEvents();
        return coins;
      },
      save: () => {
        this.save();
      },
      counts: () => this.world.counts(),
      distance: () => this.world.distance,
      lookingAt: () => this.world.lookingAt,
      hints: () => [...this.recentHints],
    };
  }

  start(): void {
    this.lastFrameAt = performance.now();
    this.world.engine.runRenderLoop(() => {
      // A hidden tab gets no frames: time in the aquarium only passes while someone watches.
      if (document.visibilityState === 'hidden') {
        this.lastFrameAt = null;
        return;
      }
      const now = performance.now();
      const dt = this.lastFrameAt === null ? 0 : Math.max(0, (now - this.lastFrameAt) / 1000);
      this.lastFrameAt = now;
      this.game.advance(dt);
      this.handleEvents();
      this.sinceSave += dt;
      if (this.sinceSave >= AUTOSAVE_SECONDS) this.save();
      this.view.update(hudModel(this.game.state), this.game.state);
      this.world.render(this.game.state, Math.min(dt, 0.1));
    });
  }

  private command(command: Command): void {
    this.audio.play('click');
    const task = TASKS[command];
    if (task) {
      this.game.request(task);
      this.handleEvents();
      return;
    }
    switch (command) {
      case 'shop':
        this.view.openShop();
        break;
      case 'menu':
        this.view.openMenu();
        break;
      case 'close':
        this.view.closeDialogs();
        break;
      case 'mute':
        this.view.setMuted(this.audio.toggleMute());
        break;
      case 'zoomIn':
        this.world.zoom('in');
        break;
      case 'zoomOut':
        this.world.zoom('out');
        break;
      case 'prevTank':
      case 'nextTank':
        // Not behind an open shop: what is bought or sold there belongs to the aquarium it was opened for.
        if (this.view.dialogOpen) break;
        this.game.show(this.game.state.active + (command === 'prevTank' ? -1 : 1));
        break;
    }
  }

  private buy(item: ShopItem): boolean {
    const bought = this.game.buy(item);
    this.handleEvents();
    return bought;
  }

  private handleEvents(): void {
    for (const event of this.game.drainEvents()) {
      const sound = soundFor(event);
      if (sound) this.audio.play(sound);
      if (event.type === 'noStock') this.view.nudgeShop();
      const hint = hintFor(event, this.game.state.active);
      if (!hint) continue;
      this.view.showHint(hint);
      this.recentHints.push(hint.text);
      if (this.recentHints.length > 20) this.recentHints.shift();
    }
  }

  private save(): void {
    this.sinceSave = 0;
    if (this.storage) saveGame(this.storage, this.game.state);
  }

  private newGame(): void {
    if (this.storage) clearSave(this.storage);
    this.game = new Game(createGame());
    this.world.reset();
    this.save();
  }
}
