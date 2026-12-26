/**
 * A small 2D rigid-body solver for boxes, after Erin Catto's Box2D-Lite: separating-axis contacts
 * with clipping, warm-started sequential impulses. Enough to make a pile of books behave.
 * Units are "meters" with y pointing down; BookPile converts at 100px per meter.
 */
export interface Body {
  w: number; h: number;
  x: number; y: number; a: number;
  vx: number; vy: number; va: number;
  im: number; ii: number;
  friction: number;
  /** Static bodies only: index reported to onHit. */
  tag: number;
}
interface Contact {
  x: number; y: number; nx: number; ny: number; sep: number;
  pn: number; pt: number; mn: number; mt: number; bias: number; bounce: number;
}
type V = [number, number];

export function box(w: number, h: number, x: number, y: number, a: number, density: number, tag = -1): Body {
  const m = density * w * h;
  return { w, h, x, y, a, vx: 0, vy: 0, va: 0, im: m ? 1 / m : 0, ii: m ? 12 / (m * (w * w + h * h)) : 0, friction: 0.55, tag };
}

const SLOP = 0.01;

function collide(A: Body, B: Body): Contact[] {
  const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a);
  const hA: V = [A.w / 2, A.h / 2], hB: V = [B.w / 2, B.h / 2];
  const dx = B.x - A.x, dy = B.y - A.y;
  const dA: V = [ca * dx + sa * dy, -sa * dx + ca * dy];
  const dB: V = [cb * dx + sb * dy, -sb * dx + cb * dy];
  const c = Math.abs(ca * cb + sa * sb), s = Math.abs(ca * sb - sa * cb);
  const fAx = Math.abs(dA[0]) - hA[0] - (c * hB[0] + s * hB[1]);
  const fAy = Math.abs(dA[1]) - hA[1] - (s * hB[0] + c * hB[1]);
  if (fAx > 0 || fAy > 0) return [];
  const fBx = Math.abs(dB[0]) - hB[0] - (c * hA[0] + s * hA[1]);
  const fBy = Math.abs(dB[1]) - hB[1] - (s * hA[0] + c * hA[1]);
  if (fBx > 0 || fBy > 0) return [];

  let axis = 0, sep = fAx, sign = dA[0] > 0 ? 1 : -1;
  let n: V = [ca * sign, sa * sign];
  if (fAy > 0.95 * sep + 0.01 * hA[1]) { axis = 1; sep = fAy; sign = dA[1] > 0 ? 1 : -1; n = [-sa * sign, ca * sign]; }
  if (fBx > 0.95 * sep + 0.01 * hB[0]) { axis = 2; sep = fBx; sign = dB[0] > 0 ? 1 : -1; n = [cb * sign, sb * sign]; }
  if (fBy > 0.95 * sep + 0.01 * hB[1]) { axis = 3; sep = fBy; sign = dB[1] > 0 ? 1 : -1; n = [-sb * sign, cb * sign]; }

  const refA = axis < 2;
  const R = refA ? A : B, I = refA ? B : A;
  const hR = refA ? hA : hB, hI = refA ? hB : hA;
  const cr = refA ? ca : cb, sr = refA ? sa : sb, ci = refA ? cb : ca, si = refA ? sb : sa;
  const front: V = refA ? n : [-n[0], -n[1]];
  const alongX = axis % 2 === 0;
  const side: V = alongX ? [-sr, cr] : [cr, sr];
  const f = R.x * front[0] + R.y * front[1] + (alongX ? hR[0] : hR[1]);
  const sd = R.x * side[0] + R.y * side[1];
  const lim = alongX ? hR[1] : hR[0];

  // Edge of the incident box most opposed to the reference face.
  const lx = -(ci * front[0] + si * front[1]), ly = -(-si * front[0] + ci * front[1]);
  let e: [V, V];
  if (Math.abs(lx) > Math.abs(ly)) e = lx > 0 ? [[hI[0], -hI[1]], [hI[0], hI[1]]] : [[-hI[0], hI[1]], [-hI[0], -hI[1]]];
  else e = ly > 0 ? [[hI[0], hI[1]], [-hI[0], hI[1]]] : [[-hI[0], -hI[1]], [hI[0], -hI[1]]];
  let seg = e.map(([px, py]): V => [I.x + ci * px - si * py, I.y + si * px + ci * py]);

  const clip = (nx: number, ny: number, off: number) => {
    if (seg.length < 2) return;
    const d0 = nx * seg[0][0] + ny * seg[0][1] - off, d1 = nx * seg[1][0] + ny * seg[1][1] - off;
    const out: V[] = [];
    if (d0 <= 0) out.push(seg[0]);
    if (d1 <= 0) out.push(seg[1]);
    if (d0 * d1 < 0) {
      const k = d0 / (d0 - d1);
      out.push([seg[0][0] + k * (seg[1][0] - seg[0][0]), seg[0][1] + k * (seg[1][1] - seg[0][1])]);
    }
    seg = out;
  };
  clip(-side[0], -side[1], -sd + lim);
  clip(side[0], side[1], sd + lim);
  if (seg.length < 2) return [];

  const out: Contact[] = [];
  for (const v of seg) {
    const p = front[0] * v[0] + front[1] * v[1] - f;
    if (p <= 0) out.push({ x: v[0] - p * front[0], y: v[1] - p * front[1], nx: n[0], ny: n[1], sep: p, pn: 0, pt: 0, mn: 0, mt: 0, bias: 0, bounce: 0 });
  }
  return out;
}

function push(b: Body, px: number, py: number, rx: number, ry: number, k: number) {
  b.vx += k * b.im * px;
  b.vy += k * b.im * py;
  b.va += k * b.ii * (rx * py - ry * px);
}

export class World {
  bodies: Body[] = [];
  gravity = 30;
  onHit: ((tag: number, speed: number) => void) | null = null;
  private pairs = new Map<number, Contact[]>();

  step(dt: number) {
    const bs = this.bodies;
    const arb: { A: Body; B: Body; cs: Contact[]; f: number }[] = [];
    const nextPairs = new Map<number, Contact[]>();
    for (let i = 0; i < bs.length; i++)
      for (let j = i + 1; j < bs.length; j++) {
        const A = bs[i], B = bs[j];
        if (!A.im && !B.im) continue;
        const reach = (A.w + A.h + B.w + B.h) / 2;
        if (Math.abs(A.x - B.x) > reach || Math.abs(A.y - B.y) > reach) continue;
        const cs = collide(A, B);
        if (!cs.length) continue;
        const key = i * 4096 + j;
        const old = this.pairs.get(key);
        for (const c of cs) {
          const m = old?.find((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 0.08);
          if (m) { c.pn = m.pn; c.pt = m.pt; }
          const vn = this.normalSpeed(A, B, c);
          if (!old && vn < -1.2) {
            c.bounce = -vn * 0.22;
            const s = A.im ? (B.im ? null : B) : A;
            if (s && s.tag >= 0) this.onHit?.(s.tag, -vn);
          }
        }
        nextPairs.set(key, cs);
        arb.push({ A, B, cs, f: Math.sqrt(A.friction * B.friction) });
      }
    this.pairs = nextPairs;
    for (const b of bs) if (b.im) { b.vy += this.gravity * dt; b.va *= 0.996; }

    for (const { A, B, cs } of arb)
      for (const c of cs) {
        const ax = c.x - A.x, ay = c.y - A.y, bx = c.x - B.x, by = c.y - B.y;
        const an = ax * c.nx + ay * c.ny, bn = bx * c.nx + by * c.ny;
        const at = ax * c.ny - ay * c.nx, bt = bx * c.ny - by * c.nx;
        const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, im = A.im + B.im;
        c.mn = 1 / (im + A.ii * (a2 - an * an) + B.ii * (b2 - bn * bn));
        c.mt = 1 / (im + A.ii * (a2 - at * at) + B.ii * (b2 - bt * bt));
        c.bias = (-0.2 / dt) * Math.min(0, c.sep + SLOP);
        const px = c.pn * c.nx + c.pt * c.ny, py = c.pn * c.ny - c.pt * c.nx;
        push(A, px, py, ax, ay, -1);
        push(B, px, py, bx, by, 1);
      }
    for (let it = 0; it < 10; it++)
      for (const { A, B, cs, f } of arb)
        for (const c of cs) {
          const ax = c.x - A.x, ay = c.y - A.y, bx = c.x - B.x, by = c.y - B.y;
          let dn = c.mn * (-this.normalSpeed(A, B, c) + Math.max(c.bias, c.bounce));
          const pn = c.pn;
          c.pn = Math.max(pn + dn, 0);
          dn = c.pn - pn;
          push(A, dn * c.nx, dn * c.ny, ax, ay, -1);
          push(B, dn * c.nx, dn * c.ny, bx, by, 1);
          const vx = B.vx - B.va * by - A.vx + A.va * ay, vy = B.vy + B.va * bx - A.vy - A.va * ax;
          let dt2 = c.mt * -(vx * c.ny - vy * c.nx);
          const pt = c.pt, lim = f * c.pn;
          c.pt = Math.max(-lim, Math.min(lim, pt + dt2));
          dt2 = c.pt - pt;
          push(A, dt2 * c.ny, -dt2 * c.nx, ax, ay, -1);
          push(B, dt2 * c.ny, -dt2 * c.nx, bx, by, 1);
        }
    for (const b of bs) if (b.im) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; }
  }

  private normalSpeed(A: Body, B: Body, c: Contact) {
    const ax = c.x - A.x, ay = c.y - A.y, bx = c.x - B.x, by = c.y - B.y;
    return (B.vx - B.va * by - A.vx + A.va * ay) * c.nx + (B.vy + B.va * bx - A.vy - A.va * ax) * c.ny;
  }

  /** True when nothing is moving enough to see. */
  resting(): boolean {
    return this.bodies.every((b) => !b.im || Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.va) < 0.12);
  }
}
