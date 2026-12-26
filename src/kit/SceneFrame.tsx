import type { CSSProperties, ReactNode } from 'react';
import styles from './SceneFrame.module.css';

export interface SceneFrameProps {
  children: ReactNode;
  /** Full-stage layer behind the content, for objects that run off the edge. */
  bleed?: ReactNode;
  /** Full-stage layer in front of the content. */
  front?: ReactNode;
  /** Class for the padded safe area: put your scene's grid/flex here. */
  className?: string;
  style?: CSSProperties;
}

/**
 * Every scene's root. Fills the stage and is the size container, so inside it 100cqw x 100cqh is
 * the WHOLE stage (in `bleed`, `front` and `children` alike). `children` sit in the safe area,
 * clear of the player chrome. The insets are also available as --safe-top, --safe-bottom, --safe-x.
 *
 * Wide layout: `@container scene (min-aspect-ratio: 1/1) { ... }`.
 */
export function SceneFrame({ children, bleed, front, className, style }: SceneFrameProps) {
  return (
    <div className={styles.frame} style={style}>
      <div className={styles.vars} data-frame>
        {bleed && <div className={styles.layer}>{bleed}</div>}
        <div className={styles.safe}>
          <div className={`${styles.content} ${className ?? ''}`}>{children}</div>
        </div>
        {front && <div className={styles.layer}>{front}</div>}
      </div>
    </div>
  );
}
