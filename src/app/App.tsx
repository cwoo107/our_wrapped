import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { booksForYear, buildWrapped, decodeDuetShare, decodeShare, parseGoodreadsCsv, type Enrichment, type Library, type Wrapped } from '../lib';
import type { DevStart } from '../dev';
import { Landing } from './Landing';
import { Preparing } from './Preparing';
import { Setup, type SetupChoice } from './Setup';

const loadStory = () => import('../story/Story').then((m) => ({ default: m.Story }));
const loadSummary = () => import('../summary/Summary').then((m) => ({ default: m.Summary }));
const Story = lazy(loadStory);
const Summary = lazy(loadSummary);
const DuetFlow = lazy(() => import('../duet/DuetFlow').then((m) => ({ default: m.DuetFlow })));

type Screen =
  | { at: 'landing' }
  | { at: 'setup'; library: Library }
  | ({ at: 'preparing'; library: Library } & SetupChoice)
  | { at: 'story'; w: Wrapped }
  | { at: 'summary'; w: Wrapped }
  | { at: 'duet'; first: Wrapped | null; initial: { a: Wrapped; b: Wrapped } | null }
  | { at: 'blank' };

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const BAD_LINK = 'That share link is incomplete or from an older version. Ask for a fresh one, or make your own below.';
const query = new URLSearchParams(location.search);
const DEV = query.has('fixture');

function fromHash(): { screen: Screen; error: string | null } {
  const [, kind, payload] = /^#([wd])=(.*)$/s.exec(location.hash) ?? [];
  if (!kind) return { screen: { at: 'landing' }, error: null };
  try {
    if (kind === 'w') {
      const w = decodeShare(payload);
      if (w) return { screen: { at: 'story', w }, error: null };
    } else {
      const initial = decodeDuetShare(payload);
      if (initial) return { screen: { at: 'duet', first: null, initial }, error: null };
    }
  } catch {
    // fall through to the friendly message
  }
  return { screen: { at: 'landing' }, error: BAD_LINK };
}

export function App() {
  const [start] = useState(fromHash);
  const [screen, setScreen] = useState<Screen>(DEV ? { at: 'blank' } : start.screen);
  const [error, setError] = useState<string | null>(DEV ? null : start.error);
  const [busy, setBusy] = useState<'file' | 'demo' | null>(null);
  const [library, setLibrary] = useState<Library | null>(null);
  const [dev, setDev] = useState<DevStart | null>(null);
  const enrichment = useRef<Record<string, Enrichment>>({});
  const choice = useRef<Omit<SetupChoice, 'year'>>({ name: '', lookup: true });

  // Development: /?fixture. Its own chunk, never fetched otherwise.
  useEffect(() => {
    if (!DEV) return;
    void import('../dev').then(({ devStart }) => {
      const d = devStart(query);
      setDev(d);
      if (d.view === 'story' || d.view === 'summary') setScreen({ at: d.view, w: d.w });
      else if (d.view === 'duet') setScreen({ at: 'duet', first: d.pair ? null : d.w, initial: d.pair });
      else if (d.view === 'setup') setScreen({ at: 'setup', library: d.library });
      else setScreen({ at: 'preparing', library: d.library, name: d.w.name, year: d.w.year, lookup: true });
    });
  }, []);

  // A share link pasted into an open tab.
  useEffect(() => {
    const onHash = () => {
      if (!/^#[wd]=/.test(location.hash)) return;
      const next = fromHash();
      setLibrary(null);
      setError(next.error);
      setScreen(next.screen);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (screen.at === 'setup' || screen.at === 'preparing') {
      void loadStory();
      void loadSummary();
    }
  }, [screen.at]);

  const restart = useCallback(() => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    setLibrary(null);
    setError(null);
    enrichment.current = {};
    setScreen({ at: 'landing' });
  }, []);

  const openCsv = (text: string): Library => {
    const lib = parseGoodreadsCsv(text);
    if (!lib.years.length) {
      throw new Error('That is a Goodreads export, but none of the books in it has a "Date Read", so there is no year to tell. Add finish dates on Goodreads, then export again.');
    }
    enrichment.current = {};
    setLibrary(lib);
    setError(null);
    return lib;
  };

  const onFile = useCallback(async (file: File) => {
    setBusy('file');
    setError(null);
    try {
      if (file.size > 40e6) throw new Error('That file is far larger than any Goodreads export. Look for goodreads_library_export.csv.');
      const lib = openCsv(await file.text());
      setScreen({ at: 'setup', library: lib });
    } catch (e) {
      setError(message(e, 'That file could not be read. Look for goodreads_library_export.csv.'));
      setScreen({ at: 'landing' });
    } finally {
      setBusy(null);
    }
  }, []);

  const onDemo = useCallback(async () => {
    setBusy('demo');
    setError(null);
    try {
      const res = await fetch('/demo/margot.csv');
      const text = res.ok ? await res.text() : '';
      if (!text || text.trimStart().startsWith('<')) throw new Error('The demo library could not be loaded. Check your connection and try again.');
      const lib = openCsv(text);
      choice.current = { name: 'Margot', lookup: true };
      setScreen({ at: 'preparing', library: lib, name: 'Margot', year: lib.years[0], lookup: true });
    } catch (e) {
      setError(message(e, 'The demo library could not be loaded.'));
    } finally {
      setBusy(null);
    }
  }, []);

  const prepare = (lib: Library, c: SetupChoice) => {
    choice.current = { name: c.name, lookup: c.lookup };
    setScreen({ at: 'preparing', library: lib, ...c });
  };

  const onPrepared = (found: Record<string, Enrichment>) => {
    if (screen.at !== 'preparing') return;
    Object.assign(enrichment.current, found);
    if (dev) return setScreen({ at: 'story', w: dev.w });
    try {
      const w = buildWrapped(screen.library, { name: screen.name, year: screen.year, enrichment: enrichment.current });
      // Cover images are fetched by ISBN, so "no lookup" has to mean no ISBNs downstream either.
      if (!screen.lookup) w.books = w.books.map((b) => ({ ...b, isbn: null, coverId: null }));
      setScreen({ at: 'story', w });
    } catch (e) {
      setError(message(e, 'Something in that library could not be added up.'));
      setScreen({ at: 'landing' });
    }
  };

  const view = () => {
    switch (screen.at) {
      case 'blank':
        return null;
      case 'landing':
        return <Landing error={error} busy={busy} onFile={onFile} onDemo={onDemo} onDuet={() => setScreen({ at: 'duet', first: null, initial: null })} onDismissError={() => setError(null)} />;
      case 'setup':
        return <Setup library={screen.library} initialName={choice.current.name} onSubmit={(c) => prepare(screen.library, c)} onBack={restart} onFile={onFile} />;
      case 'preparing':
        return (
          <Preparing
            key={screen.year}
            name={screen.name}
            year={screen.year}
            lookup={screen.lookup}
            books={safeBooks(screen.library, screen.year)}
            onDone={onPrepared}
          />
        );
      case 'story':
        return <Story w={screen.w} startAt={dev?.scene} hold={dev?.hold} onFinish={() => setScreen({ at: 'summary', w: screen.w })} />;
      case 'summary': {
        const lib = library ?? dev?.library ?? null;
        return (
          <Summary
            w={screen.w}
            library={lib}
            onReplay={() => setScreen({ at: 'story', w: screen.w })}
            onRestart={restart}
            onDuet={() => setScreen({ at: 'duet', first: screen.w, initial: null })}
            onChangeYear={(year) => lib && prepare(lib, { name: screen.w.name, lookup: choice.current.lookup, year })}
          />
        );
      }
      case 'duet': {
        const first = screen.first;
        return <DuetFlow first={first} initial={screen.initial} onExit={() => (first ? setScreen({ at: 'summary', w: first }) : restart())} />;
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={null}>{view()}</Suspense>
    </MotionConfig>
  );
}

function safeBooks(library: Library, year: number) {
  try {
    return booksForYear(library, year);
  } catch {
    return library.books.filter((b) => b.dateRead?.startsWith(String(year)));
  }
}
