// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * A Web Audio API that makes no sound but writes down what would be played. Install it with
 * `vi.stubGlobal('AudioContext', Speaker)`.
 */
import { short } from './browser';

class Param {
  value = 0;
  readonly plan: string[] = [];
  setValueAtTime(value: number, at: number): void {
    this.plan.push(`${short(value)} at ${short(at)}`);
  }
  exponentialRampToValueAtTime(value: number, at: number): void {
    this.plan.push(`glide to ${short(value)} by ${short(at)}`);
  }
}

class Node {
  readonly outputs: Node[] = [];
  constructor(readonly context: Speaker) {}
  connect(to: Node): Node {
    this.outputs.push(to);
    return to;
  }
}

export class Gain extends Node {
  readonly gain = new Param();
}

class Oscillator extends Node {
  type = '';
  readonly frequency = new Param();
  readonly times: string[] = [];
  start(at: number): void {
    this.times.push(`start ${short(at)}`);
  }
  stop(at: number): void {
    this.times.push(`stop ${short(at)}`);
  }
}

export class Filter extends Node {
  type = '';
  readonly frequency = new Param();
}

class Source extends Node {
  buffer: { samples: Float32Array } | null = null;
  started = false;
  start(): void {
    this.started = true;
  }
}

export class Speaker {
  static readonly made: Speaker[] = [];
  currentTime = 10;
  readonly sampleRate = 8000;
  readonly destination = new Node(this);
  readonly gains: Gain[] = [];
  readonly tones: Oscillator[] = [];
  readonly sources: Source[] = [];
  readonly filters: Filter[] = [];

  constructor() {
    Speaker.made.push(this);
  }

  private keep<T>(list: T[], node: T): T {
    list.push(node);
    return node;
  }
  createGain(): Gain {
    return this.keep(this.gains, new Gain(this));
  }
  createOscillator(): Oscillator {
    return this.keep(this.tones, new Oscillator(this));
  }
  createBufferSource(): Source {
    return this.keep(this.sources, new Source(this));
  }
  createBiquadFilter(): Filter {
    return this.keep(this.filters, new Filter(this));
  }
  createBuffer(channels: number, length: number, rate: number) {
    const samples = new Float32Array(length);
    return { channels, rate, samples, getChannelData: () => samples };
  }

  /** How many sounds were started so far. */
  get played(): number {
    return this.tones.length + this.sources.length;
  }
}
