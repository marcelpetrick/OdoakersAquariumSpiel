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
import { TANK_SPACING } from '../core/balance';
import { BoyView } from './boy';
import { Sparkles } from './effects';
import { Kit, stillness } from './kit';
import { Room } from './room';
import { TankStand } from './tank';

/** The 3D scene: a cosy room with the aquariums on their tables, seen from the front. */
export class World {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: ArcRotateCamera;
  private readonly kit: Kit;
  private boy: BoyView | null = null;
  /** One stand per aquarium, created when the aquarium is bought. */
  private readonly stands: TankStand[] = [];
  private readonly sparkles: Sparkles;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    // Tab index 0 keeps the canvas in the normal keyboard order instead of jumping ahead of the buttons.
    this.engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, antialias: true, canvasTabIndex: 0 }, true);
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
    new Room(this.kit);
    this.sparkles = new Sparkles(this.kit);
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
    this.sparkles.update(dt);
    this.boy ??= new BoyView(this.kit, state.boy);
    this.boy.update(state.boy, dt, time);
    state.tanks.forEach((tank, index) => {
      const stand = (this.stands[index] ??= new TankStand(this.kit, index, this.sparkles));
      stand.update(tank, dt, time);
    });
    // Glide over to the aquarium in view.
    const target = this.camera.target;
    const goal = state.active * TANK_SPACING;
    target.x = stillness() ? goal : target.x + (goal - target.x) * Math.min(1, dt * 4);
    this.camera.setTarget(target);
    this.scene.render();
  }

  /** Forget every aquarium, e.g. after starting a new game. */
  reset(): void {
    for (const stand of this.stands.splice(0)) stand.dispose();
  }

  /** Counts of drawn objects in all aquariums, for the end-to-end tests. */
  counts(): { tanks: number; animals: number; eggs: number; food: number; decor: number; sharks: number; windows: number; sunnyWindows: number } {
    const total = { tanks: this.stands.length, animals: 0, eggs: 0, food: 0, decor: 0, sharks: 0, windows: 0, sunnyWindows: 0 };
    for (const stand of this.stands) {
      const counts = stand.counts();
      for (const key of ['animals', 'eggs', 'food', 'decor', 'sharks'] as const) total[key] += counts[key];
    }
    for (const mesh of this.scene.meshes) {
      if (mesh.name !== 'window') continue;
      total.windows++;
      if (mesh.material?.name === 'window-sky-sun') total.sunnyWindows++;
    }
    return total;
  }

  /** The camera's x, to check which aquarium is in view. */
  get lookingAt(): number {
    return this.camera.target.x;
  }
}
