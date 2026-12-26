import { motion } from 'motion/react';
import { useMemo, type CSSProperties } from 'react';
import { bookDesign, C, CountUp, hash, KineticText, Label, SceneFrame, useBeats, useReducedMotion, useSize } from '../../kit';
import { fmtInt, type WBook, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { comparison, effort, heights } from './pagesCopy';
import { pickYardstick, YardstickArt, type Yardstick } from './PagesYardstick';
import styles from './Pages.module.css';

/** Length of a hardcover, lying on its side. */
const BOOK_M = 0.24;

interface Slab {
  book: WBook;
  ix: number;
  /** Distance from the floor to the underside, and thickness, in px. */
  y: number;
  t: number;
}

/** Everything in px, to one scale. */
function measure(w: Wrapped, y: Yardstick, sw: number, sh: number) {
  const noted = w.totals.booksWithPages > 2;
  const wide = sw >= sh;
  const m = w.totals.stackMeters;
  const floor = wide ? sh * 0.035 : sh * 0.022;
  const roomH = (wide ? sh * 0.86 : sh * (sh < 720 ? 0.4 : 0.45)) - floor;
  const notes = wide ? (noted ? Math.min(210, sw * 0.14) : 0) : noted ? sw * 0.285 : 14;
  const roomW = (wide ? sw * 0.5 : sw - 14) - notes;
  const gap = wide ? sw * 0.022 : sw * 0.035;
  const minW = wide ? 74 : 46; // a very tall stack still has to look like books
  // The height label needs air above the stack.
  const scale = Math.min(roomH / y.h, (roomH - (wide ? 84 : 56)) / m, (roomW - gap) / (BOOK_M + y.w), (roomW - gap - minW) / y.w);
  const bookW = Math.max(BOOK_M * scale, minW);
  const objW = y.w * scale;
  // Whatever is left over goes to the right edge, unless the object is slim enough to sit inside.
  const left = wide ? sw - Math.max(sw * 0.045, (roomW - gap - bookW - objW) * 0.6) - objW - gap - bookW : sw - 14 - Math.max(0, (roomW - gap - bookW - objW) / 2) - objW - gap - bookW;
  const paged = w.books.map((book, ix) => ({ book, ix })).filter((b) => b.book.pages);
  const weigh = (b: WBook) => (b.pages ?? 0) * 0.06 + 2.5;
  const total = paged.reduce((s, b) => s + weigh(b.book), 0);
  let at = 0;
  const slabs: Slab[] = paged.map((b) => {
    const t = (weigh(b.book) / total) * m * scale;
    at += t;
    return { ...b, y: at - t, t };
  });
  return { wide, floor, notes, gap, scale, bookW, objW, objH: y.h * scale, left, slabs, stackH: m * scale };
}

/** Labels for the longest and shortest book, nudged apart when the books are close together. */
function callouts(w: Wrapped, slabs: Slab[], stackH: number, wide: boolean, sh: number) {
  const { longest, shortest } = w.superlatives;
  if (slabs.length < 3 || longest === null || shortest === null || longest === shortest) return [];
  const notes = [
    { ix: longest, name: 'Longest' },
    { ix: shortest, name: 'Shortest' },
  ].flatMap((n) => {
    const s = slabs.find((x) => x.ix === n.ix);
    return s ? [{ ...n, book: s.book, from: s.y + s.t / 2, at: s.y + s.t / 2 }] : [];
  });
  if (notes.length < 2) return notes;
  const need = wide ? 96 : 84;
  const [lo, hi] = notes[0].from < notes[1].from ? notes : [notes[1], notes[0]];
  const short = need - (hi.at - lo.at);
  if (short > 0) {
    lo.at -= short / 2;
    hi.at += short / 2;
  }
  const min = need * 0.42;
  if (lo.at < min) {
    hi.at = Math.max(hi.at, min + need);
    lo.at = min;
  }
  // On wide stages the numeral is the neighbor, so the notes stay below it; on phones, the height label.
  const max = Math.max(Math.min(stackH, wide ? sh * 0.44 : stackH - 58), min + need);
  if (hi.at > max) {
    hi.at = max;
    lo.at = Math.min(lo.at, max - need);
  }
  return notes;
}

/** Every page of the year, made into an object you could trip over, next to something you know. */
export function Pages({ w, active }: SceneProps) {
  const beat = useBeats(active, [60, 260, 2350, 2750, 3150]);
  const reduced = useReducedMotion();
  const [stage, { w: sw, h: sh }] = useSize<HTMLDivElement>();
  const yard = useMemo(() => pickYardstick(w.totals.stackMeters), [w]);
  const g = useMemo(() => measure(w, yard, sw || 1, sh || 1), [w, yard, sw, sh]);
  const notes = useMemo(() => callouts(w, g.slabs, g.stackH, g.wide, sh), [w, g, sh]);
  const gutter = g.wide ? 34 : 13;
  const n = g.slabs.length;
  const flight = Math.min(1.7, 0.25 + n * 0.09);
  const zoom = n < 6 ? 1.15 : g.wide ? 2.6 : 1.45;
  const missing = w.totals.books - w.totals.booksWithPages;
  const [metric, imperial] = heights(w.totals.stackMeters);
  const total = fmtInt(w.totals.pages);
  // Tabular digits are 0.6em, separators about 0.25em.
  const ems = [...total].reduce((s, ch) => s + (ch === ',' ? 0.24 : 0.605), 0);

  return (
    <SceneFrame
      className={styles.layout}
      style={{ '--ems': Math.max(1.7, ems).toFixed(2) } as CSSProperties}
      bleed={
        <div ref={stage} className={styles.stage} aria-hidden>
          {sw > 0 && (
            <motion.div
              className={styles.world}
              style={{ transformOrigin: `${g.left + g.bookW / 2}px ${sh - g.floor}px` }}
              initial={{ scale: reduced ? 1 : zoom }}
              animate={{ scale: beat >= 2 || reduced ? 1 : zoom }}
              transition={{ duration: flight + 0.75, ease: [0.6, 0, 0.2, 1] }}
            >
              <div className={styles.floor} style={{ height: g.floor }} />
              <div className={styles.yard} style={{ left: g.left + g.bookW + g.gap, bottom: g.floor, width: g.objW, height: g.objH }}>
                <YardstickArt id={yard.id} year={w.year} />
              </div>
              <div className={`${styles.tower} ${beat >= 2 ? styles.go : ''}`} style={{ left: g.left, bottom: g.floor, width: g.bookW }}>
                {g.slabs.map((s, i) => (
                  <Flat key={s.ix} slab={s} w={g.bookW} delay={(i / Math.max(1, n - 1)) * flight} />
                ))}
              </div>
            </motion.div>
          )}
        </div>
      }
      front={
        sw > 0 && (
          <div aria-hidden>
            <motion.div
              className={styles.height}
              style={{ left: g.left + g.bookW / 2, bottom: g.floor + g.stackH + (g.wide ? 10 : 6), x: '-50%' }}
              initial={{ opacity: 0, y: reduced ? 0 : -40 }}
              animate={beat >= 3 ? { opacity: 1, y: 0 } : undefined}
              transition={{ type: 'spring', stiffness: 380, damping: 18, opacity: { duration: 0.15 } }}
            >
              <b>{metric}</b>
              <Label>{imperial}</Label>
            </motion.div>
            {notes.map((c, i) => (
              <motion.div
                key={c.ix}
                className={styles.note}
                style={{ width: g.notes - gutter, left: g.left - g.notes, bottom: g.floor + c.at }}
                initial={{ opacity: 0, x: reduced ? 0 : -18 }}
                animate={beat >= 5 ? { opacity: 1, x: 0 } : undefined}
                transition={{ type: 'spring', stiffness: 300, damping: 24, delay: i * 0.12 }}
              >
                <Label>
                  {c.name}, {fmtInt(c.book.pages ?? 0)}
                </Label>
                <span className={styles.noteTitle}>{c.book.title}</span>
                <svg className={styles.lead} style={{ width: gutter + g.bookW * 0.05, height: Math.abs(c.at - c.from) + 4, ...(c.from > c.at ? { bottom: -2 } : { top: '100%', marginTop: -2 }) }}>
                  <polyline points={lead(c.at - c.from, gutter + g.bookW * 0.05)} fill="none" stroke={C.ink} strokeWidth="2.5" />
                </svg>
              </motion.div>
            ))}
          </div>
        )
      }
    >
      <KineticText as="h2" className={`t-headline ${styles.setup}`} text={w.partialYear ? 'So far this year you turned' : 'Along the way you turned'} play={beat >= 1} />
      <div className={styles.numeral}>
        <CountUp className="t-numeral" value={w.totals.pages} play={beat >= 2} duration={flight + 0.3} align="right" />
      </div>
      <KineticText className={`t-display ${styles.pages}`} text={w.totals.pages === 1 ? '*page.*' : '*pages.*'} by="letter" effect="drop" play={beat >= 2} delay={0.35} />
      <KineticText className={`t-headline ${styles.kicker}`} text={comparison(w, yard)} play={beat >= 4} />
      <KineticText className={`t-body ${styles.body}`} text={effort(w)} play={beat >= 5} stagger={0.02} />
      {missing > 0 && (
        <Label className={styles.small} play={beat >= 5} delay={0.4}>
          {`Undercount: ${missing} of ${w.totals.books} books ${missing === 1 ? 'has' : 'have'} no page count`}
        </Label>
      )}
    </SceneFrame>
  );
}

/** Leader line from the end of the note's rule to the edge of the book. */
function lead(drop: number, w: number): string {
  const h = Math.abs(drop);
  return drop > 0 ? `0,1 ${w},${h + 2}` : `0,${h + 1} ${w},2`;
}

/** A book lying down: the shelf spine, on its side, thickness to scale. */
function Flat({ slab, w, delay }: { slab: Slab; w: number; delay: number }) {
  const d = bookDesign(slab.book.title, 'marigold');
  const r = hash(slab.book.title);
  const width = w * (0.9 + ((r >>> 5) % 100) / 1000);
  const x = (w - width) * ((r >>> 12) % 2) + (((r >>> 16) % 100) / 100 - 0.5) * w * 0.07;
  const size = Math.min(slab.t * 0.62, (width * 0.7) / Math.max(4, slab.book.title.length * 0.53), 34);
  return (
    <div
      className={`${styles.flat} ${styles[`d${(d.seed >>> 9) % 3}`]}`}
      style={
        {
          bottom: slab.y,
          height: slab.t + 0.5,
          width,
          left: x,
          backgroundColor: C[d.bg],
          color: C[d.fg],
          '--a': C[d.a],
          fontSize: size,
          animationDelay: `${delay.toFixed(3)}s`,
        } as CSSProperties
      }
    >
      {slab.t > 11 && size > 4.5 && <span>{slab.book.title}</span>}
    </div>
  );
}
