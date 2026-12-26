import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button, KineticText, Label, plain, SceneFrame, useBeats, useReducedMotion } from '../../kit';
import { fmtInt, genreMeta, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import styles from './Finale.module.css';

interface Credit { role: string; text: string }

/** The year's billing. Anything the library could not tell us is left off. */
function credits(w: Wrapped): Credit[] {
  const { totals, genres, authors, archetype } = w;
  const top = authors.top[0];
  const list: (Credit | null)[] = [
    { role: 'In order of appearance', text: `${fmtInt(totals.books)} ${totals.books === 1 ? 'book' : 'books'}` },
    totals.pages > 0 ? { role: totals.booksWithPages < totals.books ? 'Running time, at least' : 'Running time', text: `${fmtInt(totals.pages)} pages` } : null,
    genres ? { role: 'Filmed on location in', text: genreMeta[genres.top].label } : null,
    top ? { role: top.books > 1 ? `${fmtInt(top.books)} of them written by` : 'Among the writers', text: top.name } : null,
    { role: `${w.name} as`, text: archetype.name },
  ];
  return list.filter((c): c is Credit => c !== null);
}

const clip = (s: string) => {
  const main = s.length > 34 ? s.split(/:\s|\s[-–—]\s|\s\(/)[0] : s;
  return main.length > 48 ? `${main.slice(0, 44).replace(/\s+\S*$/, '')}…` : main;
};

function signOff(w: Wrapped): { line: string; note: string } {
  const n = w.totals.books;
  const last = clip(w.books[w.rhythm.last]?.title ?? '');
  if (w.partialYear) {
    return {
      line: `That is ${w.year} *so far.*`,
      note: `${last ? `${last} is the latest in. ` : ''}The credits can be recut if you finish another.`,
    };
  }
  return {
    line: `${w.year + 1} starts on *page one.*`,
    note: n === 1 ? `${last || 'Your one book'} had ${w.year} to itself. It may have to share next time.` : last ? `You closed ${w.year} with ${last}. What you open next is your business.` : 'What you open next is your business.',
  };
}

/** Closing credits: each line set as wide as the column, rolling up from below. */
export function Finale({ w, active, onNext }: SceneProps) {
  const list = useMemo(() => credits(w), [w]);
  const beat = useBeats(active, [80, 420 + list.length * 330 + 350, 420 + list.length * 330 + 1000]);
  const reduced = useReducedMotion();
  const roll = useRef<HTMLOListElement>(null);
  const [sizes, setSizes] = useState<number[]>([]);

  // Justify: every line is scaled to the column, then the whole block is scaled to the height it has.
  useLayoutEffect(() => {
    const el = roll.current;
    if (!el) return;
    let live = true;
    const fit = () => {
      if (!live || !el.clientWidth) return;
      const rows = [...el.children] as HTMLElement[];
      const natural = rows.map((r) => (r.querySelector('[data-measure]') as HTMLElement).offsetWidth / 100);
      const labels = rows.reduce((s, r) => s + (r.firstElementChild as HTMLElement).offsetHeight, 0) + rows.length * 8;
      const cap = el.clientHeight * 0.32;
      const want = natural.map((k) => Math.min(cap, el.clientWidth / (k + 0.04)));
      const tall = want.reduce((s, x) => s + x * 1.1, 0);
      const k = Math.min(1, (el.clientHeight - labels) / tall);
      setSizes(want.map((x) => Math.floor(x * k)));
    };
    void document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [list]);

  const { line, note } = signOff(w);
  const ready = beat >= 1 && sizes.length > 0;
  return (
    <SceneFrame className={styles.layout}>
      <ol ref={roll} className={styles.roll}>
        {list.map((c, i) => (
          <motion.li
            key={c.role}
            className={styles.credit}
            initial={reduced ? { opacity: 0 } : { y: '100cqh' }}
            animate={ready ? { opacity: 1, y: '0cqh' } : reduced ? { opacity: 0 } : { y: '100cqh' }}
            transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 95, damping: 19, delay: i * 0.33 }}
          >
            <Label className={styles.role}>{c.role}</Label>
            <span className={`t-numeral ${styles.text}`} style={{ fontSize: sizes[i] }}>{c.text}</span>
            <span className={`t-numeral ${styles.measure}`} data-measure aria-hidden>{c.text}</span>
          </motion.li>
        ))}
      </ol>
      <div className={styles.end}>
        <KineticText as="h2" className={`t-display ${styles.line}`} text={line} play={beat >= 2} style={{ visibility: beat >= 2 ? 'visible' : 'hidden' }} />
        <motion.div className={styles.close} initial={{ opacity: 0, y: 14 }} animate={beat >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }} transition={{ duration: 0.45, ease: 'easeOut' }}>
          <p className="t-body">{plain(note)}</p>
          <Button size="l" className={styles.button} onClick={onNext}>See the whole year</Button>
        </motion.div>
      </div>
    </SceneFrame>
  );
}
