// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Audio, type Sound } from '../src/audio';
import { Filter, Gain, Speaker } from './support/speaker';

const MUTED = 'odoakers-aquarium/muted';

beforeEach(() => {
  Speaker.made.length = 0;
  localStorage.clear();
  vi.stubGlobal('AudioContext', Speaker);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function unlocked() {
  const audio = new Audio();
  audio.unlock();
  return { audio, speaker: Speaker.made.at(-1)! };
}

/** Everything about the one sound that was played. */
function heard(sound: Sound) {
  const { audio, speaker } = unlocked();
  audio.play(sound);
  const master = speaker.gains[0]!;
  if (speaker.tones.length > 0) {
    expect(speaker.sources).toEqual([]);
    const [tone] = speaker.tones;
    const volume = tone!.outputs.find((node) => node instanceof Gain);
    expect(volume!.outputs).toEqual([master]);
    return { type: tone!.type, notes: tone!.frequency.plan, volume: volume!.gain.plan, times: tone!.times };
  }
  const [source] = speaker.sources;
  const filter = source!.outputs.find((node) => node instanceof Filter);
  expect(filter!.outputs).toEqual([master]);
  return { filter: filter!.type, frequency: filter!.frequency.value, started: source!.started, samples: source!.buffer!.samples };
}

describe('sounds', () => {
  it.each<Sound>(['click', 'coin', 'plop', 'hatch', 'bought', 'thief', 'shark', 'gulp', 'warn', 'died'])('%s is a short tune', (sound) => {
    expect(heard(sound)).toMatchSnapshot();
  });

  it.each<[Sound, number, number]>([
    ['splash', 0.6, 900],
    ['scrub', 0.4, 2400],
  ])('%s is a rush of noise that dies down', (sound, seconds, frequency) => {
    vi.spyOn(Math, 'random').mockReturnValue(1);
    const noise = heard(sound);
    expect(noise).toMatchObject({ filter: 'bandpass', frequency, started: true });
    const samples = noise.samples!;
    expect(samples).toHaveLength(seconds * 8000);
    expect(samples[0]).toBe(1);
    expect(samples[samples.length / 2]).toBeCloseTo(0.5);
    expect(samples[samples.length - 1]).toBeCloseTo(0, 2);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(heard(sound).samples![0]).toBe(-1);
  });

  it('are quiet: children turn the volume up', () => {
    const { speaker } = unlocked();
    expect(speaker.gains[0]!.gain.value).toBe(0.18);
    expect(speaker.gains[0]!.outputs).toEqual([speaker.destination]);
  });

  it('many pellets eaten at once make one plop, a moment later the next', () => {
    const { audio, speaker } = unlocked();
    audio.play('plop');
    audio.play('plop');
    expect(speaker.played).toBe(1);
    // Another sound is not held back by the plop.
    audio.play('coin');
    expect(speaker.played).toBe(2);
    speaker.currentTime += 0.07;
    audio.play('plop');
    expect(speaker.played).toBe(2);
    speaker.currentTime += 0.02;
    audio.play('plop');
    expect(speaker.played).toBe(3);
  });

  it('plays right after the audio clock has started', () => {
    const { audio, speaker } = unlocked();
    speaker.currentTime = 0;
    audio.play('click');
    expect(speaker.played).toBe(1);
  });
});

describe('when there is no sound', () => {
  it('stays silent until the first tap, and starts only one audio context', () => {
    const audio = new Audio();
    audio.play('click');
    expect(Speaker.made).toEqual([]);
    audio.unlock();
    audio.unlock();
    expect(Speaker.made).toHaveLength(1);
    expect(Speaker.made[0]!.played).toBe(0);
  });

  it('does without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    const audio = new Audio();
    audio.unlock();
    expect(() => {
      audio.play('click');
    }).not.toThrow();
    expect(Speaker.made).toEqual([]);
  });

  it('mutes, says so, and remembers it for the next visit', () => {
    const { audio, speaker } = unlocked();
    expect(audio.isMuted).toBe(false);
    expect(audio.toggleMute()).toBe(true);
    expect(audio.isMuted).toBe(true);
    expect(localStorage.getItem(MUTED)).toBe('1');
    audio.play('click');
    expect(speaker.played).toBe(0);
    expect(new Audio().isMuted).toBe(true);
    expect(audio.toggleMute()).toBe(false);
    expect(localStorage.getItem(MUTED)).toBe('0');
    audio.play('click');
    expect(speaker.played).toBe(1);
    expect(new Audio().isMuted).toBe(false);
  });

  it('still mutes for this visit when the browser blocks its storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    const audio = new Audio();
    expect(audio.isMuted).toBe(false);
    expect(audio.toggleMute()).toBe(true);
    expect(audio.isMuted).toBe(true);
  });
});
