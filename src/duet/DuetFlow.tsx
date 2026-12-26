import { useMemo, useState } from 'react';
import type { Wrapped } from '../lib';
import { Collect } from './Collect';
import { DuetStory } from './DuetStory';

export interface DuetFlowProps {
  /** The reader who came from their own summary, or null when opened cold. */
  first: Wrapped | null;
  /** Both readers, when opened from a #d= share link. */
  initial: { a: Wrapped; b: Wrapped } | null;
  onExit(): void;
}
type Pair = { a: Wrapped; b: Wrapped };

const named = (w: Wrapped, fallback: string): Wrapped => (w.name.trim() ? w : { ...w, name: fallback });

/** Two people's years, compared: collect whoever is missing, then tell it. */
export function DuetFlow({ first, initial, onExit }: DuetFlowProps) {
  const [collected, setCollected] = useState<Pair | null>(null);
  const pair = initial ?? collected;
  const ready = useMemo(() => pair && { a: named(pair.a, 'Reader one'), b: named(pair.b, 'Reader two') }, [pair]);
  const one = useMemo(() => first && named(first, 'Reader one'), [first]);
  if (!ready) return <Collect first={one} onReady={setCollected} onExit={onExit} />;
  return <DuetStory a={ready.a} b={ready.b} onExit={onExit} exitLabel={one ? `Back to ${one.name}’s year` : 'Make your own'} />;
}
