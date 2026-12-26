import { useEffect, useState } from 'react';
import { coverUrls, type WBook } from '../lib';

/**
 * Poster art. Covers are fetched once, large, and kept as data URLs, so the PNG export never has
 * to reach another origin and the canvas can never be tainted. No art simply means the generated
 * cover underneath shows.
 */
const cache = new Map<string, Promise<string | null>>();

const read = (blob: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });

async function load(urls: string[]): Promise<string | null> {
  for (const u of urls) {
    try {
      const res = await fetch(u, { mode: 'cors', signal: AbortSignal.timeout(12_000) });
      if (!res.ok) continue;
      const src = await read(await res.blob());
      const img = new Image();
      img.src = src;
      await img.decode();
      // Open Library answers some misses with a 1x1 image.
      if (img.naturalWidth > 10) return src;
    } catch {
      // Next candidate.
    }
  }
  return null;
}

export function artFor(b: WBook): Promise<string | null> {
  const large = coverUrls(b, 'L');
  if (!large.length) return Promise.resolve(null);
  let p = cache.get(large[0]);
  if (!p) cache.set(large[0], (p = load([...large, ...coverUrls(b, 'M')])));
  return p;
}

/** null while loading and when there is none. */
export function useArt(book: WBook): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void artFor(book).then((s) => live && setSrc(s));
    return () => {
      live = false;
    };
  }, [book]);
  return src;
}
