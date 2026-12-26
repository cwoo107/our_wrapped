/**
 * Typesetting without measuring the DOM: estimate Fraunces bold widths per character and pick the
 * largest size at which the title wraps inside its box. Units are % of cover width (cqw).
 */
const NARROW = /[iljtfrI1.,:;'’!|()\-]/;
const WIDE = /[mwMWQOG@&—]/;
/** Rough set width of a string in ems. */
export function widthEm(s: string): number {
  let w = 0;
  for (const ch of s) w += NARROW.test(ch) ? 0.36 : WIDE.test(ch) ? 0.88 : ch >= 'A' && ch <= 'Z' ? 0.7 : 0.54;
  return w;
}

export interface Fit {
  size: number;
  lines: number;
}

export function fitTitle(title: string, boxW: number, boxH: number, max: number, min: number, leading: number): Fit {
  const words = title.split(/\s+/).map(widthEm);
  for (let size = max; size >= min; size -= 0.75) {
    const room = boxW / size;
    if (Math.max(...words) > room) continue;
    let lines = 1;
    let x = 0;
    for (const w of words) {
      if (x && x + 0.22 + w > room) {
        lines++;
        x = w;
      } else x += (x ? 0.22 : 0) + w;
    }
    if (lines * leading * size <= boxH) return { size, lines };
  }
  return { size: min, lines: Math.max(1, Math.floor(boxH / (leading * min))) };
}

/** Drop the subtitle when the whole thing is long: covers say "Sapiens", not the 60-character version. */
export function shortTitle(title: string): string {
  if (title.length < 34) return title;
  const head = title.split(/:|\s[-–—]\s|\s\(/)[0].trim();
  return head.length >= 3 ? head : title;
}
