/** Velocity decay per frame (16ms), default 0.998 like iOS decelerationRate. */
const DEFAULT_RATE = 0.998;

/** Downward flick speed (px/s) that dismisses on its own. */
export const DISMISS_VELOCITY = 700;

/**
 * Inertia projection: how many px a gesture would travel if it kept decelerating
 * at `rate` per frame (60fps). `project(1000) === 499`.
 */
export const project = (velocityPxPerS: number, rate = DEFAULT_RATE) =>
  ((velocityPxPerS / 1000) * rate) / (1 - rate);

/**
 * iOS-like rubber band resistance. `overshoot` is how far past the edge the
 * pointer went (signed); returns the resisted offset, always shorter than the
 * overshoot and asymptotic to `dimension`.
 */
export function rubberband(overshoot: number, dimension: number, c = 0.55) {
  if (dimension <= 0 || overshoot === 0) return 0;
  const sign = overshoot < 0 ? -1 : 1;
  return sign * (1 - 1 / ((Math.abs(overshoot) * c) / dimension + 1)) * dimension;
}

/**
 * Whether a bottom sheet should close on release. `offset` is the current
 * vertical drag offset in px (positive = dragged down), `velocity` px/s
 * (positive = downward) and `height` the sheet height in px.
 *
 * Closes when the projected end (offset + projected inertia) passes half the
 * sheet, or on a downward flick. Position alone never decides: an upward flick
 * stays put even from a large offset.
 */
export function shouldDismiss({ offset, velocity, height }: { offset: number; velocity: number; height: number }) {
  if (velocity >= DISMISS_VELOCITY) return true;
  return offset + project(velocity) > height / 2;
}
