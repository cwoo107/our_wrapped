import { describe, expect, it } from 'vitest';
import { buildDuet, buildWrapped, decodeShare, encodeShare, parseGoodreadsCsv } from './index';

/** Runs the real engine over whatever is in public/demo, without enrichment (the worst case). */
const files = import.meta.glob<string>('../../public/demo/*.csv', { query: '?raw', import: 'default', eager: true });
const demos = Object.entries(files).map(([path, text]) => {
  const library = parseGoodreadsCsv(text);
  const name = path.split('/').pop()!.replace('.csv', '');
  return { name, library, wrapped: buildWrapped(library, { name, year: library.years[0] ?? 2025 }) };
});

describe.skipIf(!demos.length)('demo exports', () => {
  it.each(demos)('$name fills every scene and fits in a link', ({ library, wrapped: w }) => {
    expect(library.years.length).toBeGreaterThan(1);
    expect([w.history, w.ratings, w.time, w.genres].every((s) => s !== null)).toBe(true);
    expect(w.favorites.length).toBeGreaterThanOrEqual(3);
    expect(decodeShare(encodeShare(w))).toEqual(w);
    expect(encodeShare(w).length).toBeLessThan(6000);
  });
  it.runIf(demos.length >= 2)('compares', () => {
    const d = buildDuet(demos[0].wrapped, demos[1].wrapped);
    expect(d.match).toBeGreaterThan(0);
    expect(d.match).toBeLessThan(100);
  });
});
