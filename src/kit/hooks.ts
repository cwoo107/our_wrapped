import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

const query = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)');

/** True when the reader asked for less motion. Swap movement for fades; keep the same content. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      query?.addEventListener('change', cb);
      return () => query?.removeEventListener('change', cb);
    },
    () => query?.matches ?? false,
    () => false,
  );
}

/**
 * Scene choreography. Returns how many beats have landed since the scene became active.
 *
 *   const beat = useBeats(active, [100, 700, 2400]);
 *   <KineticText play={beat >= 1} ... />
 *   <CountUp     play={beat >= 2} ... />
 *
 * Times are ms from `active` turning true (when the page has mostly turned). Beats never rewind,
 * so the scene holds its final pose while it is being wiped away.
 */
export function useBeats(active: boolean, times: number[]): number {
  const [beat, setBeat] = useState(0);
  const key = times.join();
  useEffect(() => {
    if (!active) return;
    const ids = times.map((ms, i) => window.setTimeout(() => setBeat((b) => Math.max(b, i + 1)), ms));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key]);
  return beat;
}

/**
 * Layout box of `el` relative to `ancestor` (which must be positioned), ignoring transforms, so it
 * is right while things are still springing into place or the page is turning.
 */
export function offsetBox(el: HTMLElement, ancestor: HTMLElement): { x: number; y: number; w: number; h: number } {
  let x = 0, y = 0;
  for (let n: HTMLElement | null = el; n && n !== ancestor; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/** Layout size of an element in CSS px (ignores transforms). Zero until first measured. */
export function useSize<T extends HTMLElement>(): [RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}
