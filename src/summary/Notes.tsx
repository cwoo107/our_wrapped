import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { bookDesign, C, Grain, Stars, themeStyle, type ColorName } from '../kit';
import { fmtInt, genreMeta, MONTHS, type WBook, type Wrapped } from '../lib';
import {
  authorsTitle, crowdNote, DAY_LETTERS, facts, genresNote, genresTitle, historyNote, historyTitle, monthOf, monthsTitle, plural, ratingsTitle,
  timeNote, timeTitle, weekdayTitle, yearInWords, type Voice,
} from './copy';
import { Rich } from './Rich';
import { LazyCover } from './Shelf';
import s from './Notes.module.css';

const field = (bg: ColorName, fg: ColorName, accent: ColorName, accent2: ColorName = accent) =>
  themeStyle({ bg: `var(--${bg})`, fg: `var(--${fg})`, accent: `var(--${accent})`, accent2: `var(--${accent2})` });

/** The year in a paragraph, then the records in a ledger. */
export function YearInWords({ w, v }: { w: Wrapped; v: Voice }) {
  return (
    <section className={`${s.words} themed`} style={field('cobalt', 'paper', 'marigold')}>
      <h2 className={s.para}>{yearInWords(w, v).map((t, i) => <span key={i}><Rich as="span" text={t} /> </span>)}</h2>
      <dl className={s.ledger}>
        {facts(w).map((f) => (
          <div key={f.label}>
            <dt className="t-label">{f.label}</dt>
            <dd>{f.value}</dd>
            <dd className={s.note}>{f.note}</dd>
          </div>
        ))}
      </dl>
      <Grain />
    </section>
  );
}

function Page({ theme, title, note, wide, children }: { theme: CSSProperties; title: string; note?: string | null; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`${s.page} ${wide ? s.wide : ''} themed`} style={theme}>
      <div className={s.head}>
        <Rich as="h2" className="t-display" text={title} />
        {note && <p>{note}</p>}
      </div>
      <div className={s.chart}>{children}</div>
      <Grain />
    </section>
  );
}

/** The charts. Sections whose data is missing are left out, and what remains fills the row. */
export function Charts({ w, v }: { w: Wrapped; v: Voice }) {
  const hist = w.history && w.history.years.length > 1;
  return (
    <>
      <Page wide theme={field('paper', 'ink', 'tomato', 'cobalt')} title={monthsTitle(w)} note={w.totals.booksWithPages > 0 ? 'Every block is a book, as thick as it was long.' : 'Every block is a book.'}>
        <Piles w={w} />
        <Weekdays w={w} v={v} />
      </Page>
      <div className={s.spread}>
        {w.ratings && <Page theme={field('jade', 'ink', 'paper')} title={ratingsTitle(w)} note={crowdNote(w, v)}><Ratings w={w} /></Page>}
        {w.genres && <Page theme={field('ink', 'paper', 'marigold')} title={genresTitle(w)} note={genresNote(w)}><Genres w={w} /></Page>}
      </div>
      <div className={s.spread}>
        {w.time && <Page theme={field('sky', 'ink', 'cobalt')} title={timeTitle(w)} note={timeNote(w)}><Eras w={w} /></Page>}
        {w.authors.top.length > 0 && <Page theme={field('moss', 'paper', 'marigold')} title={authorsTitle(w, v)}><Authors w={w} /></Page>}
      </div>
      {hist && <Page wide theme={field('tomato', 'ink', 'paper')} title={historyTitle(w, v)} note={historyNote(w)}><Years w={w} /></Page>}
    </>
  );
}

const thick = (b: WBook) => Math.max(60, Math.min(1400, b.pages ?? 280));

/** Twelve piles of books lying flat, one per month. */
function Piles({ w }: { w: Wrapped }) {
  const piles = useMemo(() => MONTHS.map((_, m) => w.books.filter((b) => monthOf(b) === m)), [w]);
  const max = Math.max(...piles.map((p) => p.reduce((t, b) => t + thick(b), 0)));
  // Three books should not turn into three towers.
  const full = Math.max(max, 1500);
  return (
    <div className={s.piles} role="img" aria-label={`Books per month: ${piles.map((p, m) => `${MONTHS[m]} ${p.length}`).join(', ')}`}>
      {piles.map((p, m) => (
        <div key={m} className={s.pile}>
          <div className={s.stack}>
            {p.length > 0 && <b>{p.length}</b>}
            {[...p].reverse().map((b, i) => {
              const d = bookDesign(b.title, 'paper');
              return <i key={i} title={b.title} style={{ height: `${(thick(b) / full) * 100}%`, background: C[d.bg], marginInline: `${d.seed % 9}% ${(d.seed >>> 4) % 9}%`, '--band': C[d.a] } as CSSProperties} />;
            })}
          </div>
          <span className="t-label"><abbr title={MONTHS[m]}>{MONTHS[m].slice(0, 3)}</abbr></span>
        </div>
      ))}
    </div>
  );
}

function Weekdays({ w, v }: { w: Wrapped; v: Voice }) {
  const title = weekdayTitle(w, v);
  if (!title) return null;
  const d = w.rhythm.weekdays;
  const max = Math.max(...d);
  return (
    <div className={s.weekdays}>
      <h3 className="t-headline">{title}</h3>
      <ol aria-label="Books finished by weekday, Monday first">
        {d.map((n, i) => (
          <li key={i}>
            <b>{n}</b>
            <i style={{ '--p': n / max } as CSSProperties} className={n === max ? s.top : ''} />
            <span className="t-label">{DAY_LETTERS[i]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Bar({ share, color }: { share: number; color?: string }) {
  return <span className={s.track}><i style={{ width: `${share * 100}%`, background: color }} /></span>;
}

function Ratings({ w }: { w: Wrapped }) {
  const d = w.ratings!.distribution;
  const max = Math.max(...d);
  return (
    <ul className={`${s.bars} ${s.ratings}`}>
      {[5, 4, 3, 2, 1].map((n) => (
        <li key={n}>
          <Stars value={n} size={18} />
          <Bar share={d[n - 1] / max} />
          <b>{d[n - 1]}</b>
        </li>
      ))}
    </ul>
  );
}

function Genres({ w }: { w: Wrapped }) {
  const all = w.genres!.breakdown;
  const shown = all.length > 9 ? all.slice(0, 8) : all;
  const rest = all.slice(shown.length);
  const max = all[0].books;
  return (
    <ul className={`${s.bars} ${s.genres}`}>
      {shown.map((g) => (
        <li key={g.genre}>
          <span>{genreMeta[g.genre].label}</span>
          <Bar share={g.books / max} color={genreMeta[g.genre].color} />
          <b>{g.books}</b>
        </li>
      ))}
      {rest.length > 0 && (
        <li>
          <span>{rest.length} others</span>
          <Bar share={Math.min(1, rest.reduce((t, g) => t + g.books, 0) / max)} color="var(--paper)" />
          <b>{rest.reduce((t, g) => t + g.books, 0)}</b>
        </li>
      )}
    </ul>
  );
}

function Eras({ w }: { w: Wrapped }) {
  const e = w.time!.eras;
  const max = Math.max(...e.map((x) => x.books));
  return (
    <ul className={`${s.bars} ${s.eras}`}>
      {e.map((x) => (
        <li key={x.label}>
          <span>{x.label}</span>
          <Bar share={x.books / max} />
          <b>{x.books}</b>
        </li>
      ))}
    </ul>
  );
}

function Authors({ w }: { w: Wrapped }) {
  return (
    <ol className={s.authors}>
      {w.authors.top.map((a) => {
        const books = w.books.filter((b) => b.author === a.name);
        return (
          <li key={a.name}>
            <div>
              <strong>{a.name}</strong>
              <span>{plural(a.books, 'book')}{a.pages > 0 && `, ${plural(a.pages, 'page')}`}{a.avgRating !== null && `, ${a.avgRating.toFixed(1)} stars`}</span>
            </div>
            <div className={s.minis} aria-hidden>
              {books.slice(0, 5).map((b, i) => <div key={i}><LazyCover book={b} avoid="moss" /></div>)}
              {books.length > 5 && <em>+{books.length - 5}</em>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Years({ w }: { w: Wrapped }) {
  const ys = w.history!.years.slice(-24);
  const max = Math.max(...ys.map((y) => y.books));
  return (
    <ol className={`${s.years} ${ys.length > 9 ? s.many : ''}`}>
      {ys.map((y) => (
        <li key={y.year} className={y.year === w.year ? s.now : ''} aria-label={`${y.year}: ${plural(y.books, 'book')}`}>
          <b>{fmtInt(y.books)}</b>
          <i style={{ '--p': y.books / max } as CSSProperties} />
          <span className="t-label">{ys.length > 9 ? <>’{String(y.year).slice(2)}</> : y.year}</span>
        </li>
      ))}
    </ol>
  );
}
