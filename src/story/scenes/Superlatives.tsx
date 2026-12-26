import { motion } from 'motion/react';
import { useMemo, type CSSProperties } from 'react';
import { BookCover, KineticText, SceneFrame, Seal, useBeats, useReducedMotion, type ColorName } from '../../kit';
import type { SceneProps } from '../types';
import { winners, type Winner } from './SuperlativesAwards';
import styles from './Superlatives.module.css';

/** Podium heights on a wide stage, in cqh, by number of winners. The doorstop gets the tall one when it can. */
const HEIGHTS: Record<number, number[]> = { 1: [35], 2: [40, 49], 3: [38, 46, 42], 4: [37, 42, 50, 40] };
const BLOCKS: { bg: ColorName; fg: string }[] = [
  { bg: 'rose', fg: 'var(--ink)' },
  { bg: 'marigold', fg: 'var(--ink)' },
  { bg: 'ink', fg: 'var(--paper)' },
  { bg: 'paper', fg: 'var(--ink)' },
];

/** An awards night. Each winner is called up in turn and stays on stage, so it ends on the group photo. */
export function Superlatives({ w, active }: SceneProps) {
  const list = useMemo(() => winners(w), [w]);
  const n = list.length;
  const gap = n > 3 ? 1150 : 1350;
  const beat = useBeats(active, [60, ...list.map((_, i) => 850 + i * gap)]);
  return (
    <SceneFrame
      style={{ '--n': n } as CSSProperties}
      bleed={
        <div className={`${styles.stage} ${n === 1 ? styles.solo : ''}`} data-n={n}>
          {list.map((a, i) => (
            <Podium key={a.ix} a={a} i={i} height={(HEIGHTS[n] ?? HEIGHTS[4])[i]} play={beat >= i + 2} />
          ))}
        </div>
      }
    >
      <KineticText as="h2" className={`t-display ${styles.title}`} text={n === 1 ? 'And the award\ngoes to *one book.*' : 'And the awards *go to*'} play={beat >= 1} />
    </SceneFrame>
  );
}

function Podium({ a, i, height, play }: { a: Winner; i: number; height: number; play: boolean }) {
  const reduced = useReducedMotion();
  const { bg, fg } = BLOCKS[i % 4];
  const [main] = a.prizes;
  const hidden = reduced ? { opacity: 0 } : { opacity: 1, y: '105cqh' };
  return (
    <motion.section
      className={`${styles.podium} ${i % 2 ? styles.flip : ''}`}
      style={{ zIndex: 9 - i, visibility: play ? 'visible' : 'hidden', '--h': `${height}cqh`, '--block': `var(--${bg})`, '--on': fg } as CSSProperties}
      initial={hidden}
      animate={play ? { opacity: 1, y: '0cqh' } : hidden}
      transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 170, damping: 23 }}
      aria-label={`${a.prizes.map((p) => p.seal).join(' and ')}: ${a.book.title}`}
    >
      <motion.div
        className={styles.book}
        initial={false}
        animate={reduced ? {} : play ? { scale: 1, rotate: i % 2 ? 2.5 : -2.5, y: 0 } : { scale: 1.7, rotate: i % 2 ? -14 : 14, y: '-30cqh' }}
        transition={{ type: 'spring', stiffness: 190, damping: 16, delay: 0.12 }}
      >
        <BookCover book={a.book} avoid="cobalt" shadow />
        <div className={`${styles.seals} ${a.prizes.length > 1 ? styles.both : ''}`}>
          {a.prizes.map((p, k) => (
            <div key={p.kind} className={styles.rosette}>
              <motion.svg viewBox="0 0 100 70" className={styles.tails} aria-hidden initial={false} animate={{ scaleY: play ? 1 : 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.62 + k * 0.18 }}>
                <path d="M28 0H50L42 66L30 54L16 60Z" fill="var(--ink)" />
                <path d="M50 0H72L84 60L70 54L58 66Z" fill="var(--ink)" />
              </motion.svg>
              <Seal play={play} delay={0.5 + k * 0.18} rotate={i % 2 ? 9 : -9} className={styles.seal}>{p.seal}</Seal>
            </div>
          ))}
        </div>
      </motion.div>
      <div className={styles.block}>
        <div className={styles.text}>
          <KineticText as="h3" className={`t-headline ${styles.name}`} text={main.title} play={play} delay={0.35} />
          <p className={styles.figure}>
            <span className={`t-numeral ${styles.value}`}>{main.value}</span> <span className={`t-label ${styles.unit}`}>{main.unit}</span>
          </p>
          <p className={`t-body ${styles.citation}`}>
            <b className={styles.which}>{a.book.title}</b>
            {a.citation}
          </p>
        </div>
      </div>
    </motion.section>
  );
}
