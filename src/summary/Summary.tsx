import type { Library, Wrapped } from '../lib';
import { voiceFor } from './copy';
import { Charts, YearInWords } from './Notes';
import { Onward } from './Onward';
import { Share } from './Share';
import { Shelf } from './Shelf';
import s from './Summary.module.css';

export interface SummaryProps {
  w: Wrapped;
  /** Null when viewing someone's shared link: offer "Make your own" (onRestart) instead of years. */
  library: Library | null;
  onReplay(): void;
  onRestart(): void;
  onDuet(): void;
  onChangeYear(year: number): void;
}

/** After the film: the poster, the full shelf, the program notes, and where to go next. */
export function Summary({ w, library, onReplay, onRestart, onDuet, onChangeYear }: SummaryProps) {
  const v = voiceFor(w, library !== null);
  return (
    <main className={s.summary}>
      <Share w={w} own={v.own} onReplay={onReplay} onRestart={onRestart} />
      <YearInWords w={w} v={v} />
      <Shelf w={w} />
      <Charts w={w} v={v} />
      <Onward w={w} v={v} library={library} onReplay={onReplay} onRestart={onRestart} onDuet={onDuet} onChangeYear={onChangeYear} />
    </main>
  );
}
