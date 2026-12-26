/** Test-only helpers: build Goodreads-shaped CSV text, including the ways real files are untidy. */

export const HEADER =
  'Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,Exclusive Shelf,My Review,Spoiler,Private Notes,Read Count,Owned Copies';

export interface Row {
  id?: string;
  title: string;
  author?: string;
  more?: string;
  isbn?: string;
  isbn13?: string;
  rating?: number;
  avg?: number | '';
  publisher?: string;
  binding?: string;
  pages?: number | '';
  edition?: number | '';
  year?: number | '';
  read?: string;
  added?: string;
  shelves?: string;
  shelf?: string;
  review?: string;
  readCount?: number;
}

const q = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

let nextId = 1000;
export function line(r: Row): string {
  const shelf = r.shelf ?? 'read';
  return [
    r.id ?? String(nextId++),
    q(r.title),
    q(r.author ?? 'Someone Else'),
    '',
    q(r.more ?? ''),
    `="${r.isbn ?? ''}"`,
    `="${r.isbn13 ?? ''}"`,
    r.rating ?? 0,
    r.avg ?? '4.00',
    q(r.publisher ?? ''),
    r.binding ?? 'Paperback',
    r.pages ?? 300,
    r.edition ?? '',
    r.year ?? '',
    r.read ?? '',
    r.added ?? '2020/01/01',
    q(r.shelves ?? ''),
    '',
    shelf,
    q(r.review ?? ''),
    '',
    '',
    r.readCount ?? 1,
    0,
  ].join(',');
}

export const csv = (rows: Row[]): string => [HEADER, ...rows.map(line)].join('\n');

/** A believable, untidy export: BOM, CRLF, review with newlines and quotes, BCE, DNF, undated, audiobook, duplicate. */
export const MESSY =
  '\uFEFF' +
  [
    HEADER,
    line({ id: '1', title: 'The Way of Kings (The Stormlight Archive, #1)', author: 'Brandon Sanderson', isbn: '0765326353', isbn13: '9780765326355', rating: 5, avg: 4.66, pages: 1007, year: 2010, binding: 'Hardcover', read: '2025/01/01', shelves: 'fantasy, favorites', review: 'Loved it.\r\n\r\n"Journey before destination," he said.\nTwice.' }),
    line({ id: '2', title: 'The Republic', author: 'Plato', isbn: '0140449140', isbn13: '9780140449143', rating: 4, avg: 3.96, pages: 416, year: -375, edition: 2003, read: '2025/03/31', shelves: 'philosophy' }),
    line({ id: '3', title: 'The Shepherd\'s Crown (Discworld, #41; Tiffany Aching, #5)', author: 'Terry   Pratchett', rating: 0, avg: 4.33, pages: 276, year: 2015, read: '2025/03/31' }),
    line({ id: '4', title: 'Mistborn Trilogy Boxed Set (Mistborn, #1-3)', author: 'Brandon Sanderson', rating: 5, avg: 4.6, pages: '', year: 2009, read: '2025/06/15', readCount: 2 }),
    line({ id: '5', title: 'The Seven Husbands of Evelyn Hugo', author: 'Taylor Jenkins Reid', isbn: '1501139231', isbn13: '9781501139239', rating: 2, avg: 4.4, pages: 389, year: 2017, read: '2025/12/31', shelves: 'romance' }),
    line({ id: '6', title: 'Greenlights', author: 'Matthew McConaughey', binding: 'Audible Audio', pages: 7, year: 2020, avg: 4.21, rating: 3, read: '2025/07/04', shelves: 'memoir, audiobook' }),
    line({ id: '7', title: 'Gave Up On This One', author: 'Somebody', read: '2025/08/01', shelf: 'did-not-finish' }),
    line({ id: '8', title: 'Read Long Ago', author: 'Terry Pratchett', shelf: 'read', rating: 4 }),
    line({ id: '9', title: 'Someday', shelf: 'to-read' }),
    line({ id: '10', title: 'In Progress', shelf: 'currently-reading' }),
    line({ id: '11', title: 'Last Year, With a Comma', author: 'Plato', read: '2024/12/31', pages: 100 }),
    line({ id: '11', title: 'Last Year, With a Comma', author: 'Plato', read: '2024/12/31', pages: 100 }),
    line({ id: '12', title: 'Impossible Date', read: '2025/02/30', avg: '' }),
    '',
  ].join('\r\n');
