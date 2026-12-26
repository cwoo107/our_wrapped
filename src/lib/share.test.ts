import LZString from 'lz-string';
import { describe, expect, it } from 'vitest';
import { buildDuet, buildWrapped, coverUrls, decodeDuetShare, decodeShare, encodeDuetShare, encodeShare, genreMeta, parseGoodreadsCsv } from './index';
import type { Genre, Wrapped } from './types';
import { MESSY, csv, type Row } from './fixtures';

const now = new Date(2026, 5, 1);
const wrap = (name: string, rows: Row[]) => buildWrapped(parseGoodreadsCsv(csv(rows)), { name, year: 2025, now });
const messy = buildWrapped(parseGoodreadsCsv(MESSY), { name: 'Zoë 読書 📚', year: 2025, now });
const raw = (w: Wrapped) => JSON.parse(LZString.decompressFromEncodedURIComponent(encodeShare(w))!);
const pack = (x: unknown) => LZString.compressToEncodedURIComponent(JSON.stringify(x));

describe('share links', () => {
  it('round-trips losslessly', () => {
    const p = encodeShare(messy);
    expect(p).toMatch(/^[A-Za-z0-9+\-$]+$/);
    expect(decodeShare(p)).toEqual(messy);
    expect(decodeShare(p.replace(/\+/g, '%2B'))).toEqual(messy);
    expect(decodeDuetShare(encodeDuetShare(messy, messy))).toEqual({ a: messy, b: messy });
  });
  it('keeps every genre and odd ISBNs', () => {
    const w = structuredClone(messy);
    const genres = Object.keys(genreMeta) as Genre[];
    w.books = genres.map((genre, i) => ({ ...w.books[0], genre, isbn: ['9780765326355', '080442957X', '9791032305690', null][i % 4] }));
    w.totals.books = 20;
    expect(decodeShare(encodeShare(w))).toEqual(w);
  });
  it('rejects anything that is not one of ours', () => {
    const good = encodeShare(messy);
    for (const p of ['', 'x', '%%%', good.slice(0, 80), good.slice(5), pack(null), pack({}), pack([]), pack('hi'), pack([1, 1, 2025, [], [], []]), 'A'.repeat(200_000), null as never, 7 as never]) {
      expect(decodeShare(p)).toBeNull();
      expect(decodeDuetShare(p)).toBeNull();
    }
  });
  it('rejects unknown versions', () => {
    for (const i of [0, 1]) {
      const r = raw(messy);
      r[i] = 2;
      expect(decodeShare(pack(r))).toBeNull();
    }
  });
  it('survives any single value being replaced with junk', () => {
    const paths: (string | number)[][] = [];
    const walk = (v: unknown, p: (string | number)[]) => {
      if (p.length) paths.push(p);
      if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...p, i]));
    };
    walk(raw(messy), []);
    const base = JSON.stringify(raw(messy));
    for (const path of paths) {
      for (const junk of [{ a: 1 }, 'z'.repeat(5000), -1e300, [[]], true]) {
        const r = JSON.parse(base);
        let at = r;
        for (const k of path.slice(0, -1)) at = at[k];
        at[path[path.length - 1]] = junk;
        expect(decodeShare(pack(r)), path.join('.')).toBeNull();
      }
    }
  });
  it('rejects book indices that point nowhere', () => {
    const w = structuredClone(messy);
    w.favorites = [99];
    expect(decodeShare(encodeShare(w))).toBeNull();
  });
  it('gives up on decompression bombs in reasonable time', () => {
    const bomb = LZString.compressToEncodedURIComponent('a'.repeat(3_000_000));
    const t = performance.now();
    expect(decodeShare(bomb)).toBeNull();
    expect(performance.now() - t).toBeLessThan(1000);
  });
  it('is small enough for a link', () => {
    // Pseudo-random words: harder to compress than real titles, so an upper bound.
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const syll = 'ka ro mi the an dre vol ist ern sha pe lu win ter gar den of sea bri dge'.split(' ');
    const word = () => Array.from({ length: 1 + rnd(3) }, () => syll[rnd(syll.length)]).join('');
    const isbn13 = () => {
      const b = `978${String(rnd(1e9)).padStart(9, '0')}`;
      return b + ((10 - ([...b].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10);
    };
    const w = wrap(
      'Margot',
      Array.from({ length: 60 }, () => ({
        title: [word(), word(), word(), word()].join(' '), author: `${word()} ${word()}`, isbn13: isbn13(), rating: 1 + rnd(5), avg: 3 + rnd(170) / 100, pages: 100 + rnd(600), year: 1900 + rnd(125), read: `2025/${1 + rnd(12)}/${1 + rnd(28)}`, shelves: ['fantasy', 'history', 'ya'][rnd(3)],
      })),
    );
    w.books.forEach((b) => (b.coverId = 1_000_000 + rnd(14_000_000)));
    expect(decodeShare(encodeShare(w))).toEqual(w);
    expect(encodeShare(w).length).toBeLessThan(6000);
  });
});

describe('coverUrls', () => {
  it('puts the cover id first', () => {
    expect(coverUrls({ coverId: 5, isbn: '9780765326355' }, 'L')).toEqual([
      'https://covers.openlibrary.org/b/id/5-L.jpg',
      'https://covers.openlibrary.org/b/isbn/9780765326355-L.jpg?default=false',
    ]);
    expect(coverUrls({ coverId: null, isbn: null })).toEqual([]);
  });
});

describe('buildDuet', () => {
  const day = (i: number) => `2025/${1 + (i % 12)}/${1 + (i % 27)}`;
  const reader = (name: string, n: number, f: (i: number) => Partial<Row>) =>
    wrap(name, Array.from({ length: n }, (_, i) => ({ title: `${name} ${i}`, author: `${name} author ${i}`, read: day(i), rating: 4, year: 2000 + (i % 20), ...f(i) })));
  const ana = reader('Ana', 30, (i) => ({ shelves: i % 3 ? 'fantasy' : 'romance', ...(i < 8 ? { title: `Common ${i}`, author: `Shared ${i}`, rating: 5 } : {}) }));
  const ben = reader('Ben', 26, (i) => ({ shelves: i % 3 ? 'fantasy' : 'sci-fi', ...(i < 8 ? { title: `Common ${i}: A Subtitle`, author: `shared ${i}`, rating: i % 2 ? 5 : 4 } : {}) }));
  const theo = reader('Theo', 28, () => ({ shelves: 'theology', year: 1900 }));

  it('scores close readers high and distant ones low, never at the ends', () => {
    const close = buildDuet(ana, ben);
    const far = buildDuet(ana, theo);
    expect(close.shared).toHaveLength(8);
    expect(close.match).toBeGreaterThanOrEqual(75);
    expect(far.match).toBeGreaterThan(0);
    expect(far.match).toBeLessThan(30);
    expect(far.matchReason).toMatch(/fantasy \(67%\).*religion & theology \(100%\)/);
    expect(close.matchReason).toMatch(/^They both read 8 of the same books and gave 4 of them the same rating, with fantasy/);
    // Every favorite of Ana's is one Ben has read, so the swap comes from further down Ana's list.
    expect(close.swaps.fromA!.title).toMatch(/^Ana/);
  });
  it('is symmetric in score', () => expect(buildDuet(ben, ana).match).toBe(buildDuet(ana, ben).match));
  it('stays moderate on tiny years', () => {
    const [x, y] = [reader('X', 1, () => ({})), reader('Y', 1, () => ({}))];
    for (const d of [buildDuet(x, y), buildDuet(x, x)]) {
      expect(d.match).toBeGreaterThan(15);
      expect(d.match).toBeLessThan(85);
      expect(d.matchReason).toMatch(/^[A-Z].*\.$/);
    }
  });
  it('gives a slower, choosier reader rows to win, and shows no ties when there is enough else', () => {
    const quick = reader('Quick', 40, (i) => ({ pages: 220, avg: 4, rating: 5, year: 2010 + (i % 9) }));
    const slow = reader('Slow', 12, (i) => ({ pages: 610, avg: 4, rating: i % 2 ? 3 : 4, year: 1900 + i, author: `Slow author ${i % 4}` }));
    for (const rows of [buildDuet(quick, slow).faceoff, buildDuet(slow, quick).faceoff]) {
      expect(rows.length).toBeGreaterThanOrEqual(6);
      expect(rows.length).toBeLessThanOrEqual(8);
      expect(rows.every((r) => r.winner !== null)).toBe(true);
      expect(Math.min(rows.filter((r) => r.winner === 'a').length, rows.filter((r) => r.winner === 'b').length)).toBeGreaterThanOrEqual(2);
    }
  });
  it('declares no winner on a tie', () => {
    expect(buildDuet(ana, ana).faceoff.every((r) => r.winner === null)).toBe(true);
    expect(buildDuet(ana, ana).swaps).toEqual({ fromA: null, fromB: null });
  });
});
