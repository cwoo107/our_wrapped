import { motion } from 'motion/react';
import { useId } from 'react';

export interface StarsProps {
  /** 0-5, halves and fractions allowed. */
  value: number;
  /** Any CSS length. Default 1em. */
  size?: string | number;
  /** Pass a boolean to pop the stars in one by one. */
  play?: boolean;
  delay?: number;
  className?: string;
}

const STAR = 'M10 .9 12.6 7l6.6.5-5 4.4 1.6 6.6L10 15l-5.7 3.5 1.5-6.6-5-4.4L7.4 7Z';

/** Five cut-paper stars in currentColor; empty ones are outlines. */
export function Stars({ value, size = '1em', play, delay = 0, className }: StarsProps) {
  const id = useId();
  const v = Math.max(0, Math.min(5, value));
  return (
    <span className={className} role="img" aria-label={`${Number(v.toFixed(1))} out of 5 stars`} style={{ display: 'inline-flex', gap: `calc(${typeof size === 'number' ? `${size}px` : size} * 0.12)` }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, v - i));
        return (
          <motion.svg
            key={i}
            viewBox="-0.6 0 21.2 19.6"
            style={{ width: size, height: size, flex: 'none', overflow: 'visible' }}
            initial={play === undefined ? false : { scale: 0, rotate: -70 }}
            animate={play === false ? { scale: 0, rotate: -70 } : { scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 15, delay: delay + i * 0.07 }}
          >
            <clipPath id={`${id}${i}`}><rect x="-1" y="-1" width={1 + fill * 20} height="22" /></clipPath>
            <path d={STAR} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" opacity={fill === 1 ? 0 : 1} />
            {fill > 0 && <path d={STAR} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" clipPath={`url(#${id}${i})`} />}
          </motion.svg>
        );
      })}
    </span>
  );
}
