import type { Pose, Quad } from './types';

/**
 * The two readers are two sheets of ink on one table. They are never unmounted: each scene only
 * says where they lie, and they slide there. Where they overlap the inks multiply to a third color.
 */
const rect = (l: number, t: number, r: number, b: number): Quad => [l, t, r, t, r, b, l, b];
const LAP = 0.15; // a hair of overprint, so the seam is a printed line and never a gap

/** Left and right halves; the seam runs from `top`% to `bottom`%. */
export const sideBySide = (top = 50, bottom = top): Pose => ({
  a: [0, 0, top + LAP, 0, bottom + LAP, 100, 0, 100],
  b: [top - LAP, 0, 100, 0, 100, 100, bottom - LAP, 100],
});
/** A above, B below; the seam runs from `left`% to `right`%. */
export const stacked = (left = 50, right = left): Pose => ({
  a: [0, 0, 100, 0, 100, right + LAP, 0, left + LAP],
  b: [0, left - LAP, 100, right - LAP, 100, 100, 0, 100],
});
/** Only their edges show. */
export const margins = (w: number): Pose => ({ a: rect(0, 0, w, 100), b: rect(100 - w, 0, 100, 100) });
export const gulf = (wide: boolean): Pose =>
  wide
    ? { a: [0, 0, 30, 0, 24, 100, 0, 100], b: [76, 0, 100, 0, 100, 100, 70, 100] }
    : { a: [0, 0, 100, 0, 100, 25, 0, 31], b: [0, 75, 100, 69, 100, 100, 0, 100] };
export const offstage: Pose = { a: rect(-60, 0, -10, 100), b: rect(110, 0, 160, 100) };

/** Sheets laid over each other so that exactly `match`% of each is covered by the other. */
export function overlay(wide: boolean, match: number, phase: number): Pose {
  const [from, to] = wide ? [4, 96] : [9, 97.5];
  const size = (to - from) / (2 - match / 100);
  // phase 0: apart. 1: edges almost touch. 2: they think better of it. 3: together.
  const space = [14, 1.2, 6][phase];
  const mid = (from + to) / 2;
  const aEnd = phase >= 3 ? from + size : mid - space / 2;
  const bStart = phase >= 3 ? to - size : mid + space / 2;
  const time = [0.7, 0.55, 0.45, 2.3][Math.min(3, phase)];
  return wide
    ? { a: rect(aEnd - size, 10, aEnd, 88), b: rect(bStart, 14, bStart + size, 92.5), time }
    : { a: rect(0, aEnd - size, 95, aEnd), b: rect(5, bStart, 100, bStart + size), time };
}
/** Room beside (or under) the halves for the closing words. */
export const closing = (wide: boolean): Pose =>
  wide ? { a: rect(0, 0, 31, 100), b: rect(31 - LAP, 0, 62, 100) } : { a: rect(0, 0, 50, 60), b: rect(50 - LAP, 0, 100, 60) };

export const polygon = (q: Quad) => `polygon(${q[0]}% ${q[1]}%, ${q[2]}% ${q[3]}%, ${q[4]}% ${q[5]}%, ${q[6]}% ${q[7]}%)`;
