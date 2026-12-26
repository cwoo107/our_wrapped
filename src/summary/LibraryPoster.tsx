import type { Wrapped } from '../lib';
import { ArchetypeCard } from '../story/scenes/ArchetypeCard';
import { plural } from './copy';
import { fit, Mark, Sheet } from './Posters';
import s from './Posters.module.css';

/** What kind of reader the year made, as their library card. */
export function LibraryPoster({ w }: { w: Wrapped }) {
  const line = `${w.name}, on file.`;
  return (
    <Sheet theme={['tomato', 'ink', 'paper', 'marigold']} className={s.lib}>
      <p className={`t-display ${s.line}`} style={{ fontSize: fit(line, 936, 150) }}>{line}</p>
      <div className={s.holder}>
        <ArchetypeCard archetype={w.archetype} name={w.name} year={w.year} width={790} />
      </div>
      <div className={s.colophon}>
        <span>{plural(w.totals.books, 'book')} in {w.year}{w.partialYear && ', so far'}</span>
        <Mark />
      </div>
    </Sheet>
  );
}
