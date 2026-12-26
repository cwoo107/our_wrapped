/**
 * Poster typesetting for the hot-takes, authors and genres scenes. Words are measured once in the
 * real display face, then lines are broken and sized to fill a box, so "Ali Smith" and "Gabriel
 * García Márquez" both come out as big as the box allows.
 */
import { useEffect, useState } from 'react';

export interface Box { w: number; h: number }

/** True once Fraunces is usable, so nothing is ever measured in the fallback face. */
export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const faces = ["800 40px 'Fraunces Variable'", "italic 800 40px 'Fraunces Variable'"].map((f) => document.fonts.load(f));
    void Promise.allSettled(faces).then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

const cache = new Map<string, number>();
let ruler: HTMLSpanElement | null = null;

/** Set width in ems, in .t-display or .t-numeral. Call only once fonts are ready. */
export function measureEm(text: string, italic = false, cls = 't-display'): number {
  const key = `${cls}|${italic}|${text}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  if (!ruler) {
    ruler = document.createElement('span');
    ruler.setAttribute('aria-hidden', 'true');
    ruler.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;white-space:pre;pointer-events:none;font-size:100px;contain:layout';
    document.body.append(ruler);
  }
  ruler.className = cls;
  ruler.style.fontSize = '100px';
  ruler.style.fontStyle = italic ? 'italic' : 'normal';
  ruler.textContent = text;
  const em = ruler.getBoundingClientRect().width / 100;
  cache.set(key, em);
  return em;
}

/** Split widths into exactly k runs so the widest run is as narrow as possible. Returns run end indices. */
export function breakEvenly(widths: number[], gap: number, k: number): number[] {
  const n = widths.length;
  const sums = [0];
  widths.forEach((w) => sums.push(sums[sums.length - 1] + w));
  const run = (a: number, b: number) => sums[b] - sums[a] + gap * (b - a - 1);
  let best = Array.from({ length: n + 1 }, (_, j) => (j ? run(0, j) : Infinity));
  const cuts: number[][] = [];
  for (let line = 2; line <= k; line++) {
    const next = Array<number>(n + 1).fill(Infinity);
    const cut = Array<number>(n + 1).fill(0);
    for (let j = line; j <= n; j++) {
      for (let i = j - 1; i >= line - 1; i--) {
        const r = run(i, j);
        if (r >= next[j]) break;
        const v = Math.max(best[i], r);
        if (v < next[j]) {
          next[j] = v;
          cut[j] = i;
        }
      }
    }
    cuts.push(cut);
    best = next;
  }
  const ends = [n];
  for (let c = cuts.length - 1; c >= 0; c--) ends.unshift(cuts[c][ends[0]]);
  return ends;
}

/** Break `text` (KineticText markup, *emphasis* allowed) into the lines that let it be largest in the box. */
export function typeset(text: string, box: Box, { leading = 0.92, max = Infinity, maxLines = 7, cls = 't-display' } = {}): { text: string; size: number; lines: number } {
  const words = text.split(/[^\S\u00a0]+/).filter(Boolean);
  let em = false;
  const widths = words.map((word) => {
    let w = 0;
    word.split('*').forEach((run, i) => {
      if (i) em = !em;
      if (run) w += measureEm(run, em, cls);
    });
    return w;
  });
  const space = measureEm('n n', false, cls) - measureEm('nn', false, cls);
  let best = { text, size: 0, lines: 1 };
  for (let k = 1; k <= Math.min(maxLines, words.length); k++) {
    const ends = breakEvenly(widths, space, k);
    const lines = ends.map((e, i) => words.slice(i ? ends[i - 1] : 0, e));
    const widest = Math.max(...ends.map((e, i) => {
      const a = i ? ends[i - 1] : 0;
      return widths.slice(a, e).reduce((x, y) => x + y, 0) + space * (e - a - 1);
    }));
    const size = Math.min(max, (box.w * 0.975) / widest, box.h / (k * leading));
    if (size > best.size * 1.02) best = { text: lines.map((l) => l.join(' ')).join('\n'), size, lines: k };
  }
  return best;
}

/** A name as a block: every line set to the full measure, each at its own size. */
export function justify(name: string, box: Box, { leading = 0.8, cls = 't-numeral', maxRatio = 2.4 } = {}): { text: string; size: number }[] {
  const words = name
    // "Le Guin" and "van der Wouden" are one word as far as a line break is concerned.
    .replace(/(?<=\s|^)(l[ea]|de|da|di|du|del|della|dos|van|von|der|den|ten|al|el|bin|ibn|st\.?) (?=\S)/giu, '$1\u00a0')
    .split(/[^\S\u00a0]+/)
    .filter(Boolean);
  const n = words.length;
  let best: { text: string; size: number }[] = [];
  let bestScore = 0;
  // Every way to break the words; names are short, so this is a handful of cases.
  for (let mask = 0; mask < 1 << Math.min(n - 1, 6); mask++) {
    const lines: string[][] = [[words[0]]];
    for (let i = 1; i < n; i++) (mask >> (i - 1)) & 1 ? lines.push([words[i]]) : lines[lines.length - 1].push(words[i]);
    const text = lines.map((l) => l.join(' '));
    // An initial or a "de" alone on a line would become the biggest thing on the poster.
    if (text.length > 1 && text.some((t) => t.replace(/[^\p{L}]/gu, '').length < 3)) continue;
    const ems = text.map((t) => measureEm(t, false, cls));
    let sizes = ems.map((e) => (box.w * 0.985) / e);
    const cap = Math.min(...sizes) * maxRatio;
    sizes = sizes.map((s) => Math.min(s, cap));
    const height = sizes.reduce((a, b) => a + b, 0) * leading;
    const k = Math.min(1, box.h / height);
    const score = sizes.reduce((a, s, i) => a + s * s * k * k * ems[i], 0);
    if (score > bestScore) {
      bestScore = score;
      best = text.map((t, i) => ({ text: t, size: sizes[i] * k }));
    }
  }
  return best;
}

/** Drop a subtitle, then trim at a word if it still will not fit a headline. */
export function headlineTitle(title: string, max = 46): string {
  const head = title.length > 26 ? title.split(/[:;]\s|\s[-–—]\s|\s\(/)[0].trim() : title;
  const t = head.length >= 2 ? head : title;
  if (t.length <= max) return t;
  return `${t.slice(0, max).replace(/\s+\S*$/, '').replace(/[,;:.\s]+$/, '')}…`;
}
