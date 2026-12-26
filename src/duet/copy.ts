/** Every sentence the duet says, as functions of the numbers. Third person: two people are reading over one shoulder. */
import type { Duet, WBook, Wrapped } from '../lib';
import { fmtInt, genreMeta } from '../lib';

const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** 5 -> "five", 41 -> "41". */
export const num = (n: number) => WORDS[n] ?? fmtInt(n);
export const Num = (n: number) => num(n).replace(/^./, (c) => c.toUpperCase());
export const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);
export const poss = (name: string) => `${name}’s`;

export type Shared = Duet['shared'][number];
/** Positive when A liked it more; null unless both rated it. */
export const gap = (s: Shared) => (s.ratingA === null || s.ratingB === null ? null : s.ratingA - s.ratingB);
const width = (s: Shared) => Math.abs(gap(s) ?? 0);

/** The disagreement worth a page of its own, if there is one. */
export function biggestClash(d: Duet): Shared | null {
  const worst = [...d.shared].sort((p, q) => width(q) - width(p))[0];
  return worst && width(worst) > 0 ? worst : null;
}

/** A handful to show: up to two arguments first, then the warmest, kept in the engine's order. */
export function pickShared(d: Duet, max: number): Shared[] {
  if (d.shared.length <= max) return d.shared;
  const clashes = d.shared.filter((s) => width(s) > 1).sort((p, q) => width(q) - width(p)).slice(0, 2);
  const chosen = new Set([...new Set([...clashes, ...d.shared])].slice(0, max));
  return d.shared.filter((s) => chosen.has(s));
}

export function sharedNote(d: Duet, shown: Shared[]): string {
  const both = d.shared.filter((s) => gap(s) !== null);
  const some = shown.length < d.shared.length ? `Here are ${num(shown.length)}. ` : '';
  if (!both.length) return `${some}No pair of ratings to compare, so this one stays peaceful.`;
  const same = both.filter((s) => gap(s) === 0).length;
  if (same === both.length) return `${some}${same === 1 ? 'They gave it the same rating.' : 'Every pair of ratings matches.'} Nobody has to defend anything.`;
  return `${some}${d.shared.length === 1 ? 'It leans' : 'Each one leans'} toward whoever liked it more.`;
}

export function clashNote(s: Shared): string {
  const w = width(s);
  if (w >= 3) return 'One of them is wrong, and each knows who.';
  if (w === 2) return 'There is a conversation to be had here.';
  return 'One star apart. That is as heated as it gets.';
}

export function genreLine(d: Duet): { head: string; note: string } {
  const top = d.genres.reduce((m, g) => (Math.min(g.pctA, g.pctB) > Math.min(m.pctA, m.pctB) ? g : m));
  const common = Math.min(top.pctA, top.pctB);
  const note = 'Dark ink is the part of the year they have in common.';
  if (common >= 10) return { head: `They meet in *${genreMeta[top.genre].label.toLowerCase()}.*`, note };
  const overlap = d.genres.reduce((t, g) => t + Math.min(g.pctA, g.pctB), 0);
  if (overlap >= 20) return { head: 'They meet *here and there.*', note };
  if (common > 0) return { head: 'Their shelves *barely touch.*', note };
  return { head: 'Not *one genre* in common.', note: 'No overlap to print: every bar here belongs to one of them.' };
}

export function scoreNote(a: Wrapped, b: Wrapped, d: Duet): string {
  const [na, nb] = [a.name, b.name];
  const books = a.totals.books - b.totals.books;
  const heft = a.totals.avgPages && b.totals.avgPages ? a.totals.avgPages - b.totals.avgPages : 0;
  if (books === 0) return `${Num(a.totals.books)} ${plural(a.totals.books, 'book')} each. Nobody planned that. Presumably.`;
  const [more, fewer] = books > 0 ? [na, nb] : [nb, na];
  if (heft && heft > 0 !== books > 0) return `${more} finished more books. ${fewer} picked the heavier ones.`;
  const theirs = books > 0 ? d.swaps.fromB : d.swaps.fromA;
  if (theirs) return `${more} finished more books. ${fewer} finished “${short(theirs.title)}” and ${more} has not.`;
  return `${more} finished more books. ${fewer} finished ${num(Math.min(a.totals.books, b.totals.books))}, on purpose.`;
}

export function swapWhy(book: WBook, giver: string): string {
  return book.rating === null ? `One of ${poss(giver)} favorites.` : `${giver} gave it ${num(book.rating)}.`;
}
/** Why there is nothing to hand over. */
export function noSwap(giver: Wrapped, taker: string): string {
  if (!giver.ratings) return `${giver.name} left the ratings blank this year, so ${taker} will have to ask in person.`;
  return `Nothing left to hand over. Whatever ${giver.name} loved this year, ${taker} has read too.`;
}

export function apartNote(d: Duet): string {
  const total = d.a.books + d.b.books;
  if (d.sharedAuthors.length) return `They did both read ${d.sharedAuthors[0]}. Just not the same book.`;
  return `${Num(total)} books between them, and every one is news to somebody.`;
}

/** Characters in the longest unbreakable word of either name, for sizing type to fit. */
export const longest = (...names: string[]) => Math.max(...names.flatMap((n) => n.split(' ')).map((w) => w.length));

export const short = (t: string) => {
  const head = t.length < 34 ? t : t.split(/:|\s[-–—]\s|\s\(/)[0].trim();
  return head.length > 60 ? `${head.slice(0, 57).trimEnd()}…` : head;
};
