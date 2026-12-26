import { useMemo } from 'react';
import { Button, Grain, Label, Spine, themeStyle } from '../kit';
import { booksForYear, type Library, type Wrapped } from '../lib';
import { plural, type Voice } from './copy';
import s from './Onward.module.css';

export interface OnwardProps {
  w: Wrapped;
  v: Voice;
  library: Library | null;
  onReplay(): void;
  onRestart(): void;
  onDuet(): void;
  onChangeYear(year: number): void;
}

export function Onward({ w, v, library, onReplay, onRestart, onDuet, onChangeYear }: OnwardProps) {
  const years = library?.years ?? [];
  const counts = useMemo(() => new Map(library?.years.map((y) => [y, booksForYear(library, y).length])), [library]);
  const mine = w.books.slice(0, 16);
  const ghosts = w.books.length > 5 ? w.books.slice(0, 16) : [];

  return (
    <>
      <section className={`${s.duet} themed`} style={themeStyle({ bg: 'var(--rose)', fg: 'var(--ink)', accent: 'var(--tomato)', accent2: 'var(--paper)' })}>
        <div className={s.pitch}>
          <h2 className="t-display">Now find a <em>second reader.</em></h2>
          <div>
            <p className="t-body">
              {v.own
                ? 'Put your year next to a friend’s: the books you both read, the ones you disagree about, a taste score, and one book each to hand over.'
                : `Put your year next to ${w.name}’s: the books you both read, the ones you disagree about, a taste score, and one book each to hand over.`}
            </p>
            <Button size="l" onClick={onDuet}>{v.own ? 'Compare with a friend' : `Compare with ${w.name}`}</Button>
          </div>
        </div>
        <div className={s.rack} aria-hidden>
          <div className={s.half}>
            <Label className={s.tag}>{w.name}</Label>
            {mine.map((b, i) => <Spine key={i} book={b} avoid="rose" title />)}
          </div>
          <div className={`${s.half} ${s.ghosts}`}>
            <Label className={s.tag}>{v.own ? 'Your friend' : 'You'}</Label>
            {(ghosts.length ? ghosts : [...mine, ...mine, ...mine]).map((b, i) => <Spine key={i} book={{ ...b, title: `${b.title}${i}`, pages: 180 + ((i * 137) % 420) }} avoid="rose" className={s.ghost} />)}
          </div>
        </div>
        <Grain />
      </section>

      <section className={`${s.end} themed`} style={themeStyle({ bg: 'var(--ink)', fg: 'var(--paper)', accent: 'var(--marigold)', accent2: 'var(--tomato)' })}>
        {years.length > 1 && (
          <div className={s.other}>
            <h2 className="t-headline">Other years on file</h2>
            <ul className={years.length > 8 ? s.dense : ''}>
              {years.map((y) => (
                <li key={y}>
                  <button type="button" onClick={() => onChangeYear(y)} disabled={y === w.year} aria-current={y === w.year || undefined}>
                    <b>{y}</b>
                    <span>{y === w.year ? 'this one' : plural(counts.get(y) ?? 0, 'book')}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className={s.last}>
          <Button size="l" onClick={v.own ? onReplay : onRestart}>{v.own ? 'Replay the story' : 'Make your own'}</Button>
          <Button size="l" variant="outline" onClick={v.own ? onRestart : onReplay}>{v.own ? 'Use a different file' : 'Replay the story'}</Button>
        </div>
        <footer className={`t-label ${s.footer}`}>
          <span>Not affiliated with Goodreads</span>
          <span>Covers and genres from Open Library</span>
        </footer>
        <Grain />
      </section>
    </>
  );
}
