import { hash } from '../../kit';
import { fmtInt, type Wrapped } from '../../lib';
import type { Yardstick } from './PagesYardstick';

/** Same reader, same line; different readers, different lines. */
export const pick = (w: Wrapped, salt: string, lines: string[]) => lines[hash(`${w.name}${w.year}${w.totals.books}${salt}`) % lines.length];

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The stack against the yardstick, as a headline. */
export function comparison(w: Wrapped, y: Yardstick): string {
  const r = w.totals.stackMeters / y.h;
  const one = w.totals.booksWithPages === 1;
  const em = `*${y.a}.*`;
  if (one) return `It does not bother ${em}`;
  if (r < 0.3) return `Stacked flat, they reach the ankles of ${em}`.replace('the ankles of *a wine bottle.*', 'the base of *a wine bottle.*');
  if (r < 0.62) return `Stacked flat, about ${r < 0.42 ? 'a third' : 'half'} the height of ${em}`;
  if (r < 0.93) return pick(w, 'c', [`Stacked flat, not quite ${em}`, `Stacked flat, just short of ${em}`]);
  if (r <= 1.07) return `Stacked flat, eye to eye with ${em}`;
  if (r < 1.7) return pick(w, 'c', [`Stacked flat, taller than ${em}`, `Stacked flat, they look down on ${em}`]);
  return `Stacked flat, that is *${r.toFixed(1)} ${y.many}.*`;
}

/** Hours and pace, as body copy. */
export function effort(w: Wrapped): string {
  const { hours, pagesPerDay: ppd } = w.totals;
  const days = hours / 24;
  const time =
    hours < 1.5
      ? 'An evening of reading, more or less.'
      : days < 2
        ? `About ${fmtInt(hours)} hours of reading.`
        : pick(w, 't', [
            `About ${fmtInt(hours)} hours of reading, or ${fmtInt(days)} days without sleep.`,
            `Read back to back, that is ${fmtInt(days)} days and nights in a chair.`,
            `${fmtInt(days)} full days of your ${w.year}, spent somewhere else.`,
          ]);
  const n = Math.round(ppd);
  const daily = w.partialYear ? 'a day so far' : 'a day';
  if (n < 1) return `${time} Less than a page ${daily}, on average.`;
  const pace =
    n < 12
      ? `It averages out at ${n} ${n === 1 ? 'page' : 'pages'} ${daily}. It still adds up.`
      : n < 60
        ? pick(w, 'p', [`${cap(String(n))} pages ${daily}, holidays included.`, `It averages out at ${n} pages ${daily}.`])
        : `That is ${fmtInt(n)} pages ${daily}, every day.`;
  return `${time} ${pace}`;
}

/** "97 cm" / "3 ft 2 in" */
export function heights(m: number): [string, string] {
  const inches = Math.round(m * 39.37);
  const ft = Math.floor(inches / 12);
  return [m < 1 ? `${Math.max(1, Math.round(m * 100))} cm` : `${m.toFixed(m < 10 ? 2 : 1)} m`, ft ? `${ft} ft${inches % 12 ? ` ${inches % 12} in` : ''}` : `${inches} in`];
}
