import { motion } from 'motion/react';
import { BookCover, KineticText, plain, SceneFrame, useBeats } from '../../kit';
import { Slip } from '../bits';
import { biggestClash, clashNote, num, short } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './Clash.module.css';

/** One book, two verdicts. */
export function Clash({ d, a, b, active }: DuetSceneProps) {
  const beat = useBeats(active, [0, 700, 1500, 2400]);
  const s = biggestClash(d)!;
  const said = (who: string, n: number, side: 'a' | 'b', at: number) => (
    <div className={`${styles.said} ${styles[side]}`}>
      <KineticText className={`t-headline ${styles.line}`} text={`${plain(who)} gave it *${num(n)}.*`} emphasis="italic" play={beat >= at} />
      <motion.span aria-hidden className={`t-numeral ${styles.num}`} initial={{ scale: 0, rotate: side === 'a' ? -30 : 30 }} animate={beat >= at ? { scale: 1, rotate: 0 } : undefined} transition={{ type: 'spring', stiffness: 210, damping: 15 }}>
        {n}
      </motion.span>
    </div>
  );
  return (
    <SceneFrame
      bleed={
        <>
          {said(a.name, s.ratingA!, 'a', 2)}
          {said(b.name, s.ratingB!, 'b', 3)}
          <motion.div className={styles.cover} initial={{ y: '-120cqh', rotate: -40 }} animate={beat >= 1 ? { y: '0cqh', rotate: -7 } : undefined} transition={{ type: 'spring', stiffness: 130, damping: 16 }}>
            <BookCover book={s} shadow avoid="cobalt" style={{ '--cover-shadow': '10px 10px 0 var(--ink)' } as React.CSSProperties} />
          </motion.div>
          <div className={styles.slipSpot}>
            <Slip play={beat >= 4} tilt={1.5} className={styles.slip}>
              <h2 className="t-headline">{short(s.title)}</h2>
              <p className="t-body">{clashNote(s)}</p>
            </Slip>
          </div>
        </>
      }
    >
      <span />
    </SceneFrame>
  );
}
