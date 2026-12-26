import { motion, type Transition, type Variants } from 'motion/react';
import { Fragment, useMemo, type CSSProperties, type ElementType } from 'react';
import { useReducedMotion } from './hooks';
import styles from './KineticText.module.css';

export interface KineticTextProps {
  /** Wrap emphasis in asterisks: "You read *58* books". `\n` breaks the line. */
  text: string;
  as?: ElementType;
  by?: 'word' | 'letter';
  /** rise: up out of a slot. drop: falls in with weight. stamp: slammed on from above. */
  effect?: 'rise' | 'drop' | 'stamp';
  /** Hold until true (pair with useBeats). */
  play?: boolean;
  /** Seconds before the first piece moves. */
  delay?: number;
  /** Seconds between pieces. Defaults: 0.06 per word, 0.035 per letter. */
  stagger?: number;
  /** How *emphasis* is drawn. Default: italic in --accent. 'italic' keeps the text color. */
  emphasis?: 'accent' | 'italic';
  className?: string;
  style?: CSSProperties;
}

/** Escape user data (names, titles) before placing it inside `text`. */
export const plain = (s: string) => s.replace(/\*/g, '\u2217');

type Piece = { t: string; em: boolean };

/** "a *b c*" -> lines of words, each word a list of styled runs (so "*May*," stays one word). */
function parse(text: string): Piece[][][] {
  let em = false;
  return text.split('\n').map((line) =>
    line
      .split(/ +/)
      .filter(Boolean)
      .map((word) => {
        const runs: Piece[] = [];
        word.split('*').forEach((t, i) => {
          if (i > 0) em = !em;
          if (t) runs.push({ t, em });
        });
        return runs;
      }),
  );
}

const spring: Transition = { type: 'spring', stiffness: 260, damping: 20, mass: 0.9 };
const EFFECTS: Record<NonNullable<KineticTextProps['effect']>, Variants> = {
  // Tall letters can poke into the slot while they wait, so they are also invisible until they move.
  rise: { off: { y: '112%', rotate: 5, opacity: 0 }, on: { y: '0%', rotate: 0, opacity: 1 } },
  drop: { off: { y: '-1.4em', rotate: -9, opacity: 0 }, on: { y: '0em', rotate: 0, opacity: 1 } },
  stamp: { off: { scale: 1.9, rotate: -6, opacity: 0 }, on: { scale: 1, rotate: 0, opacity: 1 } },
};
const FADE: Variants = { off: { opacity: 0 }, on: { opacity: 1 } };

/** Text that physically arrives, by word or by letter, on a spring. Screen readers get plain text. */
export function KineticText({
  text, as: Tag = 'p', by = 'word', effect = 'rise', play = true, delay = 0, stagger, emphasis = 'accent', className, style,
}: KineticTextProps) {
  const reduced = useReducedMotion();
  const lines = useMemo(() => parse(text), [text]);
  const gap = reduced ? 0 : (stagger ?? (by === 'word' ? 0.06 : 0.035));
  const variants = reduced ? FADE : EFFECTS[effect];
  let n = 0;
  const piece = (content: React.ReactNode, key: React.Key) => {
    const i = n++;
    const inner = (
      <motion.span
        className={styles.piece}
        variants={variants}
        initial="off"
        animate={play ? 'on' : 'off'}
        transition={reduced ? { duration: 0.3, delay } : { ...spring, delay: delay + i * gap, opacity: { duration: effect === 'rise' ? 0.01 : 0.12, delay: delay + i * gap } }}
      >
        {content}
      </motion.span>
    );
    return (
      <span key={key} className={effect === 'rise' && !reduced ? styles.slot : styles.open}>
        {inner}
      </span>
    );
  };
  const run = (p: Piece, content: string, key: React.Key) =>
    p.em ? <em key={key} className={emphasis === 'accent' ? styles.accent : styles.italic}>{content}</em> : <Fragment key={key}>{content}</Fragment>;

  return (
    <Tag className={className} style={style}>
      <span className="sr-only">{text.replace(/\*/g, '').replace(/\n/g, ' ')}</span>
      <span aria-hidden>
        {lines.map((words, li) => (
          <Fragment key={li}>
            {li > 0 && <br />}
            {words.map((runs, wi) => (
              <Fragment key={wi}>
                {wi > 0 && ' '}
                {by === 'word' ? (
                  piece(runs.map((r, ri) => run(r, r.t, ri)), wi)
                ) : (
                  <span className={styles.word}>
                    {runs.flatMap((r, ri) => [...r.t].map((ch, ci) => piece(run(r, ch, 0), `${ri}-${ci}`)))}
                  </span>
                )}
              </Fragment>
            ))}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
