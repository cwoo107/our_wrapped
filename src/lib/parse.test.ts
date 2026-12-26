import { afterEach, describe, expect, it } from 'vitest';
import { booksForYear, parseGoodreadsCsv } from './index';
import { HEADER, MESSY, csv } from './fixtures';
import { dayOfYear, daysInYear, isoFromDayOfYear } from './util';

const tz = process.env.TZ;
afterEach(() => {
  if (tz === undefined) delete process.env.TZ;
  else process.env.TZ = tz;
});

describe('parseGoodreadsCsv', () => {
  const lib = parseGoodreadsCsv(MESSY);
  const byId = (id: string) => lib.books.find((b) => b.id === id)!;

  it('survives BOM, CRLF, multi-line reviews and exact duplicate rows', () => {
    expect(lib.books).toHaveLength(12);
    expect(byId('1').hasReview).toBe(true);
    expect(byId('2').hasReview).toBe(false);
  });
  it('unwraps ="..." ISBNs and nulls empty ones', () => {
    expect(byId('1')).toMatchObject({ isbn10: '0765326353', isbn13: '9780765326355' });
    expect(byId('3')).toMatchObject({ isbn10: null, isbn13: null });
  });
  it('splits series from titles', () => {
    expect(byId('1')).toMatchObject({ title: 'The Way of Kings', series: { name: 'The Stormlight Archive', number: 1 } });
    expect(byId('3')).toMatchObject({ title: "The Shepherd's Crown", author: 'Terry Pratchett', series: { name: 'Discworld', number: 41 } });
    expect(byId('4').series).toEqual({ name: 'Mistborn', number: null });
    const titles = parseGoodreadsCsv(
      csv([{ title: 'Emma (Penguin Classics)' }, { title: 'Foundation (Vintage) (Foundation, #1.5)' }, { title: 'X (A (B) C #2)' }, { title: '(Odd, #1)' }]),
    ).books.map((b) => [b.title, b.series?.name ?? null, b.series?.number ?? null]);
    expect(titles).toEqual([
      ['Emma (Penguin Classics)', null, null],
      ['Foundation (Vintage)', 'Foundation', 1.5],
      ['X', 'A (B) C', 2],
      ['(Odd, #1)', null, null],
    ]);
  });
  it('treats 0 ratings, audiobook page counts and impossible dates as missing', () => {
    expect(byId('3').myRating).toBeNull();
    expect(byId('6').pages).toBeNull();
    expect(byId('12')).toMatchObject({ dateRead: null, avgRating: null });
  });
  it('prefers original publication year and keeps BCE', () => {
    expect(byId('2').pubYear).toBe(-375);
  });
  it('counts shelves, and does not count abandoned books as finished', () => {
    expect(lib).toMatchObject({ years: [2025, 2024], undatedRead: 2, toReadCount: 1, currentlyReading: 1 });
    expect(booksForYear(lib, 2025).map((b) => b.id)).toEqual(['1', '2', '3', '4', '6', '5']);
  });
  it('does not drift across timezones', () => {
    for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles', 'Asia/Kolkata']) {
      process.env.TZ = zone;
      const l = parseGoodreadsCsv(MESSY);
      expect(l.years).toEqual([2025, 2024]);
      expect(l.books[0].dateRead).toBe('2025-01-01');
    }
  });
  it('tolerates odd headers, missing columns and spreadsheet re-saves', () => {
    const minimal = parseGoodreadsCsv('title , AUTHOR\nDune,Frank Herbert\n');
    expect(minimal.books[0]).toMatchObject({ title: 'Dune', author: 'Frank Herbert', dateRead: null, pages: null });
    expect(minimal.books[0].id).toBe(parseGoodreadsCsv('Title,Author\nDune,Frank Herbert').books[0].id);
    const resaved = parseGoodreadsCsv(
      'Title;Author;ISBN;Average Rating;Date Read;My Rating;Extra\nDune;Frank Herbert;765326353;4,27;3/14/2025;5;x\nEmma;Jane Austen;;4,05;1/2/25;4;y',
    );
    expect(resaved.books[0]).toMatchObject({ isbn10: '0765326353', avgRating: 4.27, dateRead: '2025-03-14' });
    expect(resaved.books[1].dateRead).toBe('2025-01-02');
    expect(parseGoodreadsCsv('Title,Author,Date Read\nA,B,25/03/2025\nC,D,02/03/2025').books[1].dateRead).toBe('2025-03-02');
  });
  it('explains itself when the file is wrong', () => {
    const fails = (s: string) => expect(() => parseGoodreadsCsv(s));
    fails('').toThrow(/empty/);
    fails('name,amount\nx,1').toThrow(/does not look like a Goodreads export/);
    fails('PK\u0003\u0004abc').toThrow(/not a CSV/);
    fails('<!DOCTYPE html><html>').toThrow(/web page/);
    fails('Title,Authors,Read Status\nA,B,read').toThrow(/StoryGraph/);
    fails(HEADER).toThrow(/no books/);
  });
  it('does not throw on garbage rows', () => {
    const l = parseGoodreadsCsv(`${HEADER}\n1,Fine,Author\n,,,,\n"unterminated,row\nmore,,,\n`);
    expect(l.books[0].title).toBe('Fine');
  });
});

describe('dates', () => {
  it('round-trips day of year, leap years included', () => {
    expect([daysInYear(2024), daysInYear(2025), daysInYear(1900), daysInYear(2000)]).toEqual([366, 365, 365, 366]);
    for (const y of [2024, 2025]) for (let d = 1; d <= daysInYear(y); d++) expect(dayOfYear(isoFromDayOfYear(y, d))).toBe(d);
  });
});
