import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { BookCover, KineticText, Label, SceneFrame, useBeats, useReducedMotion } from '../../kit';
import { MONTHS, type WBook } from '../../lib';
import type { SceneProps } from '../types';
import { headline, kicker, monthsBegun, quiet, shortDate } from './rhythmCopy';
import styles from './Rhythm.module.css';

/** The year as a skyline: one slab per book, one column per month, the tallest wears the crown, if one is. */
export function Rhythm({ w, active }: SceneProps) {
  const beat = useBeats(active, [60, 300, 1900, 2450, 2900]);
  const { months, quietestMonth, first, last } = w.rhythm;
  const head = headline(w);
  const max = Math.max(...months.map((m) => m.books));
  const begun = monthsBegun(w);
  const alone = w.totals.books === 1;

  return (
    <SceneFrame
      className={styles.layout}
      style={{ '--max': max, '--chars': Math.max(4, head.word.length + 0.6) } as CSSProperties}
      front={
        <div className={styles.year}>
          <div className={styles.chart} role="img" aria-label={`Books finished per month: ${months.map((m, i) => `${MONTHS[i]} ${m.books}`).join(', ')}`}>
            {months.map((m, i) => (
              <Month
                key={i}
                name={MONTHS[i]}
                books={m.books}
                play={beat >= 2}
                delay={i * 0.075}
                peak={head.peaks.includes(i)}
                shared={head.peaks.length > 1}
                crowned={beat >= 3}
                hush={m.books || beat < 4 ? null : i >= begun - (w.partialYear ? 1 : 0) ? 'not yet' : 'nothing'}
                quietest={i === quietestMonth}
                ahead={i >= begun}
              />
            ))}
          </div>
          <Bookend book={w.books[first]} side="first" title={alone ? 'The one' : 'First'} play={beat >= 2} delay={0.1} />
          {!alone && <Bookend book={w.books[last]} side="last" title={w.partialYear ? 'Latest' : 'Last'} play={beat >= 2} delay={1.15} />}
        </div>
      }
    >
      <KineticText as="h2" className={`t-headline ${styles.setup}`} text={head.setup} play={beat >= 1} />
      <KineticText className={`t-display ${styles.word}`} text={head.word.includes(' ') ? `*${head.word}.*` : `${head.word}.`} by="letter" effect="drop" play={beat >= 3} stagger={0.04} />
      <div className={styles.story}>
        <KineticText className={`t-headline ${styles.kicker}`} text={kicker(w)} play={beat >= 4} stagger={0.035} />
        <KineticText className={`t-body ${styles.quiet}`} text={quiet(w)} play={beat >= 5} stagger={0.02} />
      </div>
    </SceneFrame>
  );
}

function Month({ name, books, play, delay, peak, shared, crowned, hush, quietest, ahead }: { name: string; books: number; play: boolean; delay: number; peak: boolean; shared: boolean; crowned: boolean; hush: string | null; quietest: boolean; ahead: boolean }) {
  const reduced = useReducedMotion();
  const step = Math.min(0.055, 0.5 / Math.max(1, books));
  const landed = delay + books * step + 0.2;
  return (
    <div className={`${styles.month} ${peak ? styles.peak : ''} ${shared ? styles.shared : ''} ${ahead ? styles.ahead : ''}`} aria-hidden>
      <div className={`${styles.bar} ${play ? styles.go : ''} ${peak && crowned ? styles.squash : ''}`}>
        {Array.from({ length: books }, (_, i) => (
          <i key={i} style={{ animationDelay: `${(delay + i * step).toFixed(3)}s` }} />
        ))}
        {books > 0 && (
          <motion.b className={styles.count} initial={{ opacity: 0 }} animate={play ? { opacity: 1 } : undefined} transition={{ delay: landed, duration: 0.15 }}>
            {books}
            {peak && (
              <motion.svg
                viewBox="0 0 100 62"
                className={styles.crown}
                initial={reduced ? { opacity: 0 } : { y: '-60cqh', rotate: -50 }}
                animate={crowned ? { y: 0, rotate: -7, opacity: 1 } : undefined}
                transition={{ type: 'spring', stiffness: 210, damping: 17 }}
              >
                <path d="M6 58L0 14l24 18L50 0l26 32 24-18-6 44z" fill="var(--accent2)" />
                <path d="M9 47h82" stroke="var(--bg)" strokeWidth="4" />
              </motion.svg>
            )}
          </motion.b>
        )}
        {hush && (
          <motion.span
            className={styles.hush}
            initial={{ opacity: 0, y: reduced ? 0 : 20 }}
            animate={{ opacity: quietest ? 1 : 0.42, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut', delay: quietest ? 0 : 0.2 + delay * 0.6 }}
          >
            {hush}
          </motion.span>
        )}
      </div>
      <span className={`t-label ${styles.name}`}>
        {name[0]}
        <span>{name.slice(1, 3)}</span>
      </span>
    </div>
  );
}

/** The first and last book of the year, holding the months up between them. */
function Bookend({ book, side, title, play, delay }: { book: WBook; side: 'first' | 'last'; title: string; play: boolean; delay: number }) {
  const reduced = useReducedMotion();
  const from = side === 'first' ? -1 : 1;
  return (
    <motion.div
      className={`${styles.bookend} ${styles[side]}`}
      initial={reduced ? { opacity: 0 } : { x: `${from * 45}cqw`, rotate: from * 30 }}
      animate={play ? { x: 0, rotate: 0, opacity: 1 } : undefined}
      transition={{ type: 'spring', stiffness: 170, damping: 19, delay: reduced ? 0 : delay }}
    >
      <div className={styles.caption}>
        <Label>
          {title}, {shortDate(book.dateRead)}
        </Label>
        <span className={styles.bookTitle}>{book.title}</span>
      </div>
      <BookCover book={book} avoid="plum" className={styles.cover} />
    </motion.div>
  );
}
