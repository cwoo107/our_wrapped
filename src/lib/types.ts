/**
 * THE DATA CONTRACT.
 *
 * Everything the UI renders comes from a `Wrapped` object. It is plain JSON
 * (no Dates, no functions, no undefined-vs-missing games) so that it can be
 * compressed into a share link and rendered on someone else's device with no
 * access to the original library.
 *
 * Changing a field here affects every scene. Add fields freely; do not rename
 * or remove without updating all consumers.
 */

/** One row of the Goodreads export, cleaned. Lives only in memory, never shared. */
export interface Book {
  /** Goodreads Book Id, or a stable hash of title+author when absent. */
  id: string;
  /** Title with any trailing "(Series, #3)" removed. */
  title: string;
  /** Title exactly as exported. */
  fullTitle: string;
  series: { name: string; number: number | null } | null;
  author: string;
  additionalAuthors: string[];
  isbn10: string | null;
  isbn13: string | null;
  /** 1-5, or null when unrated (Goodreads exports 0). */
  myRating: number | null;
  /** Goodreads community average, null when missing/0. */
  avgRating: number | null;
  pages: number | null;
  /** Original publication year when present, else edition year. Negative = BCE. */
  pubYear: number | null;
  /** ISO yyyy-mm-dd. */
  dateRead: string | null;
  dateAdded: string | null;
  shelves: string[];
  /** 'read' | 'currently-reading' | 'to-read' | custom */
  exclusiveShelf: string;
  readCount: number;
  binding: string | null;
  publisher: string | null;
  hasReview: boolean;
}

export interface Library {
  books: Book[];
  /** Years that have at least one book with a Date Read, newest first. */
  years: number[];
  /** Count of rows on the read shelf that have no Date Read (cannot be placed in a year). */
  undatedRead: number;
  toReadCount: number;
  currentlyReading: number;
}

/** Canonical genres. `genreMeta` in lib gives each a label and color. */
export type Genre =
  | 'fantasy'
  | 'scifi'
  | 'romance'
  | 'mystery'
  | 'horror'
  | 'literary'
  | 'historical'
  | 'classics'
  | 'ya'
  | 'history'
  | 'biography'
  | 'science'
  | 'philosophy'
  | 'religion'
  | 'selfhelp'
  | 'business'
  | 'poetry'
  | 'comics'
  | 'nonfiction'
  | 'fiction';

/** A book as the story needs it. Kept small: this is what ends up in share links. */
export interface WBook {
  title: string;
  author: string;
  /** 1-5 or null */
  rating: number | null;
  /** community average or null */
  avg: number | null;
  pages: number | null;
  pubYear: number | null;
  /** ISO yyyy-mm-dd, always inside `Wrapped.year` */
  dateRead: string;
  /** ISBN used for Open Library cover lookup, if any. */
  isbn: string | null;
  /** Open Library cover id from enrichment, if any. Preferred over isbn. */
  coverId: number | null;
  genre: Genre | null;
  reread: boolean;
}

/** Index into `Wrapped.books`. */
export type BookIx = number;

export type ArchetypeId =
  | 'time-traveler' // reads across centuries
  | 'devotee' // goes deep on few authors
  | 'explorer' // nearly every author new
  | 'marathoner' // long books
  | 'sprinter' // many short books
  | 'contrarian' // disagrees with the crowd
  | 'enthusiast' // loves almost everything
  | 'critic' // hard to please
  | 'omnivore' // wide genre spread
  | 'specialist' // one genre dominates
  | 'binger' // reads in bursts
  | 'metronome' // remarkably steady
  | 'zeitgeist' // reads what just came out
  | 'curator'; // few books, chosen well (fallback)

export interface Archetype {
  id: ArchetypeId;
  /** e.g. "The Time Traveler" */
  name: string;
  /** One-line evocative tagline. */
  tagline: string;
  /** 2-3 sentence description that cites this reader's actual numbers. */
  description: string;
  /** Three short trait chips with real numbers, e.g. "2,425 years spanned". */
  traits: string[];
  /** Runner-up archetype name, for "with a streak of ..." */
  secondary: string | null;
}

export interface Wrapped {
  /** Schema version, bump on breaking change so old share links can be rejected nicely. */
  v: 1;
  name: string;
  year: number;
  /** True when the year is the current calendar year and not yet over. */
  partialYear: boolean;
  /** Every book finished this year, sorted by dateRead ascending. */
  books: WBook[];

  totals: {
    books: number;
    pages: number;
    /** Books that had a page count (denominator for averages). */
    booksWithPages: number;
    avgPages: number | null;
    /** Estimated hours, at ~1.7 minutes per page. */
    hours: number;
    /** Average days between finishing books. */
    daysPerBook: number;
    /** Average pages per day across the (elapsed) year. */
    pagesPerDay: number;
    /** Height of all the books stacked flat, in meters (~0.06mm per page + covers). */
    stackMeters: number;
    rereads: number;
  };

  /** This year against the rest of the library. Null when no other years exist. */
  history: {
    /** Per year with any reads, ascending, including this year. */
    years: { year: number; books: number; pages: number }[];
    prevYearBooks: number | null;
    prevYearPages: number | null;
    /** 1 = this was the biggest year ever by books. */
    rankByBooks: number;
    lifetimeBooks: number;
    lifetimePages: number;
  } | null;

  rhythm: {
    /** 12 entries, Jan..Dec. */
    months: { books: number; pages: number }[];
    /** 0-11, by books (ties broken by pages). */
    busiestMonth: number;
    /** 0-11 or null if every month had a book. First month with zero, preferring the longest gap. */
    quietestMonth: number | null;
    /** Finished books per ISO week-ish bucket: 53 entries, for a year-long heat strip. */
    weeks: number[];
    /** 7 entries, Mon..Sun: books finished on that weekday. */
    weekdays: number[];
    /** Longest run of consecutive calendar months with at least one book. */
    longestStreakMonths: number;
    /** Longest gap in days between two finishes (or from Jan 1). */
    longestDroughtDays: number;
    /** Most books finished within any 30-day window, and when it started (ISO). */
    bestBurst: { books: number; start: string };
    first: BookIx;
    last: BookIx;
    season: 'winter' | 'spring' | 'summer' | 'autumn';
  };

  ratings: {
    rated: number;
    average: number;
    /** index 0 = 1 star ... index 4 = 5 stars */
    distribution: [number, number, number, number, number];
    fiveStarPct: number;
    /** Mean of (my rating - community average). Positive = more generous than the crowd. */
    vsCrowd: number | null;
    /** How often the reader rated at or above the rounded community average, 0-100. */
    agreementPct: number | null;
    temperament: 'generous' | 'balanced' | 'tough';
    /** Rated far above the crowd: loved what others shrugged at. Up to 3. */
    hiddenGems: BookIx[];
    /** Rated far below the crowd. Up to 3. */
    unpopularOpinions: BookIx[];
  } | null;

  /** Up to 6 favorites: five-stars first, tie-broken toward the reader's distinctive picks. */
  favorites: BookIx[];

  time: {
    /** Books with a known publication year. */
    known: number;
    oldest: BookIx;
    newest: BookIx;
    spanYears: number;
    medianPubYear: number;
    /** Published in `year` or `year - 1`. */
    freshCount: number;
    /** Published before 1950. */
    oldCount: number;
    /** Per-era counts in chronological order, zero eras omitted. */
    eras: { label: string; from: number; to: number; books: number }[];
    /** Per-decade counts for 1900 onward, ascending, zero decades omitted. */
    decades: { decade: number; books: number }[];
  } | null;

  authors: {
    unique: number;
    /** Authors never seen in an earlier year of the library. Null without history. */
    newToYou: number | null;
    /** Top authors by books this year, descending. Up to 5. Only authors with 2+ books unless none qualify. */
    top: { name: string; books: number; pages: number; avgRating: number | null }[];
    /** The single author with the most pages this year. */
    mostPages: { name: string; pages: number } | null;
  };

  genres: {
    /** Books that could be classified. */
    classified: number;
    /** Descending by books. */
    breakdown: { genre: Genre; books: number; pct: number; avgRating: number | null }[];
    top: Genre;
    /** 0-100, normalized Shannon entropy of the breakdown. */
    diversity: number;
    /** Share of classified books that are fiction, 0-100. */
    fictionPct: number;
    /** Highest average rating among genres with 2+ rated books. */
    bestRated: Genre | null;
  } | null;

  superlatives: {
    longest: BookIx | null;
    shortest: BookIx | null;
    /** Highest community average among books read. */
    crowdFavorite: BookIx | null;
    /** Lowest community average among books read. */
    crowdUnderdog: BookIx | null;
  };

  archetype: Archetype;
}

/** Progress callback payload for enrichment. */
export interface EnrichProgress {
  done: number;
  total: number;
  /** Title currently being looked up, for a nice loading line. */
  current: string | null;
}

export interface BuildOptions {
  name: string;
  year: number;
  /** Per-book-id enrichment results, when the lookup ran. */
  enrichment?: Record<string, Enrichment>;
  /** Injected for tests; defaults to new Date(). */
  now?: Date;
}

/** What Open Library told us about one book. */
export interface Enrichment {
  coverId: number | null;
  subjects: string[];
  pages: number | null;
  firstPublishYear: number | null;
}

/** Two readers, compared. */
export interface Duet {
  v: 1;
  year: number;
  a: DuetSide;
  b: DuetSide;
  /** 0-100 overall taste compatibility. */
  match: number;
  /** Short label for the match score, e.g. "Same wavelength". */
  matchLabel: string;
  /** One sentence explaining the score using real numbers. */
  matchReason: string;
  /** Read by both this year (matched on normalized title + author). */
  shared: { title: string; author: string; isbn: string | null; coverId: number | null; ratingA: number | null; ratingB: number | null }[];
  /** Authors both read this year. */
  sharedAuthors: string[];
  /** Genre shares side by side, union of both top genres, up to 8. */
  genres: { genre: Genre; pctA: number; pctB: number }[];
  /** Head-to-head rows, up to 8; winner null on a tie. Ties only appear when there is little else to compare. */
  faceoff: { label: string; a: string; b: string; winner: 'a' | 'b' | null }[];
  /** One book from each reader's favorites the other has not read, as a recommendation. */
  swaps: { fromA: WBook | null; fromB: WBook | null };
}

export interface DuetSide {
  name: string;
  books: number;
  pages: number;
  avgRating: number | null;
  topGenre: Genre | null;
  archetype: string;
  favorites: WBook[];
}
