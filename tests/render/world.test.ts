// @vitest-environment happy-dom
// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { reduceMotion } from '../support/browser';
import { xyz } from '../support/stage';
import { decoration, egg, pet, piece, wildShark } from '../support/pets';
import { TestEngine } from '../support/engine';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import type { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../../src/core/game';
import { MAX_PETS, MAX_TANKS } from '../../src/core/balance';
import { createGame, type Species } from '../../src/core/state';
import { World } from '../../src/render/world';

vi.mock('@babylonjs/core/Engines/engine', async () => ({ Engine: (await import('../support/engine')).TestEngine }));

function stage(width = 1280, height = 720): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  Object.defineProperties(canvas, { clientWidth: { value: width }, clientHeight: { value: height } });
  return canvas;
}

/** A game with three aquariums, looking at the first. */
function rich() {
  const game = new Game(createGame(1));
  game.state.coins = 1000;
  game.buy('tank');
  game.buy('tank');
  game.show(0);
  return game;
}

afterEach(() => {
  reduceMotion(false);
  vi.unstubAllGlobals();
});

describe('the 3D world', () => {
  it('draws on the canvas with smooth edges and keeps it in the normal keyboard order', () => {
    const canvas = stage();
    const world = new World(canvas);
    expect(world.engine).toBe(TestEngine.latest);
    expect(TestEngine.latest.created).toEqual([canvas, true, { preserveDrawingBuffer: true, stencil: true, antialias: true, canvasTabIndex: 0 }, true]);
  });

  it.each([
    [1, 1],
    [2, 0.5],
    [3, 0.5],
    [0, 1],
  ])('on a screen with %f device pixels per pixel it scales by %f', (ratio, scaling) => {
    vi.stubGlobal('devicePixelRatio', ratio);
    new World(stage());
    expect(TestEngine.latest.scaling).toBe(scaling);
  });

  it('is lit softly from above in front of a warm background', () => {
    const { scene } = new World(stage());
    expect(scene.clearColor.asArray()).toEqual([0.98, 0.91, 0.78, 1]);
    const sky = scene.getLightByName('sky') as HemisphericLight;
    expect([...xyz(sky.direction), sky.intensity]).toEqual([0.2, 1, -0.4, 0.7]);
    expect(sky.groundColor.asArray()).toEqual([0.55, 0.45, 0.4]);
    const sun = scene.getLightByName('sun') as DirectionalLight;
    expect([...xyz(sun.direction), sun.intensity]).toEqual([-0.3, -1, 0.6, 0.35]);
    expect(scene.getTransformNodeByName('room')).not.toBeNull();
  });

  it('looks at the tank from the front and never gets behind it', () => {
    const { camera } = new World(stage());
    expect(xyz(camera.target)).toEqual([0, 5.5, -1.5]);
    expect({
      alpha: camera.alpha,
      beta: camera.beta,
      sideways: [camera.lowerAlphaLimit! + Math.PI / 2, camera.upperAlphaLimit! + Math.PI / 2],
      height: [camera.lowerBetaLimit, camera.upperBetaLimit],
      distance: [camera.radius, camera.lowerRadiusLimit, camera.upperRadiusLimit],
      view: [camera.fov, camera.fovMode],
      speed: [camera.wheelPrecision, camera.pinchPrecision, camera.panningSensibility],
    }).toEqual({
      alpha: -Math.PI / 2,
      beta: 1.2,
      sideways: [expect.closeTo(-0.55), expect.closeTo(0.55)],
      height: [0.85, 1.55],
      distance: [28, 10, 38],
      view: [1, 1],
      speed: [12, 25, 0],
    });
  });

  it('listens to fingers and the mouse wheel, but leaves the arrow keys to the game', () => {
    const { camera } = new World(stage());
    expect(camera.inputs.attachedToElement).toBe(true);
    expect(Object.keys(camera.inputs.attached).sort()).toEqual(['mousewheel', 'pointers']);
  });

  it('starts closer on a phone held upright', () => {
    expect(new World(stage(390, 844)).distance).toBe(20);
    expect(new World(stage(844, 390)).distance).toBe(28);
    expect(new World(stage(500, 500)).distance).toBe(28);
  });

  it('zooms in steps and stops at the limits', () => {
    const world = new World(stage());
    world.zoom('in');
    expect(world.distance).toBe(24);
    for (let i = 0; i < 9; i++) world.zoom('in');
    expect(world.distance).toBe(10);
    for (let i = 0; i < 9; i++) world.zoom('out');
    expect(world.distance).toBe(38);
  });

  it('builds a stand for every aquarium the player owns and draws the frame', () => {
    const world = new World(stage());
    const draw = vi.spyOn(world.scene, 'render');
    expect(world.counts()).toEqual({ tanks: 0, animals: 0, eggs: 0, food: 0, decor: 0, sharks: 0, windows: 0, sunnyWindows: 0 });
    const game = new Game(createGame(1));
    world.render(game.state, 0.1);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(world.counts()).toEqual({ tanks: 1, animals: 0, eggs: 3, food: 0, decor: 0, sharks: 0, windows: 1, sunnyWindows: 1 });

    const three = rich();
    world.render(three.state, 0.1);
    world.render(three.state, 0.1);
    // Three windows, but the sun shines in one.
    expect(world.counts()).toMatchObject({ tanks: 3, eggs: 9, windows: 3, sunnyWindows: 1 });
    expect(world.scene.getTransformNodesById('boy')).toHaveLength(1);
  });

  it('adds up what lives in all aquariums', () => {
    const world = new World(stage());
    const game = rich();
    const [first, second] = game.state.tanks;
    first!.animals = [pet('fish', { id: 101 }), pet('crab', { id: 102 })];
    second!.animals = [pet('turtle', { id: 103 })];
    first!.eggs = [];
    second!.eggs = [egg('fish', { id: 104 })];
    second!.food = [piece('pellet', { id: 105 }), piece('treat', { id: 106 })];
    first!.decor = [decoration('rock', { id: 107 })];
    second!.decor = [decoration('shell', { id: 108 })];
    second!.sharks = [wildShark({ id: 109 })];
    world.render(game.state, 0.1);
    expect(world.counts()).toMatchObject({ tanks: 3, animals: 3, eggs: 4, food: 2, decor: 2, sharks: 1 });
  });

  it('moves the boy with the game and lets time pass for everything that sways', () => {
    const world = new World(stage());
    const game = new Game(createGame(1));
    world.render(game.state, 0.1);
    const boy = world.scene.getTransformNodeByName('boy');
    expect(boy?.position.x).toBe(3);
    game.state.boy.x = 5;
    world.render(game.state, 0.1);
    expect(boy?.position.x).toBe(5);
    // His hop depends on the clock: 0.2 seconds have passed.
    expect(boy?.position.y).toBeCloseTo(Math.abs(Math.sin(2)) * 0.12);
  });

  it('lets sparkles burn out', () => {
    const world = new World(stage());
    const game = new Game(createGame(1));
    game.state.animals = [pet('fish', { id: 50, age: 0 })];
    world.render(game.state, 0.1);
    const sparks = () => world.scene.meshes.filter((m) => m.name === 'spark').length;
    expect(sparks()).toBe(14);
    world.render(game.state, 1.3);
    expect(sparks()).toBe(0);
  });

  it('glides over to another aquarium', () => {
    const world = new World(stage());
    const game = rich();
    world.render(game.state, 0.1);
    expect(world.lookingAt).toBe(0);
    game.show(1);
    world.render(game.state, 0.1);
    expect(world.lookingAt).toBeCloseTo(12.8);
    world.render(game.state, 0.1);
    expect(world.lookingAt).toBeCloseTo(12.8 + (32 - 12.8) * 0.4);
    // Even after a long pause it stops at the aquarium instead of shooting past it.
    world.render(game.state, 5);
    expect(world.lookingAt).toBeCloseTo(32);
    expect(xyz(world.camera.target).slice(1)).toEqual([5.5, -1.5]);
  });

  it('jumps there on devices that ask for less motion', () => {
    reduceMotion(true);
    const world = new World(stage());
    const game = rich();
    game.show(2);
    world.render(game.state, 0.01);
    expect(world.lookingAt).toBe(64);
  });

  describe('stays light', () => {
    const KINDS: Species[] = ['fish', 'turtle', 'crab'];
    const SMALL_PARTS = ['eye', 'pupil', 'glint', 'cheek', 'pebble', 'bubble'];

    /** Puts `each` animals of every kind and a shark into every aquarium; ids never repeat. */
    function populate(game: Game, each: number): void {
      for (const tank of game.state.tanks) {
        tank.eggs = [];
        tank.animals = KINDS.flatMap((species) => Array.from({ length: each }, () => pet(species, { id: game.state.nextId++ })));
        tank.sharks = [wildShark({ id: game.state.nextId++ })];
      }
    }

    function clear(game: Game): void {
      for (const tank of game.state.tanks) Object.assign(tank, { eggs: [], animals: [], sharks: [] });
    }

    const nodes = ({ scene }: World) => ({
      meshes: scene.meshes.map((m) => m.name).sort(),
      nodes: scene.transformNodes.map((n) => n.name).sort(),
      geometries: scene.geometries.length,
    });

    it('a full game with three aquariums needs no more shapes for its small balls than a small one', () => {
      const shapes = (game: Game, each: number) => {
        const world = new World(stage());
        populate(game, each);
        world.render(game.state, 0.1);
        const balls = world.scene.meshes.filter((m) => SMALL_PARTS.includes(m.name));
        return { balls: balls.length, shapes: new Set(balls.map((m) => (m as Mesh | InstancedMesh).geometry)).size };
      };
      const small = shapes(new Game(createGame(1)), 1);
      const full = shapes(rich(), MAX_PETS / KINDS.length);
      // The boy's eyes, three animals, a shark, 26 pebbles and 10 bubbles; then the same for three full aquariums.
      expect(small.balls).toBe(6 + 3 * 8 + 6 + 36);
      expect(full.balls).toBe(6 + MAX_TANKS * (MAX_PETS * 8 + 6 + 36));
      expect(full.shapes).toBe(small.shapes);
    });

    it('nothing stays behind of animals and sharks that hatched, were sold, died and were bought again', () => {
      const world = new World(stage());
      const game = new Game(createGame(1));
      clear(game);
      world.render(game.state, 0.1);
      const empty = nodes(world);
      let paints = 0;
      for (let round = 0; round < 3; round++) {
        populate(game, 2);
        world.render(game.state, 0.1);
        // Some are sold, the rest dies, and new ones come while they fade.
        for (const tank of game.state.tanks) {
          tank.animals.splice(0, 2);
          for (const animal of tank.animals) animal.deadFor = 1;
        }
        world.render(game.state, 0.1);
        for (const tank of game.state.tanks) tank.animals.push(pet('fish', { id: game.state.nextId++ }));
        world.render(game.state, 0.1);
        clear(game);
        world.render(game.state, 0.1);
        expect(nodes(world)).toEqual(empty);
        paints ||= world.scene.materials.length;
        expect(world.scene.materials).toHaveLength(paints);
      }
    });

    it('nothing stays behind of aquariums, and the boy keeps his eyes', () => {
      const world = new World(stage());
      const one = new Game(createGame(1));
      world.render(one.state, 0.1);
      world.reset();
      const room = nodes(world);
      expect(room.meshes.filter((name) => name === 'eye')).toHaveLength(2);
      for (let round = 0; round < 2; round++) {
        const game = rich();
        populate(game, 1);
        // One in every aquarium is fading away when the game ends.
        for (const tank of game.state.tanks) tank.animals[0]!.deadFor = 1;
        world.render(game.state, 0.1);
        world.reset();
        expect(nodes(world)).toEqual(room);
      }
    });
  });

  it('forgets the aquariums of the old game when a new one starts', () => {
    const world = new World(stage());
    world.render(rich().state, 0.1);
    world.reset();
    expect(world.counts()).toMatchObject({ tanks: 0, eggs: 0, windows: 0 });
    world.render(new Game(createGame(2)).state, 0.1);
    expect(world.counts()).toMatchObject({ tanks: 1, eggs: 3, windows: 1, sunnyWindows: 1 });
  });
});
