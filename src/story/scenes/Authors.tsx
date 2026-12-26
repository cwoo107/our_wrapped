import { motion } from 'motion/react';
import { useMemo } from 'react';
import { BookCover, CountUp, KineticText, Label, plain, SceneFrame, useBeats, useReducedMotion, useSize } from '../../kit';
import { fmtInt, type WBook, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { breakEvenly, justify, measureEm, useFontsReady } from './AuthorsTypeset';
import styles from './Authors.module.css';

const key = (name: string) => name.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const word = (n: number) => WORDS[n] ?? fmtInt(n);

export function Authors(props: SceneProps) {
  const top = props.w.authors.top[0];
  if (!top) return <SceneFrame>{null}</SceneFrame>;
  return top.books > 1 ? <Headliner {...props} /> : <Ensemble {...props} />;
}

/** How many of the names were new. Null when there is no earlier year to know from. */
function strangers(w: Wrapped): string | null {
  const { unique: n, newToYou: fresh } = w.authors;
  if (fresh === null) return null;
  if (n === 1) return fresh ? 'You had never met before this year.' : 'You two go back.';
  if (fresh === 0) return 'Every one of them you had read before. You know where you like to eat.';
  if (fresh === n) return `All ${fmtInt(n)} of them strangers until this year.`;
  if (fresh === 1) return `Only one of them was a stranger when the year began.`;
  if (fresh / n > 0.6) return `${fmtInt(fresh)} of them strangers until this year.`;
  if (fresh / n > 0.3) return `${fmtInt(fresh)} of them new to you, the rest old friends.`;
  return `Just ${fmtInt(fresh)} of them new. You are loyal.`;
}

function roster(w: Wrapped): string {
  const n = w.authors.unique;
  const s = strangers(w);
  if (n === 1) return `Nobody else got a look in.${s ? ` ${s}` : ''}`;
  return s ? `${fmtInt(n)} authors in all. ${s}` : `${fmtInt(n)} authors in all, and this is who you came back for.`;
}

function setup(w: Wrapped): string {
  const [a, b] = w.authors.top;
  const share = a.books / w.books.length;
  if (w.authors.unique === 1) return 'One author, all year:';
  if (b && b.books === a.books) return w.authors.top[2]?.books === a.books ? 'Several tied, but top billing goes to' : 'In a photo finish, top billing goes to';
  if (share >= 0.4) return `${w.year} belonged to`;
  if (a.books >= 5) return 'You could not stay away from';
  if (a.books === 2) return 'The one you went back for';
  return 'You kept going back to';
}

/** Someone was read more than once: their name, as large as it goes, and the books that earned it. */
function Headliner({ w, active }: SceneProps) {
  const beat = useBeats(active, [80, 420, 1250, 2100, 2600]);
  const ready = useFontsReady();
  const reduced = useReducedMotion();
  const [box, size] = useSize<HTMLDivElement>();
  const star = w.authors.top[0];
  const others = w.authors.top.slice(1, 5);
  const lines = useMemo(() => (ready && size.w ? justify(star.name, size) : []), [ready, size, star.name]);
  const books = useMemo(() => {
    const mine = w.books.filter((b) => key(b.author) === key(star.name));
    return [...mine].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 7);
  }, [w, star.name]);

  return (
    <SceneFrame className={`${styles.bill} ${others.length ? '' : styles.alone}`}>
      <KineticText as="h2" className={`t-headline ${styles.setup}`} text={setup(w)} play={beat >= 1} />
      <div ref={box} className={styles.name} role="heading" aria-level={3} aria-label={star.name}>
        <div aria-hidden>
          {lines.map((l, i) => (
            <KineticText
              key={l.text}
              className={`t-numeral ${styles.line}`}
              text={plain(l.text)}
              by="letter"
              effect="drop"
              stagger={0.028}
              delay={i * 0.17}
              play={beat >= 2}
              style={{ fontSize: l.size }}
            />
          ))}
        </div>
      </div>
      <Fan books={books} play={beat >= 3} reduced={reduced} />
      <div className={styles.facts}>
        <p className={`t-headline ${styles.tally}`} style={{ opacity: beat >= 3 ? 1 : 0 }}>
          <CountUp value={star.books} play={beat >= 3} duration={0.7} /> books
          {star.pages > 0 && (
            <>
              , <CountUp value={star.pages} play={beat >= 3} duration={1} /> pages
            </>
          )}
        </p>
        {others.length > 0 && (
          <div className={styles.others}>
            <Label play={beat >= 4} className={styles.also}>Also starring</Label>
            <ol>
              {others.map((a, i) => (
                <motion.li
                  key={a.name}
                  initial={{ opacity: 0, x: reduced ? 0 : -40 }}
                  animate={beat >= 4 ? { opacity: 1, x: 0 } : {}}
                  transition={{ type: 'spring', stiffness: 280, damping: 24, delay: reduced ? 0 : 0.08 + i * 0.07 }}
                >
                  <span className={styles.other}>{a.name}</span>
                  <i aria-hidden />
                  <span className={styles.n}>{a.books}<span className="sr-only"> books</span></span>
                </motion.li>
              ))}
            </ol>
          </div>
        )}
        <KineticText className={`t-body ${styles.kicker}`} text={roster(w)} play={beat >= 5} stagger={0.025} />
      </div>
    </SceneFrame>
  );
}

/** The books held like a hand of cards. */
function Fan({ books, play, reduced }: { books: WBook[]; play: boolean; reduced: boolean }) {
  const n = books.length;
  const step = n > 1 ? Math.min(14, 48 / (n - 1)) : 0;
  return (
    <div className={styles.fan} style={{ '--n': n } as React.CSSProperties}>
      {books.map((b, i) => {
        const angle = (i - (n - 1) / 2) * step;
        const open = { rotate: angle, y: '0%', opacity: 1 };
        return (
          <motion.div
            key={`${b.title}${i}`}
            className={styles.card}
            initial={reduced ? { ...open, opacity: 0 } : { rotate: 0, y: '400%', opacity: 1 }}
            animate={play ? open : {}}
            transition={reduced ? { duration: 0.3 } : { y: { type: 'spring', stiffness: 190, damping: 24, delay: i * 0.03 }, rotate: { type: 'spring', stiffness: 120, damping: 13, delay: 0.32 } }}
          >
            <BookCover book={b} avoid="moss" shadow />
          </motion.div>
        );
      })}
    </div>
  );
}

interface NameRow { names: { name: string; tone: number }[]; size: number; tight?: boolean }
const GAP = 0.42;

/** Set all the names as one block of type: every row runs the full measure, as many rows as fit. */
function wall(names: string[], w: number, h: number): NameRow[] {
  // A handful of names get the headliner treatment each, rather than a few thin lines in a big field.
  if (names.length <= 5) {
    const each = (h * 0.97) / names.length;
    return names.flatMap((name, i) => justify(name, { w, h: each }, { cls: 't-display', leading: 0.84 }).map((l) => ({ names: [{ name: l.text, tone: i % 3 }], size: l.size, tight: true })));
  }
  const ems = names.map((n) => measureEm(n));
  const lead = 1;
  let best: NameRow[] = [];
  for (let k = 1; k <= names.length; k++) {
    const ends = breakEvenly(ems, GAP, k);
    const rows = ends.map((e, r) => {
      const a = r ? ends[r - 1] : 0;
      const em = ems.slice(a, e).reduce((x, y) => x + y, 0) + GAP * (e - a - 1);
      return { size: (w * 0.985) / em, names: names.slice(a, e).map((name, i) => ({ name, tone: (a + i) % 3 })) };
    });
    const cap = Math.min(...rows.map((r) => r.size)) * 1.9;
    rows.forEach((r) => (r.size = Math.min(r.size, cap, h * 0.3)));
    const tall = rows.reduce((s, r) => s + r.size * lead, 0);
    if (tall > h && best.length) break;
    const fit = Math.min(1, h / tall);
    best = rows.map((r) => ({ ...r, size: r.size * fit }));
    if (tall > h) break;
  }
  return best;
}

function breadth(w: Wrapped): string {
  const n = w.authors.unique;
  // An "Anonymous" read twice is not a person, but it does mean the books outnumber the names.
  if (w.books.length > n) return 'and *no favorites.*';
  if (n === 1) return 'and that was *plenty.*';
  if (n <= 4) return 'and *none of them twice.*';
  if (n >= 40) return 'and you called *none of them* back.';
  return 'and *not one* of them twice.';
}

/** Nobody was read twice: the whole cast gets the poster. */
function Ensemble({ w, active }: SceneProps) {
  const beat = useBeats(active, [80, 350, 900, 1000, 2500]);
  const ready = useFontsReady();
  const reduced = useReducedMotion();
  const [box, size] = useSize<HTMLDivElement>();
  const n = w.authors.unique;
  const rows = useMemo(() => {
    if (!ready || !size.w) return [];
    const seen = new Map<string, string>();
    w.books.forEach((b) => seen.has(key(b.author)) || seen.set(key(b.author), b.author));
    const names = [...seen.values()].map((s) => (s.length > 30 ? `${s.slice(0, 29).trimEnd()}…` : s));
    const max = Math.floor((size.w * size.h) / 1900); // keeps the smallest name readable
    const shown = names.length > max ? [...names.slice(0, max - 1), `and ${names.length - max + 1} more`] : names;
    return wall(shown, size.w, size.h);
  }, [ready, size, w]);
  const s = strangers(w);
  let i = 0;

  return (
    <SceneFrame className={styles.ensemble}>
      <div className={styles.lede}>
        <KineticText as="h2" className={`t-headline ${styles.setup}`} text="Your cast this year:" play={beat >= 1} />
        <div className={styles.count} style={{ '--digits': String(n).length } as React.CSSProperties}>
          <CountUp className="t-numeral" value={n} play={beat >= 2} duration={1} />
          <KineticText as="span" className={`t-display ${styles.unit}`} text={n === 1 ? 'author,' : 'authors,'} play={beat >= 2} delay={0.3} effect="drop" by="letter" />
        </div>
        <KineticText className={`t-headline ${styles.none}`} text={breadth(w)} play={beat >= 3} delay={0.3} />
        <KineticText className={`t-body ${styles.kicker}`} text={s ?? 'No top billing. Everyone is on the poster.'} play={beat >= 5} stagger={0.025} />
      </div>
      <div ref={box} className={styles.wall}>
        {rows.map((r, ri) => (
          <div key={ri} className={`t-display ${styles.names}`} style={{ fontSize: r.size, lineHeight: r.tight ? 0.84 : undefined }}>
            {r.names.map(({ name, tone }) => {
              const at = i++;
              return (
                <motion.span
                  key={name + at}
                  className={styles[`tone${tone}`]}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: '-0.9em', rotate: at % 2 ? 7 : -7 }}
                  animate={beat >= 4 ? { opacity: 1, y: '0em', rotate: 0 } : {}}
                  transition={{ type: 'spring', stiffness: 300, damping: 19, delay: reduced ? 0 : Math.min(1.3, at * 0.05), opacity: { duration: 0.1, delay: reduced ? 0 : Math.min(1.3, at * 0.05) } }}
                >
                  {name}
                </motion.span>
              );
            })}
          </div>
        ))}
      </div>
    </SceneFrame>
  );
}
