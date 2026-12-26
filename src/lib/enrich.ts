import type { Book, Enrichment, EnrichProgress } from './types';
import { authorKey, capText, mainTitleKey, titleKey } from './util';

const ENDPOINT = 'https://openlibrary.org/search.json';
const FIELDS = 'title,author_name,cover_i,subject,number_of_pages_median,first_publish_year,edition_count';
const CONCURRENCY = 4;
const REQUEST_TIMEOUT_MS = 6_000;
const TOTAL_BUDGET_MS = 14_000;
/** Open Library answers `isbn:(a OR b OR c)` in one go, which is kinder to them and far quicker for us. */
const ISBN_BATCH = 8;
const MAX_SUBJECTS = 60;

const CACHE_PREFIX = 'rw:openlibrary:v1:';
const FOUND_TTL_MS = 180 * 86_400_000;
const MISSING_TTL_MS = 7 * 86_400_000;

interface Doc {
  title?: unknown;
  author_name?: unknown;
  cover_i?: unknown;
  subject?: unknown;
  number_of_pages_median?: unknown;
  first_publish_year?: unknown;
  edition_count?: unknown;
  isbn?: unknown;
}

// ---------------------------------------------------------------- cache

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage; // the getter itself throws in some private modes
  } catch {
    return null;
  }
}

/** undefined = never looked up, null = looked up and not there. */
function readCache(store: Storage | null, id: string): Enrichment | null | undefined {
  try {
    const raw = store?.getItem(CACHE_PREFIX + id);
    if (!raw) return undefined;
    const { t, e } = JSON.parse(raw) as { t: number; e: Enrichment | null };
    if (typeof t !== 'number' || Date.now() - t > (e ? FOUND_TTL_MS : MISSING_TTL_MS)) return undefined;
    if (e === null) return null;
    return Array.isArray(e?.subjects) ? cleanEnrichment(e) : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(store: Storage | null, id: string, e: Enrichment | null): void {
  try {
    store?.setItem(CACHE_PREFIX + id, JSON.stringify({ t: Date.now(), e }));
  } catch {
    // Quota or private mode. The lookup still worked; it just will not be remembered.
  }
}

// ---------------------------------------------------------------- Open Library

const positiveInt = (x: unknown, max: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x > 0 && x <= max ? x : null;
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);

function cleanEnrichment(e: { coverId: unknown; subjects: unknown; pages: unknown; firstPublishYear: unknown }): Enrichment {
  const year = e.firstPublishYear;
  return {
    coverId: positiveInt(e.coverId, 1e12),
    subjects: strings(e.subjects).slice(0, MAX_SUBJECTS).map((s) => capText(s, 80)),
    pages: positiveInt(e.pages, 15_000),
    firstPublishYear:
      typeof year === 'number' && Number.isInteger(year) && year !== 0 && year >= -3000 && year <= new Date().getFullYear() + 2
        ? year
        : null,
  };
}

const fromDoc = (d: Doc): Enrichment =>
  cleanEnrichment({
    coverId: d.cover_i,
    subjects: d.subject,
    pages: d.number_of_pages_median,
    firstPublishYear: d.first_publish_year,
  });

/** Several records can describe one work; the one with the most editions is the real entry, the rest are strays. */
function merge(docs: Doc[]): Enrichment | null {
  const found = [...docs].sort((a, b) => (positiveInt(b.edition_count, 1e6) ?? 0) - (positiveInt(a.edition_count, 1e6) ?? 0)).map(fromDoc);
  const years = found.flatMap((f) => (f.firstPublishYear === null ? [] : [f.firstPublishYear]));
  const out: Enrichment = {
    coverId: found.find((f) => f.coverId)?.coverId ?? null,
    subjects: found.find((f) => f.subjects.length)?.subjects ?? [],
    pages: found.find((f) => f.pages)?.pages ?? null,
    firstPublishYear: years.length ? Math.min(...years) : null,
  };
  return out.coverId || out.subjects.length || out.pages || out.firstPublishYear ? out : null;
}

const isbnsOf = (b: Book): string[] => [b.isbn13, b.isbn10].filter((s): s is string => s !== null);

/** Pick the records for `book` out of a batched ISBN response. */
export function matchByIsbn(book: Book, docs: Doc[]): Enrichment | null {
  const wanted = isbnsOf(book);
  // No title check: Open Library titles many works in their original language.
  return merge(docs.filter((d) => strings(d.isbn).some((i) => wanted.includes(i))));
}

/** Pick the records for `book` out of a title + author response, which may contain neighbours and study guides. */
export function matchByTitle(book: Book, docs: Doc[]): Enrichment | null {
  const key = titleKey(book.title);
  const main = mainTitleKey(book.title);
  const author = authorKey(book.author);
  const surname = authorKey(book.author.split(' ').pop() ?? '');
  const byAuthor = (d: Doc) => {
    const names = strings(d.author_name).map(authorKey);
    // Open Library files some authors under their own script (Πλάτων); the query already matched those.
    return !names.length || names.some((n) => n === author || (surname.length > 2 && n.includes(surname)) || !/[a-z]/.test(n));
  };
  const candidates = docs.filter((d) => typeof d.title === 'string' && byAuthor(d));
  const exact = candidates.filter((d) => {
    const t = titleKey(d.title as string);
    return t === key || t === main || mainTitleKey(d.title as string) === key;
  });
  if (exact.length) return merge(exact);
  // "The Republic of Plato" is good enough for a cover and subjects, not for page counts or dates.
  const near = candidates.filter((d) => titleKey(d.title as string).startsWith(`${main} `)).slice(0, 1);
  const e = main.length >= 5 ? merge(near) : null;
  return e && { ...e, pages: null, firstPublishYear: null };
}

async function search(params: Record<string, string>, outer: AbortSignal): Promise<Doc[]> {
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  if (outer.aborted) stop();
  outer.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${ENDPOINT}?${new URLSearchParams(params)}`, {
      signal: ctrl.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw new Error(`Open Library answered ${res.status}`);
    const body: unknown = await res.json();
    const docs = (body as { docs?: unknown } | null)?.docs;
    if (!Array.isArray(docs)) throw new Error('Unexpected Open Library response');
    return docs.filter((d): d is Doc => typeof d === 'object' && d !== null);
  } finally {
    clearTimeout(timer);
    outer.removeEventListener('abort', stop);
  }
}

/** Search syntax characters would turn a title like "Who Goes There?" into a wildcard. */
const plain = (s: string): string => s.replace(/[^\p{L}\p{N}\p{M}'’.\s-]+/gu, ' ').replace(/\s-+|-+\s/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

const lookupByTitle = (b: Book, signal: AbortSignal) =>
  search(
    {
      title: plain(b.title.split(/:\s/)[0]) || plain(b.title),
      ...(authorKey(b.author) === 'unknown' ? {} : { author: plain(b.author) }),
      fields: FIELDS,
      limit: '5',
    },
    signal,
  ).then((docs) => matchByTitle(b, docs));

async function pool<T>(items: T[], signal: AbortSignal, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length && !signal.aborted) await work(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
}

// ---------------------------------------------------------------- entry point

export async function enrichBooks(
  books: Book[],
  onProgress?: (p: EnrichProgress) => void,
  signal?: AbortSignal,
): Promise<Record<string, Enrichment>> {
  const result: Record<string, Enrichment> = {};
  const total = books.length;
  if (!total || signal?.aborted) return result;

  let finished = false;
  let done = 0;
  const report = (current: string | null) => {
    if (finished) return;
    try {
      onProgress?.({ done, total, current });
    } catch {
      // A broken progress bar must not cost the reader their covers.
    }
  };

  const budget = new AbortController();
  const stop = () => budget.abort();
  signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, TOTAL_BUDGET_MS);
  const outOfTime = new Promise<void>((resolve) => budget.signal.addEventListener('abort', () => resolve(), { once: true }));

  const store = storage();
  const settle = (b: Book, e: Enrichment | null, remember: boolean) => {
    if (finished) return;
    if (e) result[b.id] = e;
    if (remember) writeCache(store, b.id, e);
    done += 1;
    report(b.title);
  };

  const run = async () => {
    const byIsbn: Book[] = [];
    const byTitle: Book[] = [];
    for (const b of books) {
      const cached = readCache(store, b.id);
      if (cached !== undefined) settle(b, cached, false);
      else (isbnsOf(b).length ? byIsbn : byTitle).push(b);
    }

    const batches: Book[][] = [];
    for (let i = 0; i < byIsbn.length; i += ISBN_BATCH) batches.push(byIsbn.slice(i, i + ISBN_BATCH));
    await pool(batches, budget.signal, async (batch) => {
      report(batch[0].title);
      let docs: Doc[] = [];
      try {
        docs = await search(
          {
            q: `isbn:(${batch.flatMap(isbnsOf).join(' OR ')})`,
            fields: `${FIELDS},isbn`,
            limit: String(ISBN_BATCH * 4),
          },
          budget.signal,
        );
      } catch {
        // Fall through: every book in the batch gets a second chance by title.
      }
      for (const b of batch) {
        const e = matchByIsbn(b, docs);
        if (e?.coverId || e?.subjects.length) settle(b, e, true);
        else byTitle.push(b);
      }
    });

    let failures = 0;
    await pool(byTitle, budget.signal, async (b) => {
      if (failures >= 8) return settle(b, null, false); // offline or rate-limited: stop knocking
      report(b.title);
      try {
        settle(b, await lookupByTitle(b, budget.signal), true);
        failures = 0;
      } catch {
        failures += 1;
        settle(b, null, false);
      }
    });
  };

  try {
    await Promise.race([run(), outOfTime]);
  } catch {
    // Never reject; whatever was found so far is still worth having.
  } finally {
    finished = true;
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
    budget.abort();
  }
  return result;
}
