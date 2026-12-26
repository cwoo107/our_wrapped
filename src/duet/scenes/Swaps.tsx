import { motion } from 'motion/react';
import { BookCover, KineticText, plain, SceneFrame, useBeats } from '../../kit';
import type { WBook, Wrapped } from '../../lib';
import { longest, noSwap, short, swapWhy } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './Swaps.module.css';

/** Each reader's favorite crosses the border and lands in the other's half. */
export function Swaps({ d, a, b, wide, active }: DuetSceneProps) {
  const beat = useBeats(active, [0, 500, 1300, 2300]);
  const half = (taker: Wrapped, giver: Wrapped, book: WBook | null, side: 'a' | 'b') => {
    const from = side === 'a' ? 1 : -1; // it comes from the other half
    return (
      <div className={`${styles.half} ${styles[side]}`}>
        <KineticText as="h2" className={`t-display ${styles.head}`} text={`*${plain(taker.name)}* ${book ? 'should read' : 'can only ask'}`} emphasis="italic" play={beat >= 1} delay={side === 'a' ? 0 : 0.15} />
        {book ? (
          <div className={styles.gift}>
            <motion.div
              className={styles.cover}
              initial={wide ? { x: `${from * 52}cqw`, rotate: from * 26 } : { y: `${from * 50}cqh`, rotate: from * 26 }}
              animate={beat >= 3 ? { x: '0cqw', y: '0cqh', rotate: side === 'a' ? -4 : 4 } : undefined}
              transition={{ type: 'spring', stiffness: 75, damping: 14, delay: side === 'a' ? 0 : 0.18 }}
              style={{ opacity: beat >= 2 ? 1 : 0 }}
            >
              <BookCover book={book} shadow avoid={side === 'a' ? 'tomato' : 'cobalt'} style={{ '--cover-shadow': '9px 9px 0 var(--ink)' } as React.CSSProperties} />
            </motion.div>
            <div className={styles.words}>
              <KineticText as="h3" className={`t-headline ${styles.title}`} text={plain(short(book.title))} play={beat >= 4} stagger={0.03} />
              <KineticText className="t-body" text={plain(book.author)} play={beat >= 4} delay={0.2} stagger={0.03} />
              <KineticText className={`t-body ${styles.why}`} text={plain(swapWhy(book, giver.name))} play={beat >= 4} delay={0.4} stagger={0.03} />
            </div>
          </div>
        ) : (
          <div className={styles.gift}>
            <motion.div className={`${styles.cover} ${styles.empty}`} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: beat >= 3 ? 1 : 0 }} transition={{ duration: 0.3 }}>
              <span className="t-headline">Room for one book</span>
            </motion.div>
            <KineticText className={`t-body ${styles.none}`} text={plain(noSwap(giver, taker.name))} play={beat >= 4} stagger={0.02} />
          </div>
        )}
      </div>
    );
  };
  return <SceneFrame bleed={<div className={styles.both} style={{ '--len': longest(a.name, b.name) } as React.CSSProperties}>{half(a, b, d.swaps.fromB, 'a')}{half(b, a, d.swaps.fromA, 'b')}</div>}><span /></SceneFrame>;
}
