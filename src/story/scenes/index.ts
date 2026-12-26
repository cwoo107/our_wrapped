import type { SceneDef } from '../types';
import { Intro } from './Intro';
import { Count } from './Count';
import { Pages } from './Pages';
import { Rhythm } from './Rhythm';
import { Favorites } from './Favorites';
import { Ratings } from './Ratings';
import { HotTakes } from './HotTakes';
import { TimeMachine } from './TimeMachine';
import { Authors } from './Authors';
import { Genres } from './Genres';
import { Superlatives } from './Superlatives';
import { Archetype } from './Archetype';
import { Finale } from './Finale';

const ink = 'var(--ink)', paper = 'var(--paper)', tomato = 'var(--tomato)', marigold = 'var(--marigold)', cobalt = 'var(--cobalt)',
  jade = 'var(--jade)', rose = 'var(--rose)', plum = 'var(--plum)', sky = 'var(--sky)', moss = 'var(--moss)';

/**
 * The story, in order. The fields were chosen as one sequence: hot and cold, light and dark
 * alternate so every page turn is a jolt; tomato opens the story and returns for the archetype
 * reveal; ink closes it.
 *
 * `fg` passes 4.5:1 on `bg` everywhere. Accents are for large type and shapes unless noted;
 * accents that also pass for body copy: count/marigold no, rhythm both, hot-takes both, authors
 * both, superlatives none, finale both.
 */
export const scenes: SceneDef[] = [
  { id: 'intro', theme: { bg: tomato, fg: ink, accent: paper, accent2: marigold }, duration: 9750, Component: Intro },
  { id: 'count', theme: { bg: cobalt, fg: paper, accent: marigold, accent2: tomato }, duration: 12000, enter: 'turn', Component: Count },
  { id: 'pages', theme: { bg: marigold, fg: ink, accent: tomato, accent2: cobalt }, duration: 12000, enter: 'wipe', when: (w) => w.totals.pages > 0, Component: Pages },
  { id: 'rhythm', theme: { bg: plum, fg: paper, accent: rose, accent2: marigold }, duration: 13500, enter: 'drop', Component: Rhythm },
  { id: 'favorites', theme: { bg: rose, fg: ink, accent: tomato, accent2: paper }, duration: 13500, enter: 'turn', when: (w) => w.favorites.length > 0, Component: Favorites },
  { id: 'ratings', theme: { bg: jade, fg: ink, accent: paper, accent2: marigold }, duration: 12750, enter: 'wipe', when: (w) => w.ratings !== null, Component: Ratings },
  { id: 'hot-takes', theme: { bg: ink, fg: paper, accent: tomato, accent2: marigold }, duration: 13500, enter: 'drop', when: (w) => !!w.ratings && w.ratings.hiddenGems.length + w.ratings.unpopularOpinions.length > 0, Component: HotTakes },
  { id: 'time-machine', theme: { bg: sky, fg: ink, accent: cobalt, accent2: tomato }, duration: 13500, enter: 'turn', when: (w) => w.time !== null, Component: TimeMachine },
  { id: 'authors', theme: { bg: moss, fg: paper, accent: marigold, accent2: rose }, duration: 12750, enter: 'wipe', when: (w) => w.authors.top.length > 0, Component: Authors },
  { id: 'genres', theme: { bg: paper, fg: ink, accent: tomato, accent2: cobalt }, duration: 13500, enter: 'drop', when: (w) => w.genres !== null, Component: Genres },
  {
    id: 'superlatives',
    theme: { bg: cobalt, fg: paper, accent: marigold, accent2: rose },
    duration: 16500,
    enter: 'turn',
    when: (w) => Object.values(w.superlatives).some((ix) => ix !== null),
    Component: Superlatives,
  },
  { id: 'archetype', theme: { bg: tomato, fg: ink, accent: paper, accent2: marigold }, duration: 20250, enter: 'wipe', Component: Archetype },
  { id: 'finale', theme: { bg: ink, fg: paper, accent: marigold, accent2: tomato }, duration: 15000, enter: 'drop', Component: Finale },
];
