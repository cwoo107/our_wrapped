import { motion } from 'motion/react';
import { useMemo } from 'react';
import { BookCover, CountUp, hash, KineticText, Label, plain, SceneFrame, Seal, Stars, useBeats, useReducedMotion, useSize } from '../../kit';
import type { BookIx, WBook, Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { headlineTitle, typeset, useFontsReady } from './AuthorsTypeset';
import styles from './HotTakes.module.css';

interface Take { ix: BookIx; book: WBook; you: number; crowd: number; gap: number; loved: boolean }

function takes(w: Wrapped): Take[] {
  const r = w.ratings;
  if (!r) return [];
  return [...new Set([...r.hiddenGems, ...r.unpopularOpinions])]
    .flatMap((ix) => {
      const book = w.books[ix];
      if (!book || book.rating === null || book.avg === null) return [];
      const gap = book.rating - book.avg;
      return [{ ix, book, you: book.rating, crowd: book.avg, gap, loved: gap > 0 }];
    })
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
}

const pick = (from: string[], seed: string) => from[hash(seed) % from.length];
/** End a title with a full stop unless it brought its own punctuation. */
const stop = (t: string) => (/[.?!…]$/.test(t) ? t : `${t}.`);

function headline(t: Take): string {
  const title = plain(headlineTitle(t.book.title));
  const T = `*${title}*`;
  const Tdot = `*${stop(title)}*`;
  if (t.loved) {
    return t.you === 5
      ? pick([`Everyone is wrong about ${Tdot}`, `Justice for ${Tdot}`, `${T} deserved better.`], t.book.title)
      : pick([`In defense of ${Tdot}`, `${T} deserved better.`], t.book.title);
  }
  if (t.you === 1) return pick([`Do not ask about ${Tdot}`, `${T}: absolutely not.`], t.book.title);
  if (t.you === 2) return pick([`Nobody warned you about ${Tdot}`, `${T} is overrated, says reader.`, `The fuss about ${T} escapes you.`], t.book.title);
  return pick([`${T} was fine. Just fine.`, `You survived the hype for ${Tdot}`], t.book.title);
}

const stars = (n: number) => `${n.toFixed(1)} ${n.toFixed(1) === '1.0' ? 'star' : 'stars'}`;

/** What the disagreements add up to. */
function verdict(w: Wrapped, all: Take[]): string {
  const loved = all.filter((t) => t.loved).length;
  const panned = all.length - loved;
  const v = w.ratings?.vsCrowd ?? null;
  const tally =
    all.length === 1
      ? 'One real fight with the crowd all year.'
      : !panned
        ? `${loved} books you defended, and nobody you turned on.`
        : !loved
          ? `${panned} crowd-pleasers that did not please you.`
          : `You stood up for ${loved} and stood against ${panned}.`;
  if (v === null || (w.ratings?.rated ?? 0) < 5) return tally;
  if (Math.abs(v) < 0.15) return `${tally} Across the whole year, though, you and the crowd nearly cancel out.`;
  if (v > 0) return `${tally} Across the whole year you ran ${stars(v)} kinder than the crowd.`;
  return `${tally} Across the whole year you ran ${stars(-v)} harsher than the crowd.`;
}

/** The reader against the crowd: a front page, two rows of stars, one number. */
export function HotTakes({ w, active }: SceneProps) {
  const beat = useBeats(active, [60, 420, 1150, 1650, 2200, 2700]);
  const reduced = useReducedMotion();
  const ready = useFontsReady();
  const [box, size] = useSize<HTMLDivElement>();
  const all = useMemo(() => takes(w), [w]);
  const lead = all[0];
  const rest = all.slice(1, 6);
  const set = useMemo(
    () => (ready && lead && size.w ? typeset(headline(lead), size, { leading: 0.88 }) : null),
    [ready, lead, size],
  );
  if (!lead) return <SceneFrame>{null}</SceneFrame>;

  return (
    <SceneFrame
      className={`${styles.layout} ${rest.length ? '' : styles.solo}`}
      style={{ '--you': lead.loved ? 'var(--accent2)' : 'var(--accent)' } as React.CSSProperties}
    >
      <motion.div className={styles.masthead} initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: beat >= 1 ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }} transition={{ duration: reduced ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}>
        <Label>The daily dissent</Label>
        <Label className={styles.wideOnly}>{w.ratings!.rated} books rated</Label>
        <Label>{w.year} edition</Label>
      </motion.div>

      <div ref={box} className={styles.headline}>
        {set && <KineticText as="h2" className="t-display" text={set.text} effect="stamp" play={beat >= 2} stagger={0.09} style={{ fontSize: set.size, lineHeight: 0.88, color: 'var(--fg)', '--accent': 'var(--you)', textWrap: 'nowrap', whiteSpace: 'nowrap' } as React.CSSProperties} />}
      </div>

      <div className={styles.versus}>
        <Row who="You" score={lead.you} play={beat >= 3} className={styles.you} />
        <Row who="Everyone" score={lead.crowd} play={beat >= 4} className={styles.everyone} />
      </div>

      <div className={styles.photo}>
        <motion.div
          initial={reduced ? { opacity: 0, rotate: 4 } : { y: '-160%', rotate: -16 }}
          animate={reduced ? { opacity: beat >= 2 ? 1 : 0, rotate: 4 } : beat >= 2 ? { y: '0%', rotate: 4 } : {}}
          transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 130, damping: 15, delay: 0.25 }}
        >
          <BookCover book={lead.book} avoid="ink" className={styles.cover} />
        </motion.div>
        <Seal className={styles.seal} play={beat >= 5} rotate={-10} style={{ '--seal-bg': 'var(--you)' } as React.CSSProperties}>
          <span className={styles.gap}>
            <CountUp value={Math.abs(lead.gap)} from={0} play={beat >= 5} duration={0.6} format={(n) => n.toFixed(2)} align="center" />
          </span>
          stars apart
        </Seal>
      </div>

      <div className={styles.foot} style={{ '--rule': beat >= 5 ? 1 : 0 } as React.CSSProperties}>
        {rest.length > 0 && (
          <ul className={styles.rest}>
            {rest.map((t, i) => (
              <motion.li
                key={t.ix}
                className={t.loved ? styles.loved : styles.panned}
                initial={{ opacity: 0, y: reduced ? 0 : 60 }}
                animate={beat >= 6 ? { opacity: 1, y: 0 } : {}}
                transition={{ type: 'spring', stiffness: 260, damping: 21, delay: reduced ? 0 : i * 0.07 }}
              >
                <BookCover book={t.book} avoid="ink" />
                <div className={styles.item}>
                  <strong className={styles.delta}>{t.loved ? '+' : '−'}{Math.abs(t.gap).toFixed(1)}</strong>
                  <span className={styles.itemTitle}>{headlineTitle(t.book.title)}</span>
                  <Label className={styles.itemScore}>You {t.you}, them {t.crowd.toFixed(1)}</Label>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
        <KineticText className={`t-body ${styles.verdict}`} text={verdict(w, all)} play={beat >= 6} delay={0.25} stagger={0.02} />
      </div>
    </SceneFrame>
  );
}

function Row({ who, score, play, className }: { who: string; score: number; play: boolean; className: string }) {
  return (
    <div className={`${styles.row} ${className}`}>
      <div className={styles.who}>
        <KineticText as="span" className="t-headline" text={who} play={play} />
        <span className={`t-numeral ${styles.score}`} style={{ opacity: play ? 1 : 0 }}>{Number.isInteger(score) ? score : score.toFixed(2)}</span>
      </div>
      <Stars value={score} size="var(--star)" play={play} />
    </div>
  );
}
