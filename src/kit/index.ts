/**
 * THE KIT. Scenes, summary and duet import from here ("../../kit") and from "../../lib".
 *
 * Anything that animates takes `play` (hold until true) and `delay` (seconds). Drive `play` with
 * useBeats. See src/story/scenes/Intro.tsx and Count.tsx for how it all goes together.
 */
export { SceneFrame, type SceneFrameProps } from './SceneFrame';
export { KineticText, plain, type KineticTextProps } from './KineticText';
export { CountUp, type CountUpProps } from './CountUp';
export { BookCover, type BookCoverProps } from './BookCover';
export { Spine, spineSize, type SpineProps } from './Spine';
export { fitShelves, type ShelfFit } from './fitShelves';
export { BookPile, type BookPileProps, type Rect } from './BookPile';
export { Stars, type StarsProps } from './Stars';
export { Seal, type SealProps } from './Seal';
export { Label, type LabelProps } from './Label';
export { Button, LinkButton, type ButtonProps, type LinkButtonProps } from './Button';
export { Grain } from './Grain';
export { useReducedMotion, useBeats, useSize, offsetBox } from './hooks';
export { C, themeStyle, bookDesign, type Theme, type ColorName, type BookDesign } from './palette';
export { hash, rng } from './hash';
export { preloadCovers, resolveCover, knownCover, type CoverBook } from './covers';
