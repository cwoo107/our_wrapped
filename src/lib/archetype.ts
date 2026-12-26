import type { Archetype, ArchetypeId, Wrapped } from './types';
import { genreMeta, isCoarse } from './genres';
import { clamp, mean, round, sum } from './util';

type Base = Omit<Wrapped, 'archetype'>;

const META: Record<ArchetypeId, { name: string; tagline: string }> = {
  'time-traveler': { name: 'The Time Traveler', tagline: 'Publication dates are a suggestion.' },
  devotee: { name: 'The Devotee', tagline: 'Finds an author, moves in.' },
  explorer: { name: 'The Explorer', tagline: 'Rarely the same name twice.' },
  marathoner: { name: 'The Marathoner', tagline: 'If it cannot stop a door, it can wait.' },
  sprinter: { name: 'The Sprinter', tagline: 'Short books, quick turns.' },
  contrarian: { name: 'The Contrarian', tagline: 'Has read the reviews. Disagrees.' },
  enthusiast: { name: 'The Enthusiast', tagline: 'Good at picking, or easy to please.' },
  critic: { name: 'The Critic', tagline: 'Five stars are for emergencies.' },
  omnivore: { name: 'The Omnivore', tagline: 'Every aisle of the bookshop.' },
  specialist: { name: 'The Specialist', tagline: 'Knows which shelf, goes straight there.' },
  binger: { name: 'The Binger', tagline: 'All or nothing, mostly all.' },
  metronome: { name: 'The Metronome', tagline: 'You could set a clock by it.' },
  zeitgeist: { name: 'The Zeitgeist', tagline: 'The ink was still drying.' },
  curator: { name: 'The Curator', tagline: 'A short list, and nothing on it by accident.' },
};

const int = (n: number) => Math.round(n).toLocaleString('en-US');
const count = (n: number, one: string, many = `${one}s`) => `${int(n)} ${n === 1 ? one : many}`;
const yearText = (y: number) => (y < 0 ? `${-y} BCE` : String(y));
const stars = (n: number) => String(round(n, 1));

/** Long titles lose their subtitle so they do not swallow the sentence. */
export function short(title: string): string {
  if (title.length <= 60) return title;
  const main = title.split(/:\s|\s[-–—]\s|\s\(/)[0];
  return main.length <= 70 ? main : `${main.slice(0, 66).replace(/\s+\S*$/, '')}…`;
}

/** 0 at an ordinary reader's value, 1 at a striking one, a little more beyond that. */
const ramp = (x: number, ordinary: number, striking: number) => clamp((x - ordinary) / (striking - ordinary), 0, 1.25);

interface Facts {
  n: number;
  crowdGap: number | null;
  compared: number;
  topShare: number;
  monthsActive: number;
  /** Spread of books per month relative to the mean; 0 = identical months. */
  unevenness: number;
  monthsElapsed: number;
}

function gather(w: Base): Facts {
  const n = w.books.length;
  const gaps = w.books.flatMap((b) => (b.rating !== null && b.avg !== null ? [Math.abs(b.rating - b.avg)] : []));
  const lastMonth = n ? Number(w.books[n - 1].dateRead.slice(5, 7)) : 0;
  const monthsElapsed = w.partialYear ? lastMonth : 12;
  const perMonth = w.rhythm.months.slice(0, monthsElapsed).map((m) => m.books);
  const avg = mean(perMonth) ?? 0;
  return {
    n,
    crowdGap: mean(gaps),
    compared: gaps.length,
    topShare: n ? (w.authors.top[0]?.books ?? 0) / n : 0,
    monthsActive: perMonth.filter(Boolean).length,
    unevenness: avg ? Math.sqrt(mean(perMonth.map((x) => (x - avg) ** 2))!) / avg : 0,
    monthsElapsed,
  };
}

function scoreAll(w: Base, f: Facts): Record<ArchetypeId, number> {
  const { n } = f;
  const { totals, ratings, time, authors, genres, rhythm } = w;
  const s = Object.fromEntries(Object.keys(META).map((k) => [k, 0])) as Record<ArchetypeId, number>;

  // Always on the table, and hard to beat when there is little to go on.
  s.curator = n < 5 ? 2 : n <= 12 ? 0.55 : 0.35;

  if (time && time.known >= 5) {
    s['time-traveler'] =
      0.6 * ramp(time.oldCount / time.known, 0.08, 0.35) + 0.25 * ramp(time.eras.length, 3, 7) + 0.25 * ramp(Math.log10(Math.max(1, time.spanYears)), 1.9, 3.2);
    s.zeitgeist = ramp(time.freshCount / time.known, 0.25, 0.65);
  }

  const lead = authors.top[0]?.books ?? 0;
  if (lead >= 3) {
    const deep = sum(authors.top.filter((a) => a.books >= 3).map((a) => a.books)) / n;
    s.devotee = 0.7 * ramp(f.topShare, 0.1, 0.35) + 0.4 * ramp(deep, 0.2, 0.6);
  }
  if (n >= 10) {
    const variety = ramp(authors.unique / n, 0.82, 1);
    s.explorer = authors.newToYou !== null ? variety * 0.35 + 0.6 * ramp(authors.newToYou / authors.unique, 0.65, 0.92) : variety * 0.5;
    if (variety === 0) s.explorer = 0;
  }

  if (totals.avgPages !== null && totals.booksWithPages >= n / 2) {
    s.marathoner = ramp(totals.avgPages, 390, 580);
    s.sprinter = n >= 12 ? 0.75 * ramp(-totals.avgPages, -300, -190) + 0.35 * ramp(n, 20, 80) * (totals.avgPages < 300 ? 1 : 0) : 0;
  }

  if (ratings && ratings.rated >= 5) {
    const trust = ramp(ratings.rated / n, 0.2, 0.6);
    s.enthusiast = trust * (0.5 * ramp(ratings.average, 4.15, 4.7) + 0.5 * ramp(ratings.fiveStarPct, 38, 72));
    s.critic = trust * (0.6 * ramp(-ratings.average, -3.5, -2.8) + 0.4 * ramp(-(ratings.vsCrowd ?? 0), 0.4, 1.1));
    if (f.crowdGap !== null && f.compared >= 5) {
      const both = Math.min(ratings.hiddenGems.length, ratings.unpopularOpinions.length);
      // Being harsh or kind across the board is a different habit from being out of step in both directions.
      s.contrarian = trust * (0.75 * ramp(f.crowdGap, 0.8, 1.35) + 0.35 * ramp(both, 0, 3)) * (1 - 0.4 * ramp(Math.abs(ratings.vsCrowd ?? 0), 0.4, 1));
    }
  }

  if (genres && genres.classified >= 6) {
    const named = genres.breakdown.filter((g) => !isCoarse(g.genre));
    s.omnivore = 0.6 * ramp(genres.diversity, 62, 86) + 0.45 * ramp(named.length, 5, 10);
    if (!isCoarse(genres.top)) s.specialist = ramp(genres.breakdown[0].pct, 45, 85);
  }

  if (n >= 8 && f.monthsElapsed >= 4) {
    // A burst has to beat what an even spread would put in any 30 days.
    const expected = (n * 30) / (f.monthsElapsed * 30.4);
    s.binger = 0.7 * ramp(rhythm.bestBurst.books / n, 0.28, 0.55) + 0.4 * ramp(rhythm.bestBurst.books / expected, 2.5, 5);
    if (f.monthsActive === f.monthsElapsed && n >= f.monthsElapsed * 1.5) s.metronome = ramp(-f.unevenness, -0.42, -0.12);
  }
  // Everything on one or two dates is how a catch-up session on Goodreads looks, not how anyone reads.
  if (new Set(w.books.map((b) => b.dateRead)).size <= 2) s.binger = 0;
  return s;
}

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function describe(id: ArchetypeId, w: Base, f: Facts): { description: string; traits: string[] } {
  const { n } = f;
  const { totals, time, authors, genres, rhythm } = w;
  const ratings = w.ratings;
  const books = count(n, 'book');
  const named = (i: number) => short(w.books[i].title);

  switch (id) {
    case 'time-traveler': {
      const [old, fresh] = [w.books[time!.oldest], w.books[time!.newest]];
      return {
        description:
          `Your oldest book dates from ${yearText(old.pubYear!)} and your newest from ${yearText(fresh.pubYear!)}. ` +
          `${time!.oldCount === 0 ? 'Nothing' : count(time!.oldCount, 'book')} on the list came out before 1950${time!.oldCount ? `, starting with ${short(old.title)}` : ''}. ` +
          'The bestseller table can wait its turn.',
        traits: [`${count(time!.spanYears, 'year')} spanned`, `${int(time!.oldCount)} from before 1950`, `Median year ${yearText(time!.medianPubYear)}`],
      };
    }
    case 'zeitgeist':
      return {
        description:
          `${time!.freshCount === n ? `All ${int(n)} of your books` : `${int(time!.freshCount)} of your ${time!.known === n ? books : `${int(time!.known)} dated books`}`} came out in ${w.year - 1} or later. ` +
          `At least half were published in ${yearText(time!.medianPubYear)}${time!.medianPubYear >= w.year ? ' itself' : ' or after'}. You were part of the conversation while it was still going.`,
        traits: [`${int(time!.freshCount)} new releases`, `Median year ${yearText(time!.medianPubYear)}`, `${int((time!.freshCount / time!.known) * 100)}% fresh`],
      };
    case 'devotee': {
      const a = authors.top[0];
      const second = authors.top[1];
      return {
        description:
          `${count(a.books, 'book')} by ${a.name}, out of ${int(n)} all year. ` +
          (second && second.books >= 2 ? `${second.name} got ${int(second.books)} more. ` : 'Nobody else came close. ') +
          'When you find a voice you like, you stay until the shelf runs out.',
        traits: [`${int(a.books)} by ${a.name}`, `${int(f.topShare * 100)}% one author`, count(authors.unique, 'author')],
      };
    }
    case 'explorer': {
      const fresh = authors.newToYou;
      return {
        description:
          `${books} by ${count(authors.unique, 'different author')}. ` +
          (fresh !== null ? (fresh === authors.unique ? 'None of them had appeared in your library before. ' : `${int(fresh)} of them had never appeared in your library before. `) : '') +
          'You treat a favorite author as a reason to go and find another one.',
        traits: [
          count(authors.unique, 'author'),
          fresh !== null ? `${int(fresh)} new to you` : books,
          n === authors.unique ? '0 repeat authors' : count(n - authors.unique, 'repeat visit'),
        ],
      };
    }
    case 'marathoner': {
      const long = w.superlatives.longest;
      const big = w.books.filter((b) => (b.pages ?? 0) >= 500).length;
      return {
        description:
          `Your average book ran ${int(totals.avgPages!)} pages. ` +
          (long !== null ? `The longest, ${named(long)}, took ${int(w.books[long].pages!)}. ` : '') +
          (big ? `${count(big, 'book')} passed the 500 mark, and you kept going.` : 'You are not here for novellas.'),
        traits: [`${int(totals.avgPages!)} pages on average`, `${int(big)} over 500 pages`, `${int(totals.pages)} pages`],
      };
    }
    case 'sprinter': {
      const short = w.books.filter((b) => b.pages !== null && b.pages < 200).length;
      return {
        description:
          `${books}, averaging ${int(totals.avgPages!)} pages. That is one every ${stars(totals.daysPerBook)} days. ` +
          (short ? `${int(short)} of them came in under 200 pages, which is a length more authors should try.` : 'You know what a book needs and when it should stop.'),
        traits: [`${int(totals.avgPages!)} pages on average`, `One every ${stars(totals.daysPerBook)} days`, short ? `${int(short)} under 200 pages` : books],
      };
    }
    case 'contrarian': {
      const gem = ratings!.hiddenGems[0];
      const flop = ratings!.unpopularOpinions[0];
      const line = (i: number) => `${count(w.books[i].rating!, 'star')} to ${named(i)}, which everyone else has at ${w.books[i].avg!.toFixed(2)}`;
      return {
        description:
          `On average your rating landed ${f.crowdGap!.toFixed(1)} stars away from everyone else's. ` +
          (flop !== undefined ? `You gave ${line(flop)}. ` : gem !== undefined ? `You gave ${line(gem)}. ` : '') +
          'Someone has to say it.',
        traits: [
          `${f.crowdGap!.toFixed(1)} stars off the crowd`,
          `${int(f.compared)} ratings compared`,
          `${stars(ratings!.average)} average`,
        ],
      };
    }
    case 'enthusiast':
      return {
        description:
          `Your average rating was ${ratings!.average.toFixed(2)}, and ${int(ratings!.distribution[4])} of ${count(ratings!.rated, 'rated book')} got all five stars. ` +
          (ratings!.vsCrowd !== null && ratings!.vsCrowd > 0
            ? `That is ${ratings!.vsCrowd.toFixed(2)} stars kinder than the crowd. `
            : '') +
          'Either you choose well or you are good company for a book.',
        traits: [`${ratings!.average.toFixed(2)} average rating`, `${int(ratings!.fiveStarPct)}% five stars`, count(ratings!.distribution[4], 'five-star book')],
      };
    case 'critic':
      return {
        description:
          `Your average rating was ${ratings!.average.toFixed(2)}. ` +
          (ratings!.distribution[4] === 0
            ? `Of ${count(ratings!.rated, 'rated book')}, none got five stars. `
            : `Of ${count(ratings!.rated, 'rated book')}, ${int(ratings!.distribution[4])} got five stars. `) +
          'When you do recommend something, people should write it down.',
        traits: [
          `${ratings!.average.toFixed(2)} average rating`,
          count(ratings!.distribution[4], 'five-star book'),
          ratings!.vsCrowd !== null && ratings!.vsCrowd < 0
            ? `${Math.abs(ratings!.vsCrowd).toFixed(2)} below the crowd`
            : `${int(ratings!.distribution[0] + ratings!.distribution[1])} at two stars or less`,
        ],
      };
    case 'omnivore': {
      const list = genres!.breakdown.filter((g) => !isCoarse(g.genre));
      return {
        description:
          `${count(list.length, 'genre')} across ${count(genres!.classified, 'book')}, and the biggest of them, ${genreMeta[list[0].genre].label.toLowerCase()}, was only ${int(list[0].pct)}% of the pile. ` +
          `${int(genres!.fictionPct)}% was fiction. A recommendation engine would need to lie down.`,
        traits: [count(list.length, 'genre'), `Top genre only ${int(list[0].pct)}%`, `${int(genres!.fictionPct)}% fiction`],
      };
    }
    case 'specialist': {
      const g = genres!.breakdown[0];
      const label = genreMeta[g.genre].label;
      return {
        description:
          `${int(g.books)} of the ${count(genres!.classified, 'book')} we could place were ${label.toLowerCase()}. ` +
          (g.avgRating !== null ? `You rated them ${g.avgRating.toFixed(2)} on average, so ${g.avgRating >= 3.75 ? 'this appears to be working' : 'loyalty is not the same as leniency'}. ` : '') +
          'Other sections of the bookshop have been informed.',
        traits: [`${int(g.pct)}% ${label.toLowerCase()}`, `${int(g.books)} in one genre`, count(genres!.breakdown.length, 'genre')],
      };
    }
    case 'binger': {
      const b = rhythm.bestBurst;
      const [, m, d] = b.start.split('-').map(Number);
      return {
        description:
          `In the 30 days from ${MONTH[m - 1]} ${d} you finished ${int(b.books)} of the year's ${books}. ` +
          (rhythm.longestDroughtDays >= 21 ? `Your longest gap without finishing one was ${int(rhythm.longestDroughtDays)} days. ` : '') +
          'You do not read steadily. You read in weather.',
        traits: [`${int(b.books)} in 30 days`, `${int(rhythm.longestDroughtDays)}-day dry stretch`, `Peak: ${MONTH[rhythm.busiestMonth]}`],
      };
    }
    case 'metronome': {
      const active = rhythm.months.slice(0, f.monthsElapsed).map((m) => m.books);
      const [lo, hi] = [Math.min(...active), Math.max(...active)];
      return {
        description:
          `You finished a book in ${f.monthsElapsed === 12 ? 'every month of the year' : `each of the first ${f.monthsElapsed} months`}, ` +
          `${lo === hi ? `exactly ${int(lo)} each time` : `never fewer than ${int(lo)} and never more than ${int(hi)}`}. ` +
          `That works out to one every ${stars(totals.daysPerBook)} days. No slumps, no fuss.`,
        traits: [`${int(rhythm.longestStreakMonths)}-month streak`, `${int(lo)} to ${int(hi)} a month`, `One every ${stars(totals.daysPerBook)} days`].map((t) =>
          lo === hi && t === `${int(lo)} to ${int(hi)} a month` ? `${int(lo)} every month` : t,
        ),
      };
    }
    case 'curator': {
      const traits = [
        books,
        totals.pages ? count(totals.pages, 'page') : null,
        ratings ? `${ratings.average.toFixed(ratings.rated === 1 ? 0 : 2)} average rating` : null,
        count(authors.unique, 'author'),
        `Longest streak ${count(rhythm.longestStreakMonths, 'month')}`,
      ].filter((t): t is string => t !== null);
      const top = w.favorites[0];
      const loved = top !== undefined && w.books[top].rating! >= 4 ? w.books[top] : null;
      if (n === 0) return { description: 'No finished books on record this year. The shelf is still there.', traits: ['0 books', '0 pages', '0 authors'] };
      return {
        description:
          (n === 1 ? `One book this year: ${named(0)}. ` : `${books} by ${count(authors.unique, 'author')}${totals.pages ? `, ${int(totals.pages)} pages in all` : ''}. `) +
          (loved && n > 1 ? `${short(loved.title)} got ${loved.rating} stars from you. ` : '') +
          (n <= 12 ? 'You do not read to keep score.' : 'No single habit explains the list, which is the point of having taste.'),
        traits: traits.slice(0, 3),
      };
    }
  }
}

export function pickArchetype(w: Base): Archetype {
  const facts = gather(w);
  const ranked = (Object.entries(scoreAll(w, facts)) as [ArchetypeId, number][]).sort((a, b) => b[1] - a[1]);
  const [id] = ranked[0];
  const runnerUp = ranked.slice(1).find(([other, score]) => other !== 'curator' && score >= 0.3);
  return { id, ...META[id], ...describe(id, w, facts), secondary: runnerUp ? META[runnerUp[0]].name : null };
}
