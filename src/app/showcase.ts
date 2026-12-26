import type { CoverBook } from '../kit';

const b = (title: string, author: string, pages: number): CoverBook => ({ title, author, pages, isbn: null, coverId: null });

/** Set dressing for the landing page: well-known books, always printed with our own covers. */
export const shelfBooks: CoverBook[] = [
  b('Beloved', 'Toni Morrison', 324), b('Middlemarch', 'George Eliot', 880), b('Watership Down', 'Richard Adams', 476), b('Rebecca', 'Daphne du Maurier', 449),
  b('Kindred', 'Octavia E. Butler', 287), b('Dune', 'Frank Herbert', 658), b('Persuasion', 'Jane Austen', 249), b('Brideshead Revisited', 'Evelyn Waugh', 351),
  b('Silence', 'Shūsaku Endō', 256), b('Emma', 'Jane Austen', 474), b('Wolf Hall', 'Hilary Mantel', 653), b('Confessions', 'Augustine of Hippo', 352),
  b('Stoner', 'John Williams', 292), b('The Left Hand of Darkness', 'Ursula K. Le Guin', 304), b('Pachinko', 'Min Jin Lee', 496), b('Frankenstein', 'Mary Shelley', 260),
  b('Normal People', 'Sally Rooney', 273), b('Moby-Dick', 'Herman Melville', 720), b('Convenience Store Woman', 'Sayaka Murata', 163), b('Jane Eyre', 'Charlotte Brontë', 532),
  b('The Remains of the Day', 'Kazuo Ishiguro', 258), b('Never Let Me Go', 'Kazuo Ishiguro', 288), b('Jayber Crow', 'Wendell Berry', 384), b('Invisible Cities', 'Italo Calvino', 165),
  b('Shōgun', 'James Clavell', 1152), b('Station Eleven', 'Emily St. John Mandel', 333), b('The Waves', 'Virginia Woolf', 297), b('Educated', 'Tara Westover', 352),
  b('Mere Christianity', 'C.S. Lewis', 227), b('Homegoing', 'Yaa Gyasi', 305), b('Catch-22', 'Joseph Heller', 453), b('My Brilliant Friend', 'Elena Ferrante', 331),
  b('The Name of the Rose', 'Umberto Eco', 536), b('Gilead', 'Marilynne Robinson', 247), b('Les Misérables', 'Victor Hugo', 1456), b('Crossing to Safety', 'Wallace Stegner', 335),
  b('The Odyssey', 'Homer', 541), b('White Teeth', 'Zadie Smith', 448), b('Braiding Sweetgrass', 'Robin Wall Kimmerer', 391), b('Solaris', 'Stanisław Lem', 204),
];

export const pileBooks: CoverBook[] = [0, 5, 8, 11, 13, 15, 18, 20, 22, 23, 26, 30, 31, 33, 35, 36, 38, 39].map((i) => shelfBooks[i]);
