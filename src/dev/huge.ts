/**
 * 250 books in one year plus five years of history, put through the real engine, so every section
 * (genres, authors, rhythm, ratings, archetype) is computed from these books and not borrowed.
 */
import { buildWrapped, type Book, type Library, type Wrapped } from '../lib';
import { rng } from '../kit';
import { big, other } from './fixtures';

const YEAR = 2025;
/** Uneven on purpose: a tall July, a thin February. Adds up to 250. */
const PER_MONTH = [21, 9, 17, 14, 22, 28, 41, 33, 19, 12, 16, 18];
const HISTORY: [year: number, books: number][] = [[2020, 96], [2021, 143], [2022, 187], [2023, 171], [2024, 214]];

const SHELVES: [shelf: string, weight: number][] = [
  ['fantasy', 40], ['mystery', 34], ['romance', 30], ['sci-fi', 26], ['literary-fiction', 24], ['historical-fiction', 22], ['classics', 18], ['young-adult', 14],
  ['history', 12], ['memoir', 11], ['poetry', 7], ['science', 7], ['graphic-novels', 6], ['theology', 5], ['horror', 4], ['self-help', 3], ['business', 2], ['philosophy', 2], ['', 9],
];
const FIRST = ['The Salt', 'A Winter', 'The Last', 'Every Quiet', 'The Cartographer’s', 'North', 'The Orchard', 'An Ordinary', 'The Lighthouse', 'Small', 'The Copper', 'What the River', 'Seven', 'The Beekeeper’s', 'Beyond the', 'Émile and the', 'The Weight of', 'Tomorrow’s', 'The Long', 'Paper'];
const LAST = ['Road', 'Garden', 'Letters', 'Harbor', 'Daughter', 'Arithmetic', 'Kept', 'Inheritance', 'Season', 'Kingdom', 'Hours', 'Atlas & Other Stories', 'Country', 'Clockmaker', 'Remembers', 'Bridge', 'Accord', 'House on Saint-Exupéry Street', 'Tide', 'Company'];
const SUBTITLE = ': A True Account of the People, Places and Extraordinary Weather That Made the Modern Harbor Town';
const GIVEN = ['Ana', 'Benedict', 'Chidi', 'Dorothea', 'Elif', 'François', 'Greta', 'Hiroshi', 'Ingrid', 'Jonah', 'Keziah', 'Lucía', 'Marguerite', 'Nnamdi', 'Oskar', 'Priya'];
const FAMILY = ['Abernathy', 'Brandt', 'Castellanos', 'Dovlatov', 'Eze', 'Featherstonehaugh', 'García Lorente', 'Holm', 'Iwasaki', 'Jansen'];

function pickWeighted(r: number): string {
  let left = r * SHELVES.reduce((s, x) => s + x[1], 0);
  return (SHELVES.find((x) => (left -= x[1]) < 0) ?? SHELVES[0])[0];
}

function library(): Library {
  const rand = rng(250);
  // The hand-made fixtures supply real titles and covers; the rest is invented.
  const real = [...big.books, ...other.books.filter((b) => !big.books.some((x) => x.title === b.title))];
  const books: Book[] = [];
  const add = (date: string, i: number, known?: (typeof real)[number]) => {
    const n = books.length;
    const nonfiction = i % 23 === 7;
    const title = known?.title ?? `${FIRST[n % 20]} ${LAST[(n * 7 + Math.floor(n / 20)) % 20]}${nonfiction ? SUBTITLE : ''}`;
    // Squared, so a handful of writers are read again and again and most only once or twice.
    const who = Math.floor(rand() ** 2 * 160);
    const shelf = known ? '' : pickWeighted(rand());
    const avg = known?.avg ?? 3.2 + Math.round(rand() * 140) / 100;
    const old = rand();
    books.push({
      id: `huge-${n}`, title, fullTitle: title, series: null, author: known?.author ?? `${GIVEN[who % 16]} ${FAMILY[(who + Math.floor(who / 80)) % 10]}`, additionalAuthors: [],
      isbn10: null, isbn13: known?.isbn ?? null,
      myRating: known ? known.rating : rand() < 0.06 ? null : Math.max(1, Math.min(5, Math.round(avg + (rand() - 0.45) * 3))),
      avgRating: avg,
      pages: known ? known.pages : rand() < 0.04 ? null : Math.round(60 + rand() ** 2 * 900),
      pubYear: known ? known.pubYear : old < 0.6 ? YEAR - Math.floor(rand() * 8) : old < 0.9 ? 1920 + Math.floor(rand() * 95) : 1605 + Math.floor(rand() * 310),
      dateRead: date, dateAdded: null, shelves: shelf ? [shelf] : [], exclusiveShelf: 'read', readCount: i % 31 === 0 ? 2 : 1, binding: i % 4 ? 'Paperback' : 'Hardcover', publisher: null, hasReview: i % 9 === 0,
    });
  };
  for (const [year, count] of HISTORY)
    for (let i = 0; i < count; i++) add(new Date(Date.UTC(year, 0, 1 + Math.floor((i * 364) / count))).toISOString().slice(0, 10), i);
  let i = 0;
  PER_MONTH.forEach((count, m) => {
    for (let k = 0; k < count; k++, i++) {
      const day = 1 + Math.floor((k * 28) / count);
      add(`${YEAR}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, i, i % 4 === 1 ? real[(i - 1) / 4] : undefined);
    }
  });
  return { books, years: [YEAR, ...HISTORY.map(([y]) => y).reverse()], undatedRead: 0, toReadCount: 612, currentlyReading: 5 };
}

export const huge = (): Wrapped => buildWrapped(library(), { name: 'Bartholomew', year: YEAR });
