import { describe, expect, it } from 'vitest';
import { buildWrapped, decodeShare, encodeShare, parseGoodreadsCsv } from './index';
import type { ArchetypeId, Wrapped } from './types';
import { MESSY, csv, type Row } from './fixtures';

const later = new Date(2026, 5, 1);
const wrap = (rows: Row[], year = 2025, now = later) => buildWrapped(parseGoodreadsCsv(csv(rows)), { name: 'Test', year, now });
const on = (doy: number, year = 2025) => new Date(Date.UTC(year, 0, doy)).toISOString().slice(0, 10).replace(/-/g, '/');
const many = (n: number, f: (i: number) => Partial<Row>): Row[] =>
  Array.from({ length: n }, (_, i) => ({ title: `Book ${i}`, author: `Author ${i}`, read: on(1 + Math.floor((i * 364) / n)), ...f(i) }));

/** Things that must hold for any Wrapped at all. */
function sane(w: Wrapped) {
  const walk = (v: unknown, path: string): void => {
    if (typeof v === 'number') expect(Number.isFinite(v), path).toBe(true);
    else if (v === undefined) throw new Error(`undefined at ${path}`);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  walk(w, 'w');
  const n = w.books.length;
  const s = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  expect(s(w.rhythm.weeks)).toBe(n);
  expect(s(w.rhythm.weekdays)).toBe(n);
  expect(s(w.rhythm.months.map((m) => m.books))).toBe(n);
  expect(w.rhythm.weeks).toHaveLength(53);
  expect(w.archetype.traits).toHaveLength(3);
  expect(w.archetype.description).not.toMatch(/undefined|NaN|null|!|Infinity/);
  if (n) expect(decodeShare(encodeShare(w))).toEqual(w);
}

describe('buildWrapped on a messy export', () => {
  const w = buildWrapped(parseGoodreadsCsv(MESSY), { name: '  Caleb  ', year: 2025, now: later });
  it('is sane', () => sane(w));
  it('totals', () => {
    expect(w.name).toBe('Caleb');
    expect(w.totals).toMatchObject({ books: 6, pages: 1007 + 416 + 276 + 389, booksWithPages: 4, avgPages: 522, rereads: 1, hours: 59 });
    expect(w.totals.daysPerBook).toBe(60.8);
    expect(w.totals.stackMeters).toBeCloseTo(0.13, 2); // four books are about a hand high, not 130 m
  });
  it('rhythm', () => {
    expect(w.rhythm.months.map((m) => m.books)).toEqual([1, 0, 2, 0, 0, 1, 1, 0, 0, 0, 0, 1]);
    expect(w.rhythm.busiestMonth).toBe(2);
    expect(w.rhythm.quietestMonth).toBe(7); // August starts the longest gap, not February
    expect(w.rhythm.weekdays).toEqual([2, 0, 2, 0, 1, 0, 1]); // 1 Jan 2025 was a Wednesday
    expect(w.rhythm.longestDroughtDays).toBe(180);
    expect(w.rhythm.bestBurst).toEqual({ books: 2, start: '2025-03-31' });
  });
  it('time handles BCE without a year zero', () => {
    expect(w.time).toMatchObject({ known: 6, spanYears: 2020 + 375 - 1, oldCount: 1 });
    expect(w.books[w.time!.oldest].title).toBe('The Republic');
    expect(w.time!.eras[0]).toMatchObject({ label: 'Antiquity', books: 1 });
  });
  it('authors: undated and earlier reads make an author familiar', () => {
    // Plato (2024) and Pratchett (undated) are known; Sanderson, Reid, McConaughey are new.
    expect(w.authors).toMatchObject({ unique: 5, newToYou: 3 });
    expect(w.authors.top.map((a) => a.name)).toEqual(['Brandon Sanderson']);
  });
  it('history', () => {
    expect(w.history).toMatchObject({ prevYearBooks: 1, prevYearPages: 100, rankByBooks: 1, lifetimeBooks: 9 });
  });
  it('favorites and disagreements', () => {
    expect(w.favorites.map((i) => w.books[i].title)).toEqual(['The Way of Kings', 'Mistborn Trilogy Boxed Set', 'The Republic']);
    expect(w.ratings!.unpopularOpinions.map((i) => w.books[i].title)).toEqual(['The Seven Husbands of Evelyn Hugo', 'Greenlights']);
    expect(w.ratings!.hiddenGems).toEqual([]);
  });
});

describe('enrichment fills gaps and never overrides', () => {
  it('works per book id', () => {
    const lib = parseGoodreadsCsv(csv([{ id: '1', title: 'A', pages: '', year: '', read: '2025/01/02' }, { id: '2', title: 'B', pages: 200, year: 1999, read: '2025/01/03' }, { id: '3', title: 'C', read: '2024/01/01', pages: 10 }]));
    const e = { coverId: 7, subjects: ['Fantasy fiction', 'Fiction'], pages: 321, firstPublishYear: 1950 };
    const w = buildWrapped(lib, { name: '', year: 2025, now: later, enrichment: { 1: e, 2: e } });
    expect(w.books[0]).toMatchObject({ pages: 321, pubYear: 1950, coverId: 7, genre: 'fantasy' });
    expect(w.books[1]).toMatchObject({ pages: 200, pubYear: 1999 });
    expect(w.history!.years[1].pages).toBe(w.totals.pages);
    expect(w.history!.lifetimePages).toBe(531);
  });
});

describe('small and odd years', () => {
  it('one book', () => {
    const w = wrap([{ title: 'Only', rating: 4, read: '2025/05/05' }]);
    sane(w);
    expect(w).toMatchObject({ history: null, time: null, genres: null, favorites: [0] });
    expect(w.superlatives).toEqual({ longest: null, shortest: null, crowdFavorite: null, crowdUnderdog: null });
    expect(w.archetype.id).toBe('curator');
  });
  it('nothing but dates', () => {
    const w = wrap(many(20, () => ({ pages: '', avg: '' })));
    sane(w);
    expect(w).toMatchObject({ ratings: null, time: null, genres: null, favorites: [] });
    expect(w.totals).toMatchObject({ pages: 0, avgPages: null, stackMeters: 0 });
    expect(w.authors.mostPages).toBeNull();
  });
  it('a year with no books, or one not in the library', () => sane(wrap([{ title: 'A', read: '2024/01/01' }])));
  it('300 books', () => sane(wrap(many(300, (i) => ({ rating: 1 + (i % 5), year: 1700 + i })))));
  it('a bulk import on one day is not a binge', () => {
    const w = wrap(many(60, () => ({ read: '2025/03/03', rating: 4 })));
    sane(w);
    expect(w.rhythm.bestBurst.books).toBe(60);
    expect(w.archetype.id).not.toBe('binger');
  });
  it('leap day and Dec 31 fit in 53 weeks', () => sane(wrap([{ title: 'A', read: '2024/02/29' }, { title: 'B', read: '2024/12/31' }], 2024)));
  it('ignores publication years from the future', () => {
    expect(wrap([{ title: 'A', read: '2024/02/29', year: 2026 }], 2024).books[0].pubYear).toBeNull();
  });
  it('a year in progress is measured against the days so far', () => {
    const w = wrap([{ title: 'A', read: '2025/01/10' }, { title: 'B', read: '2025/03/10' }], 2025, new Date(2025, 3, 10));
    expect(w.partialYear).toBe(true);
    expect(w.totals.daysPerBook).toBe(50);
    expect(w.rhythm.quietestMonth).toBe(1); // not the months that have yet to happen
  });
  it('breaks a busiest-month tie by pages', () => {
    const w = wrap([{ title: 'A', read: '2025/01/10', pages: 100 }, { title: 'B', read: '2025/03/10', pages: 400 }]);
    expect(w.rhythm.busiestMonth).toBe(2);
  });
  it('is deterministic', () => {
    const rows = many(40, (i) => ({ id: String(i), rating: 5, read: '2025/03/03' }));
    expect(wrap(rows)).toEqual(wrap([...rows].reverse()));
  });
});

describe('favorites', () => {
  it('spreads across authors', () => {
    const w = wrap(many(12, (i) => ({ rating: 5, avg: 3.9, author: i < 9 ? 'One Author' : `Other ${i}` })));
    const authors = w.favorites.map((i) => w.books[i].author);
    expect(authors.filter((a) => a === 'One Author').length).toBeLessThanOrEqual(2);
    expect(new Set(authors).size).toBe(4);
  });
  it('never calls a two-star book a favorite', () => expect(wrap(many(5, () => ({ rating: 2 }))).favorites).toEqual([]));
});

describe('genres', () => {
  it('is null when most books could not be placed', () => {
    expect(wrap(many(20, (i) => ({ shelves: i < 6 ? 'fantasy' : '' }))).genres).toBeNull();
    expect(wrap(many(20, (i) => ({ shelves: i < 12 ? 'fantasy' : '' }))).genres).toMatchObject({ classified: 12, top: 'fantasy', diversity: 0, fictionPct: 100 });
  });
  it('does not call a 50/50 split of two genres diverse', () => {
    expect(wrap(many(20, (i) => ({ shelves: i % 2 ? 'fantasy' : 'history' }))).genres!.diversity).toBeLessThan(35);
  });
});

describe('archetypes', () => {
  const GENRES = ['fantasy', 'sci-fi', 'mystery', 'history', 'memoir', 'poetry', 'philosophy', 'romance', 'science', 'horror'];
  /** Ordinary in every respect except what the test overrides. */
  const uneven = (i: number) => on([5, 9, 40, 44, 95, 99, 104, 130, 160, 188, 192, 197, 215, 240, 246, 290, 295, 300, 318, 341, 349, 355, 20, 170][i % 24]);
  const plain = (f: (i: number) => Partial<Row>, n = 24): Row[] => [
    ...Array.from({ length: 10 }, (_, i) => ({ title: `Old ${i}`, author: `Author ${i}`, read: on(1 + i * 30, 2024) })),
    ...many(n, (i) => ({
      author: `Author ${i % 19}`, rating: [3, 4, 4, 5, 3, 4][i % 6], avg: 3.95, pages: 340, year: 1990 + i, read: uneven(i),
      shelves: ['fantasy', 'sci-fi', 'fantasy', 'mystery'][i % 4], ...f(i),
    })),
  ];
  const readers: [ArchetypeId, Row[]][] = [
    ['time-traveler', plain((i) => ({ year: [-380, 1605, 1813, 1851, 1922, 1998, 2004, 2016, 1770, 1310][i % 10] }))],
    ['devotee', plain((i) => ({ author: i < 9 ? 'Terry Pratchett' : i < 13 ? 'Robin Hobb' : `Author ${i}` }))],
    ['explorer', plain((i) => ({ author: `Brand New ${i}` }))],
    ['marathoner', plain((i) => ({ pages: 520 + i * 10 }))],
    ['sprinter', plain((i) => ({ pages: 120 + (i % 9) * 15, read: on(3 + ((i * 53) % 360)) }), 60)],
    ['contrarian', plain((i) => (i % 2 ? { rating: 5, avg: 3.3 } : { rating: 2, avg: 4.4 }))],
    ['enthusiast', plain((i) => ({ rating: i % 6 ? 5 : 4, avg: 4.2 }))],
    ['critic', plain((i) => ({ rating: [2, 3, 3, 2, 4, 3][i % 6] }))],
    ['omnivore', plain((i) => ({ shelves: GENRES[i % 10] }))],
    ['specialist', plain((i) => ({ shelves: i === 3 ? 'history' : 'theology' }))],
    ['binger', plain((i) => ({ read: i < 15 ? on(200 + i) : uneven(i) }))],
    ['metronome', plain((i) => ({ read: on(10 + Math.floor(i / 2) * 30 + (i % 2) * 9) }))],
    ['zeitgeist', plain((i) => ({ year: i % 4 ? 2025 : 2024 }))],
    ['curator', plain(() => ({}), 7)],
  ];
  it.each(readers)('%s', (id, rows) => {
    const w = wrap(rows);
    sane(w);
    expect(w.archetype.id).toBe(id);
    expect(w.archetype.secondary).not.toBe(w.archetype.name);
    if (id !== 'curator') expect(w.archetype.description).toMatch(/\d/);
  });
});
