import { animate } from 'motion/react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { fmtInt } from '../lib';
import { useReducedMotion } from './hooks';
import styles from './CountUp.module.css';

export interface CountUpProps {
  value: number;
  from?: number;
  play?: boolean;
  /** Seconds. */
  delay?: number;
  /** Perceived seconds until the number has arrived. */
  duration?: number;
  /** Default: 1,234. For decimals pass e.g. `(n) => n.toFixed(1)`. */
  format?: (n: number) => string;
  align?: 'left' | 'center' | 'right';
  onDone?: () => void;
  className?: string;
  style?: CSSProperties;
}

/** A number that runs up on a spring. Its box is the final width from the first frame. */
export function CountUp({
  value, from = 0, play = true, delay = 0, duration = 1.6, format = fmtInt, align = 'left', onDone, className, style,
}: CountUpProps) {
  const live = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const cb = useRef({ format, onDone });
  cb.current = { format, onDone };

  useEffect(() => {
    const el = live.current;
    if (!el) return;
    const set = (n: number) => (el.textContent = cb.current.format(n));
    if (reduced) {
      set(value);
      if (play) cb.current.onDone?.();
      return;
    }
    set(from);
    if (!play) return;
    // The spring's tail would creep through the last few units for seconds: land once it is this close.
    const near = Math.abs(value - from) * 0.002;
    const controls = animate(from, value, {
      type: 'spring',
      visualDuration: duration,
      bounce: 0,
      delay,
      onUpdate: (n) => set(Math.abs(value - n) <= near ? value : n),
      onComplete: () => {
        set(value);
        cb.current.onDone?.();
      },
    });
    return () => controls.stop();
  }, [value, from, play, delay, duration, reduced]);

  return (
    <span className={`${styles.count} ${className ?? ''}`} style={style}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden className={styles.ghost}>{format(value)}</span>
      <span aria-hidden ref={live} className={styles.live} style={{ textAlign: align }} />
    </span>
  );
}
