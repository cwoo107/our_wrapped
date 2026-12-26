import { afterEach, describe, expect, it, vi } from 'vitest';
import { enrichBooks, parseGoodreadsCsv } from './index';
import { csv, type Row } from './fixtures';

const books = (rows: Row[]) => parseGoodreadsCsv(csv(rows)).books;
const json = (docs: unknown[]) => new Response(JSON.stringify({ docs }));
const dune = { title: 'Dune', author_name: ['Frank Herbert'], cover_i: 11, subject: ['Science fiction'], number_of_pages_median: 600, first_publish_year: 1965, isbn: ['9780441172719'] };
const withIsbn: Row = { id: 'd', title: 'Dune', author: 'Frank Herbert', isbn13: '9780441172719' };

function fakeStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('enrichBooks', () => {
  it('looks up by ISBN in a batch, by title otherwise, and sends nothing personal', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(decodeURIComponent(u));
      return u.includes('isbn%3A') ? json([dune]) : json([{ ...dune, title: 'Emma and the Study Guide', cover_i: 9 }, { title: 'Emma', author_name: ['Jane Austen'], cover_i: 22 }]);
    });
    const progress = vi.fn();
    const r = await enrichBooks(books([{ ...withIsbn, review: 'SECRET', rating: 5 }, { id: 'e', title: 'Emma', author: 'Jane Austen' }]), progress);
    expect(r.d).toEqual({ coverId: 11, subjects: ['Science fiction'], pages: 600, firstPublishYear: 1965 });
    expect(r.e.coverId).toBe(22);
    expect(urls).toHaveLength(2);
    expect(urls.join()).not.toMatch(/SECRET|rating/i);
    expect(progress).toHaveBeenLastCalledWith({ done: 2, total: 2, current: 'Emma' });
  });
  it('caches hits and misses', async () => {
    const fetch = vi.fn(async (u: string) => json(u.includes('isbn%3A') ? [dune] : []));
    vi.stubGlobal('window', { localStorage: fakeStorage() });
    vi.stubGlobal('fetch', fetch);
    const list = books([withIsbn, { id: 'x', title: 'Nowhere To Be Found' }]);
    const first = await enrichBooks(list);
    const calls = fetch.mock.calls.length;
    expect(await enrichBooks(list)).toEqual(first);
    expect(Object.keys(first)).toEqual(['d']);
    expect(fetch.mock.calls.length).toBe(calls);
  });
  it('never rejects: network errors, bad bodies, hostile storage, throwing callbacks', async () => {
    vi.stubGlobal('window', { get localStorage() { throw new Error('denied'); } });
    const list = books([withIsbn, { title: 'B' }]);
    for (const f of [async () => { throw new TypeError('offline'); }, async () => new Response('<html>', { status: 200 }), async () => new Response('', { status: 429 }), async () => json([null, 5, { title: 9, subject: 'x', isbn: {} }])]) {
      vi.stubGlobal('fetch', f);
      expect(await enrichBooks(list, () => { throw new Error('ui'); })).toEqual({});
    }
  });
  it('gives up inside 15 seconds on a network that never answers', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    let settled = false;
    const p = enrichBooks(books(Array.from({ length: 200 }, (_, i) => ({ title: `T${i}` })))).then((r) => { settled = true; return r; });
    await vi.advanceTimersByTimeAsync(15_000);
    expect(settled).toBe(true);
    expect(await p).toEqual({});
  });
  it('returns what it has when aborted', async () => {
    const ctrl = new AbortController();
    vi.stubGlobal('fetch', (u: string) => (u.includes('isbn%3A') ? Promise.resolve(json([dune])) : new Promise(() => {})));
    const p = enrichBooks(books([withIsbn, { title: 'Slow' }]), (e) => e.done === 1 && setTimeout(() => ctrl.abort(), 5), ctrl.signal);
    expect(Object.keys(await p)).toEqual(['d']);
  });
});
