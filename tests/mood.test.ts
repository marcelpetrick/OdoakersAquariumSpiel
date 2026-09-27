// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DEATH_NEGLECT, FADE_SECONDS, SAD_AT, SAD_SPEED, SPECIES, WARN_NEGLECT } from '../src/core/balance';
import type { GameEvent } from '../src/core/events';
import { Game } from '../src/core/game';
import { isAlive, stepMood } from '../src/core/mood';
import { createGame } from '../src/core/state';
import { speedOf } from '../src/core/swim';

function hatched(): Game {
  const game = new Game(createGame(9));
  game.advance(8);
  game.drainEvents();
  return game;
}

describe('mood', () => {
  it('fresh animals are happy', () => {
    expect(hatched().state.animals.every((a) => a.mood === 'happy')).toBe(true);
  });

  it('hunger makes an animal sad and slow, food makes it happy again', () => {
    const game = hatched();
    const fish = game.state.animals.find((a) => a.species === 'fish')!;
    fish.hunger = SAD_AT;
    game.advance(0.1);
    expect(fish.mood).toBe('sad');
    expect(speedOf(fish)).toBeCloseTo(SPECIES.fish.speed * SAD_SPEED);
    expect(game.drainEvents()).toContainEqual({ type: 'moodChanged', id: fish.id, mood: 'sad' });
    fish.hunger = 0;
    game.advance(0.1);
    expect(fish.mood).toBe('happy');
  });

  it('a dirty tank makes everybody sad', () => {
    const game = hatched();
    game.state.care.water = SAD_AT;
    for (const a of game.state.animals) a.hunger = 0;
    game.advance(0.1);
    expect(game.state.animals.every((a) => a.mood === 'sad')).toBe(true);
  });

  it('long neglect warns first, then the animal dies, floats up and is gone', () => {
    const game = hatched();
    // No shark may eat the neglected fish before it dies of sadness.
    game.state.sharkIn = Infinity;
    const events: GameEvent[] = [];
    const ids = game.state.animals.map((a) => a.id);
    let warnedAt = -1;
    let diedAt = -1;
    const pets = () => game.state.animals.filter((a) => !a.wild);
    for (let t = 0; t < 3000 && pets().length > 0; t += 1) {
      game.advance(1);
      const batch = game.drainEvents();
      events.push(...batch);
      if (warnedAt < 0 && batch.some((e) => e.type === 'moodChanged' && e.mood === 'verySad')) warnedAt = t;
      if (diedAt < 0 && batch.some((e) => e.type === 'died')) diedAt = t;
    }
    expect(warnedAt).toBeGreaterThan(0);
    expect(diedAt).toBeGreaterThan(warnedAt);
    // Sadness starts late (hunger or dirt must reach SAD_AT first), so death takes well over 20 minutes.
    expect(diedAt).toBeGreaterThan(DEATH_NEGLECT);
    expect(
      events
        .filter((e) => e.type === 'died')
        .map((e) => e.id)
        .sort(),
    ).toEqual(ids.sort());
    expect(pets()).toEqual([]);
  });

  it('a dead animal stops moving and eating and fades away', () => {
    const game = hatched();
    const fish = game.state.animals.find((a) => a.species === 'fish')!;
    fish.neglect = DEATH_NEGLECT;
    fish.hunger = 1;
    game.advance(0.1);
    expect(isAlive(fish)).toBe(false);
    const y = fish.pos.y;
    game.feed('treat', fish.pos.x);
    game.advance(1);
    expect(fish.pos.y).toBeGreaterThan(y);
    expect(fish.hunger).toBe(1);
    game.advance(FADE_SECONDS);
    expect(game.state.animals).not.toContain(fish);
  });

  it('care lets an animal forget its neglect', () => {
    const game = hatched();
    const turtle = game.state.animals.find((a) => a.species === 'turtle')!;
    turtle.neglect = WARN_NEGLECT + 10;
    turtle.hunger = 0;
    game.advance(10);
    expect(turtle.neglect).toBeLessThan(WARN_NEGLECT);
    expect(turtle.mood).toBe('happy');
  });

  it('wild thieves have no mood', () => {
    const state = createGame(1);
    state.animals.push({
      id: 99,
      species: 'crab',
      temper: 'thief',
      wild: true,
      pos: { x: 0, y: 1, z: 0 },
      target: { x: 0, y: 1, z: 0 },
      hunger: 1,
      mood: 'happy',
      neglect: 0,
      deadFor: null,
      temperIn: 10,
      leaving: false,
      age: 0,
      eaten: 0,
    });
    stepMood(state, DEATH_NEGLECT + 1, () => undefined);
    expect(state.animals[0]?.mood).toBe('happy');
    expect(isAlive(state.animals[0]!)).toBe(true);
  });
});
