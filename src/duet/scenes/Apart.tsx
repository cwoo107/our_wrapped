import { motion } from 'motion/react';
import { BookCover, KineticText, SceneFrame, useBeats } from '../../kit';
import type { WBook, Wrapped } from '../../lib';
import { apartNote } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './Apart.module.css';

const top = (w: Wrapped): WBook[] => {
  const favs = w.favorites.map((i) => w.books[i]);
  return [...favs, ...w.books.filter((b) => !favs.includes(b))].slice(0, 4);
};

/** No books in common: the sheets pull apart and the space between them is the picture. */
export function Apart({ d, a, b, active }: DuetSceneProps) {
  const beat = useBeats(active, [100, 700, 1500, 2300]);
  const stack = (w: Wrapped, side: 'a' | 'b') => (
    <div className={`${styles.stack} ${styles[side]}`}>
      {top(w).map((book, i) => (
        <motion.div
          key={i}
          className={styles.book}
          style={{ '--i': i } as React.CSSProperties}
          initial={{ x: side === 'a' ? '-60cqw' : '60cqw', rotate: 0 }}
          animate={beat >= 1 ? { x: '0cqw', rotate: [-7, 5, -3, 8][i] * (side === 'a' ? 1 : -1) } : undefined}
          transition={{ type: 'spring', stiffness: 150, damping: 18, delay: i * 0.09 }}
        >
          <BookCover book={book} shadow avoid={side === 'a' ? 'tomato' : 'cobalt'} />
        </motion.div>
      ))}
    </div>
  );
  return (
    <SceneFrame className={styles.layout} bleed={<>{stack(a, 'a')}{stack(b, 'b')}</>}>
      <motion.span className={`t-numeral ${styles.zero}`} initial={{ scale: 0 }} animate={beat >= 2 ? { scale: 1 } : undefined} transition={{ type: 'spring', stiffness: 170, damping: 14 }}>0</motion.span>
      <KineticText as="h2" className={`t-display ${styles.head}`} text="books in *common.*" emphasis="italic" play={beat >= 3} />
      <KineticText className={`t-body ${styles.note}`} text={apartNote(d)} play={beat >= 4} stagger={0.03} />
    </SceneFrame>
  );
}
