import { MONTHS, type Wrapped } from '../../lib';
import { pick } from './pagesCopy';

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const say = (n: number) => WORDS[n] ?? n.toLocaleString('en-US');
const Say = (n: number) => say(n)[0].toUpperCase() + say(n).slice(1);
const books = (n: number) => (n === 1 ? 'book' : 'books');

/** "2025-10-03" -> "Oct 3" */
export const shortDate = (iso: string) => `${MONTHS[+iso.slice(5, 7) - 1].slice(0, 3)}\u00a0${+iso.slice(8)}`;

/** How many months have had their chance. The elapsed days are pace times books. */
export function monthsBegun(w: Wrapped): number {
  if (!w.partialYear) return 12;
  const elapsed = Math.round(w.totals.daysPerBook * w.totals.books);
  const today = new Date(Date.UTC(w.year, 0, Math.max(1, Math.min(365, elapsed))));
  return Math.max(today.getUTCMonth(), +w.books[w.rhythm.last].dateRead.slice(5, 7) - 1) + 1;
}

export interface Headline {
  setup: string;
  word: string;
  /** The months that wear the crown: one, or two or three that share it. Empty when nobody earned it. */
  peaks: number[];
}

/** Months level at the top. */
const topMonths = ({ rhythm: { months, busiestMonth } }: Wrapped) => months.flatMap((m, i) => (m.books === months[busiestMonth].books ? [i] : []));

/** At least half a year of months that all got the same, give or take one book, most of them exactly the same. */
function isSteady(w: Wrapped, tied: number[]): boolean {
  const full = monthsBegun(w) - (w.partialYear ? 1 : 0);
  const { months, busiestMonth } = w.rhythm;
  const top = months[busiestMonth].books;
  return top > 1 && full >= 6 && tied.length >= (full * 2) / 3 && months.slice(0, full).every((m) => m.books >= top - 1);
}

export function headline(w: Wrapped): Headline {
  const { months, busiestMonth } = w.rhythm;
  const top = months[busiestMonth].books;
  const busy = months.filter((m) => m.books).length;
  const month = MONTHS[busiestMonth];
  if (w.totals.books === 1) return { setup: 'It all came down to', word: month, peaks: [busiestMonth] };
  if (busy === 1) return { setup: `All ${say(top)} books landed in`, word: month, peaks: [busiestMonth] };
  if (top === 1) return { setup: 'One at a time. You were in', word: 'no hurry', peaks: [] };
  const tied = topMonths(w);
  if (isSteady(w, tied)) {
    const full = monthsBegun(w) - (w.partialYear ? 1 : 0);
    const every = months.slice(0, full).every((m) => m.books === top) ? 'every month' : 'nearly every month';
    return { setup: `No big month. ${Say(top)} books,\n${every},`, word: 'like rent', peaks: [] };
  }
  if (tied.length === 2) {
    const full = tied.map((i) => MONTHS[i]).join(' and ');
    return { setup: `Tied at ${say(top)} books each:`, word: full.length > 14 ? tied.map((i) => MONTHS[i].slice(0, 3)).join(' and ') : full, peaks: tied };
  }
  if (tied.length > 2) return { setup: 'The big month was a', word: `${say(tied.length)}-way tie`, peaks: tied.length === 3 ? tied : [] };
  return {
    setup: pick(w, 'h', ['Your year peaked in', 'The big month was', 'It all built up to']),
    word: month,
    peaks: tied,
  };
}

/** The binge and the drought. */
export function kicker(w: Wrapped): string {
  const { bestBurst: b, longestDroughtDays: d, months, busiestMonth } = w.rhythm;
  const n = w.totals.books;
  const top = months[busiestMonth].books;
  if (n === 1) return `One book, finished ${shortDate(w.books[0].dateRead)}. ${w.partialYear ? 'You are still' : 'The rest of the year was for'} *thinking it over.*`;
  if (months.filter((m) => m.books).length === 1) {
    if (busiestMonth === 0) return 'A strong January, and then *you went outside.*';
    if (busiestMonth >= monthsBegun(w) - 1) return 'Everything before it was *a long run-up.*';
    return 'Then you put the books down and *went outside.*';
  }
  if (b.books >= 3 && d >= 21)
    return pick(w, 'k', [
      `At full speed, *${say(b.books)} books in 30 days.* At rest, *${d} days* without finishing one.`,
      `*${Say(b.books)} books* in 30 days from ${shortDate(b.start)}. Elsewhere, *${d} days* of silence.`,
      `You can do *${say(b.books)} books in 30 days.* You can also do *none in ${d}.*`,
    ]);
  const gap = d === 1 ? 'a day' : `${d} days`;
  if (d < 21 && topMonths(w).length > 1) return `Never more than *${gap}* between one finish and the next.`;
  if (d < 21) return `${Say(top)} ${books(top)} that month, and never more than *${gap}* between finishes.`;
  return `Your longest pause was *${d} days.* You came back.`;
}

/** A dry word about the quiet end of the year. */
export function quiet(w: Wrapped): string {
  const { quietestMonth: q, months, longestStreakMonths: streak } = w.rhythm;
  const begun = monthsBegun(w);
  const soFar = w.partialYear ? ' so far' : '';
  const blanks = months.slice(0, begun).filter((m) => !m.books).length;
  if (w.totals.books === 1) return w.partialYear ? 'There is still time for a second.' : 'Everyone needs a hobby. Yours is patience.';
  if (q === null) {
    if (blanks) return `Every full month got at least one book${soFar}.`;
    const low = months.slice(0, begun).reduce((a, m, i, all) => (m.books < all[a].books ? i : a), 0);
    const c = months[low].books;
    if (c === months[w.rhythm.busiestMonth].books) return `No month went without${soFar}, and none got special treatment.`;
    return `No month went without${soFar}. Even ${MONTHS[low]} got ${say(c)}.`;
  }
  const name = MONTHS[q];
  if (blanks === 1)
    return pick(w, 'q', [
      `Only ${name} got nothing. ${name} probably knows why.`,
      `${name} got nothing. We will not bring it up again.`,
      `Every month but ${name} got a book. No further questions.`,
    ]);
  if (streak >= 5) return `${Say(blanks)} months stayed blank${soFar}, but you kept a run of ${say(streak)} going.`;
  return pick(w, 'q', [
    `${Say(blanks)} months stayed blank${soFar}. Life does that.`,
    `${Say(blanks)} months got nothing${soFar}. The books will have understood.`,
  ]);
}
