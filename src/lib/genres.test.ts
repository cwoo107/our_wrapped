import { describe, expect, it } from 'vitest';
import { classifyGenre } from './genres';
import { genreMeta } from './index';
import type { Genre } from './types';

const book = (b: Partial<Parameters<typeof classifyGenre>[0]>) => ({
  title: 'Untitled', fullTitle: 'Untitled', author: 'Nobody Known', series: null, shelves: [], pubYear: 2010, publisher: null, binding: null, ...b,
});

describe('classifyGenre', () => {
  // Subject lists copied from real Open Library responses (December 2026), noise included.
  const real: [string, Genre, number, string][] = [
    ['The Way of Kings', 'fantasy', 2010, 'New York Times Bestseller;Fantasy;Epic Fantasy;Imaginary places;Kings and rulers;Magic;Manuscripts;Slavery;Fiction;Fiction, fantasy, epic;nyt:hardcover-fiction=2010-09-19;American literature;series:Stormlight Archive'],
    ['Leviathan Wakes', 'scifi', 2011, 'Space warfare;Fiction;Interplanetary voyages;Conspiracies;Fiction, science fiction, general;American literature;series:The Expanse'],
    ['The Silent Patient', 'mystery', 2019, 'Fiction, psychological;Fiction, thrillers;London (england), fiction;Marriage, fiction;New York Times bestseller;Fiction, thrillers, general;Fiction;FICTION / Thrillers / Suspense'],
    ['The Body Keeps the Score', 'science', 2014, 'Post-traumatic stress disorder;Treatment;Therapy;Psychotherapie;Neurology;Mental Health;Neuroscience;nyt:science=2014-11-09;New York Times bestseller;Mind and body;PSYCHOLOGY;MEDICAL;Physiology'],
    ['SPQR', 'history', 2015, 'Historia;History;Rome, history;Histoire;Antike;nyt:paperback-nonfiction=2016-09-25;New York Times bestseller'],
    ['The Nightingale', 'historical', 2015, 'Civilians in war;Fiction;FICTION / Contemporary Women;Women in war;World War, 1939-1945;Sisters;History;War stories;Historical fiction;Fiction, historical'],
    ['Middlemarch', 'classics', 1871, 'Young women;Married people;Fiction;Social life and customs;England;English literature;City and town life, fiction;Domestic fiction'],
    ['Milk and Honey', 'poetry', 2014, 'Canadian poetry;Survival;Poetry;Women;Poetry (poetic works by one author);nyt:trade-fiction-paperback=2016-05-01;FICTION;Romance;American poetry'],
    ['The Subtle Art', 'selfhelp', 2016, 'Self-realization;Conduct of life;Conducta de vida;nyt:advice-how-to-and-miscellaneous=2016-10-02;New York Times bestseller'],
    ['The Cost of Discipleship', 'religion', 1937, 'Sermon on the mount;Vie chrétienne;Théologie pratique;Christian life'],
    ['Rebecca', 'classics', 1938, 'Married women;Remarriage;Fiction;Drama;Suspense fiction;English fiction;England Gothic fiction;Love stories;Smugglers;Gothic fiction, England;Fiction, gothic;Fiction, romance, suspense;Married people, fiction;Fiction, classics;Folklore;Man-woman relationships, fiction;Country homes'],
    ['Mexican Gothic', 'horror', 2020, 'nyt:combined-print-and-e-book-fiction=2020-07-19;Fiction, gothic;Fiction, historical;Mexico, fiction;Fiction, historical, general;Haunted houses;Fiction;Gothic;Horror;Ghosts;Historical Fiction;Mystery;Fantasy;Thriller;Historical'],
    ['The Symposium', 'philosophy', -380, 'Love;Early works to 1800;Soul;Rhetoric;Religious aspects of Love;Christianity;Platonic love;Immortality (Philosophy);Philosophy;Theory of Knowledge;Mythology;Ancient Philosophy;Philosophie ancienne;Philosophy, ancient;Dialectique;Religious aspects;Greek literature'],
    ['The Devil in the White City', 'history', 2003, 'Murder;Serial murders;Nonfiction;Architects;New York Times bestseller;Case studies;Serial murderers;Biography;History;Murder, illinois;Burnham, daniel hudson, 1846-1912;Chicago (ill.), history;Serial killers;Biographies;Histoire'],
    ['Steve Jobs', 'biography', 2011, 'Biography;History;Computer engineers;Businesspeople, biography;Computer industry;Apple computer (firm);Biographies'],
    ['In Cold Blood', 'nonfiction', 1965, 'True;Crime;Murder;Mystery;Case studies;Murder -- Kansas -- Case studies.;Murder, kansas;Criminology and law enforcement;Roman;Fiction, coming of age;Fiction, humorous, general;Authors, fiction;Fiction, family life;Fiction, jewish;Jews, fiction;Fiction;Romance;Murder--kansas--case studies;True Crime'],
    ['Normal People', 'literary', 2018, 'romance;fiction;Man-woman relationships;nyt:combined-print-and-e-book-fiction=2019-05-05;Fiction, romance, contemporary;Dublin (ireland), fiction;First loves;FICTION / Coming of Age;FICTION / Literary;FICTION / Psychological;Literary;Romance fiction;Love stories;Literary Fiction;Coming of age'],
    ['Beach Read', 'romance', 2020, 'Fiction;Fiction, romance, contemporary;Romance fiction;Love stories;Fiction, women;Authors, fiction;Man-woman relationships, fiction;FICTION / Literary'],
  ];
  it.each(real)('%s from subjects', (title, want, pubYear, subjects) => {
    expect(classifyGenre(book({ title, pubYear }), subjects.split(';'))).toBe(want);
  });

  it('uses only coarse labels when that is all there is', () => {
    expect(classifyGenre(book({}), ['Fiction', 'Fiction, general'])).toBe('fiction');
    expect(classifyGenre(book({ shelves: ['non-fiction'] }))).toBe('nonfiction');
    expect(classifyGenre(book({}), ['New York Times bestseller', 'Large type books'])).toBeNull();
    expect(classifyGenre(book({}))).toBeNull();
  });
  it.each([
    ['sci-fi', 'scifi'], ['science-fiction', 'scifi'], ['historical-fiction', 'historical'], ['pop-science', 'science'], ['non-fiction', 'nonfiction'],
    ['2025-fantasy-reads', 'fantasy'], ['to-read-fantasy', 'fantasy'], ['graphic-novels', 'comics'], ['ya', 'ya'], ['sci-fi-fantasy', 'fiction'],
    ['favorites', null], ['book-club', null], ['owned', null],
  ] as [string, Genre | null][])('shelf %s', (shelf, want) => expect(classifyGenre(book({ shelves: [shelf] }))).toBe(want));

  it('subjects outrank shelves, but the reader decides fiction or not', () => {
    expect(classifyGenre(book({ shelves: ['romance'] }), ['Fiction', 'Fantasy fiction', 'Magic, fiction'])).toBe('fantasy');
    expect(classifyGenre(book({ shelves: ['nonfiction', 'memoir'] }), ['Fiction', 'Fiction, thrillers, general'])).toBe('biography');
  });
  it('a gothic shelf is a mood, not a verdict', () => {
    expect(classifyGenre(book({ shelves: ['classics', 'gothic'], pubYear: 1860 }))).toBe('classics');
    expect(classifyGenre(book({ shelves: ['gothic', 'horror'] }))).toBe('horror');
    expect(classifyGenre(book({ shelves: ['gothic'] }))).toBe('horror');
  });
  it('falls back to author and title', () => {
    expect(classifyGenre(book({ author: 'J. R. R. Tolkien' }))).toBe('fantasy');
    expect(classifyGenre(book({ author: 'C.S. Lewis', title: 'Mere Christianity' }))).toBe('religion');
    expect(classifyGenre(book({ author: 'C.S. Lewis', title: 'Prince Caspian' }))).toBe('fantasy');
    expect(classifyGenre(book({ author: 'Plato', shelves: ['classics'] }))).toBe('philosophy');
    expect(classifyGenre(book({ title: 'Something: A Novel' }))).toBe('fiction');
  });
});

describe('genreMeta', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  it('covers twenty genres with distinct colors visible on ink and paper', () => {
    const metas = Object.values(genreMeta);
    expect(metas).toHaveLength(20);
    expect(new Set(metas.map((m) => m.color)).size).toBe(20);
    for (const m of metas) {
      expect(contrast(m.color, '#F4EBDD'), m.label).toBeGreaterThan(2);
      expect(contrast(m.color, '#14110F'), m.label).toBeGreaterThan(2.4);
    }
  });
});
