import { KineticText, plain, SceneFrame, useBeats } from '../../kit';
import { Num, plural, scoreNote } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './Scores.module.css';

/** Tug of war: on every row the winner's color pushes the border into the other half. */
export function Scores({ d, a, b, active }: DuetSceneProps) {
  const beat = useBeats(active, [0, 500, 2600]);
  const wins = (s: 'a' | 'b') => d.faceoff.filter((r) => r.winner === s).length;
  const ties = d.faceoff.length - wins('a') - wins('b');
  const bare = (v: string) => v.replace(/ pages?$/, '');
  return (
    <SceneFrame className={styles.layout}>
      <h2 className="sr-only">Head to head: {a.name} {wins('a')}, {b.name} {wins('b')}</h2>
      <div className={`${styles.board} ${beat >= 1 ? styles.on : ''} ${beat >= 2 ? styles.go : ''}`}>
        <div className={styles.top} style={{ '--len': Math.max(a.name.length, b.name.length) } as React.CSSProperties} aria-hidden>
          <span className={styles.a}><b className={styles.who}>{a.name}</b><b className={`t-numeral ${styles.tally}`}>{wins('a')}</b></span>
          <span className={styles.b}><b className={`t-numeral ${styles.tally}`}>{wins('b')}</b><b className={styles.who}>{b.name}</b></span>
        </div>
        <ul className={styles.rows}>
          {d.faceoff.map((r, i) => (
            <li key={r.label} className={`${styles.row} ${r.winner ? styles[`win${r.winner}`] : ''}`} style={{ '--i': i, '--fit': Math.min(1, 5 / Math.max(bare(r.a).length, bare(r.b).length)) } as React.CSSProperties}>
              <span className={`${styles.val} ${styles.a}`}><b>{bare(r.a)}</b></span>
              <span className={`${styles.val} ${styles.b}`}><b>{bare(r.b)}</b></span>
              <span className={`t-label ${styles.what}`}>{r.label}{r.winner && <Star />}</span>
            </li>
          ))}
        </ul>
      </div>
      <KineticText className={`t-headline ${styles.note}`} text={`${plain(scoreNote(a, b, d))}${ties ? ` ${Num(ties)} ${plural(ties, 'tie')}.` : ''}`} play={beat >= 3} stagger={0.03} />
    </SceneFrame>
  );
}

const Star = () => (
  <svg className={styles.star} viewBox="-1.5 -1 23 21.5" role="img" aria-label="takes it">
    <path d="M10 .9 12.6 7l6.6.5-5 4.4 1.6 6.6L10 15l-5.7 3.5 1.5-6.6-5-4.4L7.4 7Z" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);
