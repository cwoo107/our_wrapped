import { coverUrls, type WBook } from '../lib';

/** The least a book needs to be drawn as a cover or a spine. WBook satisfies it. */
export type CoverBook = Pick<WBook, 'title' | 'author'> & Partial<Pick<WBook, 'isbn' | 'coverId' | 'pages'>>;

type Result = string | null;

/**
 * Open Library answers about 100 cover requests by ISBN per five minutes and IP, then 429s; covers
 * by id (and our own files) are not limited. So by-ISBN requests go through one queue: a burst of
 * BURST for whatever the page asks for first, then one every DRIP_MS, only for covers on the page.
 * 40 + 50 in any five minutes stays inside the limit, with a little over for the posters (art.ts).
 */
const BURST = 40;
const DRIP_MS = 6_000;
const PARALLEL = 5;
/** After being refused: wait this long, doubling up to the longest, until something loads again. */
const PAUSE_MS = 15_000;
const PAUSE_MAX_MS = 300_000;

/** Final answers only. A book we have not heard a straight answer about is simply absent. */
const settled = new Map<string, Result>();
const pending = new Map<string, Promise<Result>>();

function urlsFor(b: CoverBook): string[] {
  try {
    return coverUrls({ isbn: b.isbn ?? null, coverId: b.coverId ?? null }, 'M');
  } catch {
    return [];
  }
}
const byIsbn = (url: string) => url.includes('/b/isbn/');

function loads(url: string): Promise<boolean> {
  return new Promise((done) => {
    const img = new Image();
    // Anonymous CORS so covers can be drawn into the share image without tainting the canvas.
    img.crossOrigin = 'anonymous';
    // Open Library answers some misses with a 1x1 image rather than an error.
    img.onload = () => done(img.naturalWidth > 10);
    img.onerror = () => done(false);
    img.src = url;
  });
}

/**
 * Fetched, rather than handed to an <img>, because only fetch says why it failed. Open Library's 404
 * is readable across origins, so it is a real "no such cover"; everything else (429, 5xx, a
 * network error, an unreadable answer) is `undefined`: ask again later. The art is kept as a blob
 * so that showing it again never costs another request.
 */
async function ask(url: string): Promise<Result | undefined> {
  try {
    const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15_000) });
    if (res.status === 404) return null;
    if (!res.ok) return undefined;
    const art = URL.createObjectURL(await res.blob());
    if (await loads(art)) return art;
    URL.revokeObjectURL(art);
    return null;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- the by-ISBN queue

interface Job {
  key: string;
  url: string;
  done(r: Result): void;
}
const jobs = new Map<string, Job>();
/** Place in the current preload list, best first. */
const rank = new Map<string, number>();
/** Covers that have been put on the page, and when: the latest are the likeliest to be in view. */
const wanted = new Map<string, number>();

let burst = BURST;
let running = 0;
let refusals = 0;
let pausedUntil = 0;
let nextDrip = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function nextJob(): Job | undefined {
  const all = [...jobs.values()];
  if (burst > 0) {
    const listed = all.filter((j) => rank.has(j.key)).sort((a, b) => rank.get(a.key)! - rank.get(b.key)!);
    if (listed.length) return listed[0];
  }
  // Sorting is stable, so covers that arrived together keep their order on the page.
  return all.filter((j) => wanted.has(j.key)).sort((a, b) => wanted.get(b.key)! - wanted.get(a.key)!)[0];
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(pump, Math.max(0, pausedUntil - Date.now(), burst > 0 ? 0 : nextDrip - Date.now()));
}

function pump() {
  if (Date.now() < pausedUntil || (burst === 0 && Date.now() < nextDrip)) return schedule();
  while (running < (burst > 0 ? PARALLEL : 1)) {
    const job = nextJob();
    if (!job) return;
    jobs.delete(job.key);
    running++;
    if (burst > 0) burst--;
    if (burst === 0) nextDrip = Date.now() + DRIP_MS;
    void ask(job.url).then((r) => {
      running--;
      if (r === undefined) {
        jobs.set(job.key, job);
        // One failure is a hiccup. Two in a row is a closed door: stop spending and knock slowly.
        // (Requests already in flight when it closed say nothing new.)
        if (Date.now() >= pausedUntil && ++refusals >= 2) {
          burst = 0;
          pausedUntil = Date.now() + Math.min(PAUSE_MAX_MS, PAUSE_MS * 2 ** (refusals - 2));
        }
      } else {
        refusals = 0;
        pausedUntil = 0;
        job.done(r);
      }
      schedule();
    });
    if (burst === 0) return;
  }
}

// ---------------------------------------------------------------- lookups

/** `undefined` = no answer yet, `null` = no art exists, string = this URL is loaded and cached. */
export function knownCover(b: CoverBook): Result | undefined {
  const urls = urlsFor(b);
  return urls.length ? settled.get(urls[0]) : null;
}

/** Settles `answer` when there is a final one; `tried` as soon as only the queue is left to ask. */
function lookUp(b: CoverBook): { answer: Promise<Result>; tried: Promise<unknown> } {
  const urls = urlsFor(b);
  const key = urls[0];
  const known = urls.length ? settled.get(key) : null;
  if (known !== undefined) return { answer: Promise.resolve(known), tried: Promise.resolve() };
  let tried: Promise<unknown> = Promise.resolve();
  let answer = pending.get(key);
  if (!answer) {
    answer = new Promise<Result>((resolve) => {
      const done = (r: Result) => {
        settled.set(key, r);
        pending.delete(key);
        resolve(r);
      };
      tried = (async () => {
        for (const u of urls) {
          if (!byIsbn(u) && (await loads(u))) return done(u);
        }
        // The last candidate gets the final word, through the queue: by ISBN, or a by-id cover
        // that would not load and may just have met a bad connection.
        jobs.set(key, { key, url: urls[urls.length - 1], done });
        schedule();
      })();
    });
    pending.set(key, answer);
  }
  return { answer, tried };
}

/**
 * The art for a cover on the page. Tries each candidate in order and remembers the answer for the
 * session. While Open Library is refusing us this stays pending, and resolves when it relents.
 */
export function resolveCover(b: CoverBook): Promise<Result> {
  const key = urlsFor(b)[0];
  if (key && !settled.has(key)) {
    // Coarse on purpose: everything mounted together counts as one arrival.
    wanted.set(key, Math.floor(Date.now() / 250));
    if (jobs.has(key)) schedule();
  }
  return lookUp(b).answer;
}

/** Warm the cache a few at a time, in the order given. Returns a cancel function. */
export function preloadCovers(books: CoverBook[], parallel = 5): () => void {
  const queue = books.filter((b) => knownCover(b) === undefined);
  const keys = queue.map((b) => urlsFor(b)[0]);
  keys.forEach((k, i) => rank.set(k, i));
  let live = true;
  const next = async (): Promise<void> => {
    const b = queue.shift();
    if (!b || !live) return;
    await lookUp(b).tried;
    return next();
  };
  for (let i = 0; i < parallel; i++) void next();
  return () => {
    live = false;
    keys.forEach((k) => rank.delete(k));
  };
}
