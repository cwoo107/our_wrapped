import { biggestClash } from '../copy';
import { closing, gulf, margins, offstage, overlay, sideBySide, stacked } from '../poses';
import type { DuetScene } from '../types';
import { Apart } from './Apart';
import { Clash } from './Clash';
import { End } from './End';
import { Genres } from './Genres';
import { Match } from './Match';
import { Readers } from './Readers';
import { Scores } from './Scores';
import { SharedBooks } from './SharedBooks';
import { Swaps } from './Swaps';

/** Evidence first, then the verdict, then presents. */
export const duetScenes: DuetScene[] = [
  { id: 'readers', duration: 10500, base: 'paper', chrome: (w) => (w ? ['ink', 'paper'] : ['ink', 'ink']), pose: ({ wide }) => (wide ? sideBySide(50) : stacked(50)), Component: Readers },
  { id: 'genres', duration: 14250, base: 'paper', chrome: () => ['ink', 'ink'], pose: ({ wide }) => margins(wide ? 1.4 : 2.2), when: (_, a, b) => !!a.genres && !!b.genres, Component: Genres },
  { id: 'shared', duration: 14250, base: 'paper', chrome: (w) => (w ? ['ink', 'ink'] : ['ink', 'paper']), pose: ({ wide }) => (wide ? stacked(50) : sideBySide(50)), when: (d) => d.shared.length > 0, Component: SharedBooks },
  { id: 'apart', duration: 12750, base: 'paper', chrome: (w) => (w ? ['ink', 'paper', 'ink'] : ['ink', 'ink']), pose: ({ wide }) => gulf(wide), when: (d) => d.shared.length === 0, Component: Apart },
  { id: 'clash', duration: 12750, base: 'paper', chrome: (w) => (w ? ['ink', 'paper'] : ['ink', 'ink']), pose: ({ wide }) => (wide ? sideBySide(63, 37) : stacked(62, 38)), when: (d) => biggestClash(d) !== null, Component: Clash },
  { id: 'scores', duration: 16500, base: 'ink', chrome: () => ['paper', 'paper'], pose: () => offstage, when: (d) => d.faceoff.length > 0, Component: Scores },
  { id: 'match', duration: 19500, base: 'paper', chrome: () => ['ink', 'ink'], pose: ({ wide, phase, match }) => overlay(wide, match, phase), Component: Match },
  { id: 'swaps', duration: 15000, base: 'paper', chrome: (w) => (w ? ['ink', 'paper'] : ['ink', 'ink']), pose: ({ wide }) => (wide ? sideBySide(46, 54) : stacked(50)), when: (d) => d.swaps.fromA !== null || d.swaps.fromB !== null, Component: Swaps },
  { id: 'end', duration: 9e9, base: 'paper', chrome: (w) => (w ? ['ink', 'ink'] : ['ink', 'paper']), pose: ({ wide }) => closing(wide), Component: End },
];
