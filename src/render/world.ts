// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Camera } from '@babylonjs/core/Cameras/camera';
import { Engine } from '@babylonjs/core/Engines/engine';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import type { GameState } from '../core/state';
import { clampZoom, ZOOM, zoomStep } from '../logic/zoom';
import { AnimalView, EggView } from './animals';
import { Sparkles } from './effects';
import { BoyView } from './boy';
import { DecorView, FoodView } from './items';
import { Kit, toWorld } from './kit';
import { Room } from './room';
import { SharkView } from './sharks';

/** Keeps one view per game object: creates new ones, updates the rest, removes the gone. */
class ViewSet<T extends { id: number }, V extends { dispose(): void }> {
  readonly views = new Map<number, V>();

  constructor(private readonly create: (item: T) => V) {}

  sync(items: readonly T[], update: (view: V, item: T) => void): void {
    const seen = new Set<number>();
    for (const item of items) {
      seen.add(item.id);
      let view = this.views.get(item.id);
      if (!view) {
        view = this.create(item);
        this.views.set(item.id, view);
      }
      update(view, item);
    }
    for (const [id, view] of this.views) {
      if (seen.has(id)) continue;
      view.dispose();
      this.views.delete(id);
    }
  }

  clear(): void {
    for (const view of this.views.values()) view.dispose();
    this.views.clear();
  }
}

/** The 3D scene: a cosy room with the aquarium on a table, seen from the front. */
export class World {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: ArcRotateCamera;
  private readonly kit: Kit;
  private readonly room: Room;
  private boy: BoyView | null = null;
  private readonly animals: ViewSet<GameState['animals'][number], AnimalView>;
  private readonly eggs: ViewSet<GameState['eggs'][number], EggView>;
  private readonly food: ViewSet<GameState['food'][number], FoodView>;
  private readonly decor: ViewSet<GameState['decor'][number], DecorView>;
  private readonly sharks: ViewSet<GameState['sharks'][number], SharkView>;
  private readonly sparkles: Sparkles;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, antialias: true }, true);
    // Sharp on phones without rendering four times the pixels on high-density screens.
    this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.98, 0.91, 0.78, 1);
    this.camera = this.createCamera(canvas);
    const sky = new HemisphericLight('sky', new Vector3(0.2, 1, -0.4), this.scene);
    sky.intensity = 0.7;
    sky.groundColor = new Color3(0.55, 0.45, 0.4);
    const sun = new DirectionalLight('sun', new Vector3(-0.3, -1, 0.6), this.scene);
    sun.intensity = 0.35;
    this.kit = new Kit(this.scene);
    this.room = new Room(this.kit);
    this.sparkles = new Sparkles(this.kit);
    this.animals = new ViewSet((a) => {
      // A freshly hatched animal arrives with a sparkle; restored ones from a save do not.
      if (a.age < 1 && !a.wild) this.sparkles.burst(toWorld(a.pos));
      return new AnimalView(this.kit, a);
    });
    this.eggs = new ViewSet((e) => new EggView(this.kit, e));
    this.food = new ViewSet((f) => new FoodView(this.kit, f));
    this.decor = new ViewSet((d) => new DecorView(this.kit, d));
    this.sharks = new ViewSet((s) => new SharkView(this.kit, s));
  }

  /**
   * Looking at the tank from the front. The horizontal field of view is fixed, so the whole tank
   * fits on a phone held upright as well as on a wide screen. Pinch and the mouse wheel zoom;
   * dragging turns the view a little, never behind the tank.
   */
  private createCamera(canvas: HTMLCanvasElement): ArcRotateCamera {
    const camera = new ArcRotateCamera('camera', -Math.PI / 2, 1.2, ZOOM.start, new Vector3(0, 5.5, -1.5), this.scene);
    camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED;
    camera.fov = 1.0;
    camera.lowerRadiusLimit = ZOOM.min;
    camera.upperRadiusLimit = ZOOM.max;
    camera.lowerAlphaLimit = -Math.PI / 2 - 0.55;
    camera.upperAlphaLimit = -Math.PI / 2 + 0.55;
    camera.lowerBetaLimit = 0.85;
    camera.upperBetaLimit = 1.55;
    camera.panningSensibility = 0;
    camera.wheelPrecision = 12;
    camera.pinchPrecision = 25;
    camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
    camera.attachControl(canvas, true);
    // Upright phones show the room's full width anyway; start closer so the tank fills the screen.
    if (canvas.clientHeight > canvas.clientWidth) camera.radius = ZOOM.start - 8;
    return camera;
  }

  /** Camera distance, for the zoom buttons and tests. */
  get distance(): number {
    return this.camera.radius;
  }

  zoom(direction: 'in' | 'out'): void {
    this.camera.radius = zoomStep(this.camera.radius, direction);
  }

  setDistance(distance: number): void {
    this.camera.radius = clampZoom(distance);
  }

  /** Bring every view in line with the game state and draw a frame. */
  render(state: GameState, dt: number): void {
    this.time += dt;
    const time = this.time;
    this.room.update(state.care, time);
    this.sparkles.update(dt);
    this.boy ??= new BoyView(this.kit, state.boy);
    this.boy.update(state.boy, dt, time);
    this.animals.sync(state.animals, (view, animal) => {
      view.update(animal, dt, time);
    });
    this.eggs.sync(state.eggs, (view, egg) => {
      view.update(egg, time);
    });
    this.food.sync(state.food, (view, food) => {
      view.update(food, time);
    });
    this.decor.sync(state.decor, (view) => {
      view.update(time);
    });
    this.sharks.sync(state.sharks, (view, shark) => {
      view.update(shark, dt, time);
    });
    this.scene.render();
  }

  /** Forget every view, e.g. after starting a new game. */
  reset(): void {
    this.animals.clear();
    this.eggs.clear();
    this.food.clear();
    this.decor.clear();
    this.sharks.clear();
  }

  /** Counts of drawn objects, for the end-to-end tests. */
  counts(): { animals: number; eggs: number; food: number; decor: number; sharks: number } {
    return {
      animals: this.animals.views.size,
      eggs: this.eggs.views.size,
      food: this.food.views.size,
      decor: this.decor.views.size,
      sharks: this.sharks.views.size,
    };
  }
}
