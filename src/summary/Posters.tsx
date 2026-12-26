import { memo, type CSSProperties, type ReactNode } from 'react';
import { BookCover, Grain, Stars, themeStyle, type ColorName } from '../kit';
import { widthEm } from '../kit/fitTitle';
import { fmtInt, genreMeta, type WBook, type Wrapped } from '../lib';
import { useArt } from './art';
import { plural } from './copy';
import s from './Posters.module.css';

/** The covers on show, best-loved first; the export waits for these. */
export function posterBooks(w: Wrapped): WBook[] {
  const ix = w.favorites.length ? w.favorites : w.books.map((_, i) => i);
  return ix.slice(0, 6).map((i) => w.books[i]);
}

/** Largest size (px) at which one line of heavy display type fits. */
export const fit = (text: string, width: number, max: number) => Math.min(max, width / (widthEm(text) * 1.1));

const Cover = memo(function Cover({ book, width, avoid, style }: { book: WBook; width: number; avoid: ColorName; style?: CSSProperties }) {
  const art = useArt(book);
  return (
    <div className={s.cover} style={{ width, height: width * 1.5, ...style }}>
      <BookCover book={book} generated avoid={avoid} />
      {art && <img src={art} alt="" />}
      {art && <span className={s.hinge} />}
    </div>
  );
});

export function Sheet({ theme, className, children }: { theme: ColorName[]; className: string; children: ReactNode }) {
  const [bg, fg, accent, accent2] = theme.map((c) => `var(--${c})`);
  return (
    <div className={`${s.sheet} ${className} themed`} style={themeStyle({ bg, fg, accent, accent2 })}>
      {children}
      {/* Drawn at double size so the grain survives being shown on a phone. */}
      <div className={s.grain}><Grain /></div>
    </div>
  );
}

export const Mark = () => <span className={s.mark}>reading<em>wrapped</em></span>;

function figures(w: Wrapped): { n: string; label: string }[] {
  const t = w.totals;
  const out: { n: string; label: string }[] = [];
  if (t.pages > 0) out.push({ n: fmtInt(t.pages), label: t.pages === 1 ? 'page' : 'pages' });
  if (t.hours >= 1) out.push({ n: fmtInt(t.hours), label: Math.round(t.hours) === 1 ? 'hour' : 'hours' });
  if (w.ratings) out.push({ n: w.ratings.average.toFixed(1), label: 'avg. stars' });
  if (out.length < 3) out.push({ n: fmtInt(w.authors.unique), label: w.authors.unique === 1 ? 'author' : 'authors' });
  return out;
}

/** Only as strong a claim as the numbers allow. */
function genreLine(g: NonNullable<Wrapped['genres']>): string {
  const [a, b] = g.breakdown;
  if (b && a.books === b.books) return `${g.breakdown.length} genres, no clear winner`;
  return `${a.books * 2 > g.classified ? 'Mostly' : 'Top genre:'} ${genreMeta[a.genre].label}`;
}

/** A sentence you can read from across the room: Margot read 41 books in 2025. */
export function NumbersPoster({ w }: { w: Wrapped }) {
  const n = String(w.totals.books);
  const books = posterBooks(w);
  const unit = w.totals.books === 1 ? 'book' : 'books';
  const opener = `${w.name} read`;
  const figs = figures(w);
  const width = books.length >= 5 ? 268 : books.length >= 3 ? 300 : 320;
  const step = books.length > 1 ? Math.min(width * 1.04, (1080 + 70 - width) / (books.length - 1)) : 0;
  const start = (1080 - (step * (books.length - 1) + width)) / 2;
  return (
    <Sheet theme={['cobalt', 'paper', 'marigold', 'tomato']} className={s.numbers}>
      <p className={`t-display ${s.opener}`} style={{ fontSize: fit(opener, 936, 176) }}>{opener}</p>
      <p className={`t-numeral ${s.count}`} style={{ fontSize: [0, 810, 830, 580, 440][n.length] ?? 340 }}>{n}</p>
      <p className={`t-display ${s.tail}`}>
        {unit} in <em>{w.year}</em>{w.partialYear ? <small> so far</small> : '.'}
      </p>
      <div className={s.row}>
        {books.map((b, i) => (
          <Cover key={i} book={b} width={width} avoid="cobalt" style={{ position: 'absolute', left: start + i * step, bottom: 0, transform: `rotate(${[-4, 2.5, -2, 3.5, -3, 4][i]}deg)`, transformOrigin: i % 2 ? '100% 100%' : '0 100%' }} />
        ))}
      </div>
      <div className={s.base}>
        <div className={s.figures} style={{ '--size': `${Math.min(124, 800 / figs.reduce((t, f) => t + widthEm(f.n), 0)).toFixed(1)}px` } as CSSProperties}>
          {figs.map((f) => (
            <div key={f.label}>
              <b>{f.n}</b>
              <span>{f.label}</span>
            </div>
          ))}
        </div>
        <div className={s.foot}>
          <span>{w.genres ? <>{genreLine(w.genres)}<br /></> : null}{w.archetype.name}</span>
          <Mark />
        </div>
      </div>
    </Sheet>
  );
}

/** The bookshop display: covers face out, a shelf-talker clipped beside the best one. */
export function ShelfPoster({ w }: { w: Wrapped }) {
  const books = posterBooks(w);
  const [hero, ...others] = books;
  const single = books.length <= 3;
  const upper = others.slice(0, 2);
  const lower = others.slice(2);
  const whose = `${w.name}’s`;
  const HW = books.length === 3 ? 520 : single ? 560 : 440;
  const uw = books.length === 3 ? 232 : single ? 300 : 278;
  const lw = 278;
  return (
    <Sheet theme={['rose', 'ink', 'tomato', 'paper']} className={s.shelf}>
      <p className={`t-display ${s.top}`}>
        <span style={{ fontSize: fit(whose, 936, 200) }}>{whose}</span>
        <em style={{ fontSize: 200 }}>{w.favorites.length ? 'top shelf.' : `${w.year} shelf.`}</em>
      </p>
      <div className={s.board} style={{ top: books.length === 3 ? 1530 : single ? 1510 : 1190 }}>
        <Cover book={hero} width={HW} avoid="rose" style={{ position: 'absolute', left: 72, bottom: 0 }} />
        {upper.map((b, i) => (
          <Cover key={i} book={b} width={uw} avoid="rose" style={{ position: 'absolute', left: 72 + HW + 34 + i * (uw - 34), bottom: 0, transform: `rotate(${i ? 5 : -3}deg)`, transformOrigin: i ? '0 100%' : '100% 100%' }} />
        ))}
        <div className={s.talker} style={{ left: 72 + HW - 26, bottom: upper.length ? uw * 1.5 + 34 : 120, width: 1080 - 72 - HW - 26 }}>
          {hero.rating !== null ? <Stars value={hero.rating} size={42} /> : <i>On the shelf</i>}
          <strong style={{ fontSize: Math.max(30, Math.min(54, 760 / Math.sqrt(hero.title.length * 13))) }}>{hero.title}</strong>
          <span>{hero.author}</span>
        </div>
      </div>
      {lower.length > 0 && (
        <div className={s.board} style={{ top: 1664 }}>
          {lower.map((b, i) => (
            <Cover key={i} book={b} width={lw} avoid="rose" style={{ position: 'absolute', left: 72 + i * (lw + 40), bottom: 0 }} />
          ))}
        </div>
      )}
      <div className={s.colophon}>
        <span>
          {plural(w.totals.books, 'book')}{w.totals.pages > 0 && `, ${plural(w.totals.pages, 'page')}`}
          <br />
          {w.ratings ? `${w.ratings.average.toFixed(1)} stars on average, ${w.year}` : `Finished in ${w.year}`}
        </span>
        <Mark />
      </div>
    </Sheet>
  );
}
