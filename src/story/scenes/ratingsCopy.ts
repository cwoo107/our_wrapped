import type { Wrapped } from '../../lib';
import { pick } from './pagesCopy';
import { say } from './rhythmCopy';

type Ratings = NonNullable<Wrapped['ratings']>;
const Say = (n: number) => say(n)[0].toUpperCase() + say(n).slice(1);

/** One line on what kind of judge this is. */
export function verdict(w: Wrapped, r: Ratings): string {
  const v = r.vsCrowd;
  if (r.rated === 1) return 'One verdict. *Too early to call you a judge.*';
  if (r.rated < 3) return `${Say(r.rated)} verdicts. *Too early to call you a judge.*`;
  if (v === null || v === 0) {
    if (r.temperament === 'generous') return 'You came to *enjoy yourself.*';
    if (r.temperament === 'tough') return 'Stars are *earned here.*';
    return v === 0 ? 'You and the crowd agree *to the decimal.*' : 'Fair, firm, *hard to read.*';
  }
  if (r.temperament === 'generous')
    return v > 0.7
      ? pick(w, 'v', ['You hand out stars *like flyers.*', 'Authors *hope they get you.*'])
      : pick(w, 'v', ['A soft touch, *and proud of it.*', 'You came to *enjoy yourself.*', 'You round up. *Most people should.*']);
  if (r.temperament === 'tough')
    return v < -0.7
      ? pick(w, 'v', ['Authors *fear you.*', 'You have *notes.*'])
      : pick(w, 'v', ['Stars are *earned here.*', 'You are *not easily charmed.*', 'Not cruel. *Just paying attention.*']);
  return pick(w, 'v', ['A fair judge, *annoyingly so.*', 'You and the crowd *mostly get along.*', 'Even-handed, *with a gavel nearby.*']);
}

/** The numbers behind the verdict. */
export function evidence(w: Wrapped, r: Ratings): string {
  const parts: string[] = [];
  const v = r.vsCrowd;
  if (v !== null) {
    const gap = Math.abs(v);
    if (gap < 0.05) parts.push('Your average sits right on top of everyone else’s.');
    else parts.push(`${r.rated === 1 ? 'That is' : 'You rate'} ${gap < 1 ? `${gap.toFixed(2).replace(/0$/, '')} of a star` : `${gap.toFixed(1)} stars`} ${v > 0 ? 'above' : 'below'} the Goodreads crowd.`);
  }
  const [one, two, , , five] = r.distribution;
  if (r.rated >= 3) {
    // Balanced judges hear about the crowd; the others hear about their extremes.
    if (r.temperament === 'balanced' && r.agreementPct !== null && r.rated >= 10 && pick(w, 'e', ['a', 'b']) === 'a')
      parts.push(`${r.agreementPct}% of the time you matched its score or beat it.`);
    else if (five === r.rated) parts.push('Every book got five stars.');
    else if (five === 0) parts.push('No book got all five stars.');
    else if (one === 0 && two === 0) parts.push(`${Say(five)} ${five === 1 ? 'book' : 'books'} got all five stars, and none got fewer than three.`);
    else if (one > 0) parts.push(`${Say(five)} got all five stars. ${Say(one)} got just the one.`);
    else parts.push(`${Say(five)} got all five stars, and nothing sank to one.`);
  }
  if (!parts.length) parts.push('Rate a few more and we will have something on you.');
  return parts.join(' ');
}
