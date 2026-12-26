/**
 * Public API of the data engine. The UI imports ONLY from here ("../lib").
 * Signatures here are a contract with every scene; change the insides of the
 * sibling files freely, but not these.
 */
import type { Book, BuildOptions, Duet, Enrichment, EnrichProgress, Library, WBook, Wrapped } from './types';
import * as covers from './covers';
import * as duet from './duet';
import * as enrich from './enrich';
import * as parse from './parse';
import * as share from './share';
import * as stats from './stats';

export * from './types';

/** Parse the text of a Goodreads library export CSV. Throws Error with a human-friendly message on bad input. */
export const parseGoodreadsCsv: (csvText: string) => Library = parse.parseGoodreadsCsv;

/** Books from the library finished in `year`, by dateRead ascending. */
export const booksForYear: (library: Library, year: number) => Book[] = parse.booksForYear;

/** Pure, synchronous, deterministic. */
export const buildWrapped: (library: Library, options: BuildOptions) => Wrapped = stats.buildWrapped;

/**
 * Look up covers, subjects and missing page counts on Open Library for the given books.
 * Never rejects: failures and timeouts just leave books out of the result. Caches in localStorage.
 * Resolves early with partial results when `signal` aborts.
 */
export const enrichBooks: (
  books: Book[],
  onProgress?: (p: EnrichProgress) => void,
  signal?: AbortSignal,
) => Promise<Record<string, Enrichment>> = enrich.enrichBooks;

/** Compare two readers' years. */
export const buildDuet: (a: Wrapped, b: Wrapped) => Duet = duet.buildDuet;

/** Compress a Wrapped into a URL-safe string for `#w=<payload>`. */
export const encodeShare: (w: Wrapped) => string = share.encodeShare;

/** Inverse of encodeShare. Returns null for anything malformed or from an unknown schema version. */
export const decodeShare: (payload: string) => Wrapped | null = share.decodeShare;

/** Same pair for a duet link, `#d=<payload>`. Carries both Wrapped objects. */
export const encodeDuetShare: (a: Wrapped, b: Wrapped) => string = share.encodeDuetShare;
export const decodeDuetShare: (payload: string) => { a: Wrapped; b: Wrapped } | null = share.decodeDuetShare;

/** Cover image URL candidates for a book, best first. Empty when there is nothing to try. */
export const coverUrls: (book: Pick<WBook, 'isbn' | 'coverId'>, size?: 'S' | 'M' | 'L') => string[] = covers.coverUrls;

/** Display metadata per genre. `color` is a CSS color that reads on both ink and paper. */
export { genreMeta } from './genres';

/** "1,234" */
export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** Publication year for display: 1851 -> "1851", -380 -> "380 BCE". */
export function fmtYear(y: number): string {
  return y < 0 ? `${Math.abs(y)} BCE` : String(y);
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
