import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { CountUp, KineticText, SceneFrame, useBeats, useReducedMotion } from '../../kit';
import { BigName, Slip } from '../bits';
import type { DuetSceneProps } from '../types';
import styles from './Match.module.css';

/** Break a long label near its middle, so the slip hugs it. */
function twoLines(s: string): string {
  if (s.length < 17) return s;
  const spots = [...s.matchAll(/ /g)].map((m) => m.index);
  const at = spots.reduce((p, q) => (Math.abs(q - s.length / 2) < Math.abs(p - s.length / 2) ? q : p));
  return `${s.slice(0, at)}\n${s.slice(at + 1)}`;
}

/**
 * One year laid over the other. The sheets hover, nearly touch, pull back, then slide together
 * until exactly the matching share of each is covered, and the number rides on the overlap.
 */
export function Match({ d, a, b, active, setPhase, wide }: DuetSceneProps) {
  const reduced = useReducedMotion();
  const beat = useBeats(active, reduced ? [0, 10, 20, 30, 400] : [0, 1500, 2200, 2800, 5300]);
  useEffect(() => setPhase(Math.max(0, Math.min(3, beat - 1))), [beat, setPhase]);
  const together = beat >= 4;
  return (
    <SceneFrame
      bleed={
        <>
          <AnimatePresence>
            {!together && (
              <motion.div key="names" className={styles.names} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-hidden>
                <div className={styles.a}><BigName name={a.name} max={wide ? 260 : 120} play={beat >= 1} /></div>
                <div className={styles.b}><BigName name={b.name} max={wide ? 260 : 120} play={beat >= 1} delay={0.2} /></div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className={styles.center}>
            <div className={`t-numeral ${styles.num}`} style={{ visibility: together ? 'visible' : 'hidden' }}>
              <CountUp value={d.match} play={together} duration={2.2} align="right" />
              <span className={styles.pct}>%</span>
            </div>
          </div>
          <div className={styles.slipSpot}>
            <Slip play={beat >= 5} className={styles.slip}>
              <KineticText as="h2" className={`t-display ${styles.label}`} text={`${wide ? twoLines(d.matchLabel) : d.matchLabel}.`} play={beat >= 5} delay={0.1} />
              <p className="t-body">{d.matchReason}</p>
            </Slip>
          </div>
        </>
      }
    >
      <span className="sr-only">{a.name} and {b.name} match at {d.match} percent.</span>
    </SceneFrame>
  );
}
