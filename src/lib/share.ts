import LZString from 'lz-string';
import type { Archetype, ArchetypeId, Genre, WBook, Wrapped } from './types';
import { MAX_AUTHOR, MAX_NAME, MAX_TITLE } from './stats';
import { capText, dayOfYear, daysInYear, isoFromDayOfYear } from './util';

/**
 * Share payloads are positional arrays: no keys, author names stored once, dates as day-of-year,
 * ISBNs packed. The same codec that writes a field validates it on the way back in, because a
 * payload is whatever a stranger typed after the `#`. Codecs throw on bad input; the exported
 * functions turn that into null.
 */

const MAX_BOOKS = 2_000;
const MAX_SINGLE = 80_000;
const MAX_DUET = 160_000;

/** Bump when positions change. Independent of Wrapped.v so an encoding tweak does not need a schema bump. */
const FORMAT = 1;

interface Codec<T> {
  enc(v: T): unknown;
  dec(u: unknown): T;
}

const bad = (what: string): never => {
  throw new Error(`Bad share payload: ${what}`);
};

const num = (min: number, max: number): Codec<number> => ({
  enc: (v) => v,
  dec: (u) => (typeof u === 'number' && Number.isFinite(u) && u >= min && u <= max ? u : bad('number')),
});
const int = (min: number, max: number): Codec<number> => ({
  enc: (v) => v,
  dec: (u) => (Number.isInteger(u) ? num(min, max).dec(u) : bad('integer')),
});
const text = (max: number): Codec<string> => ({
  enc: (v) => capText(v, max),
  dec: (u) => (typeof u === 'string' && u.length <= max ? u : bad('text')),
});
const flag: Codec<boolean> = { enc: (v) => (v ? 1 : 0), dec: (u) => (u === 1 ? true : u === 0 ? false : bad('flag')) };
const oneOf = <T extends string>(values: readonly T[]): Codec<T> => ({
  enc: (v) => values.indexOf(v),
  dec: (u) => (typeof u === 'number' ? (values[u] ?? bad('option')) : bad('option')),
});
const nullable = <T>(c: Codec<T>): Codec<T | null> => ({
  enc: (v) => (v === null ? null : c.enc(v)),
  dec: (u) => (u === null ? null : c.dec(u)),
});
const list = <T>(c: Codec<T>, max: number, min = 0): Codec<T[]> => ({
  enc: (v) => v.map(c.enc),
  dec: (u) => (Array.isArray(u) && u.length <= max && u.length >= min ? u.map((x) => c.dec(x)) : bad('list')),
});
const record = <T extends object>(fields: { [K in keyof T]-?: Codec<T[K]> }): Codec<T> => {
  const keys = Object.keys(fields) as (keyof T)[];
  return {
    enc: (v) => keys.map((k) => fields[k].enc(v[k])),
    dec: (u) => {
      if (!Array.isArray(u) || u.length !== keys.length) return bad('record');
      const out = {} as T;
      keys.forEach((k, i) => (out[k] = fields[k].dec(u[i])));
      return out;
    },
  };
};

/** Order matters: positions in these lists are part of the format. Append only. */
const GENRES: Genre[] = [
  'fantasy', 'scifi', 'romance', 'mystery', 'horror', 'literary', 'historical', 'classics', 'ya', 'history',
  'biography', 'science', 'philosophy', 'religion', 'selfhelp', 'business', 'poetry', 'comics', 'nonfiction', 'fiction',
];
const ARCHETYPES: ArchetypeId[] = [
  'time-traveler', 'devotee', 'explorer', 'marathoner', 'sprinter', 'contrarian', 'enthusiast', 'critic', 'omnivore',
  'specialist', 'binger', 'metronome', 'zeitgeist', 'curator',
];

const count = int(0, 1e9);
const amount = num(0, 1e9);
const stars = num(0, 5);
const pct = num(0, 100);
const pubYear = int(-5000, 9999);
const genre = oneOf(GENRES);

const ean = (body: string) => (10 - ([...body].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10;

/** 978-prefixed ISBNs become their nine meaningful digits in base 36; the rest is recomputed. */
const isbn: Codec<string> = {
  enc: (v) => {
    const body = v.slice(0, 12);
    return /^978\d{10}$/.test(v) && v === body + ean(body) ? Number(v.slice(3, 12)).toString(36) : `=${v}`;
  },
  dec: (u) => {
    if (typeof u !== 'string' || u.length > 14) return bad('isbn');
    if (u[0] === '=') return /^=[0-9X]{10,13}$/.test(u) ? u.slice(1) : bad('isbn');
    const n = /^[0-9a-z]{1,6}$/.test(u) ? parseInt(u, 36) : NaN;
    if (!(n < 1e9)) return bad('isbn');
    const body = `978${String(n).padStart(9, '0')}`;
    return body + ean(body);
  },
};

const months = list(record<{ books: number; pages: number }>({ books: count, pages: count }), 12, 12);
const counts = (n: number) => list(count, n, n);

function codecFor(year: number, books: number) {
  const ix = int(0, books - 1);
  const ixs = (max: number) => list(ix, max);
  const day: Codec<string> = {
    enc: dayOfYear,
    dec: (u) => isoFromDayOfYear(year, int(1, daysInYear(year)).dec(u)),
  };
  const distribution = counts(5) as unknown as Codec<[number, number, number, number, number]>;
  const archetype: Codec<Archetype> = record<Archetype>({
    id: oneOf(ARCHETYPES),
    name: text(60),
    tagline: text(160),
    description: text(1200),
    traits: list(text(160), 6),
    secondary: nullable(text(60)),
  });

  type Rest = Omit<Wrapped, 'v' | 'year' | 'books'>;
  const rest = record<Rest>({
    name: text(MAX_NAME),
    partialYear: flag,
    totals: record<Wrapped['totals']>({
      books: int(books, books),
      pages: count,
      booksWithPages: int(0, books),
      avgPages: nullable(amount),
      hours: amount,
      daysPerBook: num(0, 366),
      pagesPerDay: amount,
      stackMeters: amount,
      rereads: int(0, books),
    }),
    history: nullable(
      record<NonNullable<Wrapped['history']>>({
        years: list(record<{ year: number; books: number; pages: number }>({ year: int(1000, 9999), books: count, pages: count }), 200),
        prevYearBooks: nullable(count),
        prevYearPages: nullable(count),
        rankByBooks: int(1, 1000),
        lifetimeBooks: count,
        lifetimePages: count,
      }),
    ),
    rhythm: record<Wrapped['rhythm']>({
      months,
      busiestMonth: int(0, 11),
      quietestMonth: nullable(int(0, 11)),
      weeks: counts(53),
      weekdays: counts(7),
      longestStreakMonths: int(0, 12),
      longestDroughtDays: int(0, 366),
      bestBurst: record<{ books: number; start: string }>({ books: int(0, books), start: day }),
      first: ix,
      last: ix,
      season: oneOf(['winter', 'spring', 'summer', 'autumn'] as const),
    }),
    ratings: nullable(
      record<NonNullable<Wrapped['ratings']>>({
        rated: int(1, books),
        average: stars,
        distribution,
        fiveStarPct: pct,
        vsCrowd: nullable(num(-5, 5)),
        agreementPct: nullable(pct),
        temperament: oneOf(['generous', 'balanced', 'tough'] as const),
        hiddenGems: ixs(3),
        unpopularOpinions: ixs(3),
      }),
    ),
    favorites: ixs(6),
    time: nullable(
      record<NonNullable<Wrapped['time']>>({
        known: int(1, books),
        oldest: ix,
        newest: ix,
        spanYears: int(0, 15_000),
        medianPubYear: pubYear,
        freshCount: int(0, books),
        oldCount: int(0, books),
        eras: list(record<{ label: string; from: number; to: number; books: number }>({ label: text(40), from: pubYear, to: pubYear, books: int(1, books) }), 40),
        decades: list(record<{ decade: number; books: number }>({ decade: pubYear, books: int(1, books) }), 40),
      }),
    ),
    authors: record<Wrapped['authors']>({
      unique: int(0, books),
      newToYou: nullable(int(0, books)),
      top: list(
        record<Wrapped['authors']['top'][number]>({ name: text(MAX_AUTHOR), books: int(1, books), pages: count, avgRating: nullable(stars) }),
        5,
      ),
      mostPages: nullable(record<{ name: string; pages: number }>({ name: text(MAX_AUTHOR), pages: count })),
    }),
    genres: nullable(
      record<NonNullable<Wrapped['genres']>>({
        classified: int(1, books),
        breakdown: list(
          record<NonNullable<Wrapped['genres']>['breakdown'][number]>({ genre, books: int(1, books), pct, avgRating: nullable(stars) }),
          GENRES.length,
          1,
        ),
        top: genre,
        diversity: pct,
        fictionPct: pct,
        bestRated: nullable(genre),
      }),
    ),
    superlatives: record<Wrapped['superlatives']>({
      longest: nullable(ix),
      shortest: nullable(ix),
      crowdFavorite: nullable(ix),
      crowdUnderdog: nullable(ix),
    }),
    archetype,
  });
  return { rest, day };
}

/** Everything about a book except its author, which is an index into a shared list. */
function bookCodec(day: Codec<string>, authors: string[]): Codec<WBook> {
  const author: Codec<string> = {
    enc: (v) => authors.indexOf(capText(v, MAX_AUTHOR)),
    dec: (u) => authors[int(0, authors.length - 1).dec(u)],
  };
  return record<WBook>({
    title: text(MAX_TITLE),
    author,
    rating: nullable(int(1, 5)),
    avg: nullable(stars),
    pages: nullable(int(1, 100_000)),
    pubYear: nullable(pubYear),
    dateRead: day,
    isbn: nullable(isbn),
    coverId: nullable(int(1, 1e12)),
    genre: nullable(genre),
    reread: flag,
  });
}

/** Columns compress far better than rows: all titles together, then all dates, and so on. */
const flip = (rows: unknown[][], width: number): unknown[][] => Array.from({ length: width }, (_, c) => rows.map((r) => r[c]));
const BOOK_FIELDS = 11;

function pack(w: Wrapped): unknown[] {
  const { rest, day } = codecFor(w.year, w.books.length);
  const authors = [...new Set(w.books.map((b) => capText(b.author, MAX_AUTHOR)))];
  const book = bookCodec(day, authors);
  return [FORMAT, w.v, w.year, authors, flip(w.books.map((b) => book.enc(b) as unknown[]), BOOK_FIELDS), rest.enc(w)];
}

function unpack(u: unknown): Wrapped {
  if (!Array.isArray(u) || u.length !== 6 || u[0] !== FORMAT || u[1] !== 1) return bad('version');
  const year = int(1000, 9999).dec(u[2]);
  const authors = list(text(MAX_AUTHOR), MAX_BOOKS, 1).dec(u[3]);
  const columns = u[4];
  if (!Array.isArray(columns) || columns.length !== BOOK_FIELDS || !columns.every(Array.isArray)) return bad('books');
  const n = columns[0].length;
  if (n < 1 || n > MAX_BOOKS || !columns.every((c) => c.length === n)) return bad('books');
  const { rest, day } = codecFor(year, n);
  const book = bookCodec(day, authors);
  const books = flip(columns, n).map((row) => book.dec(row));
  const { name, partialYear, ...others } = rest.dec(u[5]);
  return { v: 1, name, year, partialYear, books, ...others };
}

const squeeze = (data: unknown): string => LZString.compressToEncodedURIComponent(JSON.stringify(data));

function expand(payload: unknown, max: number): unknown {
  if (typeof payload !== 'string' || !payload || payload.length > max) return bad('length');
  // Some apps percent-encode the "+" in a pasted link, or turn it into a space.
  const json = LZString.decompressFromEncodedURIComponent(payload.replace(/%2B/gi, '+').replace(/%24/g, '$').trim());
  // Compression can hide a very large string in a short link.
  if (!json || json.length > max * 8) return bad('content');
  return JSON.parse(json);
}

function attempt<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

export const encodeShare = (w: Wrapped): string => squeeze(pack(w));
export const decodeShare = (payload: string): Wrapped | null => attempt(() => unpack(expand(payload, MAX_SINGLE)));

export const encodeDuetShare = (a: Wrapped, b: Wrapped): string => squeeze([pack(a), pack(b)]);
export const decodeDuetShare = (payload: string): { a: Wrapped; b: Wrapped } | null =>
  attempt(() => {
    const u = expand(payload, MAX_DUET);
    return Array.isArray(u) && u.length === 2 ? { a: unpack(u[0]), b: unpack(u[1]) } : bad('duet');
  });
