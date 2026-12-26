import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookPile, KineticText, offsetBox, plain, SceneFrame, useBeats, useSize, type Rect } from '../../kit';
import type { WBook, Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import styles from './Intro.module.css';

/** The best-loved books first, then an even sample of the rest, up to what the stage can hold. */
function cast(w: Wrapped, max: number): WBook[] {
  const picked = new Set(w.favorites);
  const step = Math.max(1, w.books.length / max);
  for (let i = 0; i < w.books.length && picked.size < max; i += step) picked.add(Math.floor(i));
  return [...picked].slice(0, max).map((ix) => w.books[ix]);
}

/**
 * Cold open. The year stands on the floor as four slabs of type; the books of that year fall on
 * it. The numerals are real colliders, so the pile rests on the letterforms.
 */
export function Intro({ w, active }: SceneProps) {
  const beat = useBeats(active, [80, 520, 760, 1400]);
  const [stage, size] = useSize<HTMLDivElement>();
  const wall = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const [slabs, setSlabs] = useState<Rect[]>([]);
  const [ceiling, setCeiling] = useState(0);
  const wide = size.w >= size.h;
  const books = useMemo(() => cast(w, wide ? 10 : 6), [w, wide]);

  useLayoutEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => {
      const el = wall.current;
      const frame = stage.current?.closest<HTMLElement>('[data-frame]');
      if (!live || !el || !size.w || !frame) return;
      setSlabs(
        [...el.children].map((c) => {
          const b = offsetBox(c as HTMLElement, frame);
          return { ...b, x: b.x + b.w * 0.05, w: b.w * 0.9 };
        }),
      );
      const t = offsetBox(words.current!, frame);
      setCeiling(t.y + t.h + 6);
    });
    return () => {
      live = false;
    };
  }, [size.w, size.h]);

  // Each book that lands on a numeral knocks it down a little.
  const jolt = (ix: number, speed: number) =>
    wall.current?.children[ix]?.animate([{ transform: 'none' }, { transform: `translateY(${Math.min(14, speed * 1.3)}px)`, offset: 0.25 }, { transform: 'none' }], {
      duration: 260,
      easing: 'ease-out',
    });

  const nameSize = `min(var(--name-max), calc(var(--name-room) / ${Math.max(3, (w.name.length + 1) * 0.58).toFixed(2)}))`;

  return (
    <SceneFrame
      bleed={
        <div ref={stage} className={styles.stage}>
          <div ref={wall} className={`t-numeral ${styles.wall}`} aria-hidden>
            {[...String(w.year)].map((ch, i) => (
              <span key={i} className={styles.slab}>
                <KineticText as="span" text={ch} by="letter" effect="drop" play={beat >= 3} delay={i * 0.09} />
              </span>
            ))}
          </div>
        </div>
      }
      front={
        <BookPile
          books={books}
          play={beat >= 4 && slabs.length > 0}
          colliders={slabs}
          avoid="tomato"
          ceiling={ceiling}
          interval={0.1}
          spread={wide ? 0.94 : 0.8}
          coverWidth={({ w: sw, h }) => (sw >= h ? Math.min(sw * 0.076, h * 0.128) : Math.min(sw * 0.19, h * 0.088)) * (books.length < 5 ? 1.3 : 1)}
          onHit={jolt}
        />
      }
    >
      <h1 ref={words} className={styles.words}>
        <KineticText as="span" className={`t-display ${styles.name}`} by="letter" effect="stamp" text={`${plain(w.name)},`} play={beat >= 1} stagger={0.05} style={{ fontSize: nameSize }} />
        <KineticText as="span" className={`t-headline ${styles.line}`} text={`here is the *evidence.*`} play={beat >= 2} />
        <span className="sr-only">{w.year}</span>
      </h1>
    </SceneFrame>
  );
}
