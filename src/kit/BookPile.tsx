import { useEffect, useRef, type PointerEvent as RPointerEvent } from 'react';
import { BookCover } from './BookCover';
import type { CoverBook } from './covers';
import { rng } from './hash';
import { useReducedMotion, useSize } from './hooks';
import type { ColorName } from './palette';
import { box, World, type Body } from './physics';
import styles from './BookPile.module.css';

export interface Rect { x: number; y: number; w: number; h: number }

export interface BookPileProps {
  /** Dropped in this order. Keep it to about 30. */
  books: CoverBook[];
  /** Cover width in px, given the size of the box. */
  coverWidth: (size: { w: number; h: number }) => number;
  /** Solid things for the books to land on, in px within the box (e.g. measured letters). */
  colliders?: Rect[];
  /** Start dropping when true. */
  play?: boolean;
  /** Seconds between books. */
  interval?: number;
  /**
   * Keep the settled pile below this y (px). The fall is rehearsed off screen first: a few different
   * throws, then fewer books, until one lands clear of whatever is above the line.
   */
  ceiling?: number;
  /** Fraction of the width books rain over, centered. */
  spread?: number;
  /** Let people pick books up and throw them. Do not use inside the story (it eats taps). */
  draggable?: boolean;
  avoid?: ColorName;
  /** A book struck collider `ix` at `speed` (m/s, roughly 2-15). */
  onHit?: (ix: number, speed: number) => void;
}

const PX = 100;

/**
 * Real book covers falling into a real pile: rigid-body physics, floor and side walls included.
 * Fills its positioned parent. Deterministic for the same books and size. With reduced motion the
 * pile is simulated up front and simply shown at rest.
 */
export function BookPile({ books, coverWidth, colliders, play = true, interval = 0.12, ceiling = 0, spread = 0.8, draggable, avoid, onHit }: BookPileProps) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const reduced = useReducedMotion();
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const started = useRef(false);
  const hit = useRef(onHit);
  hit.current = onHit;
  const drag = useRef<{ body: Body; lx: number; ly: number; x: number; y: number } | null>(null);
  const live = useRef<{ bodies: Body[]; wake: () => void } | null>(null);
  const cw = w ? coverWidth({ w, h }) : 0;
  const solid = JSON.stringify(colliders ?? []);

  useEffect(() => {
    if (!w || !h || !play || (colliders && !colliders.length)) return;
    const W = w / PX, H = h / PX;
    const dt = 1 / 120;
    const stage = (count: number, seed: number) => {
      const world = new World();
      world.bodies.push(box(W * 3, 2, W / 2, H + 1, 0, 0), box(2, H * 8, -1, 0, 0, 0), box(2, H * 8, W + 1, 0, 0, 0));
      (JSON.parse(solid) as Rect[]).forEach((r, i) => world.bodies.push(box(r.w / PX, r.h / PX, (r.x + r.w / 2) / PX, (r.y + r.h / 2) / PX, 0, 0, i)));
      const r = rng(count * 7919 + seed * 101 + 17);
      const bodies = books.slice(0, count).map((_, i) => {
        const s = (cw * (0.9 + r() * 0.22)) / PX;
        const lane = ((i * 0.618 + 0.5 + seed * 0.13) % 1) - 0.5; // golden-ratio lanes: neighbors in time land apart
        const b = box(s, s * 1.5, W / 2 + lane * W * spread, -s * 1.6 - r() * s, (r() - 0.5) * 0.9, 1);
        b.vy = 5;
        b.va = (r() - 0.5) * 2.4;
        return b;
      });
      let t = 0, added = 0;
      const tick = () => {
        while (added < bodies.length && t >= added * interval) world.bodies.push(bodies[added++]);
        world.step(dt);
        t += dt;
      };
      const settle = () => {
        for (let i = 0; i < 1100 && !(added === bodies.length && i > 200 && world.resting()); i++) tick();
      };
      return { world, bodies, tick, settle, full: () => added === bodies.length };
    };
    // The solver is deterministic, so what lands clear in rehearsal lands clear on screen.
    let pick: [number, number] = [books.length, 0];
    if (ceiling > 0) {
      const clear = (count: number, seed: number) => {
        const s = stage(count, seed);
        s.settle();
        return s.bodies.every((b) => (b.y - (Math.abs(Math.sin(b.a)) * b.w + Math.abs(Math.cos(b.a)) * b.h) / 2) * PX > ceiling);
      };
      search: for (let count = books.length; count > 0; count--)
        for (let seed = 0; seed < 4; seed++) {
          pick = [count, seed];
          if (clear(count, seed)) break search;
        }
    }
    const { world, bodies, tick: advance, settle, full } = stage(...pick);
    items.current.slice(bodies.length).forEach((el) => el && (el.style.visibility = 'hidden'));
    const paint = () => {
      for (let i = 0; i < bodies.length; i++) {
        const el = items.current[i], b = bodies[i];
        if (el) {
          el.style.width = `${b.w * PX}px`;
          el.style.visibility = 'visible';
          el.style.transform = `translate(${(b.x - b.w / 2) * PX}px, ${(b.y - b.h / 2) * PX}px) rotate(${b.a}rad)`;
        }
      }
    };
    let quiet = 0;
    const tick = () => {
      const d = drag.current;
      if (d) {
        const c = Math.cos(d.body.a), s = Math.sin(d.body.a);
        const px = d.body.x + c * d.lx - s * d.ly, py = d.body.y + s * d.lx + c * d.ly;
        d.body.vx = (d.x - px) * 14;
        d.body.vy = (d.y - py) * 14;
        d.body.va *= 0.94;
      }
      advance();
    };

    // After a resize, or for reduced motion, go straight to the settled pile.
    if (reduced || started.current) {
      settle();
      paint();
      if (!draggable || reduced) return;
    }
    started.current = true;
    world.onHit = (tag, speed) => hit.current?.(tag, speed);
    let raf = 0, last = 0, acc = 0;
    const frame = (now: number) => {
      acc += Math.min(0.05, last ? (now - last) / 1000 : dt);
      last = now;
      while (acc >= dt) {
        tick();
        acc -= dt;
      }
      paint();
      quiet = full() && !drag.current && world.resting() ? quiet + 1 : 0;
      raf = quiet > 30 ? 0 : requestAnimationFrame(frame);
    };
    const wake = () => {
      quiet = 0;
      last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    live.current = { bodies, wake };
    wake();
    return () => {
      cancelAnimationFrame(raf);
      live.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, play, solid, reduced, books, cw, interval, spread, draggable, ceiling]);

  const at = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / PX, y: (e.clientY - r.top) / PX };
  };
  const grab = (e: RPointerEvent<HTMLDivElement>, i: number) => {
    const L = live.current;
    const body = L?.bodies[i];
    if (!draggable || !L || !body) return;
    const p = at(e);
    const c = Math.cos(body.a), s = Math.sin(body.a), dx = p.x - body.x, dy = p.y - body.y;
    drag.current = { body, lx: c * dx + s * dy, ly: -s * dx + c * dy, ...p };
    e.currentTarget.setPointerCapture(e.pointerId);
    L.wake();
  };
  const move = (e: RPointerEvent) => {
    if (drag.current) Object.assign(drag.current, at(e));
  };
  const drop = () => {
    drag.current = null;
  };

  return (
    <div ref={ref} className={`${styles.pile} ${draggable ? styles.draggable : ''}`}>
      {books.map((b, i) => (
        <div
          key={i}
          ref={(el) => void (items.current[i] = el)}
          className={styles.item}
          onPointerDown={draggable ? (e) => grab(e, i) : undefined}
          onPointerMove={draggable ? move : undefined}
          onPointerUp={draggable ? drop : undefined}
          onPointerCancel={draggable ? drop : undefined}
        >
          <BookCover book={b} avoid={avoid} />
        </div>
      ))}
    </div>
  );
}
