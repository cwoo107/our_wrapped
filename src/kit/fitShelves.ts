import type { CoverBook } from './covers';
import { spineSize } from './Spine';

export interface ShelfFit<T> {
  /** Books per shelf, top shelf first, each no wider than the box. */
  rows: { book: T; ix: number }[][];
  /** Set this as --shelf-h (px). */
  shelfH: number;
}

/**
 * Lay any number of spines (3 or 250) into a w x h box: finds the tallest books that still fit,
 * adding a shelf only when it makes the books clearly bigger. `maxBook` caps the height so three books stay book-sized.
 */
export function fitShelves<T extends CoverBook>(books: T[], w: number, h: number, maxBook = Infinity, gap = 1): ShelfFit<T> {
  if (!w || !h || !books.length) return { rows: [], shelfH: 0 };
  const pack = (H: number) => {
    const rows: { book: T; ix: number }[][] = [[]];
    let x = 0;
    books.forEach((book, ix) => {
      const t = spineSize(book).t * H + gap;
      if (x + t > w && rows[rows.length - 1].length) {
        rows.push([]);
        x = 0;
      }
      rows[rows.length - 1].push({ book, ix });
      x += t;
    });
    return rows;
  };
  let best: ShelfFit<T> | null = null;
  for (let n = 1; n <= 12; n++) {
    let H = Math.min(maxBook, (h / n) * 0.93);
    // Shrink until n shelves are enough.
    for (let i = 0; i < 60 && pack(H).length > n; i++) H *= 0.97;
    if (!best || H > best.shelfH * 1.18) best = { rows: pack(H), shelfH: H };
  }
  return best!;
}
