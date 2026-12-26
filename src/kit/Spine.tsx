import { memo, type CSSProperties } from 'react';
import type { CoverBook } from './covers';
import { shortTitle, widthEm } from './fitTitle';
import { hash } from './hash';
import { bookDesign, C, type ColorName } from './palette';
import styles from './Spine.module.css';

/** Spine proportions as fractions of the shelf height. A 300-page book is about 0.13 thick. */
export function spineSize(book: Pick<CoverBook, 'title' | 'pages'>): { t: number; h: number } {
  const pages = Math.max(40, Math.min(1300, book.pages ?? 280));
  return { t: 0.045 + (pages / 1000) * 0.27, h: 0.76 + ((hash(book.title) >>> 5) % 100) / 415 };
}

export interface SpineProps {
  book: CoverBook;
  /** Print the title up the spine. Leave off below ~14px of thickness or on huge shelves. */
  title?: boolean;
  avoid?: ColorName;
  className?: string;
  style?: CSSProperties;
}

/**
 * A book seen spine-on. Sized from the CSS variable --shelf-h (a length) on any ancestor, so a
 * whole shelf rescales with one property. One element (two with a title), no JS, no images.
 */
export const Spine = memo(function Spine({ book, title, avoid, className, style }: SpineProps) {
  const d = bookDesign(book.title, avoid);
  const { t, h } = spineSize(book);
  const text = shortTitle(book.title);
  return (
    <div
      className={`${styles.spine} ${styles[`d${(d.seed >>> 9) % 5}`]} ${className ?? ''}`}
      style={
        {
          '--t': t.toFixed(4),
          '--h': h.toFixed(3),
          '--s': C[d.bg],
          '--a': C[d.a],
          '--b': C[d.b],
          color: C[d.fg],
          ...style,
        } as CSSProperties
      }
    >
      {title && (
        <span className={styles.title} style={{ '--fs': Math.min(t * 0.62, (h * 0.7) / (widthEm(text) + text.split(' ').length * 0.1), 0.1).toFixed(4) } as CSSProperties}>
          {text}
        </span>
      )}
    </div>
  );
});
