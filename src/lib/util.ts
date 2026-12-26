/** Small shared helpers. Dates are ISO strings throughout; all arithmetic is done in UTC so no timezone can shift a day. */

export const DAY_MS = 86_400_000;

export const yearOf = (iso: string): number => Number(iso.slice(0, 4));
export const monthOf = (iso: string): number => Number(iso.slice(5, 7)) - 1;

/** Days since the epoch for an ISO calendar date. */
export const dayNumber = (iso: string): number =>
  Math.round(Date.UTC(yearOf(iso), monthOf(iso), Number(iso.slice(8, 10))) / DAY_MS);

/** 1 for Jan 1. */
export const dayOfYear = (iso: string): number => dayNumber(iso) - dayNumber(`${iso.slice(0, 4)}-01-01`) + 1;

export const daysInYear = (year: number): number => (new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365);

export function isoFromParts(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const isoFromDayOfYear = (year: number, doy: number): string =>
  new Date(Date.UTC(year, 0, doy)).toISOString().slice(0, 10);

export const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
export const mean = (xs: number[]): number | null => (xs.length ? sum(xs) / xs.length : null);
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
export const round = (x: number, digits = 0): number => {
  const f = 10 ** digits;
  // The `+ 0` turns -0 into 0, which would not survive JSON.
  return Math.round((x + Number.EPSILON) * f) / f + 0;
};
export const roundOrNull = (x: number | null, digits = 0): number | null => (x === null ? null : round(x, digits));

/** Truncate without splitting a surrogate pair. */
export const capText = (s: string, max: number): string =>
  s.length <= max ? s : s.slice(0, max).replace(/[\uD800-\uDBFF]$/, '');

/** Lowercase, unaccented, punctuation-free. Keeps non-Latin letters. */
export const normText = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’‘`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** "J.K. Rowling" and "J. K. Rowling" share a key. */
export const authorKey = (name: string): string => normText(name).replace(/ /g, '');

const FACELESS = new Set(['', 'anonymous', 'unknown', 'unknownauthor', 'various', 'variousauthors', 'na', 'none']);
/** True for names that are not a person anyone can be a fan of. */
export const isFaceless = (name: string): boolean => FACELESS.has(authorKey(name));

const dropArticle = (s: string) => s.replace(/^(the|a|an) (?=.)/, '');
export const titleKey = (title: string): string => dropArticle(normText(title));
/** The part before a subtitle. */
export const mainTitleKey = (title: string): string => titleKey(title.split(/[:;]\s|\s[-–—]\s/)[0] || title);

/** Same work, tolerating one side carrying a subtitle the other lacks. */
export function sameBook(a: { title: string; author: string }, b: { title: string; author: string }): boolean {
  if (authorKey(a.author) !== authorKey(b.author)) return false;
  const [fa, fb] = [titleKey(a.title), titleKey(b.title)];
  return fa === fb || fa === mainTitleKey(b.title) || fb === mainTitleKey(a.title);
}
