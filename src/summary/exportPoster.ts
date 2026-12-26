import type { WBook } from '../lib';
import { artFor } from './art';

/** The renderer is large and only needed on save, so it arrives on its own once the page is up. */
export const loadRenderer = () => import('html-to-image');

export const POSTER = { w: 1080, h: 1920 };

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** The poster element, exactly as drawn, as a 1080 x 1920 PNG with its fonts and covers inside. */
export async function renderPoster(node: HTMLElement, books: WBook[]): Promise<Blob> {
  await Promise.race([Promise.all([document.fonts.ready, ...books.map(artFor)]), wait(9000)]);
  // Let React commit art that has only just arrived, and the browser decode it.
  await wait(60);
  await Promise.all([...node.querySelectorAll('img')].map((i) => i.decode().catch(() => undefined)));
  const { toBlob } = await loadRenderer();
  const blob = await toBlob(node, { width: POSTER.w, height: POSTER.h, pixelRatio: 1 });
  if (!blob) throw new Error('empty image');
  return blob;
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Phones, mostly: can the system share sheet take a PNG? */
export function canShareFiles(): boolean {
  try {
    return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
