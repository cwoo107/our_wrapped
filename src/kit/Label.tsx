import { motion } from 'motion/react';
import type { CSSProperties, ElementType, ReactNode } from 'react';

export interface LabelProps {
  children: ReactNode;
  as?: ElementType;
  /** Omit for a static label; pass a boolean to fade it in with a beat. */
  play?: boolean;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

/** Mono caps, for data labels and small print. */
export function Label({ children, as: Tag = 'span', play, delay = 0, className, style }: LabelProps) {
  const cls = `t-label ${className ?? ''}`;
  if (play === undefined) return <Tag className={cls} style={style}>{children}</Tag>;
  return (
    <motion.span
      className={cls}
      style={{ display: 'inline-block', ...style }}
      initial={{ opacity: 0, x: -10 }}
      animate={play ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.span>
  );
}
