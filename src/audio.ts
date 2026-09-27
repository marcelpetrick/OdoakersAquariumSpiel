// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/** Every sound the game makes; all are synthesised, there are no audio files. */
export type Sound = 'bought' | 'click' | 'coin' | 'died' | 'gulp' | 'hatch' | 'plop' | 'scrub' | 'shark' | 'splash' | 'thief' | 'warn';

const MUTE_KEY = 'odoakers-aquarium/muted';
/** Quiet on purpose: children often play with the volume turned up. */
const MASTER_VOLUME = 0.18;

/**
 * A tiny Web Audio synthesizer. The audio context starts on the first tap (browsers require a
 * user gesture); until then, and when muted, sounds are silently skipped.
 */
export class Audio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted: boolean;
  private readonly lastPlayed = new Map<Sound, number>();

  constructor() {
    this.muted = readMuted();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
    return this.muted;
  }

  /** Call from a user gesture. */
  unlock(): void {
    if (this.context || typeof AudioContext === 'undefined') return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = MASTER_VOLUME;
    this.master.connect(this.context.destination);
  }

  play(sound: Sound): void {
    const ctx = this.context;
    const master = this.master;
    if (this.muted || !ctx || !master) return;
    // Many pellets are eaten at once; one plop per moment is enough.
    const now = ctx.currentTime;
    if (now - (this.lastPlayed.get(sound) ?? -1) < 0.08) return;
    this.lastPlayed.set(sound, now);
    switch (sound) {
      case 'click':
        this.tone(master, 'sine', [660], 0.04);
        break;
      case 'coin':
        this.tone(master, 'sine', [988, 1319], 0.08);
        break;
      case 'plop':
        this.tone(master, 'sine', [520, 180], 0.12, true);
        break;
      case 'hatch':
        this.tone(master, 'triangle', [523, 659, 784, 1047], 0.1);
        break;
      case 'bought':
        this.tone(master, 'triangle', [784, 1047], 0.1);
        break;
      case 'thief':
        this.tone(master, 'square', [392, 330, 392, 330], 0.09, false, 0.4);
        break;
      case 'shark':
        // The famous two notes, soft and slow.
        this.tone(master, 'triangle', [220, 233, 220, 233], 0.22, false, 0.5);
        break;
      case 'gulp':
        this.tone(master, 'sine', [300, 90], 0.2, true);
        break;
      case 'warn':
        this.tone(master, 'triangle', [262, 220], 0.2);
        break;
      case 'died':
        this.tone(master, 'sine', [392, 330, 262], 0.25);
        break;
      case 'splash':
        this.noise(master, 0.6, 900);
        break;
      case 'scrub':
        this.noise(master, 0.4, 2400);
        break;
    }
  }

  /** Notes one after the other, or a glide from the first to the last when `glide` is set. */
  private tone(out: GainNode, type: OscillatorType, notes: number[], length: number, glide = false, volume = 1): void {
    const ctx = out.context;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const total = glide ? length : length * notes.length;
    notes.forEach((frequency, i) => {
      if (glide) osc.frequency.exponentialRampToValueAtTime(frequency, start + (i === 0 ? 0.001 : length));
      else osc.frequency.setValueAtTime(frequency, start + i * length);
    });
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + total);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + total + 0.02);
  }

  private noise(out: GainNode, length: number, frequency: number): void {
    const ctx = out.context;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(out);
    source.start();
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}
