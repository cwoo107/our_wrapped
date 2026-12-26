import { motion } from 'motion/react';
import { useMemo } from 'react';
import { C, CountUp, KineticText, Label, SceneFrame, useBeats, useReducedMotion, useSize } from '../../kit';
import { genreMeta, type Genre, type Wrapped } from '../../lib';
import type { SceneProps } from '../types';
import { typeset, useFontsReady } from './AuthorsTypeset';
import styles from './Genres.module.css';

type Data = NonNullable<Wrapped['genres']>;
interface Swatch { id: string; label: string; books: number; pct: number; color: string; also: string | null }
interface Tile extends Swatch { x: number; y: number; w: number; h: number }

/** "&" stays with the word after it, so it never gets a line to itself. */
const tie = (s: string) => s.replace(/& /g, '&\u00a0');
const said = (g: Genre) => tie(genreMeta[g].label.toLowerCase());
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** One swatch per genre; whatever is too thin to print a word on shares a single block. */
function swatches(g: Data, max: number): Swatch[] {
  const all = g.breakdown.map((b) => ({ id: b.genre as string, label: tie(genreMeta[b.genre].label), books: b.books, pct: b.pct, color: genreMeta[b.genre].color, also: null }));
  let keep = all.filter((s, i) => i === 0 || (i < max && s.books / g.classified >= 0.035));
  if (all.length - keep.length === 1) keep = all;
  const tail = all.slice(keep.length);
  if (!tail.length) return keep;
  const books = tail.reduce((n, s) => n + s.books, 0);
  return [...keep, { id: 'rest', label: `${tail.length} others`, books, pct: Math.round((books / g.classified) * 100), color: C.ink, also: tail.map((s) => s.label).join(', ') }];
}

/** Squarified treemap (Bruls et al.): areas are exact, blocks stay as close to square as they can. */
function treemap(items: Swatch[], W: number, H: number): Tile[] {
  const total = items.reduce((n, s) => n + s.books, 0);
  const area = items.map((s) => (s.books / total) * W * H);
  const out: Tile[] = [];
  let x = 0, y = 0, w = W, h = H, i = 0;
  while (i < items.length) {
    const side = Math.min(w, h);
    let end = i + 1, sum = area[i];
    const worst = (s: number, a: number, b: number) => Math.max((side * side * area[a]) / (s * s), (s * s) / (side * side * area[b]));
    while (end < items.length && worst(sum + area[end], i, end) <= worst(sum, i, end - 1)) sum += area[end++];
    const thick = sum / side;
    let at = 0;
    for (let j = i; j < end; j++) {
      const len = area[j] / thick;
      out.push(w >= h ? { ...items[j], x, y: y + at, w: thick, h: len } : { ...items[j], x: x + at, y, w: len, h: thick });
      at += len;
    }
    if (w >= h) (x += thick), (w -= thick);
    else (y += thick), (h -= thick);
    i = end;
  }
  return out;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
/** Ink or paper, whichever reads better on this color. */
const typeOn = (hex: string) => (ratio(luminance(hex), luminance(C.ink)) >= ratio(luminance(hex), luminance(C.paper)) ? 'var(--ink)' : 'var(--paper)');

function headline(g: Data): string {
  const [a, b] = g.breakdown;
  const n = g.breakdown.length;
  const top = said(a.genre);
  if (!b) return `All *${top},* all year.`;
  if (a.pct >= 70) return n === 2 ? `*${cap(top)},* and a bit of ${said(b.genre)}.` : `*${cap(top)}* and a few alibis.`;
  const tied = g.breakdown.filter((x) => x.books === a.books).length;
  if (tied === n) return `An even split, ${n} ways.`;
  if (tied === 3) return `*${cap(top)},* ${said(b.genre)} and ${said(g.breakdown[2].genre)}, neck and neck.`;
  if (tied > 3) return `Nobody won. *${tied} genres* tied for first.`;
  if (tied === 2) return `A dead heat: *${top}* and ${said(b.genre)}.`;
  if (a.books * 2 >= g.classified) return `${a.books * 2 > g.classified ? 'More than half' : 'Half'} of it was *${top}.*`;
  if (g.diversity >= 78) return a.books - b.books <= 2 ? `${n} genres, and *${top}* only just in charge.` : `${n} genres, with *${top}* out in front.`;
  if (a.books >= b.books * 2) return `*${cap(top)},* twice over.`;
  return `*${cap(top)}* leads. ${cap(said(b.genre))} ${a.books - b.books <= 2 ? 'is close behind' : 'follows'}.`;
}

function kicker(g: Data): string {
  const out: string[] = [];
  const f = g.fictionPct;
  const invented = g.breakdown.filter((b) => genreMeta[b.genre].fiction).length;
  if (invented === g.breakdown.length) out.push('Every one of them was made up.');
  else if (!invented) out.push('Not one of them was made up.');
  else if (f === 100 || f === 0) out.push(f ? 'Practically all of it was made up.' : 'Practically none of it was made up.');
  else if (f >= 85) out.push(`${f}% invented. Reality got ${100 - f}%.`);
  else if (f > 55) out.push(`${f}% fiction, ${100 - f}% fact.`);
  else if (f >= 45) out.push(`Fact and fiction split you almost down the middle, ${f}% invented.`);
  else out.push(`Only ${f}% fiction. You came for the facts.`);

  const best = g.bestRated && g.breakdown.find((b) => b.genre === g.bestRated);
  if (best && best.avgRating !== null && g.breakdown.length > 1) {
    const stars = `${best.avgRating.toFixed(1)} stars on average`;
    out.push(best.genre === g.top ? `${cap(said(best.genre))} is also what you rated highest: ${stars}.` : `But you were happiest in ${said(best.genre)}: ${stars}.`);
  }
  const d = g.diversity;
  if (g.breakdown.length > 1) out.push(d >= 86 ? `Range: ${d} out of 100, and hard to shop for.` : d >= 72 ? `Range: ${d} out of 100. Few aisles left unwalked.` : d >= 45 ? `Range: ${d} out of 100.` : `Range: ${d} out of 100. You know what you like.`);
  return out.join(' ');
}

/** The year's reading as a printed color specimen: every block is exactly as big as its share. */
export function Genres({ w, active }: SceneProps) {
  const beat = useBeats(active, [60, 350, 2000, 2500]);
  const ready = useFontsReady();
  const reduced = useReducedMotion();
  const [box, { w: bw, h: bh }] = useSize<HTMLDivElement>();
  const g = w.genres;
  const tiles = useMemo(() => {
    if (!g || !ready || !bw || !bh) return [];
    const wide = bw >= bh;
    const pad = Math.max(8, Math.min(16, bw * (wide ? 0.011 : 0.025)));
    let lead = Infinity;
    return treemap(swatches(g, wide ? 10 : 8), bw, bh).map((t, i) => {
      const iw = t.w - pad * 2 - 5, ih = t.h - pad * 2 - 5;
      const figure = i === 0 ? Math.min(ih * 0.42, iw * 0.4) : 0;
      const small = Math.max(11, Math.min(15, bw * 0.013)) * 1.5; // the line that holds the percentage
      const fit = (w: number, h: number, maxLines = 3) => typeset(t.label, { w, h }, { leading: 0.94, maxLines, max: lead });
      // The percentage prints under the word, or beside it in a thin strip, or not at all in a sliver.
      let set = fit(iw, ih - (i === 0 ? figure * 0.86 + ih * 0.05 : small));
      let turn = false;
      let note = 'under' as 'under' | 'beside' | 'none';
      const consider = (next: typeof set, turned: boolean, where: typeof note, margin: number) => {
        if (next.size > set.size * margin) (set = next), (turn = turned), (note = where);
      };
      if (i > 0) {
        consider(fit(iw - 38, ih), false, 'beside', 1.25);
        consider(fit(ih - small, iw, 2), true, 'under', 1.45);
        if (set.size < 14) {
          consider(fit(iw, ih), false, 'none', 1.05);
          consider(fit(ih, iw, 2), true, 'none', 1.2);
        }
      }
      if (i === 0) lead = set.size * 1.2;
      // The names behind "9 others" print under it when there is room for all of them, on a smaller word if need be.
      let list = false;
      if (t.also && t.w > 170 && !turn) {
        const lines = Math.ceil((t.also.length * 15 * 0.5) / (iw * 0.88));
        const room = ih - 28 - lines * 15 * 1.3;
        const one = fit(iw, ih - small, 1);
        const under = (x: typeof set) => x.size * x.lines * 0.94 + 8 <= room;
        list = under(set) || under(one);
        if (list && !under(set)) set = one;
      }
      return { ...t, turn, set, list, figure, pad, note, fg: typeOn(t.color) };
    });
  }, [g, ready, bw, bh]);
  if (!g) return <SceneFrame>{null}</SceneFrame>;
  const unplaced = w.books.length - g.classified;

  return (
    <SceneFrame
      className={styles.layout}
    >
      <KineticText as="h2" className={`t-headline ${styles.headline}`} text={headline(g)} play={beat >= 1} />
        <div ref={box} className={styles.map}>
          {tiles.map((t, i) => {
            // Each block slides in from the edge it is nearest, biggest first.
            const cx = (t.x + t.w / 2) / bw - 0.5, cy = (t.y + t.h / 2) / bh - 0.5;
            const from = Math.abs(cx) > Math.abs(cy) ? { x: Math.sign(cx) * bw, y: 0 } : { x: 0, y: (Math.sign(cy) || 1) * bh * 1.3 };
            const at = reduced ? 0 : 0.11 * i;
            return (
              <motion.div
                key={t.id}
                className={styles.tile}
                style={{ left: t.x, top: t.y, width: t.w, height: t.h }}
                initial={reduced ? { opacity: 0 } : { ...from, opacity: 1 }}
                animate={beat >= 2 ? { x: 0, y: 0, opacity: 1 } : {}}
                transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 150, damping: 21, delay: at }}
              >
                <div className={styles.block} style={{ background: t.color, color: t.fg, padding: t.pad }}>
                  {i === 0 && (
                    <div className={`t-numeral ${styles.figure}`} style={{ fontSize: t.figure }}>
                      <CountUp value={t.pct} play={beat >= 2} delay={0.2} duration={1.1} />
                      <span className={styles.percent}>%</span>
                    </div>
                  )}
                  <div className={`${styles.word} ${t.turn ? styles.turn : ''}`}>
                    <KineticText className="t-display" text={t.set.text} play={beat >= 2} delay={at + 0.4} style={{ fontSize: t.set.size, lineHeight: 0.94, whiteSpace: 'nowrap', textWrap: 'nowrap' }} />
                  </div>
                  {i > 0 && t.note !== 'none' && <Label className={`${styles.pct} ${t.note === 'beside' ? styles.beside : ''}`}>{t.pct}%</Label>}
                  {t.list && <p className={styles.also}>{t.also}</p>}
                </div>
              </motion.div>
            );
          })}
        </div>
        <div className={styles.after}>
          <KineticText className="t-body" text={kicker(g)} play={beat >= 3} stagger={0.018} />
          {unplaced > 0 && <Label play={beat >= 4} className={styles.note}>{unplaced === 1 ? 'One book defied classification' : `${unplaced} books defied classification`}</Label>}
        </div>
    </SceneFrame>
  );
}
