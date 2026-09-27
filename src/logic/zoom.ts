// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/** Camera distance limits: close enough to see faces, far enough to see the whole room. */
export const ZOOM = { min: 10, max: 38, start: 28, step: 4 } as const;

/** Clamp a camera distance into the allowed range. */
export function clampZoom(distance: number): number {
  return Math.min(ZOOM.max, Math.max(ZOOM.min, distance));
}

/** The next distance for a zoom button: in brings the camera closer. */
export function zoomStep(distance: number, direction: 'in' | 'out'): number {
  return clampZoom(distance + (direction === 'in' ? -ZOOM.step : ZOOM.step));
}
