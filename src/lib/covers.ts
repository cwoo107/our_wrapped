import { BUNDLED_COVERS } from './bundledCovers';
import type { WBook } from './types';

const BASE = 'https://covers.openlibrary.org/b';

/** The site's own copy, whatever the size asked for, for books we ship covers for. Accepts ISBN-10 or 13. */
function bundled(isbn: string): string | null {
  let i = isbn;
  if (i.length === 10) {
    const body = `978${i.slice(0, 9)}`;
    const sum = [...body].reduce((t, c, k) => t + Number(c) * (k % 2 ? 3 : 1), 0);
    i = `${body}${(10 - (sum % 10)) % 10}`;
  }
  return BUNDLED_COVERS.has(i) ? `/covers/${i}.jpg` : null;
}

export function coverUrls(book: Pick<WBook, 'isbn' | 'coverId'>, size: 'S' | 'M' | 'L' = 'M'): string[] {
  const urls: string[] = [];
  const local = book.isbn ? bundled(book.isbn) : null;
  if (local) urls.push(local);
  if (book.coverId && book.coverId > 0) urls.push(`${BASE}/id/${book.coverId}-${size}.jpg`);
  // Without default=false a missing cover is a 1x1 image that loads "successfully".
  if (book.isbn) urls.push(`${BASE}/isbn/${encodeURIComponent(book.isbn)}-${size}.jpg?default=false`);
  return urls;
}
