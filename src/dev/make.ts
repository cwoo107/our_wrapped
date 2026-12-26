/** Builds Wrapped fixtures from hand-written rows, so UI work never depends on the engine. */
import type { Archetype, Genre, WBook, Wrapped } from '../lib';

export type Row = [title: string, author: string, rating: number | null, avg: number, pages: number | null, pubYear: number | null, read: string, genre: string | null, isbn: string | null, cover: number | null];

const FICTION = new Set(['fantasy', 'scifi', 'romance', 'mystery', 'horror', 'literary', 'historical', 'classics', 'ya', 'fiction', 'comics', 'poetry']);
const day = (iso: string) => Math.round((Date.parse(iso) - Date.UTC(+iso.slice(0, 4), 0, 1)) / 864e5);
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

export function make(name: string, year: number, rows: Row[], history: [number, number, number][], archetype: Archetype, sparse = false): Wrapped {
  const books: WBook[] = rows.map(([title, author, rating, avg, pages, pubYear, dateRead, genre, isbn, coverId]) => ({
    title, author, rating, avg, pages, pubYear, dateRead, isbn, coverId, genre: genre as Genre | null, reread: false,
  }));
  if (!sparse && books[2]) books[2].reread = true;
  const n = books.length;
  const pages = sum(books.map((b) => b.pages ?? 0));
  const paged = books.map((b, i) => i).filter((i) => books[i].pages);
  const by = (ix: number[], f: (b: WBook) => number) => [...ix].sort((a, b) => f(books[a]) - f(books[b]));
  const all = books.map((_, i) => i);

  const months = Array.from({ length: 12 }, (_, m) => {
    const bs = books.filter((b) => +b.dateRead.slice(5, 7) === m + 1);
    return { books: bs.length, pages: sum(bs.map((b) => b.pages ?? 0)) };
  });
  const weeks = Array<number>(53).fill(0);
  const weekdays = Array<number>(7).fill(0);
  books.forEach((b) => {
    weeks[Math.floor(day(b.dateRead) / 7)]++;
    weekdays[(new Date(b.dateRead).getUTCDay() + 6) % 7]++;
  });
  const days = books.map((b) => day(b.dateRead));
  let burst = { books: 0, start: books[0].dateRead };
  days.forEach((d, i) => {
    const c = days.filter((x) => x >= d && x < d + 30).length;
    if (c > burst.books) burst = { books: c, start: books[i].dateRead };
  });
  let streak = 0, run = 0;
  months.forEach((m) => (streak = Math.max(streak, (run = m.books ? run + 1 : 0))));

  const rated = all.filter((i) => books[i].rating !== null);
  const dist = [1, 2, 3, 4, 5].map((s) => rated.filter((i) => books[i].rating === s).length) as [number, number, number, number, number];
  const gap = (b: WBook) => (b.rating ?? 0) - (b.avg ?? 0);
  const favorites = by(rated.filter((i) => books[i].rating! >= 4), (b) => -(b.rating! * 10 + gap(b))).slice(0, 6);

  const dated = by(all.filter((i) => books[i].pubYear !== null), (b) => b.pubYear!);
  const yr = (i: number) => books[i].pubYear!;
  const ERAS: [string, number, number][] = [['Antiquity', -3000, 499], ['1500-1799', 1500, 1799], ['19th century', 1800, 1899], ['1900-1949', 1900, 1949], ['1950-1999', 1950, 1999], ['2000-2019', 2000, 2019], ['2020 onward', 2020, 2100]];

  const authors = new Map<string, WBook[]>();
  books.forEach((b) => authors.set(b.author, [...(authors.get(b.author) ?? []), b]));
  const avgOf = (bs: WBook[]) => {
    const r = bs.filter((b) => b.rating !== null).map((b) => b.rating!);
    return r.length ? r1(sum(r) / r.length) : null;
  };
  const ranked = [...authors].map(([a, bs]) => ({ name: a, books: bs.length, pages: sum(bs.map((b) => b.pages ?? 0)), avgRating: avgOf(bs) })).sort((a, b) => b.books - a.books || b.pages - a.pages);
  const multi = ranked.filter((a) => a.books > 1);

  const gen = new Map<Genre, WBook[]>();
  books.forEach((b) => b.genre && gen.set(b.genre, [...(gen.get(b.genre) ?? []), b]));
  const classified = sum([...gen.values()].map((g) => g.length));
  const breakdown = [...gen].map(([genre, bs]) => ({ genre, books: bs.length, pct: Math.round((bs.length / classified) * 100), avgRating: avgOf(bs) })).sort((a, b) => b.books - a.books);

  const hist = [...history, [year, n, pages] as [number, number, number]];
  return {
    v: 1, name, year, partialYear: false, books,
    totals: {
      books: n, pages, booksWithPages: paged.length, avgPages: paged.length ? Math.round(pages / paged.length) : null,
      hours: Math.round((pages * 1.7) / 60), daysPerBook: r1(365 / n), pagesPerDay: Math.round(pages / 365),
      stackMeters: Math.round((pages * 0.00006 + n * 0.003) * 100) / 100, rereads: books.filter((b) => b.reread).length,
    },
    history: history.length
      ? {
          years: hist.map(([y, b, p]) => ({ year: y, books: b, pages: p })),
          prevYearBooks: history[history.length - 1][1], prevYearPages: history[history.length - 1][2],
          rankByBooks: 1 + history.filter((h) => h[1] > n).length,
          lifetimeBooks: sum(hist.map((h) => h[1])), lifetimePages: sum(hist.map((h) => h[2])),
        }
      : null,
    rhythm: {
      months, busiestMonth: months.reduce((b, m, i) => (m.books > months[b].books ? i : b), 0),
      quietestMonth: months.findIndex((m) => !m.books) === -1 ? null : months.findIndex((m) => !m.books),
      weeks, weekdays, longestStreakMonths: streak,
      longestDroughtDays: Math.max(...days.map((d, i) => d - (i ? days[i - 1] : 0))),
      bestBurst: burst, first: 0, last: n - 1, season: 'summer',
    },
    ratings: sparse
      ? null
      : {
          rated: rated.length, average: Math.round((sum(rated.map((i) => books[i].rating!)) / rated.length) * 100) / 100, distribution: dist,
          fiveStarPct: Math.round((dist[4] / rated.length) * 100), vsCrowd: Math.round((sum(rated.map((i) => gap(books[i]))) / rated.length) * 100) / 100,
          agreementPct: Math.round((rated.filter((i) => books[i].rating! >= Math.round(books[i].avg!)).length / rated.length) * 100),
          temperament: 'balanced',
          hiddenGems: by(rated, (b) => -gap(b)).filter((i) => gap(books[i]) > 0.8).slice(0, 3),
          unpopularOpinions: by(rated, gap).filter((i) => gap(books[i]) < -0.8).slice(0, 3),
        },
    favorites: sparse ? [] : favorites,
    time: sparse || !dated.length
      ? null
      : {
          known: dated.length, oldest: dated[0], newest: dated[dated.length - 1], spanYears: yr(dated[dated.length - 1]) - yr(dated[0]),
          medianPubYear: yr(dated[Math.floor(dated.length / 2)]), freshCount: dated.filter((i) => yr(i) >= year - 1).length, oldCount: dated.filter((i) => yr(i) < 1950).length,
          eras: ERAS.map(([label, from, to]) => ({ label, from, to, books: dated.filter((i) => yr(i) >= from && yr(i) <= to).length })).filter((e) => e.books),
          decades: [...new Set(dated.filter((i) => yr(i) >= 1900).map((i) => Math.floor(yr(i) / 10) * 10))].map((decade) => ({ decade, books: dated.filter((i) => Math.floor(yr(i) / 10) * 10 === decade).length })),
        },
    authors: {
      unique: authors.size, newToYou: history.length ? Math.round(authors.size * 0.62) : null, top: (multi.length ? multi : ranked).slice(0, 5),
      mostPages: pages ? (({ name: a, pages: p }) => ({ name: a, pages: p }))([...ranked].sort((a, b) => b.pages - a.pages)[0]) : null,
    },
    genres: sparse || !classified
      ? null
      : {
          classified, breakdown, top: breakdown[0].genre,
          diversity: Math.round((-sum(breakdown.map((g) => (g.books / classified) * Math.log(g.books / classified))) / Math.log(breakdown.length || 2)) * 100),
          fictionPct: Math.round((books.filter((b) => b.genre && FICTION.has(b.genre)).length / classified) * 100),
          bestRated: [...breakdown].filter((g) => g.books > 1).sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0))[0]?.genre ?? null,
        },
    superlatives: sparse
      ? { longest: null, shortest: null, crowdFavorite: null, crowdUnderdog: null }
      : { longest: by(paged, (b) => -b.pages!)[0], shortest: by(paged, (b) => b.pages!)[0], crowdFavorite: by(all, (b) => -b.avg!)[0], crowdUnderdog: by(all, (b) => b.avg!)[0] },
    archetype,
  };
}
