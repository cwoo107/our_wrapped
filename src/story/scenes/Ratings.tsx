import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { CountUp, hash, KineticText, Label, SceneFrame, Stars, useBeats, useReducedMotion, useSize } from '../../kit';
import type { SceneProps } from '../types';
import { evidence, verdict } from './ratingsCopy';
import styles from './Ratings.module.css';

const STAR = 'M10 .9 12.6 7l6.6.5-5 4.4 1.6 6.6L10 15l-5.7 3.5 1.5-6.6-5-4.4L7.4 7Z';

/** The reader on the bench: the average, the verdict dial, and every star given out, in piles. */
export function Ratings({ w, active }: SceneProps) {
  const beat = useBeats(active, [60, 300, 900, 1700, 2500, 2900]);
  const r = w.ratings;
  if (!r) return null;
  // 4 -> "4.0", 3.86 -> "3.9": one decimal is the poster, the rest is noise.
  return (
    <SceneFrame className={`${styles.layout} ${r.vsCrowd === null ? styles.noDial : ''}`} front={<Piles counts={r.distribution} play={beat >= 3} tall={r.vsCrowd === null} />}>
      <KineticText as="h2" className={`t-headline ${styles.setup}`} text={r.rated === 1 ? 'You rated one book' : `Across ${r.rated} ratings, you average`} play={beat >= 1} />
      <div className={styles.score}>
        <CountUp className={`t-numeral ${styles.numeral}`} value={r.average} format={(n) => n.toFixed(1)} play={beat >= 2} duration={1.1} align="left" />
        <Stars value={r.average} size="var(--star)" play={beat >= 2} delay={0.5} className={styles.stars} />
      </div>
      {r.vsCrowd !== null && <Dial value={r.vsCrowd} play={beat >= 4} />}
      <div className={styles.story}>
        <KineticText className={`t-headline ${styles.verdict}`} text={verdict(w, r)} play={beat >= 5} />
        <KineticText className={`t-body ${styles.evidence}`} text={evidence(w, r)} play={beat >= 6} stagger={0.02} />
      </div>
    </SceneFrame>
  );
}

const WEDGES = ['var(--tomato)', 'var(--marigold)', 'var(--sky)', 'var(--rose)', 'var(--cobalt)'];
const polar = (deg: number, r: number) => `${(200 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(200 - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;

/** Tough on the left, generous on the right, the crowd straight up. One star off is nearly the peg. */
function Dial({ value, play }: { value: number; play: boolean }) {
  const reduced = useReducedMotion();
  const angle = Math.max(-1, Math.min(1, value / 1.1)) * 82;
  const text = `${value >= 0 ? '+' : '\u2212'}${Math.abs(value).toFixed(2)}`;
  return (
    <motion.div
      className={styles.dial}
      initial={reduced ? { opacity: 0 } : { scale: 0, rotate: -30 }}
      animate={play ? { scale: 1, rotate: 0, opacity: 1 } : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
    >
      <svg viewBox="0 0 400 232" role="img" aria-label={`Against the crowd: ${text} stars`}>
        <path d="M2 200a198 198 0 0 1 396 0v28H2z" fill="var(--ink)" />
        {WEDGES.map((c, i) => {
          const a = -90 + i * 36;
          return <path key={i} d={`M${polar(a + 0.9, 186)}A186 186 0 0 1 ${polar(a + 35.1, 186)}L${polar(a + 34.2, 92)}A92 92 0 0 0 ${polar(a + 1.8, 92)}Z`} fill={c} />;
        })}
        <path d={`M${polar(0, 198)}L${polar(-3.4, 172)}L${polar(3.4, 172)}Z`} fill="var(--ink)" />
        <motion.g
          style={{ originX: '200px', originY: '200px', transformBox: 'view-box' }}
          initial={{ rotate: reduced ? angle : -82 }}
          animate={play ? { rotate: angle } : undefined}
          transition={{ type: 'spring', stiffness: 60, damping: 6.5, delay: 0.35 }}
        >
          <path d="M187 200L197.5 40h5L213 200z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round" />
        </motion.g>
        <circle cx="200" cy="200" r="25" fill="var(--paper)" />
        <circle cx="200" cy="200" r="8" fill="var(--ink)" />
        <text x="14" y="221" fill="var(--paper)">Tough</text>
        <text x="386" y="221" fill="var(--paper)" textAnchor="end">Generous</text>
      </svg>
    </motion.div>
  );
}

/** Past this many, a star stands for several ratings; the printed count stays exact. */
const TALLEST = 24;

/** One star per rating, dropped on the pile it belongs to. Tall piles pack tighter. */
function Piles({ counts, play, tall }: { counts: number[]; play: boolean; tall: boolean }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const most = Math.max(...counts);
  const max = Math.min(most, TALLEST);
  const drawn = counts.map((n) => (n ? Math.max(1, Math.round((n / most) * max)) : 0));
  const size = Math.min(w * 0.94, h * 0.5);
  const step = Math.min(size * 0.42, (h - size) / Math.max(1, max - 1));
  return (
    <div className={`${styles.piles} ${tall ? styles.tall : ''}`} role="img" aria-label={`Ratings given: ${counts.map((c, i) => `${c} with ${i + 1} star${i ? 's' : ''}`).join(', ')}`}>
      {counts.map((n, s) => (
        <div key={s} className={styles.pile} aria-hidden>
          <div ref={s === 0 ? ref : undefined} className={`${styles.heap} ${play ? styles.go : ''}`}>
            {w > 0 &&
              Array.from({ length: drawn[s] }, (_, i) => {
                const j = hash(`${s}:${i}`);
                return (
                  <svg
                    key={i}
                    viewBox="-0.8 0 21.6 20"
                    className={styles.star}
                    style={
                      {
                        width: size,
                        left: (w - size) / 2 + (((j % 100) / 100 - 0.5) * size) / 9,
                        bottom: i * step,
                        '--tilt': `${((j >>> 8) % 34) - 17}deg`,
                        animationDelay: `${(s * 0.12 + (i / Math.max(6, max)) * 0.85).toFixed(3)}s`,
                      } as CSSProperties
                    }
                  >
                    <path d={STAR} fill={n === most ? 'var(--accent2)' : 'var(--accent)'} stroke="var(--ink)" strokeWidth={max > 14 ? 0.8 : 1} strokeLinejoin="round" />
                  </svg>
                );
              })}
            <motion.b
              className={styles.count}
              style={{ bottom: n ? (drawn[s] - 1) * step + size : 0 }}
              initial={{ opacity: 0 }}
              animate={play ? { opacity: n ? 1 : 0.55 } : undefined}
              transition={{ delay: s * 0.12 + 1.1, duration: 0.2 }}
            >
              {n}
            </motion.b>
          </div>
          <Label>{s + 1} star{s ? 's' : ''}</Label>
        </div>
      ))}
    </div>
  );
}
