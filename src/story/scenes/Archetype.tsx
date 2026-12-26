import { motion, useAnimate, type TargetAndTransition, type Transition } from 'motion/react';
import { useEffect, type CSSProperties } from 'react';
import { KineticText, Label, plain, SceneFrame, useBeats, useReducedMotion, useSize } from '../../kit';
import { fmtInt, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { ALL_PRINTED, CARD_RATIO, CardFace } from './ArchetypeCard';
import styles from './Archetype.module.css';

/** 1 pocket in, 2 card peeks, 3 pulled out, 4 slapped down, 5 emblem, 6 name, 7 text, 8-10 entries, 11 streak. */
const BEATS = [60, 1300, 2500, 2900, 3420, 4000, 4550, 4850, 5050, 5250, 5700];
const SLAP = 4;

function handover(w: Wrapped): string {
  const n = w.totals.books;
  if (n === 1) return 'One book later,\n*yours* is filled in.';
  return `${fmtInt(n)} books later,\n*yours* is filled in.`;
}

/** Everything is placed from the stage size, because the card travels between two objects. */
function measure(w: number, h: number) {
  const wide = w >= h;
  const top = wide ? 84 : h > 760 ? 118 : 72;
  const cardW = Math.round(Math.min(wide ? w * 0.37 : w - 34, (h - top - (wide ? 34 : 26)) * CARD_RATIO));
  const cardH = cardW / CARD_RATIO;
  const cx = wide ? w * 0.725 : w / 2;
  const pocketW = wide ? cardW * 1.26 : Math.min(w * 0.96, cardW * 1.12);
  const mouth = h * (wide ? 0.6 : 0.63);
  return { wide, top, cardW, cardH, cx, pocketW, mouth };
}

/**
 * The reveal. A library book lies open at its back cover; the reader's card is pulled out of the
 * pocket, slapped down in front of us, and stamped.
 */
export function Archetype({ w, active }: SceneProps) {
  const live = useBeats(active, BEATS);
  const reduced = useReducedMotion();
  const beat = reduced && live ? BEATS.length : live;
  const [stage, { w: sw, h: sh }] = useSize<HTMLDivElement>();
  const m = measure(sw, sh);
  const [desk, shake] = useAnimate<HTMLDivElement>();

  // The desk takes the hit when the card lands and again, harder, under the name stamp.
  useEffect(() => {
    if (reduced || (beat !== SLAP && beat !== 6)) return;
    const k = beat === 6 ? 1.5 : 1;
    void shake(desk.current, { y: [0, 13 * k, -5 * k, 2, 0], rotate: [0, 0.5 * k, -0.25 * k, 0, 0] }, { duration: 0.34, delay: beat === 6 ? 0.2 : 0.19, ease: 'easeOut' });
  }, [beat, reduced, shake, desk]);

  const tucked = m.mouth - m.top;
  const poses: [TargetAndTransition, Transition][] = [
    [{ y: tucked + sh, rotate: 2, scale: 0.94 }, { duration: 0 }],
    [{ y: tucked - m.cardH * 0.07, rotate: 2, scale: 0.94 }, { type: 'spring', stiffness: 120, damping: 17 }],
    [{ y: tucked - m.cardH * 0.24, rotate: 0.5, scale: 0.94 }, { type: 'spring', stiffness: 210, damping: 13 }],
    [{ y: -m.top - m.cardH * 1.1, rotate: -5, scale: 1.04 }, { duration: 0.38, ease: [0.5, -0.25, 0.9, 0.6] }],
    [{ y: 0, rotate: -1.6, scale: 1 }, { duration: 0.24, ease: [0.5, 0, 1, 0.8] }],
  ];
  const phase = Math.min(beat, SLAP);
  const [pose, move] = poses[phase];
  const setup = beat < 3;

  return (
    <SceneFrame
      bleed={
        <div ref={stage} className={styles.stage}>
          {sw > 0 && (
            <motion.div key={reduced ? 'still' : 'move'} ref={desk} className={styles.stage} initial={reduced ? { opacity: 0 } : false} animate={reduced ? { opacity: beat ? 1 : 0 } : undefined}>
              <motion.div
                className={styles.board}
                style={{ left: m.cx - m.pocketW * (m.wide ? 0.62 : 0.56), width: m.pocketW * (m.wide ? 1.24 : 1.12), top: m.mouth - sh * (m.wide ? 0.44 : 0.2), height: sh }}
                initial={reduced ? false : { y: sh, rotate: 9 }}
                animate={{ y: beat ? 0 : sh, rotate: beat ? 2 : 9 }}
                transition={{ type: 'spring', stiffness: 120, damping: 17 }}
              >
                <Label className={styles.plate}>This book belongs to the year {w.year}</Label>
              </motion.div>
              <motion.div
                className={styles.card}
                style={{ left: m.cx - m.cardW / 2, top: m.top, width: m.cardW, height: m.cardH, borderRadius: m.cardW * 0.03, zIndex: phase === SLAP ? 4 : 2 }}
                initial={false}
                animate={pose}
                transition={reduced ? { duration: 0 } : move}
              >
                <CardFace archetype={w.archetype} name={w.name} year={w.year} width={m.cardW} printed={reduced ? undefined : Math.min(ALL_PRINTED, Math.max(0, beat - SLAP))} />
              </motion.div>
              <motion.div
                className={styles.pocket}
                style={{ left: m.cx - m.pocketW / 2, width: m.pocketW, top: m.mouth, height: sh * 0.5 }}
                initial={reduced ? false : { y: sh, rotate: 9 }}
                animate={{ y: beat ? 0 : sh, rotate: beat ? 2 : 9 }}
                transition={{ type: 'spring', stiffness: 120, damping: 17 }}
                aria-hidden
              >
                <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMin slice" className={styles.envelope}>
                  <path d="M0 0H76A24 20 0 0 0 124 0H200V160H0Z" fill="var(--cobalt)" />
                  <path d="M0 0H76A24 20 0 0 0 124 0H200" fill="none" stroke="var(--ink)" strokeWidth="2.4" />
                  <path d="M1.2 0V160M198.8 0V160" stroke="var(--ink)" strokeWidth="2.4" />
                </svg>
                <div className={styles.notice} style={{ fontSize: m.pocketW * 0.062 }}>Please return this card to its pocket</div>
              </motion.div>
            </motion.div>
          )}
        </div>
      }
    >
      <div className={styles.words}>
        <motion.div className={styles.setup} animate={{ opacity: setup && !reduced ? 1 : 0 }} transition={{ duration: 0.16, delay: 0.1 }} initial={false}>
          <KineticText as="p" className={`t-headline ${styles.first}`} text="The library keeps a card on every reader." play={live >= 1} delay={0.2} style={{ visibility: live >= 1 ? 'visible' : 'hidden' }} />
          <KineticText as="p" className={`t-display ${styles.second}`} text={handover(w)} play={live >= 2} style={{ visibility: live >= 2 ? 'visible' : 'hidden' }} />
        </motion.div>
        <h2 className={`t-display ${styles.verdict}`} style={{ '--len': w.name.length + 1, visibility: beat >= 7 ? 'visible' : 'hidden' } as CSSProperties}>
          <KineticText as="span" className={styles.name} text={`${plain(w.name)},`} play={beat >= 7} />{' '}
          <KineticText as="span" className={styles.been} text={m.wide ? 'you have been\n*catalogued.*' : 'you have been *catalogued.*'} play={beat >= 7} delay={0.12} />
        </h2>
      </div>
    </SceneFrame>
  );
}
