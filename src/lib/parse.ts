import Papa from 'papaparse';
import type { Book, Library } from './types';
import { capText, dayNumber, isoFromParts, normText, yearOf } from './util';

const HOW_TO_EXPORT =
  'On Goodreads, open My Books, choose "Import and export" in the left sidebar, press Export Library, and use the CSV file it gives you.';

/** Exclusive shelves that mean "stopped reading", so a Date Read there is not a finish. */
const ABANDONED = /\b(dnf|did ?nt? finish|did not finish|abandoned|unfinished|not finished|gave up|quit|could ?nt finish)\b/;

const headerKey = (h: string) => h.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_-]+/g, ' ');
const tidy = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

function guessDelimiter(text: string): string {
  const head = text.slice(0, 2000).split(/\r?\n|\r/).find((l) => /title/i.test(l)) ?? '';
  const count = (d: string) => head.split(d).length;
  return [',', ';', '\t'].reduce((best, d) => (count(d) > count(best) ? d : best));
}

function cleanIsbn(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, '').toUpperCase();
}

function isbn10(raw: string): string | null {
  let s = cleanIsbn(raw);
  if (s.length < 8) return null;
  // Spreadsheets drop leading zeros; the check digit below catches bad guesses.
  s = s.padStart(10, '0');
  if (!/^\d{9}[\dX]$/.test(s)) return null;
  const total = [...s].reduce((t, c, i) => t + (c === 'X' ? 10 : Number(c)) * (10 - i), 0);
  return total % 11 === 0 && s !== '0000000000' ? s : null;
}

function isbn13(raw: string): string | null {
  const s = cleanIsbn(raw);
  if (!/^97[89]\d{10}$/.test(s)) return null;
  return [...s].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0 ? s : null;
}

function number(raw: string): number | null {
  let s = raw.trim();
  if (!s) return null;
  // "4,19" is a decimal comma, "1,024" is a thousands separator.
  s = /^\d+,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const SLASHED = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/;

/** Goodreads writes YYYY/MM/DD. Files re-saved by a spreadsheet may hold M/D/YYYY or D/M/YYYY. */
function parseDate(raw: string, dayFirst: boolean, maxYear: number): string | null {
  const s = raw.trim();
  let y: number, m: number, d: number;
  const ymd = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})(?!\d)/.exec(s);
  if (ymd) {
    [y, m, d] = [Number(ymd[1]), Number(ymd[2]), Number(ymd[3])];
  } else {
    const alt = SLASHED.exec(s);
    if (!alt) return null;
    [m, d, y] = [Number(alt[1]), Number(alt[2]), Number(alt[3])];
    if (dayFirst) [m, d] = [d, m];
    if (y < 100) y += 2000;
  }
  if (y < 1900 || y > maxYear) return null;
  return isoFromParts(y, m, d);
}

const SERIES = /\s*\(([^#()]*(?:\([^()]*\)[^#()]*)?)#\s*([^()]*)\)\s*$/;

export function splitSeries(fullTitle: string): { title: string; series: Book['series'] } {
  const m = SERIES.exec(fullTitle);
  if (!m) return { title: fullTitle, series: null };
  const title = fullTitle.slice(0, m.index).trim();
  const name = m[1].replace(/[\s,:;]+$/, '').trim();
  if (!title || !name) return { title: title || fullTitle, series: null };
  // "#41; Tiffany Aching, #5" belongs to two series: keep the first. "#1-3" is an omnibus: no single number.
  const label = m[2].split(';')[0].trim();
  return { title, series: { name, number: /^\d+(\.\d+)?$/.test(label) ? Number(label) : null } };
}

function hashId(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return `h${(h >>> 0).toString(36)}`;
}

/** A year between "oldest thing anyone wrote down" and the near future; 0 and blanks mean unknown. */
function publicationYear(raw: string, maxYear: number): number | null {
  const n = number(raw);
  return n !== null && Number.isInteger(n) && n !== 0 && n >= -3000 && n <= maxYear + 2 ? n : null;
}

export function parseGoodreadsCsv(csvText: string): Library {
  const text = (typeof csvText === 'string' ? csvText : '').replace(/^\uFEFF/, '');
  if (!text.trim()) throw new Error(`That file is empty. ${HOW_TO_EXPORT}`);
  if (/^PK\u0003\u0004/.test(text) || text.slice(0, 4000).includes('\0')) {
    throw new Error(`That is a spreadsheet or another kind of file, not a CSV. ${HOW_TO_EXPORT}`);
  }
  if (/^\s*<(!doctype|html|\?xml)/i.test(text)) {
    throw new Error(`That is a saved web page, not a library export. ${HOW_TO_EXPORT}`);
  }

  const rows = Papa.parse<string[]>(text, { delimiter: guessDelimiter(text), skipEmptyLines: 'greedy' }).data;
  const columnsOf = (row: string[]) => {
    const map = new Map<string, number>();
    row.forEach((h, i) => {
      const k = headerKey(String(h));
      if (!map.has(k)) map.set(k, i);
    });
    return map;
  };
  const headerAt = rows.slice(0, 10).findIndex((r) => {
    const c = columnsOf(r);
    return c.has('title') && c.has('author');
  });
  if (headerAt < 0) {
    const first = columnsOf(rows[0] ?? []);
    if (first.has('title') && first.has('authors') && first.has('read status')) {
      throw new Error(`That looks like a StoryGraph export. This site reads Goodreads exports. ${HOW_TO_EXPORT}`);
    }
    throw new Error(`That does not look like a Goodreads export: it has no Title and Author columns. ${HOW_TO_EXPORT}`);
  }

  const columns = columnsOf(rows[headerAt]);
  const body = rows.slice(headerAt + 1);
  const cell = (row: string[], name: string) => {
    const i = columns.get(name);
    return i === undefined ? '' : String(row[i] ?? '');
  };
  // One date with a first part above 12 proves the whole file is day-first.
  const dayFirst = body.some((r) =>
    ['date read', 'date added'].some((c) => Number(SLASHED.exec(cell(r, c).trim())?.[1] ?? 0) > 12),
  );

  const maxYear = new Date().getFullYear();
  const books: Book[] = [];
  const seen = new Map<string, Set<string>>();

  for (const row of body) {
    const fullTitle = capText(tidy(cell(row, 'title')), 400);
    if (!fullTitle) continue;
    const author = capText(tidy(cell(row, 'author')), 200) || 'Unknown';
    const { title, series } = splitSeries(fullTitle);
    const dateRead = parseDate(cell(row, 'date read'), dayFirst, maxYear);
    const rating = number(cell(row, 'my rating'));
    const avg = number(cell(row, 'average rating'));
    const shelves = [
      ...new Set(
        cell(row, 'bookshelves')
          .split(',')
          .map((s) => tidy(s).toLowerCase())
          .filter(Boolean),
      ),
    ];
    const binding = tidy(cell(row, 'binding')) || null;

    let pages = number(cell(row, 'number of pages'));
    // Audiobook editions often list discs or hours as "pages"; single digits are placeholders.
    const floor = binding && /audi|\bcd\b|mp3/i.test(binding) ? 40 : 5;
    pages = pages !== null && pages >= floor && pages <= 15_000 ? Math.round(pages) : null;

    const myRating = rating !== null && rating >= 1 && rating <= 5 ? Math.round(rating) : null;
    const exclusiveShelf =
      tidy(cell(row, 'exclusive shelf')).toLowerCase() ||
      shelves.find((s) => s === 'to-read' || s === 'currently-reading' || s === 'read') ||
      (dateRead || myRating ? 'read' : 'to-read');

    let id = tidy(cell(row, 'book id')).replace(/[^\w-]/g, '') || hashId(`${normText(fullTitle)}|${normText(author)}`);
    const datesForId = seen.get(id);
    if (datesForId) {
      if (datesForId.has(dateRead ?? '')) continue; // the same row twice
      datesForId.add(dateRead ?? '');
      id = `${id}-${datesForId.size}`;
    } else {
      seen.set(id, new Set([dateRead ?? '']));
    }

    books.push({
      id,
      title,
      fullTitle,
      series,
      author,
      additionalAuthors: cell(row, 'additional authors').split(',').map(tidy).filter(Boolean),
      isbn10: isbn10(cell(row, 'isbn')),
      isbn13: isbn13(cell(row, 'isbn13')),
      myRating,
      avgRating: avg !== null && avg > 0 && avg <= 5 ? Math.round(avg * 100) / 100 : null,
      pages,
      pubYear:
        publicationYear(cell(row, 'original publication year'), maxYear) ??
        publicationYear(cell(row, 'year published'), maxYear),
      dateRead,
      dateAdded: parseDate(cell(row, 'date added'), dayFirst, maxYear),
      shelves,
      exclusiveShelf,
      readCount: Math.max(0, Math.round(number(cell(row, 'read count')) ?? (dateRead ? 1 : 0))),
      binding,
      publisher: tidy(cell(row, 'publisher')) || null,
      hasReview: tidy(cell(row, 'my review')) !== '',
    });
  }

  if (!books.length) {
    throw new Error('That export has the right columns but no books in it. Check that the Goodreads export finished, then download it again.');
  }

  return {
    books,
    years: [...new Set(books.filter(wasFinished).map((b) => yearOf(b.dateRead)))].sort((a, b) => b - a),
    undatedRead: books.filter((b) => b.exclusiveShelf === 'read' && !b.dateRead).length,
    toReadCount: books.filter((b) => b.exclusiveShelf === 'to-read').length,
    currentlyReading: books.filter((b) => b.exclusiveShelf === 'currently-reading').length,
  };
}

/**
 * Has a finish date. A book back on "currently-reading" or "to-read" keeps the date of its earlier
 * finish, so those count; books on a did-not-finish shelf do not.
 */
export function wasFinished(b: Book): b is Book & { dateRead: string } {
  return b.dateRead !== null && !ABANDONED.test(normText(b.exclusiveShelf));
}

export function booksForYear(library: Library, year: number): Book[] {
  return library.books
    .filter(wasFinished)
    .filter((b) => yearOf(b.dateRead) === year)
    .sort(
      (a, b) =>
        dayNumber(a.dateRead) - dayNumber(b.dateRead) ||
        // Same day (often a bulk edit): oldest shelved first, series in order, then something stable.
        (a.dateAdded ?? '').localeCompare(b.dateAdded ?? '') ||
        (a.series?.name ?? '').localeCompare(b.series?.name ?? '', 'en') ||
        (a.series?.number ?? 0) - (b.series?.number ?? 0) ||
        a.fullTitle.localeCompare(b.fullTitle, 'en'),
    );
}
