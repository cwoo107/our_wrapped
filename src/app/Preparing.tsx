import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Grain, themeStyle, useReducedMotion } from '../kit';
import { enrichBooks, fmtInt, type Book, type Enrichment, type EnrichProgress } from '../lib';
import styles from './Preparing.module.css';

export interface PreparingProps {
  name: string;
  year: number;
  lookup: boolean;
  books: Book[];
  onDone: (found: Record<string, Enrichment>) => void;
}

/** Long enough to enjoy, and a ceiling so a slow network never holds the story hostage. */
const MIN_MS = 2800;
const MAX_MS = 30_000;

/** Their own titles roll through the press while covers are looked up. */
export function Preparing({ name, year, lookup, books, onDone }: PreparingProps) {
  const [progress, setProgress] = useState<EnrichProgress>({ done: 0, total: books.length, current: null });
  const abort = useRef<AbortController | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const skipped = useRef<() => void>(() => undefined);

  useEffect(() => {
    let live = true;
    const ctl = new AbortController();
    abort.current = ctl;
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    // enrichBooks resolves early with partial results on abort; the race covers it not doing so.
    const stopped = new Promise<void>((r) => ctl.signal.addEventListener('abort', () => r()));
    const work = async (): Promise<Record<string, Enrichment>> => {
      if (!lookup) return {};
      try {
        return await Promise.race([
          enrichBooks(books, (p) => live && setProgress(p), ctl.signal),
          stopped.then(() => wait(800)).then(() => ({})),
        ]);
      } catch {
        return {};
      }
    };
    const ceiling = setTimeout(() => ctl.abort(), MAX_MS);
    const skip = new Promise<void>((r) => (skipped.current = r));
    void Promise.all([work(), Promise.race([wait(MIN_MS), skip])]).then(([found]) => {
      if (live) done.current(found);
    });
    return () => {
      live = false;
      clearTimeout(ceiling);
      ctl.abort();
    };
    // Runs once per mount; the parent keys this component by year.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { done: n, total } = progress;
  return (
    <main className={`${styles.page} themed`} style={themeStyle({ bg: 'var(--ink)', fg: 'var(--paper)', accent: 'var(--marigold)' })}>
      <h1 className="sr-only">Preparing {name}’s {year}</h1>
      <Reel titles={books.map((b) => b.title)} />
      <div className={styles.foot}>
        <div role="status" className={styles.count}>
          <span className={`t-numeral ${styles.num}`}>{lookup ? fmtInt(n) : fmtInt(books.length)}</span>{' '}
          <span className="t-body">
            {lookup ? <>of {fmtInt(total)} {total === 1 ? 'book' : 'books'} looked up</> : <>{books.length === 1 ? 'book' : 'books'} going to press</>}
          </span>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            abort.current?.abort();
            skipped.current();
          }}
        >
          Skip the wait
        </Button>
      </div>
      <div className={styles.bar} aria-hidden>
        <span style={{ transform: `scaleX(${lookup && total ? n / total : 1})`, transitionDuration: lookup ? undefined : `${MIN_MS}ms` }} />
      </div>
      <Grain />
    </main>
  );
}

/** Two copies of one moving column: pale on ink, and ink on a marigold bar seen only through the gate. */
function Reel({ titles }: { titles: string[] }) {
  const reduced = useReducedMotion();
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  // At least enough rows to cover the screen twice over.
  const list = useMemo(() => {
    const t = titles.length ? titles : ['Your books'];
    const n = Math.max(t.length, Math.ceil(24 / t.length) * t.length);
    return Array.from({ length: n }, (_, i) => t[i % t.length]);
  }, [titles.join('\n')]);

  useEffect(() => {
    let raf = 0, last = 0, y = 0, t = 0;
    const place = () => {
      for (const el of tracks.current) if (el) el.style.transform = `translate3d(0, calc(var(--row) * ${-(y % list.length)}), 0)`;
    };
    const frame = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      t += dt;
      // Eases up to speed, then lurches row by row like a press feeding sheets.
      const rate = reduced ? 0.7 : 5.5 * Math.min(1, t / 0.7);
      const phase = y % 1;
      y += dt * rate * (reduced ? 1 : 0.25 + 1.5 * Math.sin(Math.PI * phase) ** 2 + 0.1);
      place();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [list, reduced]);

  const column = (i: number) => (
    <div ref={(el) => void (tracks.current[i] = el)} className={styles.track}>
      {[...list, ...list].map((t, k) => <div key={k} className={styles.title}>{t}</div>)}
    </div>
  );
  return (
    <div className={styles.reel} aria-hidden>
      <div className={styles.pale}>{column(0)}</div>
      <div className={styles.gate}>{column(1)}</div>
    </div>
  );
}
