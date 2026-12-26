import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Spine, useReducedMotion } from '../kit';
import { shelfBooks } from './showcase';
import styles from './Landing.module.css';

const SPLIT = 34;

/**
 * A shelf that notices you: spines rise and lean away around the pointer, each on its own spring.
 * With no pointer (or on touch) a slow swell travels along it instead. The gap holds `children`.
 */
export function HeroShelf({ parted, children }: { parted: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const spines = [...el.querySelectorAll<HTMLElement>('[data-spine]')];
    let xs: number[] = [];
    let shelfTop = 0, seen = true;
    const measure = () => {
      xs = spines.map((s) => {
        const r = s.parentElement!.getBoundingClientRect();
        return r.left + s.offsetLeft - s.parentElement!.offsetLeft + s.offsetWidth / 2;
      });
      shelfTop = el.getBoundingClientRect().top + scrollY;
    };
    const lift = new Float32Array(spines.length), speed = new Float32Array(spines.length), lean = new Float32Array(spines.length);
    let px = -1e4, near = 0, touchless = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      px = e.clientX;
      const dy = shelfTop - (e.clientY + scrollY);
      near = dy < 0 ? 1 : Math.max(0, 1 - dy / 420);
      touchless = performance.now();
    };
    const out = () => (near = 0);
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = seen ? requestAnimationFrame(frame) : 0;
      const idle = near === 0 || now - touchless > 6000;
      const wave = ((now - t0) / 5200) % 1.6;
      const cx = idle ? wave * innerWidth * 1.3 - innerWidth * 0.3 : px;
      const amp = idle ? 16 : 40 * near;
      const reach = idle ? 150 : 95;
      for (let i = 0; i < spines.length; i++) {
        const d = (xs[i] - cx) / reach;
        const g = Math.exp(-d * d);
        speed[i] = (speed[i] + (amp * g - lift[i]) * 0.09) * 0.78;
        lift[i] += speed[i];
        lean[i] += ((idle ? 0 : d * g * 9 * near) - lean[i]) * 0.14;
        spines[i].style.transform = lift[i] < 0.05 && Math.abs(lean[i]) < 0.02 ? '' : `translateY(${-lift[i].toFixed(2)}px) rotate(${lean[i].toFixed(2)}deg)`;
      }
    };
    measure();
    // Start after the shelf has been stocked (the entrance animates the same property).
    const kick = setTimeout(() => (raf = requestAnimationFrame(frame)), 1700);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf && performance.now() - t0 > 1700) raf = requestAnimationFrame(frame);
    });
    io.observe(el);
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', out);
    addEventListener('resize', measure);
    return () => {
      clearTimeout(kick);
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', out);
      removeEventListener('resize', measure);
    };
  }, [reduced]);

  const spine = (i: number) => (
    <div key={i} data-spine className={styles.lifter}>
      <Spine book={shelfBooks[i]} title avoid="marigold" className={styles.stock} style={{ animationDelay: `${0.25 + Math.abs(i - SPLIT) * 0.032}s` } as CSSProperties} />
    </div>
  );
  return (
    <div ref={ref} className={`${styles.shelf} ${parted ? styles.parted : ''}`}>
      <div className={styles.left} aria-hidden>{shelfBooks.slice(0, SPLIT).map((_, i) => spine(i))}</div>
      {children}
      <div className={styles.right} aria-hidden>{shelfBooks.slice(SPLIT).map((_, i) => spine(SPLIT + i))}</div>
    </div>
  );
}
