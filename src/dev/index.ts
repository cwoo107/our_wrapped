/**
 * Development entry points. Loaded only when the URL has ?fixture (separate chunk).
 *
 *   /?fixture                 story, 41 books, everything populated
 *   /?fixture=tiny            story, 3 books, nullable sections null
 *   /?fixture=huge            story, 250 books, computed by the engine (huge.ts)
 *   /?fixture=theo            story, the second reader (14 books)
 *   &scene=<id>               start on that scene
 *   &hold                     no auto-advance
 *   &view=summary             summary screen
 *   &view=duet                duet flow with `first` = the fixture, waiting for the second reader
 *   &view=duet&pair           duet flow with both readers already present (as from a share link)
 *   &view=setup | preparing   app screens, on a fake library
 */
import type { Book, Library, Wrapped } from '../lib';
import { big, other, tiny } from './fixtures';
import { huge } from './huge';

function fakeLibrary(w: Wrapped): Library {
  const counts: Record<number, number> = {};
  w.history?.years.forEach((y) => (counts[y.year] = y.books));
  counts[w.year] = w.books.length;
  counts[w.year + 1] = 2;
  const books: Book[] = Object.entries(counts).flatMap(([year, n]) =>
    Array.from({ length: n }, (_, i) => {
      const b = w.books[i % w.books.length];
      return {
        id: `${year}-${i}`, title: b.title, fullTitle: b.title, series: null, author: b.author, additionalAuthors: [], isbn10: null, isbn13: b.isbn,
        myRating: b.rating, avgRating: b.avg, pages: b.pages, pubYear: b.pubYear, dateRead: `${year}${b.dateRead.slice(4)}`, dateAdded: null, shelves: [],
        exclusiveShelf: 'read', readCount: 1, binding: null, publisher: null, hasReview: false,
      };
    }),
  );
  return { books, years: Object.keys(counts).map(Number).sort((a, b) => b - a), undatedRead: 3, toReadCount: 112, currentlyReading: 2 };
}

export interface DevStart {
  w: Wrapped;
  view: 'story' | 'summary' | 'duet' | 'setup' | 'preparing';
  pair: { a: Wrapped; b: Wrapped } | null;
  library: Library;
  scene?: string;
  hold: boolean;
}

export function devStart(q: URLSearchParams): DevStart {
  const which = q.get('fixture');
  const w = which === 'tiny' ? tiny : which === 'huge' ? huge() : which === 'theo' ? other : big;
  const view = q.get('view');
  return {
    w,
    view: view === 'summary' || view === 'duet' || view === 'setup' || view === 'preparing' ? view : 'story',
    pair: q.has('pair') ? { a: big, b: other } : null,
    library: fakeLibrary(w),
    scene: q.get('scene') ?? undefined,
    hold: q.has('hold'),
  };
}
