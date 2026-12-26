import { motion } from 'motion/react';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { KineticText, plain, useReducedMotion } from '../kit';
import styles from './bits.module.css';

export interface NameProps {
  name: string;
  play?: boolean;
  delay?: number;
  /** Largest allowed size in px. */
  max: number;
  className?: string;
}

/** A name set as large as its box is wide. Long names shrink; they never wrap or spill. */
export function BigName({ name, play = true, delay = 0, max, className }: NameProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current!;
    const text = box.querySelector<HTMLElement>('[data-fit]')!;
    let live = true;
    const fit = () => {
      if (!live || !box.clientWidth) return;
      text.style.fontSize = '100px';
      const w = text.offsetWidth;
      text.style.fontSize = `${Math.min(max, (box.clientWidth / (w + 6)) * 100)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    void document.fonts.ready.then(fit);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [name, max]);
  return (
    <div ref={ref} className={`${styles.nameBox} ${className ?? ''}`}>
      <div data-fit className={`t-display ${styles.name}`}>
        <KineticText as="div" text={plain(name).replace(/ /g, '\u00a0')} by="letter" effect="drop" play={play} delay={delay} />
      </div>
    </div>
  );
}

/** A slip of paper laid across both sheets, for words that belong to both readers. */
export function Slip({ children, play = true, delay = 0, tilt = -1.2, className, style }: { children: ReactNode; play?: boolean; delay?: number; tilt?: number; className?: string; style?: CSSProperties }) {
  const reduced = useReducedMotion();
  const off = reduced ? { opacity: 0, rotate: tilt } : { opacity: 0, scale: 1.5, rotate: tilt - 7 };
  return (
    <motion.div
      className={`${styles.slip} ${className ?? ''}`}
      style={style}
      initial={off}
      animate={play ? { opacity: 1, scale: 1, rotate: tilt } : off}
      transition={{ type: 'spring', stiffness: 340, damping: 22, delay, opacity: { duration: 0.1, delay } }}
    >
      {children}
    </motion.div>
  );
}
