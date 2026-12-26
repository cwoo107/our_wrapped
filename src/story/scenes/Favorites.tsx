import { motion } from 'motion/react';
import { useMemo, type CSSProperties } from 'react';
import { BookCover, KineticText, SceneFrame, Stars, useBeats, useReducedMotion, useSize } from '../../kit';
import type { WBook, Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { pick } from './pagesCopy';
import { say } from './rhythmCopy';
import styles from './Favorites.module.css';

/** Center x and y in % of the stage, cover width in % of the stage's short unit, tilt in degrees. */
type Spot = [x: number, y: number, w: number, tilt: number];

/** Arranged by hand, the way a window is dressed: the first book gets the space. */
const WIDE: Record<number, Spot[]> = {
  1: [[69, 57, 47, 3]],
  2: [[49, 56, 44, -3], [81, 58, 37, 4]],
  3: [[44, 56, 43, -3], [69, 60, 28, 3], [88, 48, 28, -4]],
  4: [[44, 56, 43, -3], [67, 40, 22.5, 4], [87, 47, 24, -3], [74, 76.5, 21, -5]],
  5: [[43.5, 56, 43, -3], [66, 38, 21, 4], [85.5, 40, 22, -4], [68.5, 76, 21, -3], [88.5, 77, 20, 5]],
  6: [[41.5, 56, 42, -3], [61.5, 37, 20, 4], [76.2, 42, 19, -3], [91, 36, 20, 5], [66.5, 76, 20.5, -4], [85, 76.8, 21.5, 3]],
};
const TALL: Record<number, Spot[]> = {
  1: [[50, 62.5, 76, -3]],
  2: [[33, 51, 53, -4], [68, 77, 48, 4]],
  3: [[33, 51, 53, -4], [77, 44, 36, 5], [65, 78.5, 45, 3]],
  4: [[31, 49.5, 51, -4], [77, 41, 34, 5], [72, 66, 38, -3], [29, 80, 36, 3]],
  5: [[31, 46.5, 51, -4], [77.5, 38.5, 33, 5], [78, 60.5, 32, -4], [25, 80.5, 34, 3], [65, 82, 31, -2]],
  6: [[31, 46.5, 51, -4], [77.5, 38, 33, 5], [78, 60.5, 31, -4], [18.5, 82, 28, 3], [50.5, 81.5, 28, -4], [82, 83, 28, 3]],
};

function setup(w: Wrapped, picks: WBook[]): { line: string; word: string } {
  const five = w.ratings?.distribution[4] ?? 0;
  const n = picks.length;
  const worst = Math.min(...picks.map((b) => b.rating ?? 0));
  if (n === 1) return { line: worst === 5 ? 'Only one got all five stars.' : 'If the shop burned, you would save', word: worst === 5 ? 'This one.' : 'this one.' };
  if (worst === 5 && five > n) return { line: `Of ${five === 7 ? 'seven' : five} five-star books,`, word: n === 2 ? 'these two.' : 'these first.' };
  if (worst === 5) return { line: `${n === 2 ? 'Both' : `All ${say(n)}`} got five stars.`, word: pick(w, 'fw', ['You meant it.', 'No notes.']) };
  if (five > 0) return { line: `${say(five)[0].toUpperCase()}${say(five).slice(1)} perfect ${five === 1 ? 'score' : 'scores'}, and the close ones.`, word: 'The good shelf.' };
  if (worst >= 4) return { line: 'Nothing got a perfect five.', word: 'These came close.' };
  return { line: 'A hard year to impress you.', word: 'These did best.' };
}

/** The shop window after closing: an awning, good light, and only the books that earned it. */
export function Favorites({ w, active }: SceneProps) {
  const beat = useBeats(active, [40, 420, 800, 1150]);
  const reduced = useReducedMotion();
  const [stage, { w: sw, h: sh }] = useSize<HTMLDivElement>();
  const picks = useMemo(() => w.favorites.slice(0, 6).map((ix) => w.books[ix]), [w]);
  const wide = sw >= sh;
  const spots = (wide ? WIDE : TALL)[picks.length] ?? [];
  // Covers are 2:3 and the stage is not: cap by whichever side runs out first.
  const unit = wide ? Math.min(sh, sw * 0.625) / 100 : Math.min(sw, sh * 0.475) / 100;
  const { line, word } = setup(w, picks);
  const drop = Math.max(0.16, 0.3 - picks.length * 0.02);

  return (
    <SceneFrame
      className={`${styles.layout} ${picks.length === 1 ? styles.solo : ''}`}
      bleed={
        <div ref={stage} className={styles.stage}>
          <motion.div
            className={styles.awning}
            aria-hidden
            initial={reduced ? { opacity: 0 } : { y: '-102%' }}
            animate={beat >= 1 ? { y: 0, opacity: 1 } : undefined}
            transition={{ type: 'spring', stiffness: 150, damping: 15 }}
          >
            {Array.from({ length: 40 }, (_, i) => (
              <i key={i} />
            ))}
          </motion.div>
          <div className={styles.sill} />
        </div>
      }
      front={
        sw > 0 && (
          <ol className={styles.window}>
            {picks.map((b, i) => {
              const [x, y, cw, tilt] = spots[i];
              const px = cw * unit;
              const go = beat >= 3;
              const delay = i * drop;
              return (
                <motion.li
                  key={i}
                  className={styles.pick}
                  style={{ left: wide ? `${x}%` : sw / 2 + (x - 50) * unit, top: `${y}%`, width: px, marginLeft: -px / 2, marginTop: -px * 0.78, zIndex: 200 - Math.round(y), '--w': `${px}px`, '--cover-shadow': `${Math.max(5, px * 0.028)}px ${Math.max(5, px * 0.028)}px 0 var(--ink)` } as CSSProperties}
                  initial={reduced ? { opacity: 0, rotate: tilt } : { y: '-115cqh', rotate: tilt * 6 }}
                  animate={go ? { y: 0, rotate: tilt, opacity: 1 } : undefined}
                  transition={reduced ? { duration: 0.4 } : { type: 'spring', stiffness: 130, damping: 16, mass: i === 0 ? 1.2 : 0.9, delay }}
                >
                  <BookCover book={b} avoid="rose" shadow />
                  <motion.div
                    className={`${styles.tag} ${i === 0 ? styles.lead : ''}`}
                    style={{ rotate: -tilt * 0.8 }}
                    initial={{ scale: reduced ? 1 : 0, opacity: reduced ? 0 : 1 }}
                    animate={go ? { scale: 1, opacity: 1 } : undefined}
                    transition={{ type: 'spring', stiffness: 420, damping: 20, delay: delay + 0.5 }}
                  >
                    <Stars value={b.rating ?? 0} size={i === 0 ? 'clamp(17px, 3cqmin, 28px)' : 'clamp(10px, 1.7cqmin, 15px)'} play={go} delay={delay + 0.6} />
                    <b>{b.title}</b>
                    <span>{b.author}</span>
                  </motion.div>
                </motion.li>
              );
            })}
          </ol>
        )
      }
    >
      <h2 className={styles.words}>
        <KineticText as="span" className={`t-headline ${styles.line}`} text={line} play={beat >= 2} />
        <KineticText as="span" className={`t-display ${styles.word}`} text={word} by="word" effect="stamp" play={beat >= 4} stagger={0.14} />
      </h2>
    </SceneFrame>
  );
}
