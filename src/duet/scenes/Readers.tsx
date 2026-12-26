import { useMemo } from 'react';
import { fitShelves, KineticText, SceneFrame, Spine, useBeats, useSize } from '../../kit';
import type { Wrapped } from '../../lib';
import { BigName } from '../bits';
import { num, Num, plural } from '../copy';
import type { DuetSceneProps } from '../types';
import styles from './Readers.module.css';

/** Two names, two colors, two shelves drawn to one scale. */
export function Readers({ a, b, wide, active }: DuetSceneProps) {
  const beat = useBeats(active, [0, 500, 900, 1500]);
  const [box, { w, h }] = useSize<HTMLDivElement>();
  // The fuller shelf sets the size of a book, so the difference between the two is real.
  const [fa, fb] = useMemo(() => {
    const cap = wide ? 300 : 170;
    const H = Math.min(...[a, b].map((r) => fitShelves(r.books, w, h, cap).shelfH));
    return [a, b].map((r) => fitShelves(r.books, w, h, H));
  }, [a, b, w, h, wide]);

  const count = (r: Wrapped) => plural(r.totals.books, 'book');
  const line = {
    a: `${a.partialYear ? `So far in ${a.year}` : `In ${a.year}`}, *${num(a.totals.books)}* ${count(a)}.`,
    b: `*${Num(b.totals.books)}* ${count(b)} in the same ${b.partialYear ? 'months' : 'year'}.`,
  };
  const side = (r: Wrapped, fit: typeof fa, which: 'a' | 'b', at: number) => (
    <div className={`${styles.side} ${styles[which]}`}>
      <div className={styles.words}>
        <BigName name={r.name} max={wide ? h * 0.92 : h * 0.86} play={beat >= at} />
        <KineticText className={`t-headline ${styles.line}`} emphasis="italic" text={line[which]} play={beat >= at + 1} />
      </div>
      <div ref={which === 'a' ? box : undefined} className={`${styles.shelves} ${beat >= at + 1 ? styles.go : ''}`} style={{ '--shelf-h': `${fit?.shelfH ?? 0}px` } as React.CSSProperties} aria-hidden>
        {fit?.rows.map((row, i) => (
          <div key={i} className={styles.row}>
            {row.map(({ book, ix }) => (
              <Spine key={ix} book={book} avoid={which === 'a' ? 'tomato' : 'cobalt'} title={fit.shelfH > 120} className={styles.spine} style={{ animationDelay: `${((ix / r.books.length) * Math.min(1.3, 0.3 + r.books.length * 0.04)).toFixed(3)}s` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <SceneFrame bleed={<div className={styles.both}>{side(a, fa, 'a', 1)}{side(b, fb, 'b', 2)}</div>}>
      <h1 className="sr-only">{a.name} and {b.name}</h1>
    </SceneFrame>
  );
}
