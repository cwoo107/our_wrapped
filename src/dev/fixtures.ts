/**
 * Development fixtures, opened with /?fixture (see src/dev/index.ts). Real books; the ISBNs
 * match files in public/covers. Two rows deliberately have none, to exercise generated covers.
 */
import { make, type Row } from './make';

const margot: Row[] = [
  ["The Bee Sting", "Paul Murray", 4, 3.97, 656, 2023, "2025-01-06", "literary", null, null],
  ["Small Things Like These", "Claire Keegan", 5, 4.13, 116, 2021, "2025-01-09", "historical", "9780802158741", null],
  ["Watership Down", "Richard Adams", 5, 4.08, 476, 1972, "2025-01-17", "fantasy", "9780743277709", null],
  ["The Odyssey", "Homer", 4, 3.83, 541, -725, "2025-02-08", "classics", "9780393356250", null],
  ["Project Hail Mary", "Andy Weir", 5, 4.51, 476, 2021, "2025-02-15", "scifi", "9780593135204", null],
  ["Till We Have Faces", "C.S. Lewis", 4, 4.19, 368, 1956, "2025-02-23", "fantasy", "9780062565419", null],
  ["The Song of Achilles", "Madeline Miller", 5, 4.31, 408, 2011, "2025-03-01", "historical", "9781408818909", null],
  ["Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", 3, 4.11, 416, 2022, "2025-03-12", "literary", "9780593321201", null],
  ["The Guernsey Literary and Potato Peel Pie Society", "Mary Ann Shaffer", 3, 4.19, 290, 2008, "2025-03-20", "historical", "9780385341004", null],
  ["Klara and the Sun", "Kazuo Ishiguro", 4, 3.72, 303, 2021, "2025-04-02", "scifi", "9780593318171", null],
  ["Never Let Me Go", "Kazuo Ishiguro", 5, 3.85, 288, 2005, "2025-04-07", "scifi", "9781400078776", null],
  ["The Remains of the Day", "Kazuo Ishiguro", 5, 4.14, 258, 1989, "2025-04-13", "literary", "9780679731726", null],
  ["An Immense World", "Ed Yong", 5, 4.47, 449, 2022, "2025-05-03", "science", "9780593133231", null],
  ["Braiding Sweetgrass", "Robin Wall Kimmerer", 4, 4.52, 391, 2013, "2025-05-24", "science", "9781571313560", null],
  ["The Left Hand of Darkness", "Ursula K. Le Guin", 5, 4.11, 304, 1969, "2025-06-02", "scifi", "9780441478125", null],
  ["The Dispossessed", "Ursula K. Le Guin", 5, 4.24, 387, 1974, "2025-06-08", "scifi", "9780061054884", null],
  ["The Telling", "Ursula K. Le Guin", 4, 3.97, 231, 2000, "2025-06-11", "scifi", "9780441011230", null],
  ["The Lathe of Heaven", "Ursula K. Le Guin", 4, 4.12, 184, 1971, "2025-06-14", "scifi", "9781416556961", null],
  ["Beach Read", "Emily Henry", 3, 3.98, 361, 2020, "2025-06-20", "romance", "9780593336120", null],
  ["Book Lovers", "Emily Henry", 4, 4.11, 377, 2022, "2025-06-24", "romance", "9780241995358", 11567819],
  ["Gilead", "Marilynne Robinson", 5, 3.86, 256, 2004, "2025-07-01", "literary", "9780312424404", null],
  ["Rebecca", "Daphne du Maurier", 5, 4.25, 449, 1938, "2025-07-05", "classics", "9780380730407", null],
  ["The Thursday Murder Club", "Richard Osman", 3, 3.87, 382, 2020, "2025-07-08", "mystery", "9781984880963", null],
  ["And Then There Were None", "Agatha Christie", 4, 4.28, 264, 1939, "2025-07-10", "mystery", "9780312330873", null],
  ["The Hound of the Baskervilles", "Arthur Conan Doyle", 4, 4.14, 256, 1902, "2025-07-12", "mystery", "9780140437867", null],
  ["Misery", "Stephen King", 3, 4.23, 351, 1987, "2025-07-17", "horror", "9781501143106", null],
  ["Annihilation", "Jeff VanderMeer", 5, 3.8, 195, 2014, "2025-07-19", "horror", "9780374104092", null],
  ["The Birds and Other Stories", "Daphne du Maurier", 5, 3.98, 208, 1952, "2025-07-21", "horror", "9780316253604", null],
  ["James", "Percival Everett", 5, 4.47, 303, 2024, "2025-07-27", "historical", "9780385550369", null],
  ["Orbital", "Samantha Harvey", 5, 3.56, 207, 2023, "2025-08-04", "literary", "9780802161543", null],
  ["Intermezzo", "Sally Rooney", 3, 3.92, 454, 2024, "2025-08-16", "literary", "9780374602635", null],
  ["Say Nothing", "Patrick Radden Keefe", 5, 4.47, 441, 2018, "2025-08-30", "history", "9780385521314", null],
  ["Educated", "Tara Westover", null, 4.47, 352, 2018, "2025-09-14", "biography", "9780399590504", null],
  ["The Midnight Library", "Matt Haig", 2, 3.98, 288, 2020, "2025-10-04", "fiction", "9781101949443", null],
  ["Jane Eyre", "Charlotte Brontë", 4, 4.15, 578, 1847, "2025-10-19", "classics", "9780141441146", null],
  ["Frankenstein", "Mary Shelley", 5, 3.89, 260, 1818, "2025-10-28", "classics", "9781513137391", null],
  ["Atomic Habits", "James Clear", 2, 4.33, 319, 2018, "2025-11-08", "selfhelp", "9780735211292", null],
  ["Middlemarch", "George Eliot", 5, 4.02, 880, 1871, "2025-12-06", "classics", "9780141196893", null],
  ["Glorious Exploits", "Ferdia Lennon", 4, 4.09, 304, 2024, "2025-12-13", "historical", "9781250893697", null],
  ["Sunrise on the Reaping", "Suzanne Collins", 4, 4.53, 387, 2025, "2025-12-20", "ya", "9781546171461", 14847911],
  ["A Christmas Carol", "Charles Dickens", 5, 4.08, 104, 1843, "2025-12-24", "classics", "9780141389479", null],
];

const theo: Row[] = [
  ["Dune", "Frank Herbert", 5, 4.28, 658, 1965, "2025-01-15", "scifi", "9780593099322", null],
  ["Project Hail Mary", "Andy Weir", 4, 4.51, 476, 2021, "2025-02-02", "scifi", "9780593135204", null],
  ["The Three-Body Problem", "Liu Cixin", 4, 4.08, 400, 2006, "2025-02-26", "scifi", "9780765382030", null],
  ["The Left Hand of Darkness", "Ursula K. Le Guin", 3, 4.11, 304, 1969, "2025-03-15", "scifi", "9780441478125", null],
  ["Children of Time", "Adrian Tchaikovsky", 5, 4.29, 600, 2015, "2025-04-09", "scifi", "9780316452502", null],
  ["The Power Broker", "Robert A. Caro", 5, 4.51, 1246, 1974, "2025-06-21", "history", "9780394720241", null],
  ["Say Nothing", "Patrick Radden Keefe", 5, 4.47, 441, 2018, "2025-07-04", "history", "9780385521314", null],
  ["The Midnight Library", "Matt Haig", 4, 3.98, 288, 2020, "2025-07-19", "fiction", "9781101949443", null],
  ["Kitchen Confidential", "Anthony Bourdain", 4, 4.11, 312, 2000, "2025-08-11", "biography", "9780060899226", 843879],
  ["Neuromancer", "William Gibson", 4, 3.89, 271, 1984, "2025-09-03", "scifi", "9780143111603", null],
  ["The Wager", "David Grann", 5, 4.15, 331, 2023, "2025-10-02", "history", null, null],
  ["Hyperion", "Dan Simmons", 5, 4.26, 500, 1989, "2025-11-07", "scifi", "9780399178610", null],
  ["James", "Percival Everett", 4, 4.47, 303, 2024, "2025-12-01", "historical", "9780385550369", null],
  ["Blood Meridian", "Cormac McCarthy", 2, 4.16, 351, 1985, "2025-12-27", "literary", "9780330312561", null],
];

/** 41 books, every section populated. */
export const big = make('Margot', 2025, margot, [[2019, 12, 3980], [2020, 31, 10240], [2021, 27, 8890], [2022, 22, 7410], [2023, 38, 12875], [2024, 29, 9760]], {
  id: 'time-traveler',
  name: 'The Time Traveler',
  tagline: 'No decade is safe from you.',
  description: 'You read across 2,750 years, from Homer to a Hunger Games prequel. Eight of your 41 books were written before 1950, and you rated those higher than the new ones.',
  traits: ['2,750 years spanned', '8 books before 1950', '34 authors'],
  secondary: 'The Devotee',
});

/** A second reader, for duet work. Shares five books with Margot. */
export const other = make('Theo', 2025, theo, [[2022, 9, 3900], [2023, 17, 7120], [2024, 11, 4870]], {
  id: 'marathoner',
  name: 'The Marathoner',
  tagline: 'Length is not a deterrent. It may be the point.',
  description: 'Your average book ran 463 pages, and one of them was The Power Broker. You finished it.',
  traits: ['463 pages on average', '1,246 page peak', '14 books'],
  secondary: 'The Specialist',
});

/** Three books, no history, every nullable section null. */
export const tiny = make(
  'Sam',
  2025,
  [
    ['The Guernsey Literary and Potato Peel Pie Society', 'Mary Ann Shaffer', null, 4.19, 290, 2008, '2025-03-20', null, null, null],
    ['Zen and the Art of Motorcycle Maintenance: An Inquiry Into Values', 'Robert M. Pirsig', null, 3.78, null, null, '2025-07-02', null, null, null],
    ['Shōgun', 'James Clavell', null, 4.41, 1152, 1975, '2025-11-30', null, null, null],
  ],
  [],
  {
    id: 'curator',
    name: 'The Curator',
    tagline: 'A short list, on purpose.',
    description: 'Three books in a year is a decision, not an accident. You picked them and you finished them.',
    traits: ['3 books', '1,442 pages', '3 authors'],
    secondary: null,
  },
  true,
);
