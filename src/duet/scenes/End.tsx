import { motion } from 'motion/react';
import { useState } from 'react';
import { Button, KineticText, plain, SceneFrame, useBeats } from '../../kit';
import { encodeDuetShare, type Wrapped } from '../../lib';
import { ArchetypeCard } from '../../story/scenes/ArchetypeCard';
import type { DuetSceneProps } from '../types';
import styles from './End.module.css';

/** Both readers' library plates, side by side, and the way to give this to the other one. */
export function End({ a, b, active, onExit, onReplay, exitLabel }: DuetSceneProps) {
  const beat = useBeats(active, [0, 900, 1500]);
  const [link, setLink] = useState<{ url: string; copied: boolean } | null>(null);
  const share = async () => {
    const url = `${location.origin}${location.pathname}#d=${encodeDuetShare(a, b)}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      // No clipboard permission: show the link itself instead.
    }
    setLink({ url, copied });
  };
  const same = a.archetype.id === b.archetype.id;
  const plate = (w: Wrapped, side: 'a' | 'b') => (
    <motion.div
      className={`${styles.plate} ${styles[side]}`}
      initial={{ y: '110cqh', rotate: side === 'a' ? -14 : 14 }}
      animate={beat >= 1 ? { y: '0cqh', rotate: side === 'a' ? -3 : 3 } : undefined}
      transition={{ type: 'spring', stiffness: 110, damping: 16, delay: side === 'a' ? 0 : 0.15 }}
    >
      <ArchetypeCard archetype={w.archetype} name={w.name} year={w.year} width="100%" />
    </motion.div>
  );
  return (
    <SceneFrame bleed={<div className={styles.plates}>{plate(a, 'a')}{plate(b, 'b')}</div>}>
      <div className={styles.panel}>
        <KineticText
          as="h2"
          className={`t-display ${styles.head}`}
          text={same ? `Two of a kind: *${plain(a.archetype.name)}*, twice.` : `*${plain(a.archetype.name)}* and *${plain(b.archetype.name)}.*`}
          emphasis="italic"
          play={beat >= 2}
        />
        <motion.div className={styles.actions} initial={{ opacity: 0 }} animate={{ opacity: beat >= 3 ? 1 : 0 }} transition={{ duration: 0.3 }}>
          <Button size="l" className={styles.go} onClick={() => void share()}>{link?.copied ? 'Link copied' : 'Copy the link to this duet'}</Button>
          {link && !link.copied && <input className={styles.url} readOnly value={link.url} aria-label="Link to this duet" onFocus={(e) => e.target.select()} autoFocus />}
          <p className={styles.fine} role="status">
            {link && !link.copied ? 'The browser would not copy it, so select it here. ' : ''}The link itself carries both book lists. Nothing is stored on a server.
          </p>
          <div className={styles.back}>
            <Button variant="text" onClick={onReplay}>Play it again</Button>
            <Button variant="text" onClick={onExit}>{exitLabel}</Button>
          </div>
        </motion.div>
      </div>
    </SceneFrame>
  );
}
