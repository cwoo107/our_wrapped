import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { BookCover, bookDesign, C, Grain, Stars, themeStyle, type ColorName } from '../kit';
import { fmtInt, fmtYear, genreMeta, MONTHS, type WBook, type Wrapped } from '../lib';
import { fmtDay, monthOf, plural, word } from './copy';
import s from './Shelf.module.css';

/** One field per month, hot against cold, so the year scrolls past as a run of printed sheets. */
const FIELDS: [ColorName, ColorName, ColorName][] = [
  ['sky', 'ink', 'cobalt'],
  ['plum', 'paper', 'rose'],
  ['rose', 'ink', 'tomato'],
  ['moss', 'paper', 'marigold'],
  ['marigold', 'ink', 'tomato'],
  ['cobalt', 'paper', 'marigold'],
  ['tomato', 'ink', 'paper'],
  ['sky', 'ink', 'cobalt'],
  ['paper', 'ink', 'tomato'],
  ['plum', 'paper', 'marigold'],
  ['jade', 'ink', 'paper'],
  ['rose', 'ink', 'tomato'],
];

interface Band {
  from: number;
  to: number;
  books: { book: WBook; ix: number }[];
}

/** Months in order; neighbors with nothing in them share one thin band. */
function bandsOf(w: Wrapped): Band[] {
  const out: Band[] = [];
  const last = w.partialYear ? monthOf(w.books[w.books.length - 1]) : 11;
  for (let m = 0; m <= last; m++) {
    const books = w.books.flatMap((book, ix) => (monthOf(book) === m ? [{ book, ix }] : []));
    const prev = out[out.length - 1];
    if (!books.length && prev && !prev.books.length) prev.to = m;
    else out.push({ from: m, to: m, books });
  }
  return out;
}

export function Shelf({ w }: { w: Wrapped }) {
  const bands = useMemo(() => bandsOf(w), [w]);
  const root = useRef<HTMLDivElement>(null);
  // Fewer books, bigger covers.
  const n = w.books.length;
  const size = n <= 60 ? 'clamp(120px, 12.4vw, 200px)' : n <= 130 ? 'clamp(104px, 9.6vw, 160px)' : 'clamp(92px, 7.6vw, 130px)';
  const small = n <= 60 ? '96px' : n <= 130 ? '78px' : '62px';
  const [open, setOpen] = useState<{ ix: number; el: HTMLElement; pinned: boolean } | null>(null);

  const show = useCallback((ix: number, el: HTMLElement, pinned: boolean) => {
    setOpen((o) => (pinned && o?.pinned && o.ix === ix ? null : o?.pinned && !pinned ? o : { ix, el, pinned }));
  }, []);
  const leave = useCallback(() => setOpen((o) => (o?.pinned ? o : null)), []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const down = (e: PointerEvent) => !(e.target as Element).closest?.('[data-book]') && setOpen(null);
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', down);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', down);
    };
  }, [open]);

  return (
    <div ref={root} className={s.shelf} style={{ '--book': size, '--book-m': small } as CSSProperties}>
      {bands.map((b) => {
        const [bg, fg, accent] = FIELDS[b.from];
        const empty = !b.books.length;
        const pages = b.books.reduce((t, x) => t + (x.book.pages ?? 0), 0);
        const span = b.to - b.from + 1;
        const name = span === 1 ? MONTHS[b.from] : span === 2 ? `${MONTHS[b.from]} and ${MONTHS[b.to]}` : `${MONTHS[b.from]} to ${MONTHS[b.to]}`;
        return (
          <section key={b.from} className={`${s.band} ${empty ? s.empty : ''} themed`} style={themeStyle({ bg: `var(--${bg})`, fg: `var(--${fg})`, accent: `var(--${accent})` })}>
            <header className={s.month}>
              <h3 className="t-display">{name}</h3>
              <p>{empty ? (span === 1 ? 'Nothing finished.' : `Nothing finished for ${word(span)} months.`) : `${plural(b.books.length, 'book')}${pages ? `, ${plural(pages, 'page')}` : ''}`}</p>
            </header>
            {!empty && (
              <ul className={s.books}>
                {b.books.map(({ book, ix }) => (
                  <Item key={ix} book={book} ix={ix} avoid={bg} on={open?.ix === ix} show={show} leave={leave} />
                ))}
              </ul>
            )}
            <Grain />
          </section>
        );
      })}
      {open && <Slip key={open.ix} book={w.books[open.ix]} at={open.el} root={root.current!} />}
    </div>
  );
}

/** Covers are built only as they come near the screen; until then a book is one flat color. */
let watcher: IntersectionObserver | null = null;
const waiting = new WeakMap<Element, () => void>();
function whenNear(el: Element, cb: () => void) {
  watcher ??= new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      waiting.get(e.target)?.();
      watcher!.unobserve(e.target);
    }),
    { rootMargin: '700px 0px' },
  );
  waiting.set(el, cb);
  watcher.observe(el);
  return () => watcher!.unobserve(el);
}

export function LazyCover({ book, avoid }: { book: WBook; avoid: ColorName }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => whenNear(ref.current!, () => setNear(true)), []);
  return (
    <div ref={ref} className={s.lazy} style={{ background: C[bookDesign(book.title, avoid).bg] }}>
      {near && <BookCover book={book} avoid={avoid} />}
    </div>
  );
}

interface ItemProps {
  book: WBook;
  ix: number;
  avoid: ColorName;
  on: boolean;
  show(ix: number, el: HTMLElement, pinned: boolean): void;
  leave(): void;
}

const Item = memo(function Item({ book, ix, avoid, on, show, leave }: ItemProps) {
  const label = [
    `${book.title} by ${book.author}`,
    book.rating !== null ? `${book.rating} of 5 stars` : 'not rated',
    book.pages ? plural(book.pages, 'page') : '',
    `finished ${fmtDay(book.dateRead)}`,
  ].filter(Boolean).join(', ');
  return (
    <li className={s.item}>
      <button
        type="button"
        data-book
        aria-label={label}
        className={`${s.book} ${on ? s.on : ''}`}
        onPointerEnter={(e) => e.pointerType === 'mouse' && show(ix, e.currentTarget, false)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && leave()}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && show(ix, e.currentTarget, false)}
        onBlur={leave}
        onClick={(e) => show(ix, e.currentTarget, true)}
      >
        <LazyCover book={book} avoid={avoid} />
      </button>
      <span className={s.edge} aria-hidden>
        {book.rating !== null && [...Array(book.rating)].map((_, i) => <Star key={i} />)}
      </span>
    </li>
  );
});

const Star = () => (
  <svg viewBox="0 0 20 19" className={s.star}><path d="M10 .9 12.6 7l6.6.5-5 4.4 1.6 6.6L10 15l-5.7 3.5 1.5-6.6-5-4.4L7.4 7Z" /></svg>
);

/** The slip that slides out of a book: title, author, pages, date. */
function Slip({ book, at, root }: { book: WBook; at: HTMLElement; root: HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const b = at.getBoundingClientRect(), r = root.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.max(12, Math.min(r.width - w - 12, b.left - r.left + b.width / 2 - w / 2));
    const above = b.top - h - 22 > 8;
    setPos({ x, y: (above ? b.top - h - 22 : b.bottom + 34) - r.top });
  }, [at, root]);
  return (
    <div ref={ref} className={s.slip} aria-hidden style={{ left: pos?.x ?? 0, top: pos?.y ?? 0, visibility: pos ? 'visible' : 'hidden' }}>
      <strong>{book.title}</strong>
      <span>{book.author}</span>
      {book.rating !== null && <Stars value={book.rating} size={18} />}
      <dl>
        <div><dt>Finished</dt><dd>{fmtDay(book.dateRead)}</dd></div>
        {book.pages !== null && <div><dt>Pages</dt><dd>{fmtInt(book.pages)}</dd></div>}
        {book.pubYear !== null && <div><dt>Published</dt><dd>{fmtYear(book.pubYear)}</dd></div>}
        {book.avg !== null && <div><dt>Goodreads</dt><dd>{book.avg.toFixed(2)}</dd></div>}
      </dl>
      {(book.genre || book.reread) && <p>{[book.genre && genreMeta[book.genre].label, book.reread && 'read before'].filter(Boolean).join(', ')}</p>}
    </div>
  );
}
