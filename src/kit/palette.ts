import type { CSSProperties } from 'react';
import { hash } from './hash';

/** The palette as literal hex, for SVG/canvas or comparisons. In CSS prefer `var(--tomato)`. */
export const C = {
  ink: '#14110F',
  paper: '#F4EBDD',
  tomato: '#FF4B2B',
  marigold: '#FFB800',
  cobalt: '#2B4BFF',
  jade: '#00A887',
  rose: '#FF8FC7',
  plum: '#3A1D5C',
  sky: '#9CD3FF',
  moss: '#1F4D3A',
} as const;
export type ColorName = keyof typeof C;

export interface Theme {
  bg: string;
  fg: string;
  accent: string;
  accent2?: string;
}

/** Spread onto a `.themed` element to set --bg --fg --accent --accent2 for everything inside. */
export function themeStyle(t: Theme): CSSProperties {
  return { '--bg': t.bg, '--fg': t.fg, '--accent': t.accent, '--accent2': t.accent2 ?? t.accent } as CSSProperties;
}

export type CoverLayout = 'poster' | 'plate' | 'bands' | 'frame' | 'type';
export type Motif =
  | 'sun' | 'arcs' | 'stripes' | 'peaks' | 'waves' | 'checker' | 'stairs' | 'petals' | 'dots' | 'door';

export interface BookDesign {
  seed: number;
  bg: ColorName;
  fg: ColorName;
  a: ColorName;
  b: ColorName;
  layout: CoverLayout;
  motif: Motif;
}

const PALETTES: [ColorName, ColorName, ColorName, ColorName][] = [
  ['cobalt', 'paper', 'marigold', 'tomato'],
  ['tomato', 'ink', 'paper', 'marigold'],
  ['marigold', 'ink', 'tomato', 'paper'],
  ['jade', 'ink', 'paper', 'marigold'],
  ['plum', 'paper', 'rose', 'marigold'],
  ['moss', 'paper', 'marigold', 'rose'],
  ['rose', 'ink', 'tomato', 'paper'],
  ['sky', 'ink', 'cobalt', 'paper'],
  ['ink', 'paper', 'tomato', 'marigold'],
  ['paper', 'ink', 'tomato', 'cobalt'],
  ['paper', 'cobalt', 'rose', 'marigold'],
  ['rose', 'plum', 'paper', 'marigold'],
  ['sky', 'plum', 'tomato', 'paper'],
  ['moss', 'paper', 'sky', 'tomato'],
  ['ink', 'marigold', 'jade', 'rose'],
  ['marigold', 'plum', 'rose', 'paper'],
];
const LAYOUTS: CoverLayout[] = ['poster', 'plate', 'bands', 'frame', 'type'];
// 'peaks' and 'arcs' appear twice on purpose: changing the length would reshuffle every generated cover.
const MOTIFS: Motif[] = ['sun', 'arcs', 'stripes', 'peaks', 'peaks', 'waves', 'checker', 'arcs', 'stairs', 'petals', 'dots', 'door'];

/**
 * The design a book gets when we have to print our own cover: deterministic from the title, and
 * shared by BookCover and Spine so the two always match. Pass `avoid` with the field color the
 * book sits on so it never disappears into the background.
 */
export function bookDesign(title: string, avoid?: ColorName): BookDesign {
  const seed = hash(title.toLowerCase());
  let p = PALETTES[seed % PALETTES.length];
  if (p[0] === avoid) p = PALETTES.filter((q) => q[0] !== avoid)[(seed >>> 4) % 12];
  // Accents must not match the field either, or part of the book would look cut away.
  const spare = (['paper', 'ink', 'tomato', 'sky'] as ColorName[]).filter((c) => c !== avoid && !p.slice(0, 2).includes(c));
  const a = p[2] === avoid ? spare.find((c) => c !== p[3])! : p[2];
  const b = p[3] === avoid ? spare.find((c) => c !== a)! : p[3];
  return {
    seed,
    bg: p[0],
    fg: p[1],
    a,
    b,
    layout: LAYOUTS[(seed >>> 8) % LAYOUTS.length],
    motif: MOTIFS[(seed >>> 14) % MOTIFS.length],
  };
}
