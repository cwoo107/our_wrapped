import type { ComponentType } from 'react';
import type { Theme } from '../kit';
import type { Wrapped } from '../lib';

export interface SceneProps {
  w: Wrapped;
  /**
   * False while the page is still turning in, true once the scene is mostly visible, false again
   * as it leaves. Feed it to useBeats.
   */
  active: boolean;
  /** Same as the player's next button. On the last scene it leaves the story for the summary. */
  onNext?: () => void;
}

/** How a scene arrives. turn: page turn. wipe: diagonal hard edge led by an accent band. drop: slab falls in. */
export type Entrance = 'turn' | 'wipe' | 'drop';

export interface SceneDef {
  /** Stable, used in ?scene= */
  id: string;
  theme: Theme;
  /** ms before auto-advance, counted from `active`. */
  duration: number;
  enter?: Entrance;
  /** Skip the scene when this returns false. */
  when?: (w: Wrapped) => boolean;
  Component: ComponentType<SceneProps>;
}
