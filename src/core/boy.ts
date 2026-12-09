// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

import { BOY_RUN, BOY_SPEED, MAX_QUEUE, STATIONS, TANK_SPACING, WORK_SECONDS } from './balance';
import type { Emit } from './events';
import { clamp } from './geometry';
import type { Boy, Carry, FoodKind, Task } from './state';

/** One step of a task: walk to x, then work there for `seconds`. */
type Step = Boy['steps'][number];

/** A food task names the food it uses. */
export function foodOf(task: Task): FoodKind | null {
  if (task === 'feed') return 'pellet';
  if (task === 'treat' || task === 'red' || task === 'blue') return task;
  return null;
}

/** Where the boy goes and what he carries for a task at aquarium `tank`. He feeds from the spot nearest to him. */
export function plan(task: Task, boyX: number, tank = 0): [Step, ...Step[]] {
  const offset = tank * TANK_SPACING;
  const atTank = clamp(boyX, STATIONS.tankMinX + offset, STATIONS.tankMaxX + offset);
  const carry: Record<FoodKind, Carry> = { pellet: 'food', treat: 'treat', red: 'red', blue: 'blue' };
  const food = foodOf(task);
  if (food) return [{ x: atTank, seconds: WORK_SECONDS.feed, carry: carry[food] }];
  switch (task) {
    case 'clean':
      return [{ x: atTank, seconds: WORK_SECONDS.clean, carry: 'sponge' }];
    case 'water':
      // Fill the bucket at the tap first, then pour it in at the tank.
      return [
        { x: STATIONS.tap + offset, seconds: WORK_SECONDS.fetch, carry: 'bucket' },
        { x: STATIONS.tankMaxX + offset, seconds: WORK_SECONDS.pour, carry: 'bucket' },
      ];
    default:
      return [{ x: STATIONS.door, seconds: WORK_SECONDS.shop, carry: 'bag' }];
  }
}

/**
 * Ask the boy to do something for aquarium `tank`, the one in view when the player asks. Returns
 * false when he already has too much to do.
 */
export function requestTask(boy: Boy, task: Task, tank = 0): boolean {
  const pending = boy.queue.length + (boy.task ? 1 : 0);
  if (pending >= MAX_QUEUE) return false;
  boy.queue.push(task);
  boy.queueTanks.push(tank);
  return true;
}

/**
 * Walk to the current step's spot, work there, then move on to the next step or task, each in the
 * aquarium it was asked for. `perform` applies the task's effect once its last step is done and
 * says whether it worked.
 */
export function stepBoy(boy: Boy, dt: number, emit: Emit, perform: (task: Task, x: number) => boolean): void {
  let time = dt;
  while (time > 0) {
    if (!boy.task) {
      const next = boy.queue.shift();
      if (!next) {
        boy.carry = 'none';
        return;
      }
      boy.task = next;
      boy.tank = boy.queueTanks.shift() ?? 0;
      // plan() always returns at least one step, so the first one sets the work time.
      const steps = plan(next, boy.x, boy.tank);
      boy.steps = steps;
      boy.workLeft = steps[0].seconds;
      emit({ type: 'taskStarted', task: next });
    }
    const step = boy.steps.at(0);
    if (!step) throw new Error('a task always has at least one step');
    boy.carry = step.carry;
    const gap = step.x - boy.x;
    const speed = Math.abs(gap) > BOY_RUN.distance ? BOY_SPEED * BOY_RUN.factor : BOY_SPEED;
    const walk = Math.min(Math.abs(gap), speed * time);
    boy.x += Math.sign(gap) * walk;
    time -= walk / speed;
    if (Math.abs(step.x - boy.x) > 1e-9) return;
    const work = Math.min(boy.workLeft, time);
    boy.workLeft -= work;
    time -= work;
    if (boy.workLeft > 1e-9) return;
    boy.steps.shift();
    const following = boy.steps.at(0);
    if (following) {
      boy.workLeft = following.seconds;
      continue;
    }
    const task = boy.task;
    boy.task = null;
    emit({ type: 'taskDone', task, ok: perform(task, boy.x) });
  }
}
