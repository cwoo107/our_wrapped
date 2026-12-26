/** Every sentence on the summary that depends on the numbers. `*word*` marks emphasis. */
import { fmtInt, fmtYear, genreMeta, MONTHS, type Genre, type WBook, type Wrapped } from '../lib';

export interface Voice {
  own: boolean;
  /** "You" / "Margot" */
  You: string;
  you: string;
  /** "Your" / "Margot’s" */
  Your: string;
  your: string;
}

/** User text must not switch emphasis on and off. */
export const safe = (s: string) => s.replace(/\*/g, '∗');

/** Second person for the reader, their name when a friend is looking at the shared page. */
export function voiceFor(w: Wrapped, own: boolean): Voice {
  const n = safe(w.name) || 'Reader';
  return own ? { own, You: 'You', you: 'you', Your: 'Your', your: 'your' } : { own, You: n, you: n, Your: `${n}’s`, your: `${n}’s` };
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const word = (n: number) => WORDS[n] ?? fmtInt(n);
export const plural = (n: number, single: string, many = `${single}s`) => `${fmtInt(n)} ${n === 1 ? single : many}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const tenth = (n: number) => String(Math.round(n * 10) / 10);

export function fmtDay(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

/** Genre label inside a sentence. */
export const genreWord = (g: Genre) => genreMeta[g].label.toLowerCase().replace(' & ', ' and ');
export const monthOf = (b: WBook) => Number(b.dateRead.slice(5, 7)) - 1;

/** The year in one paragraph. */
export function yearInWords(w: Wrapped, v: Voice): string[] {
  const t = w.totals;
  const out = [`${v.You} finished *${plural(t.books, 'book')}* in ${w.year}${w.partialYear ? ' so far' : ''}.`];
  if (t.pages > 0) {
    const hours = Math.round(t.hours);
    out.push(`That is *${plural(t.pages, 'page')}*${hours >= 1 ? ` and about *${plural(hours, 'hour')}* of sitting still` : ''}.`);
    if (t.books > 1 && t.stackMeters >= 0.1) {
      const m = tenth(t.stackMeters);
      out.push(`Stacked flat, the pile would stand *${t.stackMeters >= 1 ? `${m} ${m === '1' ? 'meter' : 'meters'}` : `${Math.round(t.stackMeters * 100)} centimeters`}* tall.`);
    }
  }
  const a = w.authors;
  if (a.unique > 1) {
    if (a.newToYou === null || a.newToYou === 0) out.push(`*${cap(word(a.unique))} authors* got a turn.`);
    else if (a.newToYou >= a.unique) out.push(`All *${word(a.unique)} authors* were new to the shelf.`);
    else out.push(`Of ${word(a.unique)} authors, *${word(a.newToYou)}* ${a.newToYou === 1 ? 'was' : 'were'} new to the shelf.`);
  }
  return out;
}

export interface Fact {
  label: string;
  value: string;
  note: string;
}

/** The ledger: dates and records the story had no room for. */
export function facts(w: Wrapped): Fact[] {
  const { books, rhythm: r, superlatives: s, totals: t } = w;
  const first = books[r.first], last = books[r.last];
  const out: Fact[] = [];
  if (books.length > 1) {
    out.push({ label: 'First finished', value: first.title, note: fmtDay(first.dateRead) });
    out.push({ label: w.partialYear ? 'Latest finished' : 'Last finished', value: last.title, note: fmtDay(last.dateRead) });
  }
  if (s.longest !== null && s.longest !== s.shortest) out.push({ label: 'Longest', value: books[s.longest].title, note: plural(books[s.longest].pages ?? 0, 'page') });
  if (s.shortest !== null && s.longest !== s.shortest) out.push({ label: 'Shortest', value: books[s.shortest].title, note: plural(books[s.shortest].pages ?? 0, 'page') });
  if (r.bestBurst.books > 2) out.push({ label: 'Fastest 30 days', value: plural(r.bestBurst.books, 'book'), note: `from ${fmtDay(r.bestBurst.start)}` });
  if (r.longestDroughtDays > 6) out.push({ label: 'Longest gap', value: plural(r.longestDroughtDays, 'day'), note: 'without finishing one' });
  if (t.avgPages !== null && t.booksWithPages > 1) out.push({ label: 'Average length', value: plural(Math.round(t.avgPages), 'page'), note: `over ${plural(t.booksWithPages, 'book')}` });
  if (t.rereads > 0) out.push({ label: 'Read before', value: plural(t.rereads, 'reread'), note: 'counted again' });
  return out;
}

const tiedAt = (counts: number[], top: number) => counts.flatMap((n, i) => (n === top ? [i] : []));

export function monthsTitle(w: Wrapped): string {
  const m = w.rhythm.months.map((x) => x.books);
  const top = Math.max(...m);
  const tied = tiedAt(m, top);
  if (w.books.length === 1) return `It all happened in *${MONTHS[tied[0]]}.*`;
  if (top === 1) return 'Never more than *one a month.*';
  if (tied.length === 1) return `*${MONTHS[tied[0]]}* was the busiest, with ${plural(top, 'book')}.`;
  if (tied.length === 2) return `*${MONTHS[tied[0]]} and ${MONTHS[tied[1]]}* tied for busiest, ${plural(top, 'book')} each.`;
  return `*${cap(word(tied.length))} months* tied for busiest, ${plural(top, 'book')} each.`;
}

export const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function weekdayTitle(w: Wrapped, v: Voice): string | null {
  const d = w.rhythm.weekdays;
  if (w.books.length < 7) return null;
  const top = Math.max(...d);
  const tied = tiedAt(d, top);
  if (tied.length > 2) return `${v.You} finished books on whatever day it was.`;
  return `${v.You} finished the most on ${tied.map((i) => `${DAYS[i]}s`).join(' and ')}: ${plural(top, 'book')}${tied.length > 1 ? ' each' : ''}.`;
}

export function ratingsTitle(w: Wrapped): string {
  const r = w.ratings!;
  const top = Math.max(...r.distribution);
  const tied = tiedAt(r.distribution, top);
  const stars = (n: number) => `${word(n)} ${n === 1 ? 'star' : 'stars'}`;
  if (r.rated === 1) return `One rating, and it was *${stars(tied[0] + 1)}.*`;
  if (tied.length === 2) return `*${cap(word(tied[0] + 1))} and ${word(tied[1] + 1)} stars* tied, ${plural(top, 'book')} each.`;
  if (tied.length > 2) return `${fmtInt(r.rated)} ratings and *no usual verdict.*`;
  if (top === r.rated) return `Every rated book got *${stars(tied[0] + 1)}.*`;
  return `The usual verdict was *${stars(tied[0] + 1)},* ${Math.round((top / r.rated) * 100)}% of the time.`;
}
export function crowdNote(w: Wrapped, v: Voice): string {
  const r = w.ratings!;
  if (r.vsCrowd === null) return `The average is ${r.average.toFixed(1)}.`;
  const x = Math.abs(r.vsCrowd);
  if (x < 0.05) return `The average is ${r.average.toFixed(1)}, right where the Goodreads crowd put the same books.`;
  const gap = x < 0.15 ? 'a hair' : x < 0.95 ? `${tenth(x)} of a star` : `${tenth(x)} ${tenth(x) === '1' ? 'star' : 'stars'}`;
  return `The average is ${r.average.toFixed(1)}. On the same books, ${v.you} ran ${gap} ${r.vsCrowd > 0 ? 'kinder' : 'harsher'} than the Goodreads crowd.`;
}

export function genresTitle(w: Wrapped): string {
  const b = w.genres!.breakdown;
  if (b.length === 1) return `Everything placed was *${genreWord(b[0].genre)}.*`;
  const tied = b.filter((g) => g.books === b[0].books);
  if (tied.length === 1) return `*${cap(genreWord(b[0].genre))}* led, with ${plural(b[0].books, 'book')}.`;
  if (tied.length === 2) return `*${cap(genreWord(tied[0].genre))} and ${genreWord(tied[1].genre)}* tied, ${plural(b[0].books, 'book')} each.`;
  return `*${cap(word(b.length))} genres,* and no clear winner.`;
}
export function genresNote(w: Wrapped): string {
  const g = w.genres!;
  const rest = w.books.length - g.classified;
  const f = Math.round(g.fictionPct);
  const mix = f === 100 ? 'All of it fiction.' : f === 0 ? 'None of it fiction.' : `${f}% fiction, ${100 - f}% not.`;
  return rest > 0 ? `${mix} ${plural(rest, 'book')} could not be placed.` : mix;
}

export function timeTitle(w: Wrapped): string {
  const t = w.time!;
  if (t.known === 1) return `The one dated book came out in *${fmtYear(Math.round(t.medianPubYear))}.*`;
  return `Half the books came out in *${fmtYear(Math.round(t.medianPubYear))}* or later.`;
}
export function timeNote(w: Wrapped): string {
  const t = w.time!;
  const old = w.books[t.oldest], young = w.books[t.newest];
  if (old.pubYear === young.pubYear) return '';
  return `The oldest was ${old.title}, ${fmtYear(old.pubYear!)}. The newest was ${young.title}, ${fmtYear(young.pubYear!)}.`;
}

export function authorsTitle(w: Wrapped, v: Voice): string {
  const top = w.authors.top;
  const a = top[0];
  if (a.books === 1) return w.authors.unique === 1 ? `One author: *${safe(a.name)}.*` : `*${cap(word(w.authors.unique))} authors,* and nobody got a second turn.`;
  const tied = top.filter((x) => x.books === a.books).length;
  // The list stops at five, so a five-way tie may be a longer one.
  if (tied === top.length && tied === 5) return `${v.You} kept *going back,* ${plural(a.books, 'book')} at a time.`;
  if (tied > 1) return `*${cap(word(tied))} authors* tied for most read, ${plural(a.books, 'book')} each.`;
  return a.books === 2 ? `Only *${safe(a.name)}* got a second turn.` : `*${safe(a.name)},* ${word(a.books)} times.`;
}

const ORD = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
export function historyTitle(w: Wrapped, v: Voice): string {
  const h = w.history!;
  const n = h.years.length;
  const tail = w.partialYear ? ' so far' : '';
  const level = h.years.some((y) => y.year !== w.year && y.books === w.totals.books);
  if (h.rankByBooks === 1) return level ? `Level with ${v.your} *best year* on record${tail}.` : `${v.Your} *biggest year* of ${word(n)}${tail}.`;
  if (h.rankByBooks === n) return w.partialYear ? `${w.year} is *still catching up.*` : `The *quietest year* of ${word(n)}.`;
  return `${v.Your} *${ORD[h.rankByBooks] ?? `number ${h.rankByBooks}`} biggest year* of ${word(n)}${tail}.`;
}
export function historyNote(w: Wrapped): string {
  const h = w.history!;
  return `${plural(h.lifetimeBooks, 'book')} on record${h.lifetimePages > 0 ? `, ${plural(h.lifetimePages, 'page')} in all` : ''}. Books without a finish date are not counted.`;
}
