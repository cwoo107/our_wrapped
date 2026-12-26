import type { ComponentType } from 'react';
import type { Duet, Wrapped } from '../lib';

export interface DuetSceneProps {
  d: Duet;
  a: Wrapped;
  b: Wrapped;
  /** Same test as `@container scene (min-aspect-ratio: 1/1)`. */
  wide: boolean;
  active: boolean;
  /** Moves the two ink sheets to a later pose of this scene. */
  setPhase: (n: number) => void;
  onExit: () => void;
  onReplay: () => void;
  exitLabel: string;
}
export interface DuetScene {
  id: string;
  duration: number;
  /** Color of the table under the sheets. */
  base: 'paper' | 'ink';
  /** Player chrome: left half and right half of the stage, and the whole progress bar if it should not split. */
  chrome: (wide: boolean) => [left: 'ink' | 'paper', right: 'ink' | 'paper', bar?: 'ink' | 'paper'];
  pose: (p: { wide: boolean; phase: number; match: number }) => Pose;
  when?: (d: Duet, a: Wrapped, b: Wrapped) => boolean;
  Component: ComponentType<DuetSceneProps>;
}
/** One sheet: top-left, top-right, bottom-right, bottom-left, in % of the stage. */
export type Quad = [number, number, number, number, number, number, number, number];
export interface Pose {
  a: Quad;
  b: Quad;
  /** Seconds the sheets take to get here. */
  time?: number;
}
