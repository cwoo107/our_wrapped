import { useMemo, useState, type FormEvent } from 'react';
import { Preparing } from '../app/Preparing';
import { useFileDrop } from '../app/useFileDrop';
import { Button, fitShelves, Grain, KineticText, Label, plain, Spine, useSize } from '../kit';
import { booksForYear, buildWrapped, fmtInt, parseGoodreadsCsv, type Enrichment, type Library, type Wrapped } from '../lib';
import { BigName } from './bits';
import { poss } from './copy';
import styles from './Collect.module.css';

type Side = 'a' | 'b';
interface Seat { name: string; library: Library | null; error: string | null }
interface Job { a: Seat; b: Seat; year: number; lookup: boolean }
const EMPTY: Seat = { name: '', library: null, error: null };
const canDrop = matchMedia('(hover: hover)').matches;
const NOT_IT = 'That file could not be read. Look for goodreads_library_export.csv.';

const countIn = (lib: Library, year: number) => booksForYear(lib, year).length;
const books = (n: number) => `${fmtInt(n)} ${n === 1 ? 'book' : 'books'}`;
const list = (xs: (string | number)[]) => (xs.length < 2 ? String(xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** "No lookup" has to mean no ISBNs downstream either: covers are fetched by ISBN. */
const offline = (w: Wrapped): Wrapped => ({ ...w, books: w.books.map((x) => ({ ...x, isbn: null, coverId: null })) });

async function readLibrary(file: File): Promise<Library> {
  if (file.size > 40e6) throw new Error('That file is far larger than any Goodreads export. Look for goodreads_library_export.csv.');
  const lib = parseGoodreadsCsv(await file.text());
  if (!lib.years.length) throw new Error('That is a Goodreads export, but none of the books in it has a finish date, so there is no year to compare.');
  return lib;
}
async function demoLibrary(who: 'margot' | 'theo'): Promise<Library> {
  const res = await fetch(`/demo/${who}.csv`).catch(() => null);
  const text = res?.ok ? await res.text() : '';
  // A missing file comes back as the site's own HTML.
  if (!text || text.trimStart().startsWith('<')) throw new Error('The demo reader is not in today. Try again in a moment, or use a real export.');
  return parseGoodreadsCsv(text);
}

/** Why this library cannot sit next to `first`, in plain words. Null when it can. */
function mismatch(first: Wrapped, lib: Library): string | null {
  if (countIn(lib, first.year)) return null;
  const known = new Set(first.history?.years.map((y) => y.year));
  const both = lib.years.filter((y) => known.has(y)).slice(0, 3);
  const none = `No book in this file was finished in ${first.year}.`;
  if (both.length) return `${none} Both libraries do cover ${list(both)}. To compare that instead, go back, change ${poss(first.name)} year on the summary, and start the duet from there.`;
  return `${none} It covers ${list(lib.years.slice(0, 4))}${lib.years.length > 4 ? ' and earlier' : ''}, which ${poss(first.name)} library does not. Try a different file.`;
}

export function Collect({ first, onReady, onExit }: { first: Wrapped | null; onReady: (pair: { a: Wrapped; b: Wrapped }) => void; onExit: () => void }) {
  const [seats, setSeats] = useState<{ a: Seat; b: Seat }>({ a: EMPTY, b: EMPTY });
  // If reader one declined the lookup, do not quietly turn it on for reader two.
  const [lookup, setLookup] = useState(() => !first || first.books.some((x) => x.isbn !== null || x.coverId !== null));
  const [picked, setPicked] = useState<number | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const patch = (s: Side, p: Partial<Seat>) => setSeats((all) => ({ ...all, [s]: { ...all[s], ...p } }));
  const take = async (s: Side, file: File) => {
    setFailed(null);
    setBusy(true);
    try {
      const library = await readLibrary(file);
      const error = first && mismatch(first, library);
      patch(s, { library: error ? null : library, error });
    } catch (e) {
      patch(s, { library: null, error: e instanceof Error && e.message ? e.message : NOT_IT });
    } finally {
      setBusy(false);
    }
  };
  const over = useFileDrop((f) => void take(first || seats.a.library ? 'b' : 'a', f));

  const years = useMemo(() => {
    const [la, lb] = [seats.a.library, seats.b.library];
    if (!la || !lb) return null;
    return la.years.filter((y) => lb.years.includes(y)).map((year) => ({ year, a: countIn(la, year), b: countIn(lb, year) }));
  }, [seats.a.library, seats.b.library]);
  const year = first ? first.year : years?.length ? (years.find((y) => y.year === picked) ?? years.find((y) => Math.min(y.a, y.b) >= 3) ?? years[0]).year : null;
  const ready = !!seats.b.library && year !== null && (!!first || !!seats.a.library);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready) setJob({ ...seats, year: year!, lookup });
  };
  const demo = async () => {
    setFailed(null);
    setBusy(true);
    try {
      const b: Seat = { ...EMPTY, name: 'Theo', library: await demoLibrary('theo') };
      if (first) {
        if (!countIn(b.library!, first.year)) {
          return setFailed(`Theo only has finished books in ${list(b.library!.years.slice(0, 4))}, and ${poss(first.name)} story is ${first.year}. You will need a real second reader for this one.`);
        }
        return setJob({ a: EMPTY, b, year: first.year, lookup });
      }
      const a: Seat = { ...EMPTY, name: 'Margot', library: await demoLibrary('margot') };
      const y = a.library!.years.find((n) => b.library!.years.includes(n));
      if (y === undefined) throw new Error();
      setJob({ a, b, year: y, lookup });
    } catch (e) {
      setFailed((e instanceof Error && e.message) || 'The demo readers could not be loaded.');
    } finally {
      setBusy(false);
    }
  };

  if (job) {
    const names = [first?.name ?? (job.a.name.trim() || 'Reader one'), job.b.name.trim() || 'Reader two'];
    const inYear = [first ? null : job.a.library, job.b.library].flatMap((l) => (l ? booksForYear(l, job.year) : []));
    const done = (enrichment: Record<string, Enrichment>) => {
      try {
        const build = (lib: Library, name: string) => {
          const w = buildWrapped(lib, { name, year: job.year, enrichment });
          return job.lookup ? w : offline(w);
        };
        onReady({ a: first ?? build(job.a.library!, names[0]), b: build(job.b.library!, names[1]) });
      } catch (e) {
        setJob(null);
        setFailed(e instanceof Error && e.message ? e.message : 'Something in that library could not be added up.');
      }
    };
    return <Preparing name={first ? names[1] : names.join(' and ')} year={job.year} lookup={job.lookup} books={[...new Map(inYear.map((x) => [x.id, x])).values()]} onDone={done} />;
  }

  return (
    <main className={`${styles.page} ${over ? styles.over : ''}`}>
      <button type="button" className={`t-label ${styles.back}`} onClick={onExit}>{first ? `Back to ${poss(first.name)} year` : 'Back'}</button>
      <form className={styles.form} onSubmit={submit}>
        <section className={`${styles.field} ${styles.a}`}>
          {first ? <Seated w={first} /> : <Form side="a" seat={seats.a} year={year} busy={busy} onFile={(f) => void take('a', f)} onName={(name) => patch('a', { name })} title={'Whose year\ngoes *here?*'} />}
        </section>
        <section className={`${styles.field} ${styles.b}`}>
          <Form side="b" seat={seats.b} year={year} busy={busy} onFile={(f) => void take('b', f)} onName={(name) => patch('b', { name })} title={first ? `Who goes next\nto *${plain(first.name)}?*` : 'And who\ngoes *here?*'} />
        </section>
        <footer className={styles.strip}>
          {!first && years && (years.length ? (
            <fieldset className={styles.years}>
              <legend><Label>Which year</Label></legend>
              {years.slice(0, 6).map((y) => (
                <label key={y.year} className={styles.year}>
                  <input type="radio" name="duet-year" className="sr-only" checked={y.year === year} onChange={() => setPicked(y.year)} />
                  <b>{y.year}</b>
                  <small>{y.a} and {y.b}</small>
                </label>
              ))}
            </fieldset>
          ) : (
            <p role="alert" className={styles.alert}>These two libraries have no year in common: one covers {list(seats.a.library!.years.slice(0, 4))}, the other {list(seats.b.library!.years.slice(0, 4))}. Swap one of the files.</p>
          ))}
          {failed && <p role="alert" className={styles.alert}>{failed}</p>}
          <label className={styles.lookup}>
            <input type="checkbox" className="sr-only" checked={lookup} onChange={(e) => setLookup(e.target.checked)} />
            <span className={styles.box} aria-hidden><svg viewBox="0 0 24 24"><path d="M4 13.5 9.5 19 21 4.5" fill="none" stroke="currentColor" strokeWidth="4" /></svg></span>
            <span>
              <b>Look up covers and genres on Open Library</b>
              <small>Sends ISBNs, titles and authors for that year, nothing else. The {first ? 'file stays' : 'files stay'} on this device.</small>
            </span>
          </label>
          <div className={styles.go}>
            <Button type="submit" size="l" disabled={!ready || busy}>Put them side by side</Button>
            <Button variant="text" disabled={busy} onClick={() => void demo()}>{first ? 'Try it with a demo reader' : 'Try it with two demo readers'}</Button>
          </div>
        </footer>
      </form>
      <Grain />
    </main>
  );
}

function Form({ side, seat, year, busy, title, onFile, onName }: { side: Side; seat: Seat; year: number | null; busy: boolean; title: string; onFile: (f: File) => void; onName: (n: string) => void }) {
  const n = seat.library ? (year === null ? seat.library.books.filter((x) => x.dateRead).length : countIn(seat.library, year)) : 0;
  return (
    <div className={styles.seat}>
      <KineticText as="h1" className={`t-display ${styles.title}`} text={title} emphasis="italic" delay={side === 'b' ? 0.15 : 0} />
      <div className={styles.slip}>
        <label className={styles.name}>
          <Label>Reader, first name</Label>
          <input value={seat.name} onChange={(e) => onName(e.target.value)} placeholder="Their name" maxLength={20} autoComplete="off" spellCheck={false} />
        </label>
        <label className={`${styles.file} ${seat.library ? styles.has : ''}`}>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onFile(f);
            }}
          />
          <b>{seat.library ? `${books(n)} ${year === null ? 'with a finish date' : `finished in ${year}`}` : 'Choose their Goodreads export'}</b>
          <small>{seat.library ? 'Use a different file' : canDrop ? 'Or drop the .csv anywhere on this page' : 'It is the .csv file Goodreads gives you'}</small>
        </label>
        {seat.error && <p role="alert" className={styles.alert}>{seat.error}</p>}
      </div>
    </div>
  );
}

/** Reader one, already in place with their shelf. */
function Seated({ w }: { w: Wrapped }) {
  const [box, size] = useSize<HTMLDivElement>();
  const fit = useMemo(() => fitShelves(w.books, size.w, size.h, 260), [w.books, size.w, size.h]);
  return (
    <div className={styles.seated}>
      <div className={styles.words}>
        <BigName name={w.name} max={230} />
        <p className="t-headline">{books(w.totals.books)} in {w.year}</p>
      </div>
      <div ref={box} className={styles.shelves} style={{ '--shelf-h': `${fit.shelfH}px` } as React.CSSProperties} aria-hidden>
        {fit.rows.map((row, i) => (
          <div key={i} className={styles.row}>{row.map(({ book, ix }) => <Spine key={ix} book={book} avoid="tomato" title={fit.shelfH > 120} />)}</div>
        ))}
      </div>
    </div>
  );
}
