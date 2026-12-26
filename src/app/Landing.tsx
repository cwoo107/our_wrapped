import { useEffect, useRef, useState } from 'react';
import { BookPile, Button, Grain, KineticText, Label, LinkButton, themeStyle, useSize } from '../kit';
import { HeroShelf } from './HeroShelf';
import { pileBooks } from './showcase';
import { useFileDrop } from './useFileDrop';
import styles from './Landing.module.css';

const EXPORT_URL = 'https://www.goodreads.com/review/import';

export interface LandingProps {
  error: string | null;
  busy: 'file' | 'demo' | null;
  onFile: (f: File) => void;
  onDemo: () => void;
  /** Compare two readers, starting with neither. */
  onDuet: () => void;
  onDismissError: () => void;
}

export function Landing({ error, busy, onFile, onDemo, onDuet, onDismissError }: LandingProps) {
  const input = useRef<HTMLInputElement>(null);
  const over = useFileDrop(onFile);
  const choose = () => input.current?.click();
  const demo = (
    <Button size="l" onClick={onDemo} disabled={busy !== null} className={styles.demo}>
      {busy === 'demo' ? 'Opening Margot’s library' : 'See a demo'}
    </Button>
  );

  return (
    <main className={styles.page}>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFile(f);
        }}
      />

      <section className={`${styles.hero} themed`} style={themeStyle({ bg: 'var(--marigold)', fg: 'var(--ink)', accent: 'var(--tomato)', accent2: 'var(--cobalt)' })}>
        <header className={styles.top}>
          <Label className={styles.brand}>Reading Wrapped</Label>
          <a className={`t-label ${styles.how}`} href="#how">How to get your export</a>
        </header>
        <KineticText as="h1" className={`t-display ${styles.headline}`} text={'Your year\nhad a *plot.*'} by="letter" effect="rise" stagger={0.028} emphasis="italic" delay={0.05} />
        <div className={styles.pitch}>
          <p className="t-body">
            Hand over your Goodreads export and get it back as a story: the binges, the droughts, the book everyone loved but you.
          </p>
          <div className={styles.actions}>
            {demo}
            <button type="button" className={styles.duet} onClick={onDuet} disabled={busy !== null}>
              Reading with someone? <span>Compare two libraries</span>
            </button>
          </div>
        </div>

        <HeroShelf parted={over}>
          <button type="button" className={`${styles.slot} ${over ? styles.over : ''}`} onClick={choose} disabled={busy !== null}>
            <span className={styles.slotRule}>
              <span className={styles.slotTitle}>{over ? 'Let go.' : busy === 'file' ? 'Reading it now.' : 'Your export goes here'}</span>
              <span className={`t-label ${styles.slotFile}`}>Drop the .csv anywhere</span>
              <span className={styles.slotCta}>Choose file</span>
            </span>
          </button>
        </HeroShelf>
        {error && !over && (
          <div className={styles.erratum} role="alert">
            <Label>Erratum</Label>
            <p>{error}</p>
            <div className={styles.erratumActions}>
              <button type="button" onClick={choose}>Try another file</button>
              <button type="button" onClick={onDismissError}>Dismiss</button>
            </div>
          </div>
        )}
        <Grain />
      </section>

      <section id="how" className={`${styles.steps} themed`} style={themeStyle({ bg: 'var(--paper)', fg: 'var(--ink)', accent: 'var(--tomato)' })}>
        <h2 className="t-display">Three steps, one of which is waiting.</h2>
        <ol>
          <li>
            <span className={`t-numeral ${styles.num}`} aria-hidden>1</span>
            <h3 className="t-headline">Ask for the file</h3>
            <p>Open the import page on the Goodreads website and press <b>Export Library</b>. The app does not have this button, so use a browser.</p>
            <LinkButton href={EXPORT_URL} target="_blank" rel="noreferrer">Open Goodreads export</LinkButton>
          </li>
          <li>
            <span className={`t-numeral ${styles.num}`} aria-hidden>2</span>
            <h3 className="t-headline">Wait a moment</h3>
            <p>A link reading <b>Your export from</b> and today’s date appears under the button. Large libraries take a few minutes. Reload if nothing shows up.</p>
          </li>
          <li>
            <span className={`t-numeral ${styles.num}`} aria-hidden>3</span>
            <h3 className="t-headline">Bring it here</h3>
            <p>Download <b>goodreads_library_export.csv</b> and drop it anywhere on this page. Only books with a finish date can be placed in a year.</p>
            <Button variant="outline" onClick={choose} disabled={busy !== null}>Choose file</Button>
          </li>
        </ol>
        <Grain />
      </section>

      <Colophon demo={demo} />
    </main>
  );
}

/** The last page: the promise about data, and a pile of books to throw around. */
function Colophon({ demo }: { demo: React.ReactNode }) {
  const [ref, { w }] = useSize<HTMLDivElement>();
  return (
    <section className={`${styles.colophon} themed`} style={themeStyle({ bg: 'var(--cobalt)', fg: 'var(--paper)', accent: 'var(--marigold)' })}>
      <div className={styles.promise}>
        <h2 className="t-display">Nobody sees your <em>shelves.</em></h2>
        <div className={styles.fine}>
          <p className="t-body">
            The file is read here, in your browser, and never uploaded. There is no account and no server keeping a copy. If you leave cover lookup on, the ISBNs, titles and authors for that year are sent to Open Library to find artwork and genres. Nothing else leaves.
          </p>
          {demo}
          <Label>The books below can be thrown</Label>
        </div>
      </div>
      <div ref={ref} className={styles.toybox}>
        <WhenSeen>{w > 0 && <BookPile books={w < 700 ? pileBooks.slice(0, 8) : pileBooks.slice(0, 14)} draggable avoid="cobalt" ceiling={10} interval={0.16} spread={0.88} coverWidth={({ w: bw }) => Math.max(80, Math.min(150, bw * 0.098))} />}</WhenSeen>
      </div>
      <footer className={`t-label ${styles.footer}`}>
        <span>Not affiliated with Goodreads</span>
        <span>Covers and genres from Open Library</span>
      </footer>
      <Grain />
    </section>
  );
}

/** Mounts its children the first time it scrolls into view, so the pile falls while someone is there. */
function WhenSeen({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} style={{ position: 'absolute', inset: 0 }}>{seen && children}</div>;
}
