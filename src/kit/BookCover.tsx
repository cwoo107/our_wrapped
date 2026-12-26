import { memo, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { knownCover, resolveCover, type CoverBook } from './covers';
import { fitTitle, shortTitle } from './fitTitle';
import { MotifArt } from './Motifs';
import { bookDesign, C, type ColorName, type CoverLayout } from './palette';
import styles from './BookCover.module.css';

export interface BookCoverProps {
  book: CoverBook;
  /** Any CSS length; height follows at 2:3. Default 100% of the parent. */
  width?: string | number;
  /** Hard offset shadow. */
  shadow?: boolean;
  /** Skip the lookup and always print our own cover. */
  generated?: boolean;
  /** Color of the field behind it, so a generated cover never blends in. */
  avoid?: ColorName;
  className?: string;
  style?: CSSProperties;
}

/**
 * A book, face out, in a fixed 2:3 box. The generated cover is always underneath, so while art is
 * loading (or if none exists) you see a finished paperback, never a gap or a broken image.
 */
export const BookCover = memo(function BookCover({ book, width = '100%', shadow, generated, avoid, className, style }: BookCoverProps) {
  const [src, setSrc] = useState<string | null>(() => (generated ? null : (knownCover(book) ?? null)));
  useEffect(() => {
    let live = true;
    if (generated) setSrc(null);
    else {
      setSrc(knownCover(book) ?? null);
      void resolveCover(book).then((u) => live && setSrc(u));
    }
    return () => {
      live = false;
    };
  }, [book.isbn, book.coverId, book.title, generated]);

  return (
    <div
      role="img"
      aria-label={`${book.title} by ${book.author}`}
      className={`${styles.cover} ${shadow ? styles.shadow : ''} ${className ?? ''}`}
      style={{ width, ...style }}
    >
      <GeneratedCover title={book.title} author={book.author} avoid={avoid} />
      {src && <img className={styles.art} src={src} alt="" crossOrigin="anonymous" draggable={false} />}
      <span className={styles.hinge} />
    </div>
  );
});

/** Title box per layout, in % of cover width (the cover is 100 x 150). */
const TITLE_BOX: Record<CoverLayout, { w: number; h: number; max: number; leading: number }> = {
  poster: { w: 82, h: 52, max: 25, leading: 0.94 },
  plate: { w: 82, h: 41, max: 21, leading: 0.96 },
  bands: { w: 80, h: 42, max: 19, leading: 1 },
  frame: { w: 70, h: 46, max: 18, leading: 1 },
  type: { w: 84, h: 104, max: 38, leading: 0.88 },
};

const GeneratedCover = memo(function GeneratedCover({ title, author, avoid }: { title: string; author: string; avoid?: ColorName }) {
  const d = useMemo(() => bookDesign(title, avoid), [title, avoid]);
  const text = shortTitle(title);
  const box = TITLE_BOX[d.layout];
  const fit = useMemo(() => fitTitle(text, box.w, box.h, box.max, 7, box.leading), [text, box]);
  return (
    <div
      aria-hidden
      className={`${styles.made} ${styles[d.layout]}`}
      style={{ background: C[d.bg], color: C[d.fg], '--a': C[d.a], '--b': C[d.b] } as CSSProperties}
    >
      {d.layout !== 'type' && (
        <div className={styles.motif}>
          <MotifArt motif={d.motif} seed={d.seed} a={C[d.a]} b={C[d.b]} fg={C[d.fg]} />
        </div>
      )}
      <div className={styles.title} style={{ fontSize: `${fit.size}cqw`, lineHeight: box.leading }}>
        <span style={{ WebkitLineClamp: fit.lines, fontStyle: d.seed % 5 === 0 ? 'italic' : undefined }}>{text}</span>
      </div>
      <div className={styles.author}><span>{author}</span></div>
    </div>
  );
});
