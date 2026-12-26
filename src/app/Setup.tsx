import { useMemo, useState, type FormEvent } from 'react';
import { Button, Grain, hash, KineticText, Label, themeStyle } from '../kit';
import { fmtInt, type Library } from '../lib';
import { useFileDrop } from './useFileDrop';
import styles from './Setup.module.css';

export interface SetupChoice {
  name: string;
  year: number;
  /** Look up covers and genres on Open Library. */
  lookup: boolean;
}
export interface SetupProps {
  library: Library;
  initialName: string;
  onSubmit: (c: SetupChoice) => void;
  onBack: () => void;
  onFile: (f: File) => void;
}

const SHOWN = 8;
/** Focusing the field on a phone would throw up the keyboard over the card. */
const canHover = matchMedia('(hover: hover)').matches;

/** Newest year that is not just a stray book or two next to this reader's usual. */
function defaultYear(years: { year: number; books: number }[]): number {
  const most = Math.max(...years.map((y) => y.books));
  return (years.find((y) => y.books >= Math.min(5, most)) ?? years[0]).year;
}

export function Setup({ library, initialName, onSubmit, onBack, onFile }: SetupProps) {
  const years = useMemo(() => {
    const counts = new Map<number, number>();
    for (const b of library.books) {
      if (b.dateRead) counts.set(+b.dateRead.slice(0, 4), (counts.get(+b.dateRead.slice(0, 4)) ?? 0) + 1);
    }
    return library.years.map((year) => ({ year, books: counts.get(year) ?? 0 }));
  }, [library]);
  const [name, setName] = useState(initialName);
  const [year, setYear] = useState(() => defaultYear(years));
  const [lookup, setLookup] = useState(true);
  const [all, setAll] = useState(false);
  const over = useFileDrop(onFile);
  const total = years.reduce((s, y) => s + y.books, 0);
  const shown = all ? years : years.slice(0, SHOWN);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ name: name.trim() || 'Reader', year, lookup });
  };

  return (
    <main className={`${styles.page} themed`} style={themeStyle({ bg: 'var(--sky)', fg: 'var(--ink)', accent: 'var(--cobalt)', accent2: 'var(--tomato)' })}>
      <div className={styles.found}>
        <KineticText
          as="h1"
          className={`t-display ${styles.headline}`}
          text={`Found *${fmtInt(total)}* ${total === 1 ? 'book' : 'books'} across *${years.length}* ${years.length === 1 ? 'year.' : 'years.'}`}
          emphasis="italic"
        />
        {library.undatedRead > 0 && (
          <p className="t-body">
            {library.undatedRead === 1 ? 'One more is marked read with no finish date, so it sits this out.' : `Another ${fmtInt(library.undatedRead)} are marked read with no finish date, so they sit this out.`}
          </p>
        )}
        <Button variant="text" onClick={onBack}>Use a different file</Button>
      </div>

      <form className={`${styles.card} ${over ? styles.over : ''}`} onSubmit={submit}>
        <span className={styles.hole} aria-hidden />
        <div className={styles.field}>
          <label htmlFor="reader"><Label>Borrower, first name</Label></label>
          <input id="reader" className={styles.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={20} autoComplete="given-name" autoFocus={canHover} spellCheck={false} />
        </div>

        <fieldset className={styles.field}>
          <legend><Label>Which year</Label></legend>
          <div className={styles.years} style={{ '--cols': Math.min(4, years.length) } as React.CSSProperties}>
            {shown.map((y) => (
              <label key={y.year} className={styles.year} style={{ '--tilt': `${((hash(String(y.year)) % 60) - 30) / 10}deg` } as React.CSSProperties}>
                <input type="radio" name="year" value={y.year} checked={y.year === year} onChange={() => setYear(y.year)} className="sr-only" />
                <span className={styles.yearNum}>{y.year}</span>
                <span className={styles.yearCount}>{fmtInt(y.books)} {y.books === 1 ? 'book' : 'books'}</span>
              </label>
            ))}
          </div>
          {years.length > SHOWN && (
            <button type="button" className={styles.more} onClick={() => setAll((v) => !v)}>
              {all ? 'Show recent years only' : `Show ${years.length - SHOWN} earlier ${years.length - SHOWN === 1 ? 'year' : 'years'}`}
            </button>
          )}
        </fieldset>

        <label className={styles.lookup}>
          <input type="checkbox" className="sr-only" checked={lookup} onChange={(e) => setLookup(e.target.checked)} />
          <span className={styles.box} aria-hidden>
            <svg viewBox="0 0 24 24"><path d="M4 13.5 9.5 19 21 4.5" fill="none" stroke="currentColor" strokeWidth="4" /></svg>
          </span>
          <span>
            <b>Look up covers and genres on Open Library</b>
            <small>Sends ISBNs, titles and authors for this year, nothing else. Without it we print our own covers.</small>
          </span>
        </label>

        <Button type="submit" size="l" className={styles.go}>Tell me the story of {year}</Button>
      </form>
      <Grain />
    </main>
  );
}
