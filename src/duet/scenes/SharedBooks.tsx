import { motion } from 'motion/react';
import { BookCover, KineticText, SceneFrame, useBeats } from '../../kit';
import { gap, Num, pickShared, sharedNote, type Shared } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './SharedBooks.module.css';

/** Covers standing on the border between the two fields, each pulled toward whoever liked it more. */
export function SharedBooks({ d, a, b, wide, active }: DuetSceneProps) {
  const beat = useBeats(active, [0, 350, 1500, 2300]);
  // Climbs from B's favorites to A's, so the row itself is a slope.
  const shown = [...pickShared(d, wide ? 7 : 5)].sort((p, q) => (gap(p) ?? 0) - (gap(q) ?? 0));
  const n = d.shared.length;
  return (
    <SceneFrame
      className={styles.layout}
      style={{ '--n': shown.length, '--most': shown.length < 3 ? 1.35 : 1 } as React.CSSProperties}
      bleed={
        <div className={styles.books}>
          {shown.map((s, i) => <Pulled key={i} s={s} i={i} wide={wide} beat={beat} names={[a.name, b.name]} />)}
        </div>
      }
    >
      <header className={`${styles.head} ${beat >= 1 ? '' : styles.wait}`}>
        <KineticText as="h2" className={`t-display ${styles.title}`} text={`*${Num(n)} ${n === 1 ? 'book' : 'books'}* on both lists.`} play={beat >= 1} emphasis="italic" />
      </header>
      <footer className={`${styles.foot} ${beat >= 4 ? '' : styles.wait}`}>
        <KineticText className="t-body" text={sharedNote(d, shown)} play={beat >= 4} stagger={0.025} />
      </footer>
    </SceneFrame>
  );
}

function Pulled({ s, i, wide, beat, names }: { s: Shared; i: number; wide: boolean; beat: number; names: [string, string] }) {
  const g = gap(s);
  const wideGap = g !== null && Math.abs(g) > 1;
  // Toward A is up on wide stages, left on narrow ones.
  const pull = beat >= 3 ? -Math.sign(g ?? 0) * Math.min(3, Math.abs(g ?? 0)) : 0;
  const d = 0.08 * i;
  const spring = { type: 'spring' as const, stiffness: 190, damping: 15, delay: d };
  const mark = g === 0 ? 'Agreed' : wideGap ? `${Num(Math.abs(g))} apart` : null;
  return (
    <motion.div
      className={styles.one}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={beat >= 2 ? { opacity: 1, scale: 1, x: wide ? '0cqw' : `${pull * 5.5}cqw`, y: wide ? `${pull * 3.6}cqh` : '0cqh' } : undefined}
      transition={{ ...spring, opacity: { duration: 0.1, delay: d } }}
    >
      <Score value={s.ratingA} who={names[0]} className={styles.a} play={beat >= 3} delay={d} />
      <motion.div className={styles.cover} animate={{ rotate: beat >= 3 && wideGap ? (i % 2 ? 6 : -6) : 0 }} transition={spring}>
        <BookCover book={s} shadow avoid={wide ? 'tomato' : 'cobalt'} />
        {mark && beat >= 3 && (
          <motion.span className={`t-label ${styles.mark} ${g === 0 ? styles.same : ''}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring, delay: d + 0.4 }}>
            {mark}
          </motion.span>
        )}
      </motion.div>
      <Score value={s.ratingB} who={names[1]} className={styles.b} play={beat >= 3} delay={d} />
    </motion.div>
  );
}

/** Ratings are set at a size they earned: a five is more than twice a one. */
function Score({ value, who, className, play, delay }: { value: number | null; who: string; className: string; play: boolean; delay: number }) {
  return (
    <motion.span
      className={`${styles.score} ${className}`}
      role="img"
      aria-label={value === null ? `${who} left it unrated` : `${who} gave it ${value} of 5`}
      initial={{ scale: 0 }}
      animate={{ scale: play ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 14, delay }}
    >
      {value === null ? <span className={`t-label ${styles.none}`}>Not rated</span> : <span className="t-numeral" style={{ fontSize: `calc(var(--score) * ${0.38 + value * 0.124})` }}>{value}</span>}
    </motion.span>
  );
}
