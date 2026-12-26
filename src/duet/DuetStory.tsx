import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Grain, preloadCovers, useReducedMotion, useSize } from '../kit';
import { buildDuet, type Wrapped } from '../lib';
import { polygon } from './poses';
import { duetScenes } from './scenes';
import type { DuetScene, DuetSceneProps } from './types';
import styles from './DuetStory.module.css';

export interface DuetStoryProps {
  a: Wrapped;
  b: Wrapped;
  onExit: () => void;
  exitLabel: string;
}
interface Page { key: number; ix: number }

const query = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
const HOLD_MS = 220;

/**
 * The comparison: a tap-through story on one continuous stage. The scenes swap their type and
 * books, but the tomato sheet and the cobalt sheet underneath are the same two objects from the
 * first page to the last.
 */
export function DuetStory({ a, b, onExit, exitLabel }: DuetStoryProps) {
  const d = useMemo(() => buildDuet(a, b), [a, b]);
  const list = useMemo(() => duetScenes.filter((s) => !s.when || s.when(d, a, b)), [d, a, b]);
  const reduced = useReducedMotion();
  const [root, size] = useSize<HTMLElement>();
  const wide = size.w >= size.h;

  const [page, setPage] = useState<Page>(() => ({ key: 0, ix: Math.max(0, list.findIndex((s) => s.id === query?.get('scene'))) }));
  const [old, setOld] = useState<Page | null>(null);
  const [activeKey, setActiveKey] = useState(-1);
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const scene = list[page.ix];
  const last = page.ix === list.length - 1;
  const stopped = paused || holding || last || !!query?.has('hold');

  const jump = useCallback(
    (ix: number) => {
      if (ix < 0 || ix >= list.length) return;
      setOld(page);
      setPhase(0);
      setPage({ key: page.key + 1, ix });
    },
    [page, list],
  );
  const go = useCallback((dir: 1 | -1) => jump(page.ix + dir), [jump, page.ix]);

  useEffect(() => {
    const on = setTimeout(() => setActiveKey(page.key), page.key === 0 || reduced ? 150 : 430);
    const off = setTimeout(() => setOld(null), 420);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, [page.key, reduced]);

  useEffect(
    () => preloadCovers([...d.shared, d.swaps.fromA, d.swaps.fromB, ...d.a.favorites, ...d.b.favorites].filter((x) => x !== null).slice(0, 60)),
    [d],
  );

  // Auto-advance, written straight to the DOM.
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const elapsed = useRef(0);
  const goRef = useRef(go);
  goRef.current = go;
  const paint = (ix: number, k: number) => {
    for (const side of [0, 1]) {
      const el = fills.current[side * 100 + ix];
      if (el) el.style.transform = `scaleX(${k})`;
    }
  };
  useEffect(() => {
    elapsed.current = 0;
    list.forEach((_, i) => paint(i, i < page.ix || (i === page.ix && i === list.length - 1) ? 1 : 0));
  }, [page.key, page.ix, list]);
  useEffect(() => {
    if (stopped || activeKey !== page.key) return;
    let raf = 0, then = performance.now();
    const tick = (now: number) => {
      if (!document.hidden) elapsed.current += Math.min(100, now - then);
      then = now;
      const k = Math.min(1, elapsed.current / scene.duration);
      paint(page.ix, k);
      if (k >= 1) goRef.current(1);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stopped, activeKey, page.key, page.ix, scene.duration]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onControl = (e.target as HTMLElement).closest?.('button, a, input');
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onExit();
      else if (e.key === ' ' && !onControl) setPaused((p) => !p);
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [go, onExit]);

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
    else if (ms < HOLD_MS + 40 && Math.hypot(dx, dy) < 12) go(e.clientX < size.w / 3 ? -1 : 1);
  };

  const pose = scene.pose({ wide, phase, match: d.match });
  const [left, right, bar] = scene.chrome(wide);
  const bars = [bar ?? left, bar ?? right];
  const move = reduced ? { duration: 0 } : { type: 'spring' as const, visualDuration: pose.time ?? 0.62, bounce: pose.time && pose.time > 1 ? 0 : 0.16 };
  const props = { d, a, b, wide, onExit, exitLabel, onReplay: () => jump(0) };

  return (
    <main
      ref={root}
      className={styles.stage}
      data-scene={scene.id}
      aria-roledescription="story"
      aria-label={`${a.name} and ${b.name}, ${d.year} in books`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={release}
      onPointerLeave={release}
      onContextMenu={(e) => press.current && e.preventDefault()}
    >
      <div className={styles.table} style={{ background: `var(--${scene.base})` }} aria-hidden>
        {size.w > 0 && (
          <>
            <motion.div className={`${styles.sheet} ${styles.a}`} initial={false} animate={{ clipPath: polygon(pose.a) }} transition={move} />
            <motion.div className={`${styles.sheet} ${styles.b} ${scene.base === 'paper' ? styles.over : ''}`} initial={false} animate={{ clipPath: polygon(pose.b) }} transition={move} />
          </>
        )}
      </div>

      {size.w > 0 &&
        [old, page].map(
          (p) =>
            p && (
              <section key={p.key} className={`${styles.page} ${p === old ? styles.out : ''}`} aria-hidden={p === old || undefined} inert={p === old || undefined}>
                <Body def={list[p.ix]} props={props} active={p === page && activeKey === p.key} setPhase={p === page ? setPhase : noop} />
              </section>
            ),
        )}
      <Grain />

      <div className={styles.chrome}>
        <div className={styles.bars} aria-hidden>
          {bars.map((c, side) => (
            <div key={side} className={styles.bar} style={{ color: `var(--${c})`, clipPath: bars[0] === bars[1] ? (side ? 'inset(0 0 0 100%)' : undefined) : side ? 'inset(0 0 0 50%)' : 'inset(0 50% 0 0)' }}>
              {list.map((s, i) => (
                <span key={s.id} className={styles.segment}>
                  <span ref={(el) => void (fills.current[side * 100 + i] = el)} className={styles.fill} />
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className={styles.row}>
          <span className={`t-label ${styles.running}`} style={{ color: `var(--${left})` }}>{a.name} & {b.name}</span>
          <span className={styles.controls} style={{ color: `var(--${right})` }}>
            <Icon label="Previous page" className={styles.nav} disabled={page.ix === 0} onClick={() => go(-1)} d="M14 5 7 12l7 7" />
            <span className={`t-label ${styles.folio}`} aria-live="polite">
              <span className="sr-only">Page </span>{page.ix + 1}<span aria-hidden>/</span><span className="sr-only"> of </span>{list.length}
            </span>
            <Icon label="Next page" className={styles.nav} disabled={last} onClick={() => go(1)} d="m10 5 7 7-7 7" />
            <Icon label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)} d={paused ? 'M8 5v14l11-7Z' : 'M8.5 5v14M15.5 5v14'} solid={paused} />
            <Icon label="Close" onClick={onExit} d="m6 6 12 12M18 6 6 18" />
          </span>
        </div>
      </div>
    </main>
  );
}

const noop = () => undefined;

function Body({ def, props, active, setPhase }: { def: DuetScene; props: Omit<DuetSceneProps, 'active' | 'setPhase'>; active: boolean; setPhase: (n: number) => void }) {
  return <def.Component {...props} active={active} setPhase={setPhase} />;
}

function Icon({ label, d, solid, className, ...rest }: { label: string; d: string; solid?: boolean; className?: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} className={`${styles.icon} ${className ?? ''}`} {...rest}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill={solid ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round"><path d={d} /></svg>
    </button>
  );
}
