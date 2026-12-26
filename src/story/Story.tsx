import { animate, motion, type TargetAndTransition, type Transition } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { C, Grain, preloadCovers, themeStyle, useReducedMotion, type ColorName } from '../kit';
import type { Wrapped } from '../lib';
import { scenes as allScenes } from './scenes';
import type { Entrance, SceneDef } from './types';
import styles from './Story.module.css';

export interface StoryProps {
  w: Wrapped;
  /** After the last scene, and from the close control. */
  onFinish: () => void;
  /** Scene id to open on. */
  startAt?: string;
  /** Disable auto-advance (development). */
  hold?: boolean;
}

interface Page { key: number; ix: number; dir: 1 | -1; enter: Entrance | 'none' | 'fade'; done: boolean }

/** ms from the start of a transition until the incoming scene may begin its choreography. */
const ACTIVE_AFTER = 460;
const HOLD_MS = 220;
const turnEase = [0.6, 0.02, 0.22, 1] as const;

/** Every page always animates to a complete pose; a key left out would spring back to its initial value. */
const REST = { y: '0%', rotateY: 0, opacity: 1, clipPath: 'polygon(-1% 0%, 101% 0%, 121% 100%, -21% 100%)' };
const TURN: Transition = { duration: 0.85, ease: turnEase };
const FALL: Transition = { type: 'spring', stiffness: 150, damping: 25 };
type Move = { initial: TargetAndTransition | false; animate: TargetAndTransition; transition: Transition };

/** Motion for the page coming in. */
function entering(p: Page): Move {
  const back = p.dir < 0;
  switch (p.enter) {
    case 'turn':
      // Forward: this page lies still underneath while the old one turns off it. Back: it turns back over.
      return { initial: back ? { ...REST, rotateY: -112 } : REST, animate: REST, transition: TURN };
    case 'wipe':
      return {
        initial: { ...REST, clipPath: back ? 'polygon(-40% 0%, -20% 0%, 0% 100%, -40% 100%)' : 'polygon(120% 0%, 140% 0%, 140% 100%, 100% 100%)' },
        animate: REST,
        transition: { duration: 0.72, ease: turnEase, delay: 0.1 },
      };
    case 'drop':
      return { initial: { ...REST, y: back ? '100%' : '-100%' }, animate: REST, transition: FALL };
    case 'fade':
      return { initial: { ...REST, opacity: 0 }, animate: REST, transition: { duration: 0.3 } };
    default:
      return { initial: false, animate: REST, transition: { duration: 0 } };
  }
}

/** Motion for the page being replaced, decided by how the new one (`by`) arrives. */
function leaving(by: Page): Omit<Move, 'initial'> {
  if (by.enter === 'turn' && by.dir > 0) return { animate: { ...REST, rotateY: -112 }, transition: TURN };
  // The falling slab shoves the old page out ahead of it.
  if (by.enter === 'drop') return { animate: { ...REST, y: by.dir > 0 ? '100%' : '-100%' }, transition: FALL };
  return { animate: REST, transition: { duration: 0 } };
}

export function Story({ w, onFinish, startAt, hold = false }: StoryProps) {
  const list = useMemo(() => allScenes.filter((s) => !s.when || s.when(w)), [w]);
  const reduced = useReducedMotion();
  const [pages, setPages] = useState<Page[]>(() => [
    { key: 0, ix: Math.max(0, list.findIndex((s) => s.id === startAt)), dir: 1, enter: 'none', done: true },
  ]);
  const page = pages[pages.length - 1];
  const scene = list[page.ix];
  const [activeKey, setActiveKey] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const stopped = paused || holding || hold;
  const root = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (dir: 1 | -1) => {
      const ix = page.ix + dir;
      if (ix >= list.length) return onFinish();
      if (ix < 0) return;
      const enter = reduced ? 'fade' : ((dir > 0 ? list[ix] : list[page.ix]).enter ?? 'wipe');
      // Only the current page and the one arriving are ever mounted; hurrying drops older ones.
      setPages([page, { key: page.key + 1, ix, dir, enter, done: false }]);
    },
    [page, list, reduced, onFinish],
  );

  // A scene wakes once it is mostly uncovered; the old page unmounts when the move is over.
  useEffect(() => {
    const id = setTimeout(() => setActiveKey(page.key), page.enter === 'none' ? 120 : page.enter === 'fade' ? 150 : ACTIVE_AFTER);
    const end = setTimeout(() => setPages((ps) => (ps.length > 1 ? ps.slice(-1).map((p) => ({ ...p, done: true })) : ps)), 1050);
    return () => {
      clearTimeout(id);
      clearTimeout(end);
    };
  }, [page.key, page.enter]);

  // Auto-advance. The bar is written straight to the DOM; React never renders per frame.
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const elapsed = useRef(0);
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    elapsed.current = 0;
    fills.current.forEach((el, i) => el && (el.style.transform = `scaleX(${i < page.ix ? 1 : 0})`));
  }, [page.key, page.ix]);
  useEffect(() => {
    if (stopped || activeKey !== page.key) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      if (!document.hidden) elapsed.current += Math.min(100, now - last);
      last = now;
      const k = Math.min(1, elapsed.current / scene.duration);
      const el = fills.current[page.ix];
      if (el) el.style.transform = `scaleX(${k})`;
      if (k >= 1) goRef.current(1);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stopped, activeKey, page.key, page.ix, scene.duration]);

  // Tint the browser's own chrome to match the page.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const color = C[scene.theme.bg.replace(/^var\(--|\)$/g, '') as ColorName];
    if (!meta || !color) return;
    const before = meta.content;
    meta.content = color;
    return () => {
      meta.content = before;
    };
  }, [scene]);

  // Covers: the ones scenes show large first, then the rest of the year.
  useEffect(() => {
    const first = [
      ...w.favorites,
      ...(w.ratings ? [...w.ratings.hiddenGems, ...w.ratings.unpopularOpinions] : []),
      ...Object.values(w.superlatives),
      ...(w.time ? [w.time.oldest, w.time.newest] : []),
      w.rhythm.first,
      w.rhythm.last,
    ].filter((ix): ix is number => ix !== null);
    const order = [...new Set([...first, ...w.books.keys()])].slice(0, 90);
    return preloadCovers(order.map((ix) => w.books[ix]).filter(Boolean));
  }, [w]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onControl = (e.target as HTMLElement).closest?.('button, a, input, select, textarea');
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onFinish();
      else if (e.key === ' ' && !onControl) setPaused((p) => !p);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onFinish]);

  // Pointer: tap a side, swipe, or press and hold to read.
  const press = useRef<{ x: number; y: number; t: number; timer: number } | null>(null);
  const release = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
    setHolding(false);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button, a, input, [data-interactive]')) return;
    press.current = { x: e.clientX, y: e.clientY, t: performance.now(), timer: window.setTimeout(() => setHolding(true), HOLD_MS) };
  };
  const up = (e: PointerEvent) => {
    const p = press.current;
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, ms = performance.now() - p.t;
    release();
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
    else if (ms < HOLD_MS + 40 && Math.hypot(dx, dy) < 12) {
      const r = root.current!.getBoundingClientRect();
      go(e.clientX - r.left < r.width / 3 ? -1 : 1);
    }
  };

  const incoming = pages.length > 1 ? page : null;
  return (
    <main
      ref={root}
      className={styles.stage}
      data-scene={scene.id}
      aria-roledescription="story"
      aria-label={`${w.name}, ${w.year} in books`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={release}
      onPointerLeave={release}
      onContextMenu={(e) => press.current && e.preventDefault()}
    >
      {pages.map((p) => {
        const isOut = incoming !== null && p !== incoming;
        const enter = entering(p);
        const m = isOut ? leaving(incoming) : enter;
        const onTop = incoming?.enter === 'turn' && incoming.dir > 0 ? isOut : !isOut;
        return (
          <motion.section
            key={p.key}
            className={`${styles.page} themed`}
            style={{ ...themeStyle(list[p.ix].theme), zIndex: onTop ? 3 : 1, transformPerspective: 2200, transformOrigin: '0% 50%' }}
            initial={enter.initial}
            animate={m.animate}
            transition={m.transition}
            aria-hidden={isOut || undefined}
            inert={isOut || undefined}
          >
            <SceneBody def={list[p.ix]} w={w} active={activeKey === p.key && !isOut} onNext={() => go(1)} />
            <Grain />
            {incoming?.enter === 'turn' && !onTop && <Shade back={incoming.dir < 0} key={incoming.key} />}
          </motion.section>
        );
      })}
      {incoming?.enter === 'wipe' && <Band key={`b${incoming.key}`} def={scene} back={incoming.dir < 0} />}

      <div className={styles.chrome} style={{ color: scene.theme.fg }}>
        <div className={styles.bar} aria-hidden>
          {list.map((s, i) => (
            <span key={s.id} className={styles.segment}>
              <span ref={(el) => void (fills.current[i] = el)} className={styles.fill} />
            </span>
          ))}
        </div>
        <div className={styles.row}>
          <span className={`t-label ${styles.running}`}>{w.name}, {w.year}</span>
          <span className={styles.controls}>
            <IconButton label="Previous page" className={styles.nav} disabled={page.ix === 0} onClick={() => go(-1)} d="M14 5 7 12l7 7" />
            <span className={`t-label ${styles.folio}`} aria-live="polite">
              <span className="sr-only">Page </span>{page.ix + 1}<span aria-hidden>/</span><span className="sr-only"> of </span>{list.length}
            </span>
            <IconButton label="Next page" className={styles.nav} onClick={() => go(1)} d="m10 5 7 7-7 7" />
            <IconButton label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)} d={paused ? 'M8 5v14l11-7Z' : 'M8.5 5v14M15.5 5v14'} solid={paused} />
            <IconButton label="Skip to summary" onClick={onFinish} d="m6 6 12 12M18 6 6 18" />
          </span>
        </div>
      </div>
    </main>
  );
}

function SceneBody({ def, w, active, onNext }: { def: SceneDef; w: Wrapped; active: boolean; onNext: () => void }) {
  return <def.Component w={w} active={active} onNext={onNext} />;
}

/** The strip of accent ink that runs ahead of a wipe. */
function Band({ def, back }: { def: SceneDef; back: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const c = animate(
      el,
      { x: back ? ['-60%', '125%'] : ['125%', '-60%'] },
      { duration: 0.78, ease: [...turnEase] },
    );
    return () => c.stop();
  }, [back]);
  return <div ref={ref} aria-hidden className={styles.band} style={{ background: (back && def.theme.accent2) || def.theme.accent, transform: `translateX(${back ? -60 : 125}%)` }} />;
}

/** Flat shadow the turning page casts on the one beneath. */
function Shade({ back }: { back: boolean }) {
  return (
    <motion.div
      aria-hidden
      className={styles.shade}
      initial={{ opacity: back ? 0 : 0.45 }}
      animate={{ opacity: back ? 0.45 : 0 }}
      transition={{ duration: 0.75, ease: 'easeIn' }}
    />
  );
}

function IconButton({ label, d, solid, className, ...rest }: { label: string; d: string; solid?: boolean; className?: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} className={`${styles.icon} ${className ?? ''}`} {...rest}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill={solid ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </button>
  );
}
