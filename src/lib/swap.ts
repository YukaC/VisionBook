/** Pointer movement (px) before a press becomes a drag instead of a tap. */
export const DRAG_THRESHOLD = 8;

/**
 * Swaps two entries without mutating the input. Returns the same array when
 * the indices are equal, out of range or not integers.
 */
export function swapCells<T>(cells: T[], i: number, j: number): T[] {
  if (i === j || !Number.isInteger(i) || !Number.isInteger(j)) return cells;
  if (i < 0 || j < 0 || i >= cells.length || j >= cells.length) return cells;
  const next = cells.slice();
  const tmp = next[i];
  next[i] = next[j];
  next[j] = tmp;
  return next;
}

export type FrameRect = { x: number; y: number; w: number; h: number };

/** Index of the piece whose frame contains `point` (same coordinate space), or -1. */
export function hitPiece(point: { x: number; y: number }, rects: FrameRect[]): number {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (point.x >= r.x && point.x < r.x + r.w && point.y >= r.y && point.y < r.y + r.h) return i;
  }
  return -1;
}

/** Whether a pointer moved far enough from its press origin to count as a drag. */
export function dragStarted(dx: number, dy: number, threshold = DRAG_THRESHOLD): boolean {
  return Math.hypot(dx, dy) >= threshold;
}
