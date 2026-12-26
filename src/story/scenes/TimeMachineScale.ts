import type { WBook, Wrapped } from '../../lib';

/**
 * Years to 0..1. Up to four decades the ruler is even. Past that it is logarithmic in age, so the
 * last few years get room and the centuries fold up; the fold is chosen so the reader's median
 * book lands well inside the picture.
 */
export function timeScale(oldest: number, newest: number, median: number): (year: number) => number {
  const span = Math.max(1, newest - oldest);
  if (span <= 40) return (y) => (y - oldest) / span;
  const at = (k: number, age: number) => Math.log(1 + age / k) / Math.log(1 + span / k);
  const age = Math.max(1, newest - median);
  let k = 1;
  // Larger k is a gentler fold. Stop when the median would crowd the right-hand edge.
  for (let next = 1; next <= span; next *= 1.25) {
    if (at(next, age) < 0.4) break;
    k = next;
  }
  return (y) => 1 - at(k, newest - y);
}

const LANDMARKS = [2000, 1900, 1800, 1500, 1000, 1, 1950, 2010, 1700, 1600, 1850, 2020, 1980, 1200, 500, 1990, 1970, 1960, 2015, 2005];

/** Round years worth printing under the axis, never closer than `gap` px to each other or to the ends. */
export function ticks(oldest: number, newest: number, at: (y: number) => number, length: number, gap: number): number[] {
  const placed = [0, length];
  return LANDMARKS.filter((y) => {
    if (y <= oldest || y >= newest) return false;
    const p = at(y) * length;
    if (placed.some((q) => Math.abs(q - p) < gap)) return false;
    placed.push(p);
    return true;
  }).sort((a, b) => a - b);
}

export type Dated = WBook & { pubYear: number };

/** Books with a year, oldest first, without the hero. */
export function dated(w: Wrapped): Dated[] {
  return w.books.filter((b): b is Dated => b.pubYear !== null).sort((a, b) => a.pubYear - b.pubYear);
}
