import type { Book, Genre } from './types';
import { authorKey, normText } from './util';

/**
 * Colors stay in the palette's hue families, pulled toward mid-lightness so that each one is
 * visible as a fill on both ink and paper (see genres.test.ts for the measured floors).
 */
export const genreMeta: Record<Genre, { label: string; color: string; fiction: boolean }> = {
  fantasy: { label: 'Fantasy', color: '#7A3FC0', fiction: true },
  scifi: { label: 'Science fiction', color: '#3D5BFF', fiction: true },
  romance: { label: 'Romance', color: '#F062A6', fiction: true },
  mystery: { label: 'Mystery & thriller', color: '#4E6A8C', fiction: true },
  horror: { label: 'Horror', color: '#B3202A', fiction: true },
  literary: { label: 'Literary fiction', color: '#FF4B2B', fiction: true },
  historical: { label: 'Historical fiction', color: '#B5651D', fiction: true },
  classics: { label: 'Classics', color: '#E09400', fiction: true },
  ya: { label: 'Young adult', color: '#C77DFF', fiction: true },
  history: { label: 'History', color: '#8A5A3C', fiction: false },
  biography: { label: 'Biography & memoir', color: '#E8805C', fiction: false },
  science: { label: 'Science & mind', color: '#00A887', fiction: false },
  philosophy: { label: 'Philosophy', color: '#A8387F', fiction: false },
  religion: { label: 'Religion & theology', color: '#2F7D55', fiction: false },
  selfhelp: { label: 'Self-help', color: '#8FAE1B', fiction: false },
  business: { label: 'Business', color: '#1F8FB5', fiction: false },
  poetry: { label: 'Poetry', color: '#C96A86', fiction: true },
  comics: { label: 'Comics & graphic novels', color: '#4FA8E8', fiction: true },
  nonfiction: { label: 'Nonfiction', color: '#7F7A3A', fiction: false },
  fiction: { label: 'General fiction', color: '#948A80', fiction: true },
};

export const isCoarse = (g: Genre): boolean => g === 'fiction' || g === 'nonfiction';

type Rule = [Genre, number, RegExp];
type Scores = Partial<Record<Genre, number>>;

// ---------------------------------------------------------------- subjects

/** Catalogue housekeeping that says nothing about the book. */
const NOISE =
  /^(award|collectionid|series?|reading level|long now|open library|open_syllabus|new york times|great_books|large type|translations? |form:)|bestseller|in literature$|history and criticism|classic adaptation|study and teaching|staff picks/;

const FICTION_WORD =
  /(?<!non[- ]?)\bfiction\b|\bficci[oó]n|\bnovela?s?\b|\bnovels\b|\bromans\b|\bstories\b|fictitious character/;

const FICTION_SUBJECTS: Rule[] = [
  ['fantasy', 3, /\bfantas(y|ía)\b|fantastic fiction|fant[aá]stica/],
  ['fantasy', 1, /\b(magic|magicians|wizards|witches|dragons|fairies|elves|dwarves|imaginary places|mythical)\b/],
  ['scifi', 3, /science[- ]fiction|sci-?fi\b|dystopia|cyberpunk|space opera|ciencia[- ]ficci/],
  ['scifi', 1, /interplanetary|space (flight|warfare|ships|colonies)|extraterrestrial|other planets|astronauts|robots|time travel/],
  ['romance', 2, /\bromance|romantic|rom-?com\b|love stories/],
  ['romance', 0.5, /man-woman relationship|first loves|courtship/],
  ['mystery', 2.5, /myster(y|ies)|detective|thriller|crime fiction|roman policier|whodunit/],
  ['mystery', 1.5, /suspense/],
  ['mystery', 1, /\bmurder|serial (killers|murder)|private investigators|missing persons|disappeared persons/],
  ['horror', 3, /\bhorror|ghost (stories|fiction)/],
  ['horror', 1, /haunted|vampires|supernatural|demon|zombies/],
  ['historical', 3, /historical fiction|fiction,.*historical|fiction \/ historical|novela hist[oó]rica/],
  ['historical', 1, /^history$|world war|civil war|holocaust|\bhistor(y|ical)\b/],
  ['literary', 1.5, /fiction \/ literary|literary fiction/],
  ['literary', 1.5, /\bliterary\b|psychological fiction|fiction, psychological|domestic fiction|coming of age|family life|fiction \/ sagas|booker prize|pulitzer/],
  ['ya', 1.4, /young adult|young-adult|juvenile (fiction|works)|children's (fiction|stories)|pour la jeunesse/],
  ['classics', 2, /\bclassics?\b/],
];

const NONFICTION_SUBJECTS: Rule[] = [
  ['history', 2, /\bhistory\b|histoire\b|\bhistoria\b|civilization|campaigns/],
  ['history', 1, /world war|civil war|antiquities|revolution|kings and rulers/],
  // Histories with people in them get a bare "Biography" tag; "Presidents, biography" is about someone.
  ['biography', 2, /^biograph(y|ies)$/],
  ['biography', 3, /(?<!^)biograph|memoir|personal narratives|diaries|presidents' spouses/],
  ['science', 2, /^science\b|(?<!success, )psycholog(?!ical aspects)|psychotherap|neuro|biolog|physics|cosmolog|ecolog|evolution\b|genetic|mathemati|medicine|medical|mental health|botany|astronom|univers(e|o)\b|space and time|cognition|cognitive|\bbrain\b|natural history|\bnature\b|climat|animals/],
  ['philosophy', 3, /philosoph|\bethics\b|stoic|metaphysics|existential|epistemolog/],
  ['religion', 3, /christian|theolog|religio(?!us aspects)|\bbib(le|lical)\b|\bjesus\b|church\b|spiritual|buddhis|\bislam|juda(ism|ic)|\bprayer|sermon|apologetic|calvin|\bfaith\b|gospel|\bgod\b|puritan/],
  ['selfhelp', 3, /self-help|self-actuali|self-reali|self-management|personal growth|\bhabit\b|habit breaking|conduct of life|motivational|^success|psychological aspects of success|happiness/],
  ['business', 2, /business|entrepreneur|leadership|(?<!self-)\bmanagement\b|econom(y|ics)|investment|investing|\bfinance|marketing|strategic planning|organizational/],
  ['nonfiction', 1.5, /non-?fiction|cook(ing|ery|books)|\bfood\b|travel|criminolog|case studies|politic|sociolog|social (science|conditions)|race (relations|discrimination)|journalis|essays|reference|gardening|sports|\bmusic\b|feminis/],
];

const add = (s: Scores, g: Genre, n: number) => {
  // Popular books repeat the same idea in a dozen tags; past a point that is not more evidence.
  s[g] = Math.min(9, (s[g] ?? 0) + n);
};

const best = (s: Scores): [Genre, number] | null =>
  (Object.entries(s) as [Genre, number][]).reduce<[Genre, number] | null>((b, e) => (!b || e[1] > b[1] ? e : b), null);

interface Verdict {
  genre: Genre | null;
  score: number;
  /** Whether it is made-up, when that much is known. */
  coarse: 'fiction' | 'nonfiction' | null;
  /** The reader has a shelf literally called fiction or nonfiction, and this book is on it. */
  explicit?: boolean;
}

const NOTHING: Verdict = { genre: null, score: 0, coarse: null };

function fromSubjects(subjects: string[], pubYear: number | null): Verdict {
  const fic: Scores = {};
  const non: Scores = {};
  let ficTags = 0;
  let nonTags = 0;
  let comics = 0;
  let poetry = 0;
  let essays = 0;
  let trueCrime = 0;
  let gothic = 0;

  for (const raw of subjects) {
    const s = raw.toLowerCase().trim();
    if (!s) continue;
    if (s.startsWith('nyt:')) {
      if (s.includes('nonfiction') || s.includes('advice')) nonTags += 2;
      else if (s.includes('business')) add(non, 'business', 2);
      else if (s.includes('graphic')) comics += 1;
      else if (s.includes('young-adult')) add(fic, 'ya', 1.4);
      else if (s.includes('fiction')) ficTags += 0.5; // the fiction list also carries poetry and the odd memoir
      continue;
    }
    if (NOISE.test(s)) continue;
    if (/graphic novel|\bcomics?\b|\bmanga\b|bandes? dessin/.test(s)) comics += 1;
    if (/\bpoe(try|ms)\b|poésie|\blyrik\b/.test(s)) poetry += 1;
    if (/essays/.test(s)) essays += 1;
    if (/true crime|criminology|^(murder|homicide|serial (murder|killer)).*case studies/.test(s)) trueCrime += 1;

    if (/\bgothic/.test(s)) gothic += 1;
    const isFictionTag = FICTION_WORD.test(s);
    if (isFictionTag) ficTags += 1;
    const both = /science fiction (&|and) fantasy/.test(s);
    for (const [g, n, re] of FICTION_SUBJECTS) if (re.test(s)) add(fic, g, both ? n / 3 : n);
    if (isFictionTag) continue;
    let counted = false;
    for (const [g, n, re] of NONFICTION_SUBJECTS) {
      if (/^(social|political) science/.test(s) && g !== 'nonfiction') continue;
      if (re.test(s)) {
        add(non, g, n);
        counted = true;
      }
    }
    if (counted) nonTags += 1;
  }

  // Famous prose books carry a tag or two from their graphic adaptations, so look at the share as well.
  if (comics >= 2 && comics >= subjects.length * 0.15) return { genre: 'comics', score: 6, coarse: 'fiction' };
  const ancient = pubYear !== null && pubYear < 1500;
  if (poetry >= 2 || (poetry === 1 && ficTags < 2 && nonTags < 2)) {
    // Homer is shelved with the classics, not next to Mary Oliver.
    return { genre: ancient ? 'classics' : 'poetry', score: 6, coarse: 'fiction' };
  }

  // Gothic is a mood that Rebecca and Jane Eyre share with Dracula. It counts for horror in full only
  // when something else says horror too.
  if (gothic) add(fic, 'horror', gothic * ((fic.horror ?? 0) >= 3 ? 3 : 1));

  // Novels pick up topical tags ("Slavery", "History"), so one or two of those do not make a book nonfiction.
  // Except that a crime with case studies happened, however many novels share the author's record.
  const isFiction = trueCrime >= 2 ? false : ficTags >= 2 ? ficTags * 2.5 >= nonTags : ficTags > 0 && nonTags <= 2;
  if (isFiction) {
    if (pubYear !== null && pubYear < 1930) return { genre: 'classics', score: 6, coarse: 'fiction' };
    if (pubYear !== null && pubYear > 1975) delete fic.classics;
    const firm = Math.max(fic.scifi ?? 0, fic.fantasy ?? 0, fic.mystery ?? 0, fic.horror ?? 0) >= 5;
    if (pubYear !== null && pubYear < 1965 && fic.classics && !firm) return { genre: 'classics', score: 6, coarse: 'fiction' };
    // At the cap both are certain; the narrower word is the more telling one ("horror" over "historical").
    if (fic.horror === 9) delete fic.historical;
    let top = best(fic);
    // Booksellers file a romance under romance. When they also keep saying "literary", it is a love story, not a romance.
    if (top?.[0] === 'romance' && (fic.literary ?? 0) >= 4.5) top = ['literary', fic.literary!];
    return top ? { genre: top[0], score: top[1], coarse: 'fiction' } : { ...NOTHING, coarse: 'fiction' };
  }
  const top = best(non);
  if (top) return { genre: top[0], score: top[1], coarse: 'nonfiction' };
  // Genre words with nothing calling the book fiction ("romance", "Fantasy").
  const loose = best(fic);
  return loose && loose[1] >= 3 && loose[0] !== 'historical'
    ? { genre: loose[0], score: loose[1], coarse: 'fiction' }
    : NOTHING;
}

// ---------------------------------------------------------------- shelves

/** Matched against each normalized shelf name ("sci-fi" -> "sci fi"). Higher weight = more specific. */
const SHELVES: Rule[] = [
  ['comics', 5, /\b(comics?|graphic novels?|manga|graphic)\b/],
  ['poetry', 5, /\b(poetry|poems?|verse)\b/],
  ['historical', 4, /\bhist(orical)? (fic|fiction|novels?)\b|^historical$/],
  ['fantasy', 4, /\b(fantasy|romantasy|urban fantasy|magic)\b/],
  ['scifi', 4, /\b(sci ?fi|science fiction|sf|dystopian?|cyberpunk|space opera|speculative)\b/],
  ['horror', 4, /\bhorror\b/],
  ['horror', 2, /\bgothic\b/], // a mood, so "classics" and other shelves outrank it
  ['mystery', 4, /\b(myster(y|ies)|thrillers?|crime fiction|suspense|detective|whodunit)\b/],
  ['romance', 3.5, /\b(romance|rom ?com|chick ?lit)\b/],
  ['ya', 2.5, /\b(ya|young adult|middle grade|teen)\b/],
  ['literary', 3, /\b(literary( fiction)?|lit ?fic|contemporary( fiction)?)\b/],
  ['classics', 3, /\bclassics?\b|\bclassic lit(erature)?\b/],
  ['biography', 4, /\b(memoirs?|biograph(y|ies)|autobiograph(y|ies)|bio)\b/],
  ['religion', 4, /\b(theology|theological|religion|religious|christian(ity)?|faith|spiritual(ity)?|bible|biblical|church|devotionals?|apologetics|buddhism|islam|judaism)\b/],
  ['philosophy', 4, /\b(philosophy|philosophical|ethics|stoicism)\b/],
  ['selfhelp', 4, /\b(self ?help|self improvement|personal (development|growth)|productivity)\b/],
  ['business', 4, /\b(business|economics|finance|money|leadership|management|investing|entrepreneurship)\b/],
  ['science', 4, /\b(science|psychology|biology|physics|nature|math(s|ematics)?|medicine|neuroscience|astronomy)\b/],
  ['history', 4, /\bhistory\b/],
  ['nonfiction', 1, /\bnon ?fic(tion)?\b|\b(true crime|travel|cook(ing|books?)|essays|politics|journalism|parenting)\b/],
  ['fiction', 1, /\b(fiction|novels?|short stories|childrens?|kids)\b/],
];

/** "to-read-fantasy" still says fantasy; "not-fantasy" does not. */
const SHELF_SKIP = /^(read|to read|currently reading|favou?rites?|owned|library|kindle|audio ?books?)$|\b(not|except)\b/;

function fromShelves(shelves: string[]): Verdict {
  const scores: Scores = {};
  let coarse: Verdict['coarse'] = null;
  for (const shelf of shelves) {
    let s = normText(shelf);
    if (!s || SHELF_SKIP.test(s)) continue;
    if (/\bsci ?fi (and )?fantasy\b|\bfantasy (and )?sci ?fi\b|\bsff\b|science fiction (and )?fantasy/.test(s)) {
      coarse = 'fiction'; // one shelf for two genres: we only know it is one of them
      continue;
    }
    for (const [g, n, re] of SHELVES) {
      if (!re.test(s)) continue;
      add(scores, g, n);
      // Consume the phrase so "science fiction" is not also science and "historical fiction" not also fiction.
      s = s.replace(new RegExp(re.source, 'g'), ' ').trim();
    }
  }
  const top = best(scores);
  if (!top) return { ...NOTHING, coarse };
  coarse = genreMeta[top[0]].fiction ? 'fiction' : 'nonfiction';
  // "fiction" + "theology" shelves: a novel about faith, and only the coarse half is certain.
  if (coarse === 'nonfiction' && scores.fiction && !scores.nonfiction) return { ...NOTHING, coarse: 'fiction', explicit: true };
  const explicit = Boolean(scores.fiction) !== Boolean(scores.nonfiction);
  return isCoarse(top[0]) ? { ...NOTHING, coarse, explicit } : { genre: top[0], score: top[1], coarse, explicit };
}

// ---------------------------------------------------------------- title and author

/** Authors whose books sit overwhelmingly in one genre. Crossover authors are deliberately absent. */
const AUTHORS: Partial<Record<Genre, string>> = {
  fantasy:
    'Brandon Sanderson;J.R.R. Tolkien;Patrick Rothfuss;Sarah J. Maas;Rebecca Yarros;Robin Hobb;Terry Pratchett;Robert Jordan;George R.R. Martin;J.K. Rowling;Joe Abercrombie;Naomi Novik;Susanna Clarke;N.K. Jemisin;Steven Erikson;Leigh Bardugo;V.E. Schwab;TJ Klune;T.J. Klune;Holly Black;Tamora Pierce;Robert Jackson Bennett;R.F. Kuang;Travis Baldree;Guy Gavriel Kay;Katherine Arden;Scott Lynch;Mark Lawrence;Jim Butcher;Brent Weeks;Michael J. Sullivan;Tad Williams;Peter S. Beagle;John Gwynne;Evan Winter;Andrzej Sapkowski;Juliet Marillier;Samantha Shannon;Erin Morgenstern;Christopher Paolini;Rick Riordan;Diana Wynne Jones;Lloyd Alexander',
  scifi:
    'Frank Herbert;Andy Weir;James S.A. Corey;William Gibson;Isaac Asimov;Philip K. Dick;Arthur C. Clarke;Adrian Tchaikovsky;Becky Chambers;Martha Wells;Ann Leckie;Liu Cixin;Cixin Liu;Dan Simmons;Pierce Brown;Alastair Reynolds;Kim Stanley Robinson;John Scalzi;Iain M. Banks;Arkady Martine;Vernor Vinge;Octavia E. Butler;Orson Scott Card;Douglas Adams;Robert A. Heinlein;Ted Chiang;Peter F. Hamilton;Dennis E. Taylor',
  romance:
    'Emily Henry;Ali Hazelwood;Colleen Hoover;Casey McQuiston;Abby Jimenez;Christina Lauren;Talia Hibbert;Tessa Bailey;Helen Hoang;Julia Quinn;Nora Roberts;Nicholas Sparks;Sally Thorne;Elle Kennedy;Tessa Dare;Lisa Kleypas;Elsie Silver;Lucy Score;Ana Huang;Mhairi McFarlane;Beth O\'Leary;Katherine Center;Hannah Grace;Courtney Milan;Sarah MacLean;Jasmine Guillory',
  mystery:
    'Agatha Christie;Gillian Flynn;Richard Osman;Alex Michaelides;Stieg Larsson;Tana French;Louise Penny;Michael Connelly;Harlan Coben;Lee Child;Lisa Jewell;Ruth Ware;Freida McFadden;Lucy Foley;Patricia Highsmith;Raymond Chandler;Dorothy L. Sayers;P.D. James;Anthony Horowitz;Karin Slaughter;Jo Nesbø;James Patterson;Robert Galbraith;Ian Rankin;John Grisham;Dan Brown;Paula Hawkins;Riley Sager;Janet Evanovich;Dennis Lehane;Ngaio Marsh;S.A. Cosby;Kathy Reichs;Patricia Cornwell',
  horror:
    'Shirley Jackson;Grady Hendrix;Paul Tremblay;Stephen Graham Jones;H.P. Lovecraft;Clive Barker;Anne Rice;T. Kingfisher;Adam Nevill;Catriona Ward;Josh Malerman;Nick Cutter;Peter Straub',
  literary:
    'Sally Rooney;Marilynne Robinson;Hanya Yanagihara;Elena Ferrante;Ottessa Moshfegh;Jonathan Franzen;Toni Morrison;Donna Tartt;Rachel Cusk;Elizabeth Strout;Ann Patchett;Zadie Smith;Ian McEwan;Haruki Murakami;Jhumpa Lahiri;Claire Keegan;Wendell Berry;Leif Enger;Kent Haruf;Cormac McCarthy;Jenny Offill;Don DeLillo;Ben Lerner;Ocean Vuong;Louise Erdrich;Percival Everett;Tommy Orange;Celeste Ng;Han Kang;Richard Powers;Olga Tokarczuk;Karl Ove Knausgård;Raven Leilani',
  historical:
    'Hilary Mantel;Kristin Hannah;Kate Quinn;Ken Follett;Philippa Gregory;Bernard Cornwell;Patrick O\'Brian;Lisa See;Anthony Doerr;Maggie O\'Farrell;Sarah Waters;Geraldine Brooks;Paulette Jiles;Conn Iggulden;Madeline Miller;Min Jin Lee;Edward Rutherfurd',
  classics:
    'Jane Austen;George Eliot;F. Scott Fitzgerald;Herman Melville;Fyodor Dostoyevsky;Fyodor Dostoevsky;Leo Tolstoy;John Steinbeck;Homer;Mary Shelley;Charles Dickens;Charlotte Brontë;Emily Brontë;Anne Brontë;Ernest Hemingway;Virginia Woolf;Thomas Hardy;Victor Hugo;Alexandre Dumas;Mark Twain;Oscar Wilde;William Shakespeare;Virgil;Dante Alighieri;Miguel de Cervantes Saavedra;Henry James;Edith Wharton;Nathaniel Hawthorne;Gustave Flaubert;Franz Kafka;James Joyce;Bram Stoker;Robert Louis Stevenson;Louisa May Alcott;Sophocles;Aeschylus;Euripides;Joseph Conrad;Anton Chekhov;E.M. Forster;William Faulkner;Harper Lee;George Orwell;Evelyn Waugh;Willa Cather;Jules Verne;Elizabeth Gaskell;Wilkie Collins;Geoffrey Chaucer;Ovid;Nikolai Gogol;Ivan Turgenev;Marcel Proust;Zora Neale Hurston',
  ya: 'Suzanne Collins;John Green;Angie Thomas;Rainbow Rowell;Jenny Han;Karen M. McManus;Holly Jackson;Jason Reynolds;Alice Oseman;Veronica Roth;Becky Albertalli',
  history:
    'Barbara W. Tuchman;Mary Beard;David McCullough;Erik Larson;Ron Chernow;Antony Beevor;Tom Holland;Doris Kearns Goodwin;Dan Jones;Rick Atkinson;Howard Zinn;Peter Frankopan;Diarmaid MacCulloch;Timothy Snyder;Eric Foner;Robert A. Caro;Isabel Wilkerson;Patrick Radden Keefe;Thucydides;Herodotus;Tacitus;Livy',
  biography: 'Walter Isaacson;Tara Westover;Michelle Obama;Paul Kalanithi;Michelle Zauner;Jennette McCurdy;Trevor Noah;Mary Karr;Frank McCourt',
  science:
    'Stephen Hawking;Richard Dawkins;Daniel Kahneman;Robin Wall Kimmerer;Carl Sagan;Carlo Rovelli;Oliver Sacks;Bessel van der Kolk;Siddhartha Mukherjee;Mary Roach;Ed Yong;Merlin Sheldrake;Neil deGrasse Tyson;Steven Pinker;Brian Greene;Richard P. Feynman;Jonathan Haidt;Robert M. Sapolsky;Matthew Walker',
  philosophy:
    'Plato;Aristotle;Marcus Aurelius;Epictetus;Seneca;Friedrich Nietzsche;Immanuel Kant;Baruch Spinoza;René Descartes;David Hume;Ludwig Wittgenstein;Simone de Beauvoir;Alasdair MacIntyre;Charles Taylor;Søren Kierkegaard;Hannah Arendt;Martin Heidegger;Jean-Paul Sartre;Arthur Schopenhauer;Byung-Chul Han;Michel Foucault;Boethius;Martha C. Nussbaum;Ryan Holiday;John Stuart Mill;Cicero;Marcus Tullius Cicero;Thomas Hobbes;John Locke;Jean-Jacques Rousseau;Roger Scruton;Josef Pieper;Iris Murdoch',
  religion:
    'J.I. Packer;John Calvin;Dietrich Bonhoeffer;N.T. Wright;Timothy J. Keller;Timothy Keller;Augustine of Hippo;Saint Augustine;St. Augustine;John Piper;R.C. Sproul;Herman Bavinck;Karl Barth;Jonathan Edwards;Thomas à Kempis;Thomas a Kempis;Martin Luther;A.W. Tozer;Dane C. Ortlund;John Owen;Eugene H. Peterson;Henri J.M. Nouwen;Thomas Merton;Rowan Williams;Stanley Hauerwas;Athanasius of Alexandria;Athanasius;John Mark Comer;Dallas Willard;Francis Chan;Tish Harrison Warren;Fleming Rutledge;Michael Horton;Kevin DeYoung;Gregory of Nyssa;Gregory of Nazianzus;Basil the Great;John Chrysostom;Irenaeus of Lyons;Anselm of Canterbury;Thomas Aquinas;Thomas Watson;Richard Baxter;Charles Haddon Spurgeon;Charles H. Spurgeon;D.A. Carson;Sinclair B. Ferguson;Carl R. Trueman;Michael Reeves;Kallistos Ware;Alexander Schmemann;David Bentley Hart;Abraham Joshua Heschel;John Stott;John R.W. Stott;Teresa of Ávila;John of the Cross;Julian of Norwich;Thich Nhat Hanh;Thích Nhất Hạnh;Pema Chödrön;Hans Urs von Balthasar;Geerhardus Vos;Louis Berkhof;Wayne Grudem;Brother Lawrence;John Bunyan;G.K. Beale;Matthew Barrett;Gavin Ortlund',
  selfhelp: 'James Clear;Stephen R. Covey;Mark Manson;Brené Brown;Dale Carnegie;Cal Newport;Eckhart Tolle;Oliver Burkeman;Marie Kondō;Tony Robbins;Robin S. Sharma',
  business: 'Jim Collins;Eric Ries;Peter Thiel;Patrick Lencioni;Simon Sinek;Peter F. Drucker;Michael Lewis;Morgan Housel;Seth Godin;Clayton M. Christensen;Ray Dalio;Ben Horowitz;Kim Malone Scott;Adam M. Grant;Benjamin Graham',
  poetry: 'Rupi Kaur;Mary Oliver;T.S. Eliot;Emily Dickinson;Robert Frost;Ada Limón;Pablo Neruda;Walt Whitman;Seamus Heaney;W.B. Yeats;W.H. Auden;Billy Collins;Christian Wiman;George Herbert;Gerard Manley Hopkins;Louise Glück;Amanda Gorman;Rainer Maria Rilke;Malcolm Guite;Langston Hughes',
  comics: 'Alan Moore;Brian K. Vaughan;Marjane Satrapi;Art Spiegelman;Alison Bechdel;Scott McCloud;Hiromu Arakawa;Bill Watterson;Eiichirō Oda;Naoki Urasawa;Kentaro Miura;Hajime Isayama;Junji Ito;Raina Telgemeier;Craig Thompson;Tatsuya Endo;Jeff Lemire;Tom King',
};

const AUTHOR_GENRE = new Map<string, Genre>(
  (Object.entries(AUTHORS) as [Genre, string][]).flatMap(([g, names]) =>
    names.split(';').map((n): [string, Genre] => [authorKey(n), g]),
  ),
);

/** Exceptions for authors above, and standalone books too well known to miss. */
const TITLES: [RegExp, string, Genre][] = [
  [/^mere christianity|^the problem of pain|^the screwtape letters|^the four loves|^miracles|^a grief observed|^the great divorce|^reflections on the psalms|^the weight of glory/, 'cslewis', 'religion'],
  [/narnia|^the lion the witch|^prince caspian|^the voyage of the dawn|^the silver chair|^the horse and his boy|^the magicians nephew|^the last battle/, 'cslewis', 'fantasy'],
  [/^out of the silent planet|^perelandra|^that hideous strength/, 'cslewis', 'scifi'],
  [/^orthodoxy|^heretics|^the everlasting man/, 'gkchesterton', 'religion'],
  [/father brown|^the man who was thursday/, 'gkchesterton', 'mystery'],
  [/^(nineteen eighty four|1984)\b/, 'georgeorwell', 'scifi'],
  [/^steering the craft|^no time to spare/, 'ursulakleguin', 'nonfiction'],
];

const TITLE_RULES: Rule[] = [
  ['comics', 4, /\bgraphic novel\b|\bmanga\b/],
  ['poetry', 4, /\bpoems\b|\bpoetry\b|\bsonnets\b/],
  ['biography', 4, /\b(a|my) memoir\b|\bmemoirs of\b|\bautobiography\b|\ba (biography|life in letters)\b/],
  ['religion', 4, /\btheolog(y|ical)\b|\bchristian(ity)?\b|\bgospel\b|\bbiblical\b|\bthe bible\b|\bholy (spirit|bible)\b|\b(new|old) testament\b|\bcatechism\b|\bepistles?\b/],
  ['philosophy', 4, /\bphilosophy\b|\bmetaphysics\b|\bethics\b/],
  ['history', 4, /\ba (short |brief |new |concise |global |people s |peoples )?history of (the )?(world|rome|europe|england|america|middle ages|united states|war|africa|china|russia|ancient|modern)/],
];

const CHRISTIAN_PRESS = /crossway|baker academic|eerdmans|intervarsity|\bivp\b|banner of truth|reformation (trust|heritage)|p ?(&|and) ?r publishing|b ?(&|and) ?h academic|zondervan academic|christian focus|lexham|ligonier|st\.? vladimir/i;
const COMICS_PRESS = /\bmarvel\b|\bdc comics\b|image comics|dark horse|\bviz\b|fantagraphics|kodansha comics|\bvertigo\b|boom! studios/i;

type Classifiable = Pick<Book, 'title' | 'fullTitle' | 'author' | 'series' | 'shelves' | 'pubYear' | 'publisher' | 'binding'>;

function fromTitleAndAuthor(b: Classifiable): Verdict {
  const title = normText(b.title);
  const key = authorKey(b.author);
  const hit = (genre: Genre, score = 4): Verdict => ({ genre, score, coarse: genreMeta[genre].fiction ? 'fiction' : 'nonfiction' });
  const saysNovel = /:\s*(a|the) novel\b|\ba novel$/i.test(b.title);

  for (const [re, author, g] of TITLES) if (author === key && re.test(title)) return hit(g);
  if (b.publisher && COMICS_PRESS.test(b.publisher)) return hit('comics');
  const byAuthor = AUTHOR_GENRE.get(key);
  if (byAuthor && !(saysNovel && !genreMeta[byAuthor].fiction)) return hit(byAuthor);
  if (saysNovel) return { ...NOTHING, coarse: 'fiction' };
  if (!b.series) for (const [g, n, re] of TITLE_RULES) if (re.test(title)) return hit(g, n);
  if (b.publisher && CHRISTIAN_PRESS.test(b.publisher)) return hit('religion');
  // Numbered series are novels far more often than not.
  if (b.series && b.series.number !== null && !/introduction|library|studies|commentar|lectures|essays|companion|guide|great (courses|ideas)/i.test(b.series.name)) {
    return { ...NOTHING, coarse: 'fiction' };
  }
  return NOTHING;
}

// ---------------------------------------------------------------- verdict

const STRONG = 3;

/** Best available genre, or null when all we would have is a guess. */
export function classifyGenre(book: Classifiable, subjects: string[] = []): Genre | null {
  let sub = fromSubjects(subjects, book.pubYear);
  const shelf = fromShelves(book.shelves);
  // Subjects outrank shelves, except on the one thing readers do not get wrong: whether it was made up.
  if (shelf.explicit && sub.coarse && sub.coarse !== shelf.coarse && sub.genre !== 'comics' && sub.genre !== 'poetry') {
    sub = NOTHING;
  }
  const guess = fromTitleAndAuthor(book);
  // Exports often carry a reprint's year, which hides that a novel by Dickens is a classic. The name does not.
  const byEra: (Genre | null)[] = ['literary', 'historical', 'romance', 'poetry'];
  if (guess.genre === 'classics' && byEra.includes(sub.genre)) return 'classics';
  if (sub.genre && !isCoarse(sub.genre) && sub.score >= STRONG) return sub.genre;
  // A "classics" shelf holds Plato as well as Austen; if we know the author's field, that says more.
  if (shelf.genre === 'classics' && guess.genre && guess.coarse === 'nonfiction') return guess.genre;
  if (shelf.genre) return shelf.genre;
  const coarse = sub.coarse ?? shelf.coarse;
  // A name-based guess may not contradict what better evidence said about fiction.
  if (guess.genre && (coarse === null || coarse === guess.coarse)) return guess.genre;
  if (sub.genre && !isCoarse(sub.genre) && sub.score >= 2) return sub.genre;
  return coarse ?? guess.coarse;
}
