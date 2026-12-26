import { fmtInt, type BookIx, type WBook, type Wrapped } from '../../lib';

export type AwardKind = 'shortest' | 'crowdFavorite' | 'longest' | 'crowdUnderdog';

export interface Prize {
  kind: AwardKind;
  /** On the rosette. */
  seal: string;
  title: string;
  value: string;
  unit: string;
  citation: string;
}

export interface Winner {
  ix: BookIx;
  book: WBook;
  prizes: Prize[];
  /** The line under the number, taking a second or third prize into account. */
  citation: string;
}

const stars = (n: number) => `${n} ${n === 1 ? 'star' : 'stars'}`;

function longest(b: WBook): Prize {
  const p = b.pages!;
  return {
    kind: 'longest',
    seal: 'Longest',
    title: p >= 500 ? 'The doorstop' : p >= 300 ? 'The long one' : 'The long one, relatively',
    value: fmtInt(p),
    unit: p === 1 ? 'page' : 'pages',
    citation: p >= 900 ? 'You finished it. Your wrists remember.' : p >= 500 ? 'Read to the end, and heavy enough to prove it.' : 'As long as anything got this year. Sensible.',
  };
}

function shortest(b: WBook): Prize {
  const p = b.pages!;
  return {
    kind: 'shortest',
    seal: 'Shortest',
    title: p < 200 ? 'The quick one' : 'The short one, relatively',
    value: fmtInt(p),
    unit: p === 1 ? 'page' : 'pages',
    citation: p < 130 ? 'In and out before the tea went cold.' : p < 200 ? 'It said its piece and left.' : `Your shortest, and still ${fmtInt(p)} pages.`,
  };
}

function favorite(b: WBook): Prize {
  const r = b.rating;
  return {
    kind: 'crowdFavorite',
    seal: 'Crowd favorite',
    title: 'The popular one',
    value: b.avg!.toFixed(2),
    unit: 'crowd avg',
    citation:
      r === null ? 'Everyone has said how they felt. You have not.'
      : r === 5 ? 'You gave it five. No argument here.'
      : r >= b.avg! ? `You gave it ${stars(r)}. Close enough to agreement.`
      : r === 4 ? 'You gave it 4 stars. Holding something back.'
      : `You gave it ${stars(r)}. The crowd can cope.`,
  };
}

function underdog(b: WBook): Prize {
  const r = b.rating;
  const low = b.avg! < 3.5;
  return {
    kind: 'crowdUnderdog',
    seal: 'Crowd underdog',
    title: low ? 'Nobody else liked it' : 'The hard sell',
    value: b.avg!.toFixed(2),
    unit: 'crowd avg',
    citation:
      r !== null && r >= 4 ? `You gave it ${stars(r)}. Somebody had to.`
      : low ? 'And you finished it anyway.'
      : 'The lowest score on your list, and a perfectly decent one.',
  };
}

const SAY: Record<AwardKind, (p: Prize) => string> = {
  shortest: (p) => `the shortest, at ${p.value} pages`,
  longest: (p) => `the longest, at ${p.value} pages`,
  crowdFavorite: (p) => `the crowd favorite, at ${p.value}`,
  crowdUnderdog: (p) => `the crowd underdog, at ${p.value}`,
};

/**
 * Who goes home with what, in the order it is handed out. A book that wins twice is called up
 * once and collects everything; a contest with one entrant (longest and shortest being the same
 * book) is not a contest, and only the first half is given.
 */
export function winners(w: Wrapped): Winner[] {
  const s = w.superlatives;
  const calls: [BookIx | null, (b: WBook) => Prize][] = [
    [s.shortest === s.longest ? null : s.shortest, shortest],
    [s.crowdFavorite, favorite],
    [s.longest, longest],
    [s.crowdUnderdog === s.crowdFavorite ? null : s.crowdUnderdog, underdog],
  ];
  const by = new Map<BookIx, Prize[]>();
  for (const [ix, award] of calls) {
    if (ix === null || !w.books[ix]) continue;
    by.set(ix, [...(by.get(ix) ?? []), award(w.books[ix])]);
  }
  return [...by].map(([ix, prizes]) => {
    const [first, ...rest] = prizes;
    const solo = w.books.length === 1;
    return {
      ix,
      book: w.books[ix],
      prizes,
      citation: solo ? 'It won everything. It was the only entrant.' : rest.length ? `Also ${rest.map((p) => SAY[p.kind](p)).join(', and ')}.` : first.citation,
    };
  });
}
