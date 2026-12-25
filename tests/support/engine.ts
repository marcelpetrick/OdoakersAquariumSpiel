// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Stands in for Babylon's `Engine` where the code under test creates the engine itself (`World`,
 * `App`): it computes everything, draws nothing, and draws a frame only when the test asks. Use it
 * with
 *
 *   vi.mock('@babylonjs/core/Engines/engine', async () => ({ Engine: (await import('../support/engine')).TestEngine }));
 */
import './quiet';
import { NullEngine, NullEngineOptions } from '@babylonjs/core/Engines/nullEngine';

export class TestEngine extends NullEngine {
  /** The most recently created engine. */
  static latest: TestEngine;
  readonly created: unknown[];
  resized = 0;
  /** The asked scaling; NullEngine itself always answers 1. */
  scaling = 1;
  private loop: (() => void) | null = null;

  constructor(...args: unknown[]) {
    super(Object.assign(new NullEngineOptions(), { renderWidth: 1280, renderHeight: 720 }));
    this.created = args;
    TestEngine.latest = this;
  }

  override runRenderLoop(draw: () => void): void {
    this.loop = draw;
  }

  override resize(): void {
    this.resized++;
  }

  override setHardwareScalingLevel(level: number): void {
    this.scaling = level;
  }

  /** Draw one frame, as the browser would. */
  frame(): void {
    if (!this.loop) throw new Error('the render loop has not started');
    this.loop();
  }
}
