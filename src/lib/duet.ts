import type { Duet, DuetSide, Genre, WBook, Wrapped } from './types';
import { short } from './archetype';
import { genreMeta } from './genres';
import { authorKey, clamp, isFaceless, mean, round, sameBook } from './util';

const int = (n: number) => Math.round(n).toLocaleString('en-US');
const count = (n: number, one: string, many = `${one}s`) => `${int(n)} ${n === 1 ? one : many}`;

const LABELS: [number, string][] = [
  [85, 'Same wavelength'],
  [70, 'Same wing of the library'],
  [55, 'Friendly overlap'],
  [40, 'Neighboring shelves'],
  [25, 'Polite strangers'],
  [0, 'Opposite ends of the shop'],
];

const side = (w: Wrapped): DuetSide => ({
  name: w.name,
  books: w.totals.books,
  pages: w.totals.pages,
  avgRating: w.ratings?.average ?? null,
  topGenre: w.genres?.top ?? null,
  archetype: w.archetype.name,
  favorites: w.favorites.map((i) => w.books[i]),
});

/** Unrounded genre shares, 0-100. */
function shares(w: Wrapped): Map<Genre, number> {
  return new Map((w.genres?.breakdown ?? []).map((g) => [g.genre, (g.books / w.genres!.classified) * 100]));
}

function findShared(a: Wrapped, b: Wrapped): Duet['shared'] {
  const taken = new Set<number>();
  const shared: Duet['shared'] = [];
  for (const x of a.books) {
    if (shared.some((s) => sameBook(s, x))) continue; // read twice this year, or two editions
    const j = b.books.findIndex((y, i) => !taken.has(i) && sameBook(x, y));
    if (j < 0) continue;
    taken.add(j);
    const y = b.books[j];
    shared.push({
      title: x.title,
      author: x.author,
      isbn: x.isbn ?? y.isbn,
      coverId: x.coverId ?? y.coverId,
      ratingA: x.rating,
      ratingB: y.rating,
    });
  }
  // Books they both loved first, unrated ones last.
  const warmth = (s: Duet['shared'][number]) => (s.ratingA ?? 0) + (s.ratingB ?? 0);
  return shared.sort((p, q) => warmth(q) - warmth(p));
}

function findSharedAuthors(a: Wrapped, b: Wrapped): string[] {
  const tally = (w: Wrapped) => {
    const m = new Map<string, number>();
    for (const x of w.books) m.set(authorKey(x.author), (m.get(authorKey(x.author)) ?? 0) + 1);
    return m;
  };
  const [ta, tb] = [tally(a), tally(b)];
  const names = new Map(a.books.filter((x) => !isFaceless(x.author)).map((x) => [authorKey(x.author), x.author]));
  return [...names]
    .filter(([k]) => tb.has(k))
    .sort(([p], [q]) => ta.get(q)! + tb.get(q)! - ta.get(p)! - tb.get(p)!)
    .map(([, name]) => name);
}

/** 0-1 agreement on books both rated, null when there are none. */
function agreement(shared: Duet['shared']): number | null {
  const gaps = shared.flatMap((s) => (s.ratingA !== null && s.ratingB !== null ? [Math.abs(s.ratingA - s.ratingB)] : []));
  const gap = mean(gaps);
  return gap === null ? null : 1 - gap / 4;
}

function score(a: Wrapped, b: Wrapped, genreOverlap: number | null, shared: Duet['shared'], sharedAuthors: string[]): number {
  const smaller = Math.max(1, Math.min(a.books.length, b.books.length));
  const parts: [weight: number, value: number][] = [];
  if (genreOverlap !== null) parts.push([0.5, Math.min(1, genreOverlap * 1.15)]); // nobody's shares line up perfectly
  // Two people choosing the same book out of millions is rare; a fifth of the smaller list in common is a lot.
  const common = Math.min(1, shared.length / Math.max(2, smaller * 0.2));
  parts.push([0.22, common * (0.3 + 0.7 * (agreement(shared) ?? 0.7))]);
  parts.push([0.13, Math.min(1, sharedAuthors.length / Math.max(2, smaller * 0.25))]);
  if (a.ratings && b.ratings) parts.push([0.08, clamp(1 - Math.abs(a.ratings.average - b.ratings.average) / 1.5, 0, 1)]);
  if (a.time && b.time) parts.push([0.07, clamp(1 - Math.abs(a.time.medianPubYear - b.time.medianPubYear) / 60, 0, 1)]);

  const weight = parts.reduce((t, [w]) => t + w, 0);
  const raw = parts.reduce((t, [w, v]) => t + w * v, 0) / weight;
  // With a handful of books on either side the evidence is thin, so lean toward the middle.
  const confidence = smaller / (smaller + 2.5);
  return round(clamp((raw * confidence + 0.45 * (1 - confidence)) * 100, 4, 98));
}

const list = (items: string[]) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

function reason(a: Wrapped, b: Wrapped, genres: Duet['genres'], shared: Duet['shared'], sharedAuthors: string[]): string {
  const [na, nb] = [a.name || 'Reader one', b.name || 'Reader two'];
  const label = (g: Genre) => genreMeta[g].label.toLowerCase();

  // What they have in common.
  let common = '';
  if (shared.length) {
    const both = shared.filter((s) => s.ratingA !== null && s.ratingB !== null);
    const same = both.filter((s) => s.ratingA === s.ratingB).length;
    const one = shared.length === 1;
    common = `they both read ${one ? short(shared[0].title) : `${int(shared.length)} of the same books`}`;
    if (both.length === 1) {
      const [{ ratingA, ratingB }] = both;
      const it = one ? 'it' : 'one of them';
      common += same ? ` and both gave ${it} ${count(ratingA!, 'star')}` : ` and rated ${it} ${ratingA} and ${ratingB}`;
    } else if (both.length) {
      common +=
        same === 0 ? ' but never gave one the same rating'
        : same === 1 ? ' but agreed on just one rating'
        : same < both.length ? ` and gave ${int(same)} of them the same rating`
        : both.length === shared.length ? ' and agreed on every rating'
        : ` and agreed on all ${int(same)} they both rated`;
    }
  } else if (sharedAuthors.length) {
    const names = sharedAuthors.slice(0, 2);
    common = `they share ${count(sharedAuthors.length, 'author')}, ${sharedAuthors.length > 2 ? 'including ' : ''}${list(names)}, but no books`;
  }

  // How their genres line up: the largest one they both spent real time in, or where each went instead.
  const meet = genres.reduce<(typeof genres)[number] | null>((m, g) => {
    const v = Math.min(g.pctA, g.pctB);
    return v >= 10 && (!m || v > Math.min(m.pctA, m.pctB)) ? g : m;
  }, null);
  const top = (w: Wrapped) => `${label(w.genres!.top)} (${w.genres!.breakdown.find((g) => g.genre === w.genres!.top)?.pct ?? 0}%)`;
  const apart = !meet && a.genres && b.genres && a.genres.top !== b.genres.top ? `${na}’s top genre was ${top(a)} and ${nb}’s was ${top(b)}` : '';

  let s: string;
  if (common) {
    s = common;
    if (meet) s += `, with ${label(meet.genre)} making up ${meet.pctA}% of ${na}’s year and ${meet.pctB}% of ${nb}’s`;
    else if (apart) s += `, while ${apart}`;
  } else {
    const none = `not one of their ${int(a.totals.books + b.totals.books)} books overlapped`;
    if (meet) s = `${label(meet.genre)} made up ${meet.pctA}% of ${na}’s year and ${meet.pctB}% of ${nb}’s, but ${none}`;
    else if (apart) s = `${apart}, and ${none}`;
    else s = `${na} read ${count(a.totals.books, 'book')}, ${nb} read ${int(b.totals.books)}, and no title or author appears on both lists`;
  }
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}

const MIN_ROWS = 6;
const MAX_ROWS = 8;

/**
 * Head to head. Volume gets two rows; the rest reward other ways of reading, so a slow or picky
 * reader has things to win too. Every number is real, and whoever leads a row wins it.
 */
function faceoff(a: Wrapped, b: Wrapped): Duet['faceoff'] {
  type Row = Duet['faceoff'][number];
  const row = (label: string, of: (w: Wrapped) => number | null | undefined, show: (n: number) => string = int, lowerWins = false): Row[] => {
    const [x, y] = [of(a) ?? null, of(b) ?? null];
    if (x === null || y === null) return [];
    const [sx, sy] = [show(x), show(y)];
    // Compare what is displayed, so a tie on screen is never declared a win.
    return [{ label, a: sx, b: sy, winner: sx === sy ? null : x > y !== lowerWins ? 'a' : 'b' }];
  };
  const pages = (n: number) => `${int(n)} pages`;
  const lastMonth = (w: Wrapped) => (w.partialYear && w.books.length ? Number(w.books[w.books.length - 1].dateRead.slice(5, 7)) : 12);
  const months = Math.max(lastMonth(a), lastMonth(b));
  /** Typical distance of a month from this reader's own monthly average, in books. */
  const swing = (w: Wrapped) => {
    if (w.books.length < 4 || months < 3) return null;
    const per = w.rhythm.months.slice(0, months).map((m) => m.books);
    const avg = mean(per)!;
    return Math.sqrt(mean(per.map((n) => (n - avg) ** 2))!);
  };
  const soloGap = (w: Wrapped) => {
    const gaps = w.books.flatMap((x) => (x.rating !== null && x.avg !== null && x.rating >= 4 ? [x.rating - x.avg] : []));
    return gaps.length ? Math.max(0, ...gaps) : null;
  };

  const main = [
    ...row('Books finished', (w) => w.totals.books),
    ...row('Average length', (w) => (w.totals.booksWithPages > 1 ? w.totals.avgPages : null), pages),
    ...row('Pages turned', (w) => w.totals.pages || null),
    ...row('Steadiest months', swing, (n) => `±${n.toFixed(1)}`, true),
    ...row('Oldest book', (w) => (w.time ? w.books[w.time.oldest].pubYear : null), (n) => (n < 0 ? `${-n} BCE` : String(n)), true),
    ...row('Longest book', (w) => (w.superlatives.longest === null ? null : w.books[w.superlatives.longest].pages), pages),
    ...row('Loyal to one author', (w) => w.authors.top[0]?.books),
    ...row('Bucked the crowd', soloGap, (n) => `+${n.toFixed(1)}`),
    ...row('Rereads', (w) => w.totals.rereads),
  ];
  const wins = (s: 'a' | 'b') => main.filter((r) => r.winner === s).length;
  // The same two averages, read from either end: the row goes to whoever has less to show so far.
  const tough = (a.ratings?.average ?? 0) < (b.ratings?.average ?? 0) ? 'a' : 'b';
  const kind = wins(tough) > wins(tough === 'a' ? 'b' : 'a');
  const grade = row(kind ? 'Kindest ratings' : 'Toughest critic', (w) => w.ratings?.average, (n) => n.toFixed(2), !kind);
  main.splice(4, 0, ...grade);

  const spare = [
    ...row('Different authors', (w) => w.authors.unique),
    ...row('Most in 30 days', (w) => w.rhythm.bestBurst.books),
    ...row('Months in a row', (w) => w.rhythm.longestStreakMonths),
  ];
  const rows = main.filter((r) => r.winner).slice(0, MAX_ROWS);
  // Thin or near-identical years: fall back to more volume, then to honest ties.
  for (const r of [...spare.filter((x) => x.winner), ...main.filter((x) => !x.winner), ...spare.filter((x) => !x.winner)]) if (rows.length < MIN_ROWS) rows.push(r);
  return rows;
}

/** A favorite of `from` that `to` has not read, preferring genres `to` already reads. */
function swap(from: Wrapped, to: Wrapped): WBook | null {
  const taste = shares(to);
  const unread = (xs: WBook[]) => xs.filter((x) => !to.books.some((y) => sameBook(x, y)));
  const favorites = unread(from.favorites.map((i) => from.books[i]));
  // Close friends may have read all of each other's favorites; anything else rated four or more will do.
  const options = favorites.length ? favorites : unread(from.books.filter((x) => (x.rating ?? 0) >= 4));
  const value = (x: WBook, i: number) => (x.rating ?? 0) * 10 + (x.genre ? (taste.get(x.genre) ?? 0) / 10 : 0) - i * 0.5;
  return options.map((x, i) => ({ x, v: value(x, i) })).sort((p, q) => q.v - p.v)[0]?.x ?? null;
}

export function buildDuet(a: Wrapped, b: Wrapped): Duet {
  const [ga, gb] = [shares(a), shares(b)];
  const allGenres = [...new Set([...ga.keys(), ...gb.keys()])];
  const overlap = a.genres && b.genres ? allGenres.reduce((t, g) => t + Math.min(ga.get(g) ?? 0, gb.get(g) ?? 0), 0) / 100 : null;
  const genres = allGenres
    .map((genre) => ({ genre, pctA: round(ga.get(genre) ?? 0), pctB: round(gb.get(genre) ?? 0) }))
    .sort((p, q) => q.pctA + q.pctB - p.pctA - p.pctB)
    .slice(0, 8);
  const shared = findShared(a, b);
  const sharedAuthors = findSharedAuthors(a, b);
  const match = score(a, b, overlap, shared, sharedAuthors);
  return {
    v: 1,
    year: a.year,
    a: side(a),
    b: side(b),
    match,
    matchLabel: LABELS.find(([min]) => match >= min)![1],
    matchReason: reason(a, b, genres, shared, sharedAuthors),
    shared,
    sharedAuthors,
    genres,
    faceoff: faceoff(a, b),
    swaps: { fromA: swap(a, b), fromB: swap(b, a) },
  };
}
