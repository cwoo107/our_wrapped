import { KineticText, SceneFrame, useBeats } from '../../kit';
import { genreMeta } from '../../lib';
import { genreLine } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './Genres.module.css';

/** Two years folded at the spine. What they share prints twice, so it comes out dark. */
export function Genres({ d, a, b, active }: DuetSceneProps) {
  const beat = useBeats(active, [0, 350, 1500]);
  const rows = d.genres.slice(0, 7);
  const max = Math.max(...rows.flatMap((g) => [g.pctA, g.pctB]));
  const { head, note } = genreLine(d);
  return (
    <SceneFrame className={styles.layout}>
      <header className={styles.head}>
        <KineticText as="h2" className={`t-display ${styles.title}`} text={head} play={beat >= 1} emphasis="italic" />
        <KineticText className="t-body" text={note} play={beat >= 3} stagger={0.02} />
      </header>
      <div className={`${styles.chart} ${beat >= 2 ? styles.go : ''}`} role="list" aria-label="Share of each reader's year by genre">
        <div className={styles.names} style={{ '--len': Math.max(a.name.length, b.name.length) } as React.CSSProperties} aria-hidden>
          <span className="t-headline">{a.name}</span>
          <span className="t-headline">{b.name}</span>
        </div>
        {rows.map((g, i) => {
          const common = Math.min(g.pctA, g.pctB);
          return (
            <div key={g.genre} role="listitem" className={styles.row} style={{ '--i': i } as React.CSSProperties} aria-label={`${genreMeta[g.genre].label}: ${a.name} ${g.pctA}%, ${b.name} ${g.pctB}%`}>
              <span className={styles.genre} aria-hidden>{genreMeta[g.genre].label}</span>
              {(['a', 'b'] as const).map((s) => {
                const pct = s === 'a' ? g.pctA : g.pctB;
                return (
                  <span key={s} className={`${styles.half} ${styles[s]}`} aria-hidden>
                    <span className={styles.bar} style={{ '--w': pct / max } as React.CSSProperties}>
                      <i style={{ width: pct ? `${(common / pct) * 100}%` : 0 }} />
                    </span>
                    <b className={pct ? '' : styles.zero}>{pct}%</b>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </SceneFrame>
  );
}
