import { useMemo } from 'react';
import { CountUp, fitShelves, KineticText, Seal, SceneFrame, Spine, useBeats, useSize } from '../../kit';
import { fmtInt, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import styles from './Count.module.css';

function pace(w: Wrapped): string {
  const d = w.totals.daysPerBook;
  if (w.totals.books === 1) return 'One book. It must have been a good one, or a long one.';
  if (d <= 1.05) return 'That is a book a day, near enough.';
  if (d < 10) return `That is one every *${Number.isInteger(d) ? d : d.toFixed(1)} days.*`;
  if (d < 45) return `That is one every *${Math.round(d)} days.*`;
  return `One every *${Math.round(d)} days.* You take your time.`;
}

/** How this year sits against the others. Null when there is nothing to compare. */
function standing(w: Wrapped): string | null {
  const h = w.history;
  if (!h || h.years.length < 2) return null;
  const soFar = w.partialYear ? ', and the year is not over' : '';
  if (h.rankByBooks === 1) return `Your biggest year yet, out of ${h.years.length} on record${soFar}.`;
  if (h.prevYearBooks === null) return null;
  const last = w.year - 1;
  const diff = w.totals.books - h.prevYearBooks;
  const pages = w.totals.pages - (h.prevYearPages ?? 0);
  if (diff === 0) return `Exactly as many as ${last}${soFar}.`;
  if (diff > 0) return `${fmtInt(diff)} more than ${last}${soFar}.`;
  if (pages > 0 && h.prevYearPages) return `${fmtInt(-diff)} fewer than ${last}, but ${fmtInt(pages)} more pages.`;
  return `${fmtInt(-diff)} fewer than ${last}${soFar}.`;
}

/** The number itself, as large as the stage allows, while that many books fly onto a shelf. */
export function Count({ w, active }: SceneProps) {
  const beat = useBeats(active, [0, 250, 2300, 2750]);
  const n = w.totals.books;
  const [shelf, { w: sw, h: sh }] = useSize<HTMLDivElement>();
  const { rows, shelfH } = useMemo(() => fitShelves(w.books, sw, sh, sw > 700 ? 330 : 240), [w.books, sw, sh]);
  const flight = Math.min(1.7, 0.4 + n * 0.05); // seconds until the last book takes off
  const best = w.history !== null && w.history.years.length > 1 && w.history.rankByBooks === 1;
  const kicker = standing(w);

  return (
    <SceneFrame
      className={styles.layout}
      style={{ '--digits': String(n).length } as React.CSSProperties}
      front={
        <div ref={shelf} className={`${styles.shelves} ${beat >= 2 ? styles.go : ''}`} style={{ '--shelf-h': `${shelfH}px` } as React.CSSProperties} aria-hidden>
          {rows.map((row, r) => (
            <div key={r} className={styles.row}>
              {row.map(({ book, ix }, i) => (
                <Spine
                  key={ix}
                  book={book}
                  avoid="cobalt"
                  title={shelfH > 130}
                  className={`${styles.spine} ${i === row.length - 1 && i > 0 && r === rows.length - 1 ? styles.lean : ''}`}
                  style={{ animationDelay: `${((ix / Math.max(1, n - 1)) * flight).toFixed(3)}s` }}
                />
              ))}
            </div>
          ))}
        </div>
      }
    >
      <KineticText as="h2" className={`t-headline ${styles.setup}`} text={`In ${w.year}${w.partialYear ? ', so far,' : ''} you finished`} play={beat >= 1} />
      <div className={styles.numeral}>
        <CountUp className="t-numeral" value={n} play={beat >= 2} duration={flight + 0.35} align="right" />
      </div>
      <div className={styles.after}>
        <div className={styles.booksRow}>
          <KineticText className={`t-display ${styles.books}`} text={n === 1 ? '*book.*' : '*books.*'} by="letter" effect="drop" play={beat >= 2} delay={0.35} />
          {best && (
            <Seal className={styles.seal} play={beat >= 4} delay={0.15} rotate={11}>
              Personal
              <br />
              best
            </Seal>
          )}
        </div>
        <KineticText className={`t-headline ${styles.pace}`} text={pace(w)} play={beat >= 3} />
        {kicker && <KineticText className="t-body" text={kicker} play={beat >= 4} stagger={0.03} />}
      </div>
    </SceneFrame>
  );
}
