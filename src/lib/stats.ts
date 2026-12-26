import type { Book, BookIx, BuildOptions, Enrichment, Genre, Library, WBook, Wrapped } from './types';
import { pickArchetype } from './archetype';
import { classifyGenre, genreMeta, isCoarse } from './genres';
import { booksForYear, wasFinished } from './parse';
import {
  authorKey,
  capText,
  clamp,
  dayNumber,
  dayOfYear,
  daysInYear,
  isFaceless,
  isoFromDayOfYear,
  mean,
  monthOf,
  round,
  roundOrNull,
  sum,
  yearOf,
} from './util';

export const MAX_TITLE = 200;
export const MAX_AUTHOR = 100;
export const MAX_NAME = 60;

const MINUTES_PER_PAGE = 1.7;
const MM_PER_PAGE = 0.06;

const ERAS: { label: string; from: number; to: number }[] = [
  { label: 'Antiquity', from: -3000, to: 499 },
  { label: 'Medieval', from: 500, to: 1499 },
  { label: 'Early modern', from: 1500, to: 1699 },
  { label: '18th century', from: 1700, to: 1799 },
  { label: '19th century', from: 1800, to: 1899 },
  { label: 'Early 20th century', from: 1900, to: 1949 },
  { label: 'Postwar', from: 1950, to: 1979 },
  { label: 'Late 20th century', from: 1980, to: 1999 },
  { label: '2000s', from: 2000, to: 2009 },
  { label: '2010s', from: 2010, to: 2019 },
  { label: '2020s', from: 2020, to: 2029 },
];
const eraFor = (y: number) =>
  ERAS.find((e) => y >= e.from && y <= e.to) ??
  // Past 2029 the pattern simply continues.
  { label: `${Math.floor(y / 10) * 10}s`, from: Math.floor(y / 10) * 10, to: Math.floor(y / 10) * 10 + 9 };

function toWBook(b: Book & { dateRead: string }, year: number, e: Enrichment | undefined): WBook {
  // Nobody finishes a book more than a year before it is published; that is a typo, not a fact.
  const known = b.pubYear ?? e?.firstPublishYear ?? null;
  const pubYear = known !== null && known <= year + 1 ? known : null;
  return {
    title: capText(b.title, MAX_TITLE),
    author: capText(b.author, MAX_AUTHOR),
    rating: b.myRating,
    avg: b.avgRating,
    pages: b.pages ?? e?.pages ?? null,
    pubYear,
    dateRead: b.dateRead,
    isbn: b.isbn13 ?? b.isbn10,
    coverId: e?.coverId ?? null,
    genre: classifyGenre({ ...b, pubYear }, e?.subjects ?? []),
    reread: b.readCount > 1 || b.shelves.some((s) => /^re-?read(s|ing)?$/.test(s)),
  };
}

/** Indices of `books` that pass `keep`, sorted by `by` ascending, ties in reading order. */
function rank(books: WBook[], keep: (b: WBook) => boolean, by: (b: WBook) => number): BookIx[] {
  return books
    .flatMap((b, i) => (keep(b) ? [{ i, k: by(b) }] : []))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.i);
}

function buildHistory(library: Library, year: number, books: WBook[]): Wrapped['history'] {
  const finished = library.books.filter(wasFinished);
  const byYear = new Map<number, { year: number; books: number; pages: number }>();
  for (const b of finished) {
    const y = yearOf(b.dateRead);
    const row = byYear.get(y) ?? { year: y, books: 0, pages: 0 };
    row.books += 1;
    row.pages += b.pages ?? 0;
    byYear.set(y, row);
  }
  const mine = byYear.get(year);
  if (!mine || byYear.size < 2) return null;
  const exportPages = mine.pages;
  mine.pages = sum(books.map((b) => b.pages ?? 0)); // includes page counts filled in by enrichment
  const undated = library.books.filter((b) => b.exclusiveShelf === 'read' && !b.dateRead);
  const years = [...byYear.values()].sort((a, b) => a.year - b.year);
  const prev = byYear.get(year - 1) ?? null;
  return {
    years,
    prevYearBooks: prev?.books ?? null,
    // Years of books with no page counts are unknown, not zero.
    prevYearPages: prev && prev.pages > 0 ? prev.pages : null,
    rankByBooks: 1 + years.filter((y) => y.books > mine.books).length,
    lifetimeBooks: finished.length + undated.length,
    lifetimePages: sum([...finished, ...undated].map((b) => b.pages ?? 0)) + mine.pages - exportPages,
  };
}

function buildRhythm(books: WBook[], year: number, elapsedDays: number, partial: boolean): Wrapped['rhythm'] {
  const months = Array.from({ length: 12 }, () => ({ books: 0, pages: 0 }));
  const weeks = Array.from({ length: 53 }, () => 0);
  const weekdays = Array.from({ length: 7 }, () => 0);
  const doys = books.map((b) => dayOfYear(b.dateRead));

  books.forEach((b, i) => {
    const m = months[monthOf(b.dateRead)];
    m.books += 1;
    m.pages += b.pages ?? 0;
    weeks[Math.floor((doys[i] - 1) / 7)] += 1;
    weekdays[(((dayNumber(b.dateRead) + 3) % 7) + 7) % 7] += 1; // the epoch was a Thursday
  });

  let busiestMonth = 0;
  months.forEach((m, i) => {
    const top = months[busiestMonth];
    if (m.books > top.books || (m.books === top.books && m.pages > top.pages)) busiestMonth = i;
  });

  // In an unfinished year, months still to come (and the current one) have not had their chance to be quiet.
  const monthsOver = partial ? monthOf(isoFromDayOfYear(year, elapsedDays)) : 12;
  let quietestMonth: number | null = null;
  let longestGap = 0;
  let streak = 0;
  let longestStreakMonths = 0;
  let gap = 0;
  months.forEach((m, i) => {
    streak = m.books ? streak + 1 : 0;
    longestStreakMonths = Math.max(longestStreakMonths, streak);
    gap = m.books || i >= monthsOver ? 0 : gap + 1;
    if (gap > longestGap) {
      longestGap = gap;
      quietestMonth = i - gap + 1;
    }
  });

  let longestDroughtDays = doys.length ? doys[0] - 1 : 0;
  for (let i = 1; i < doys.length; i++) longestDroughtDays = Math.max(longestDroughtDays, doys[i] - doys[i - 1]);

  const bestBurst = { books: 0, start: books[0]?.dateRead ?? `${year}-01-01` };
  for (let i = 0, j = 0; i < doys.length; i++) {
    while (j < doys.length && doys[j] < doys[i] + 30) j++;
    if (j - i > bestBurst.books) Object.assign(bestBurst, { books: j - i, start: books[i].dateRead });
  }

  const seasonOf = (ms: number[]) => ({ books: sum(ms.map((m) => months[m].books)), pages: sum(ms.map((m) => months[m].pages)) });
  const season = (
    [
      ['winter', seasonOf([11, 0, 1])],
      ['spring', seasonOf([2, 3, 4])],
      ['summer', seasonOf([5, 6, 7])],
      ['autumn', seasonOf([8, 9, 10])],
    ] as const
  ).reduce((a, b) => (b[1].books > a[1].books || (b[1].books === a[1].books && b[1].pages > a[1].pages) ? b : a))[0];

  return {
    months,
    busiestMonth,
    quietestMonth,
    weeks,
    weekdays,
    longestStreakMonths,
    longestDroughtDays,
    bestBurst,
    first: 0,
    last: Math.max(0, books.length - 1),
    season,
  };
}

function buildRatings(books: WBook[]): Wrapped['ratings'] {
  const rated = books.filter((b): b is WBook & { rating: number } => b.rating !== null);
  if (!rated.length) return null;
  const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const b of rated) distribution[b.rating - 1] += 1;
  const average = mean(rated.map((b) => b.rating))!;

  const both = rated.filter((b): b is WBook & { rating: number; avg: number } => b.avg !== null);
  const vsCrowd = mean(both.map((b) => b.rating - b.avg));
  const agreeing = both.filter((b) => b.rating >= Math.round(b.avg)).length;

  let temperament: 'generous' | 'balanced' | 'tough' = 'balanced';
  if (rated.length >= 3) {
    if (vsCrowd !== null && both.length >= 3) temperament = vsCrowd > 0.25 ? 'generous' : vsCrowd < -0.25 ? 'tough' : 'balanced';
    else temperament = average >= 4.25 ? 'generous' : average <= 3.4 ? 'tough' : 'balanced';
  }

  const diff = (b: WBook) => (b.rating ?? 0) - (b.avg ?? 0);
  return {
    rated: rated.length,
    average: round(average, 2),
    distribution,
    fiveStarPct: round((distribution[4] / rated.length) * 100),
    vsCrowd: roundOrNull(vsCrowd, 2),
    agreementPct: both.length ? round((agreeing / both.length) * 100) : null,
    temperament,
    // Five stars on a 4.1 book is agreement, not a gem: the crowd has to have been lukewarm.
    hiddenGems: rank(books, (b) => b.rating !== null && b.avg !== null && b.rating >= 4 && b.avg < 3.9 && diff(b) >= 0.95, (b) => -diff(b)).slice(0, 3),
    unpopularOpinions: rank(books, (b) => b.rating !== null && b.avg !== null && b.rating <= 3 && diff(b) <= -1.15, diff).slice(0, 3),
  };
}

function pickFavorites(books: WBook[], source: Book[]): BookIx[] {
  const LIMIT = 6;
  const score = (i: BookIx): number => {
    const b = books[i];
    const src = source[i];
    return (
      (b.avg === null ? 0.7 : (b.rating ?? 0) - b.avg) +
      (src.shelves.some((s) => /^(all-time-)?fav(ou?rites?|s)?\b/.test(s)) ? 1.5 : 0) +
      (b.reread ? 0.3 : 0) +
      (src.hasReview ? 0.2 : 0)
    );
  };
  const tier = (stars: number) =>
    books
      .map((b, i) => ({ i, on: b.rating === stars, s: b.rating === stars ? score(i) : 0 }))
      .filter((x) => x.on)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((x) => x.i);

  const picked: BookIx[] = [];
  const perAuthor = new Map<string, number>();
  const take = (pool: BookIx[], maxPerAuthor: number, limit: number) => {
    for (const i of pool) {
      if (picked.length >= limit) return;
      const k = authorKey(books[i].author);
      const n = perAuthor.get(k) ?? 0;
      if (n >= maxPerAuthor || picked.includes(i)) continue;
      picked.push(i);
      perAuthor.set(k, n + 1);
    }
  };

  const fives = tier(5);
  const fours = tier(4);
  take(fives, 1, LIMIT);
  take(fives, 2, LIMIT);
  take(fours, 1, LIMIT);
  // Someone who only read one author still gets a shelf, just a short one.
  if (picked.length < 3) take([...fives, ...fours], 3, 3);
  // A hard marker's threes are their fours. Anything lower is nobody's favorite.
  if (!picked.length) take(tier(3), 1, 3);
  return picked;
}

function buildTime(books: WBook[], year: number): Wrapped['time'] {
  const known = books.map((b, i) => ({ i, y: b.pubYear, r: b.rating ?? 0 })).filter((x): x is { i: number; y: number; r: number } => x.y !== null);
  if (known.length < 2 || known.length < books.length * 0.25) return null;
  const sorted = [...known].sort((a, b) => a.y - b.y || a.i - b.i);
  const oldest = sorted[0];
  // Of several equally new books, show the one they liked best.
  const newest = sorted.filter((x) => x.y === sorted[sorted.length - 1].y).reduce((a, b) => (b.r > a.r ? b : a));
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid].y : Math.round((sorted[mid - 1].y + sorted[mid].y) / 2);

  const eras: NonNullable<Wrapped['time']>['eras'] = [];
  const decades: { decade: number; books: number }[] = [];
  for (const { y } of sorted) {
    const era = eraFor(y);
    const lastEra = eras[eras.length - 1];
    if (lastEra?.label === era.label) lastEra.books += 1;
    else eras.push({ ...era, books: 1 });
    if (y < 1900) continue;
    const decade = Math.floor(y / 10) * 10;
    const lastDecade = decades[decades.length - 1];
    if (lastDecade?.decade === decade) lastDecade.books += 1;
    else decades.push({ decade, books: 1 });
  }

  return {
    known: known.length,
    oldest: oldest.i,
    newest: newest.i,
    // There is no year zero: 1 BCE to 1 CE is one year.
    spanYears: newest.y - oldest.y - (oldest.y < 0 && newest.y > 0 ? 1 : 0),
    medianPubYear: median || 1,
    freshCount: known.filter((x) => x.y >= year - 1).length,
    oldCount: known.filter((x) => x.y < 1950).length,
    eras,
    decades,
  };
}

function buildAuthors(library: Library, year: number, books: WBook[], hasHistory: boolean): Wrapped['authors'] {
  const byAuthor = new Map<string, { name: string; books: number; pages: number; ratings: number[] }>();
  for (const b of books) {
    const k = authorKey(b.author);
    const row = byAuthor.get(k) ?? { name: b.author, books: 0, pages: 0, ratings: [] };
    row.books += 1;
    row.pages += b.pages ?? 0;
    if (b.rating !== null) row.ratings.push(b.rating);
    byAuthor.set(k, row);
  }
  const people = [...byAuthor.values()]
    .filter((a) => !isFaceless(a.name))
    .map(({ ratings, ...a }) => ({ ...a, avgRating: roundOrNull(mean(ratings), 2) }));
  people.sort(
    (a, b) => b.books - a.books || (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.pages - a.pages || a.name.localeCompare(b.name, 'en'),
  );
  const repeat = people.filter((a) => a.books >= 2);

  // Undated books on the read shelf were read at some point; if shelved before this year, count the author as known.
  const earlier = library.books.filter((b) =>
    wasFinished(b) ? yearOf(b.dateRead) < year : b.exclusiveShelf === 'read' && (b.dateAdded === null || yearOf(b.dateAdded) < year),
  );
  const seen = new Set(earlier.map((b) => authorKey(b.author)));
  const hasEarlierYear = earlier.some((b) => b.dateRead !== null);

  const heaviest = people.reduce<(typeof people)[number] | null>((a, b) => (!a || b.pages > a.pages ? b : a), null);
  return {
    unique: byAuthor.size,
    newToYou: hasHistory && hasEarlierYear ? [...byAuthor.keys()].filter((k) => !seen.has(k)).length : null,
    top: (repeat.length ? repeat : people).slice(0, 5),
    mostPages: heaviest && heaviest.pages > 0 ? { name: heaviest.name, pages: heaviest.pages } : null,
  };
}

function buildGenres(books: WBook[]): Wrapped['genres'] {
  const byGenre = new Map<Genre, { books: number; ratings: number[] }>();
  for (const b of books) {
    if (!b.genre) continue;
    const row = byGenre.get(b.genre) ?? { books: 0, ratings: [] };
    row.books += 1;
    if (b.rating !== null) row.ratings.push(b.rating);
    byGenre.set(b.genre, row);
  }
  const classified = sum([...byGenre.values()].map((g) => g.books));
  const specific = sum([...byGenre].filter(([g]) => !isCoarse(g)).map(([, r]) => r.books));
  // "Your top genre was Fiction" is not worth a scene, so some of it has to be more precise than that.
  if (classified < 3 || classified < books.length * 0.4 || specific < classified * 0.25) return null;

  const breakdown = [...byGenre]
    .map(([genre, r]) => ({
      genre,
      books: r.books,
      pct: round((r.books / classified) * 100),
      avgRating: roundOrNull(mean(r.ratings), 2),
      rated: r.ratings.length,
    }))
    .sort(
      (a, b) =>
        b.books - a.books ||
        Number(isCoarse(a.genre)) - Number(isCoarse(b.genre)) ||
        (b.avgRating ?? 0) - (a.avgRating ?? 0) ||
        a.genre.localeCompare(b.genre),
    );
  const entropy = -sum(breakdown.map((g) => (g.books / classified) * Math.log(g.books / classified)));
  const bestRated = breakdown
    .filter((g) => g.rated >= 2 && !isCoarse(g.genre))
    .reduce<(typeof breakdown)[number] | null>((a, b) => (!a || b.avgRating! > a.avgRating! ? b : a), null);

  return {
    classified,
    breakdown: breakdown.map(({ rated, ...g }) => g),
    top: breakdown[0].genre,
    // Against a fixed twelve even genres. Dividing by the reader's own genre count would call a 1-1 split perfectly diverse.
    diversity: round(clamp((entropy / Math.log(12)) * 100, 0, 100)),
    fictionPct: round((sum(breakdown.filter((g) => genreMeta[g.genre].fiction).map((g) => g.books)) / classified) * 100),
    bestRated: bestRated?.genre ?? null,
  };
}

function buildSuperlatives(books: WBook[]): Wrapped['superlatives'] {
  /** Both ends of a scale, or neither when there is no contest. */
  const ends = (value: (b: WBook) => number | null): [BookIx | null, BookIx | null] => {
    const order = rank(books, (b) => value(b) !== null, (b) => value(b)!);
    const lo = order[0];
    if (order.length < 2 || value(books[lo]) === value(books[order[order.length - 1]])) return [null, null];
    const top = value(books[order[order.length - 1]]);
    return [lo, order.find((i) => value(books[i]) === top)!];
  };
  const [shortest, longest] = ends((b) => b.pages);
  const [crowdUnderdog, crowdFavorite] = ends((b) => b.avg);
  return { longest, shortest, crowdFavorite, crowdUnderdog };
}

export function buildWrapped(library: Library, options: BuildOptions): Wrapped {
  const { year, enrichment = {} } = options;
  const now = options.now ?? new Date();
  const source = booksForYear(library, year) as (Book & { dateRead: string })[];
  const books = source.map((b) => toWBook(b, year, Object.hasOwn(enrichment, b.id) ? enrichment[b.id] : undefined));

  const partialYear = year === now.getFullYear();
  const today = Math.round((Date.UTC(year, now.getMonth(), now.getDate()) - Date.UTC(year, 0, 1)) / 86_400_000) + 1;
  const lastDoy = books.length ? dayOfYear(books[books.length - 1].dateRead) : 1;
  const elapsedDays = partialYear ? Math.max(today, lastDoy) : daysInYear(year);

  const paged = source.flatMap((b, i) => (books[i].pages === null ? [] : [{ pages: books[i].pages!, hard: /hard|library binding|board/i.test(b.binding ?? '') }]));
  const pages = sum(paged.map((p) => p.pages));

  const history = buildHistory(library, year, books);
  const base: Omit<Wrapped, 'archetype'> = {
    v: 1,
    name: capText(options.name.replace(/\s+/g, ' ').trim(), MAX_NAME),
    year,
    partialYear,
    books,
    totals: {
      books: books.length,
      pages,
      booksWithPages: paged.length,
      avgPages: paged.length ? round(pages / paged.length) : null,
      hours: round((pages * MINUTES_PER_PAGE) / 60),
      daysPerBook: books.length ? round(elapsedDays / books.length, 1) : 0,
      pagesPerDay: round(pages / elapsedDays, 1),
      stackMeters: round(sum(paged.map((p) => p.pages * MM_PER_PAGE + (p.hard ? 5 : 0.6))) / 1000, 2),
      rereads: books.filter((b) => b.reread).length,
    },
    history,
    rhythm: buildRhythm(books, year, elapsedDays, partialYear),
    ratings: buildRatings(books),
    favorites: pickFavorites(books, source),
    time: buildTime(books, year),
    authors: buildAuthors(library, year, books, history !== null),
    genres: buildGenres(books),
    superlatives: buildSuperlatives(books),
  };
  return { ...base, archetype: pickArchetype(base) };
}
