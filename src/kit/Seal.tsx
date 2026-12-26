import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import styles from './Seal.module.css';

export interface SealProps {
  children: ReactNode;
  play?: boolean;
  delay?: number;
  /** Resting angle in degrees. */
  rotate?: number;
  /** Number of points around the edge. */
  points?: number;
  /** Colors default to --accent on --ink type; override with --seal-bg / --seal-fg. */
  className?: string;
  style?: CSSProperties;
}

function burst(points: number): string {
  const p: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? 44 : 50;
    const a = (i / (points * 2)) * Math.PI * 2;
    p.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return p.join(' ');
}

/** The starburst sticker from a paperback cover ("Winner", "Now a film"). Size it with width in CSS. */
export function Seal({ children, play = true, delay = 0, rotate = -12, points = 22, className, style }: SealProps) {
  return (
    <motion.div
      className={`${styles.seal} ${className ?? ''}`}
      style={style}
      initial={{ scale: 2.2, rotate: rotate + 40, opacity: 0 }}
      animate={play ? { scale: 1, rotate, opacity: 1 } : { scale: 2.2, rotate: rotate + 40, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 19, delay, opacity: { duration: 0.08, delay } }}
    >
      <svg viewBox="0 0 100 100" aria-hidden className={styles.shape}>
        <polygon points={burst(points)} transform="translate(2.5 2.5)" fill="var(--ink)" />
        <polygon points={burst(points)} fill="var(--seal-bg, var(--accent))" />
      </svg>
      <div className={styles.text}>{children}</div>
    </motion.div>
  );
}
