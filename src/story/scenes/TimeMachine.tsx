import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookCover, bookDesign, C, CountUp, KineticText, Label, offsetBox, plain, SceneFrame, useBeats, useReducedMotion, useSize } from '../../kit';
import { fmtInt, fmtYear, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { headlineTitle, useFontsReady } from './AuthorsTypeset';
import { dated, ticks, timeScale, type Dated } from './TimeMachineScale';
import styles from './TimeMachine.module.css';

type Time = NonNullable<Wrapped['time']>;
/** Every book this recent means there is no history to show, and a different story to tell. */
const PRESENT = 5;

export function TimeMachine(props: SceneProps) {
  const { w } = props;
  if (!w.time) return <SceneFrame>{null}</SceneFrame>;
  const oldest = w.books[w.time.oldest].pubYear!;
  return oldest >= w.year - PRESENT ? <PresentTense {...props} /> : <Timeline {...props} />;
}

const label = (y: number) => (y > 0 && y < 500 ? `${y} CE` : fmtYear(y));

const count = (n: number, start = false) => (n === 1 ? (start ? 'One' : 'one') : fmtInt(n));

function kicker(w: Wrapped, t: Time): string {
  const m = t.medianPubYear;
  const out: string[] = [];
  const half = t.known === w.books.length ? 'Half your books' : 'Half of the ones with a date';
  if (t.known > 2) {
    if (m >= w.year - 3) out.push(`${half} came out in ${fmtYear(m)} or later. The past was a visit.`);
    else if (m >= 2000) out.push(`${half} came out in ${fmtYear(m)} or later.`);
    else if (m >= 1950) out.push(`Your median book is from ${fmtYear(m)}, old enough to have a second printing.`);
    else out.push(`${half} were written by ${fmtYear(m)}. You prefer your authors settled.`);
  }
  const { oldCount: old, freshCount: fresh } = t;
  if (old && fresh) out.push(`${count(old, true)} ${old === 1 ? 'dates' : 'date'} from before 1950, and ${count(fresh)} ${fresh === 1 ? 'was' : 'were'} practically still warm.`);
  else if (old) out.push(`${count(old, true)} ${old === 1 ? 'dates' : 'date'} from before 1950. None ${w.partialYear ? 'so far ' : ''}from the last two years.`);
  else if (fresh) out.push(`${count(fresh, true)} ${fresh === 1 ? 'was' : 'were'} published in the last two years, and nothing predates 1950.`);
  else out.push('Nothing brand new, nothing truly old. You read the backlist.');
  return out.join(' ');
}

/** Each book dropped onto the year it was published; the oldest stands at the far end, face out. */
function Timeline({ w, active }: SceneProps) {
  const beat = useBeats(active, [80, 420, 900, 1300, 2700]);
  const reduced = useReducedMotion();
  const [ref, { w: sw, h: sh }] = useSize<HTMLDivElement>();
  const t = w.time!;
  const hero = w.books[t.oldest];
  const wide = sw >= sh;

  // The plot takes whatever is left between the headline and the kicker.
  const ready = useFontsReady();
  const head = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ top: number; bottom: number } | null>(null);
  useLayoutEffect(() => {
    const frame = ref.current?.closest<HTMLElement>('[data-frame]');
    if (!ready || !sw || !frame || !head.current || !foot.current) return;
    const h = offsetBox(head.current, frame);
    setRoom({ top: h.y + h.h, bottom: offsetBox(foot.current, frame).y });
  }, [ready, sw, sh, w]);

  const plot = useMemo(() => {
    if (!sw || !room) return null;
    const oldest = hero.pubYear!, newest = w.books[t.newest].pubYear!;
    const at = timeScale(oldest, newest, t.medianPubYear);
    const edge = Math.min(84, Math.max(20, sw * 0.05)); // --safe-x
    // Along = the direction time runs (right on wide stages, down on tall ones). Across = how stacks grow.
    const top = room.top + (wide ? sh * (t.spanYears > 999 ? 0.058 : 0.02) : 16);
    const base = wide ? Math.min(sh * 0.805, room.bottom - 40) : 74;
    const cover = wide ? Math.min(sw * 0.15, sh * 0.23, (base - top) / 1.5) : Math.min(sw * 0.22, sh * 0.115);
    const start = wide ? edge + cover + 14 : top + cover * 1.5 + 8;
    const end = wide ? sw - edge : room.bottom - 16;
    const length = end - start;
    const want = wide ? Math.max(44, sw * 0.05) : Math.max(22, sh * 0.031);
    const cells = Math.max(4, Math.floor(length / want));
    const cell = length / cells;

    const others = dated(w).filter((b) => b !== hero);
    const stacks: Dated[][] = Array.from({ length: cells }, () => []);
    others.forEach((b) => stacks[Math.round(at(b.pubYear) * (cells - 1))].push(b));
    // Under the caption beside the cover, stacks stay low; elsewhere they may use the full height.
    const reach = wide ? base - top : sw - base - edge;
    const near = Math.ceil((sw * 0.25) / cell);
    const thick = Math.min(wide ? sh * 0.062 : sw * 0.11, ...stacks.map((s, i) => (wide && i < near ? cover * 0.8 : reach) / Math.max(1, s.length)));
    let n = 0;
    const marks = stacks.flatMap((s, i) =>
      s.map((b, j) => {
        const d = bookDesign(b.title, 'sky');
        const run = start + i * cell;
        const style = wide
          ? { left: run + 1.5, width: cell - 3, top: base - (j + 1) * thick, height: thick }
          : { top: run + 1.5, height: cell - 3, left: base + 5 + j * thick, width: thick };
        return { key: n++, style, bg: C[d.bg], band: C[d.a] };
      }),
    );
    return {
      marks, base, start, end, cover, edge, newest,
      ticks: ticks(oldest, newest, at, length - cell, wide ? 74 : 26).map((y) => ({ y, p: start + cell / 2 + at(y) * (length - cell) })),
      now: end - cell / 2,
    };
  }, [sw, sh, wide, w, t, hero, room]);

  const drop = (i: number, n: number) => (reduced ? 0 : (i / Math.max(1, n)) * 1.05);
  return (
    <SceneFrame
      className={styles.layout}
      style={{ '--digits': fmtInt(t.spanYears).length } as React.CSSProperties}
      bleed={
        <div ref={ref} className={styles.stage}>
          {plot && (
            <>
              <motion.div
                className={styles.axis}
                style={wide ? { left: 0, right: 0, top: plot.base, height: 7, originX: 0 } : { top: plot.start - plot.cover * 1.5 - 8, height: plot.end - plot.start + plot.cover * 1.5 + 8, left: plot.base - 3, width: 6, originY: 0 }}
                initial={wide ? { scaleX: 0 } : { scaleY: 0 }}
                animate={beat >= 2 ? { scaleX: 1, scaleY: 1 } : {}}
                transition={{ duration: reduced ? 0 : 0.7, ease: [0.65, 0.02, 0.25, 1] }}
              />
              {[...plot.ticks, { y: plot.newest, p: plot.now }].map(({ y, p }) => (
                <div key={y} className={styles.tick} style={wide ? { opacity: beat >= 3 ? 1 : 0, left: p, top: plot.base + 7 } : { opacity: beat >= 3 ? 1 : 0, top: p, left: 0, width: plot.base - 3 }}>
                  <Label play={beat >= 3} delay={0.3}>{label(y)}</Label>
                </div>
              ))}
              {plot.marks.map((m) => (
                <motion.div
                  key={m.key}
                  className={styles.mark}
                  style={{ ...m.style, background: m.bg, '--band': m.band } as React.CSSProperties}
                  initial={reduced ? { opacity: 0 } : wide ? { y: -sh, rotate: m.key % 2 ? 14 : -14 } : { x: sw, rotate: m.key % 2 ? 14 : -14 }}
                  animate={beat >= 4 ? { opacity: 1, x: 0, y: 0, rotate: 0 } : {}}
                  transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 210, damping: 23, delay: drop(m.key, plot.marks.length) }}
                />
              ))}
              <motion.div
                className={styles.hero}
                style={wide ? { left: plot.edge, top: plot.base - plot.cover * 1.5, width: plot.cover } : { left: plot.base + 14, top: plot.start - plot.cover * 1.5 - 8, width: plot.cover }}
                initial={reduced ? { opacity: 0 } : wide ? { y: -sh, rotate: -20 } : { x: sw, rotate: 20 }}
                animate={beat >= 3 ? { opacity: 1, x: 0, y: 0, rotate: 0 } : {}}
                transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 150, damping: 17 }}
              >
                <BookCover book={hero} avoid="sky" />
              </motion.div>
              <div className={styles.caption} style={wide ? { left: plot.edge + plot.cover + 22, top: plot.base - plot.cover * 1.5 } : { left: plot.base + 14 + plot.cover + 14, right: plot.edge, top: plot.start - plot.cover * 1.5 - 8 }}>
                <KineticText className={`t-display ${styles.year}`} text={`*${fmtYear(hero.pubYear!)}*`} play={beat >= 3} delay={0.3} />
                <KineticText className={`t-headline ${styles.title}`} text={plain(headlineTitle(hero.title, 40))} play={beat >= 3} delay={0.4} />
                <Label play={beat >= 3} delay={0.6}>{hero.author}</Label>
              </div>
            </>
          )}
        </div>
      }
    >
      <div ref={head}>
      <KineticText as="h2" className="t-headline" text="Your oldest book and your newest are" play={beat >= 1} />
      <div className={styles.span}>
        <CountUp className="t-numeral" value={t.spanYears} play={beat >= 2} duration={1.7} />
        <KineticText as="span" className={`t-display ${styles.unit}`} text={t.spanYears === 1 ? 'year apart.' : 'years apart.'} play={beat >= 2} delay={0.35} effect="drop" />
      </div>
      </div>
      <div ref={foot} className={styles.kicker}>
        <KineticText className="t-body" text={kicker(w, t)} play={beat >= 5} stagger={0.02} />
      </div>
    </SceneFrame>
  );
}

function presentLine(w: Wrapped, t: Time, first: number): string {
  if (t.freshCount === t.known) return `All ${fmtInt(t.known)} came out in ${w.year - 1} or ${w.year}. Nothing you read has had time to age.`;
  const fresh = t.freshCount ? ` ${count(t.freshCount, true)} of ${fmtInt(t.known)} ${t.freshCount === 1 ? 'was' : 'were'} from the last two years.` : '';
  return `Nothing older than ${first}.${fresh} The classics will still be there.`;
}

/** Nothing on the list is old. The years themselves become the shelf, and the books pile up on them. */
function PresentTense({ w, active }: SceneProps) {
  const beat = useBeats(active, [80, 500, 1000, 2400]);
  const reduced = useReducedMotion();
  const [ref, { w: sw, h: sh }] = useSize<HTMLDivElement>();
  const t = w.time!;
  const books = useMemo(() => dated(w), [w]);
  const first = books[0].pubYear, last = Math.max(w.year, books[books.length - 1].pubYear);
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const fallback = years.length === 1;
  const most = Math.max(...years.map((y) => books.filter((b) => b.pubYear === y).length));
  const col = sw / years.length;
  // Covers overlap like a cascade: the tallest pile sets the overlap for all of them.
  const cw = Math.min(col * 0.78, sh * 0.52);
  const step = most > 1 ? Math.min(cw * 0.75, Math.max(3, (sh * 0.98 - cw * 1.5) / (most - 1))) : 0;
  let n = 0;
  return (
    <SceneFrame
      className={styles.present}
      style={{ '--cols': years.length, '--year-em': years.length > 3 ? 1.75 : 2.6 } as React.CSSProperties}
      bleed={
        <div className={`${styles.columns} ${fallback ? styles.single : ''}`}>
          <div ref={ref} className={styles.piles}>
            {sw > 0 && years.map((y, c) =>
              books.filter((b) => b.pubYear === y).map((b, i) => {
                const at = n++;
                return (
                  <motion.div
                    key={`${b.title}${at}`}
                    className={styles.card}
                    style={{ width: cw, left: c * col + (col - cw) / 2, bottom: i * step, zIndex: 500 - i }}
                    initial={reduced ? { opacity: 0 } : { y: -sh * 2, rotate: at % 2 ? 12 : -12 }}
                    animate={beat >= 3 ? { opacity: 1, y: 0, rotate: ((at * 7) % 5) - 2 } : {}}
                    transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 170, damping: 21, delay: (at / books.length) * 1.1 }}
                  >
                    <BookCover book={b} avoid="sky" />
                  </motion.div>
                );
              }),
            )}
          </div>
          <div className={styles.years}>
            {years.map((y, i) => (
              <KineticText key={y} as="span" className="t-numeral" text={years.length > 3 ? `’${String(y).slice(2)}` : String(y)} effect="drop" play={beat >= 2} delay={i * 0.07} />
            ))}
          </div>
        </div>
      }
    >
      <KineticText as="h2" className={`t-display ${styles.tense}`} text={'You read in the *present tense.*'} play={beat >= 1} />
      <KineticText className={`t-body ${styles.presentLine}`} text={presentLine(w, t, first)} play={beat >= 4} stagger={0.02} />
    </SceneFrame>
  );
}
