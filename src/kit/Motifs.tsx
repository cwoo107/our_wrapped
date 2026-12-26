import type { ReactNode } from 'react';
import { rng } from './hash';
import type { Motif } from './palette';

/** Simple geometric art for generated covers. Drawn in a 200x200 box, cropped by its region. */
export function MotifArt({ motif, seed, a, b, fg }: { motif: Motif; seed: number; a: string; b: string; fg: string }) {
  const r = rng(seed ^ 0x9e37);
  const flip = r() > 0.5;
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden>
      <g transform={flip ? 'translate(200 0) scale(-1 1)' : undefined}>{draw(motif, r, a, b, fg)}</g>
    </svg>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function draw(m: Motif, r: () => number, a: string, b: string, fg: string): ReactNode {
  switch (m) {
    case 'sun': {
      const n = 14 + Math.floor(r() * 8);
      return (
        <>
          {range(n).map((i) => (
            <path key={i} d="M96 100 L90 -60 L110 -60 L104 100Z" fill={b} transform={`rotate(${(i * 360) / n} 100 100)`} />
          ))}
          <circle cx="100" cy="100" r="47" fill={a} />
        </>
      );
    }
    case 'arcs':
      return range(7).map((i) => <circle key={i} cx="0" cy="200" r={215 - i * 31} fill={[a, b, fg][i % 3]} />);
    case 'stripes': {
      const w = 16 + r() * 12;
      return (
        <g transform="rotate(-38 100 100)">
          {range(16).map((i) => <rect key={i} x="-80" y={-90 + i * w * 1.9} width="360" height={w} fill={i % 3 === 1 ? b : a} />)}
        </g>
      );
    }
    case 'peaks':
      return (
        <>
          <circle cx={60 + r() * 30} cy="62" r="30" fill={b} />
          <path d="M-20 200 L70 70 L160 200Z" fill={a} />
          <path d="M60 200 L145 96 L230 200Z" fill={fg} />
          <path d="M145 96 L128 117 L142 124 L152 114 L164 120Z" fill={b} />
        </>
      );
    case 'waves':
      return range(7).map((i) => {
        const y = 24 + i * 28;
        return <path key={i} d={`M-40 ${y} q25 -26 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V230 H-40Z`} fill={[a, b, fg, b][i % 4]} transform={`translate(${(i % 2) * 24} 0)`} />;
      });
    case 'checker':
      return range(25).map((i) => {
        const x = (i % 5) * 40;
        const y = Math.floor(i / 5) * 40;
        const k = r();
        return k < 0.42 ? <rect key={i} x={x} y={y} width="40.5" height="40.5" fill={a} /> : k < 0.74 ? <path key={i} d={`M${x} ${y}h40.5v40.5Z`} fill={b} /> : <circle key={i} cx={x + 20} cy={y + 20} r="15" fill={fg} />;
      });
    case 'stairs':
      return range(6).map((i) => <rect key={i} x={i * 34} y={168 - i * 30} width="240" height="32" fill={[a, b][i % 2]} />);
    case 'petals':
      return (
        <>
          {range(8).map((i) => <ellipse key={i} cx="100" cy="46" rx="21" ry="47" fill={i % 2 ? b : a} transform={`rotate(${i * 45} 100 100)`} />)}
          <circle cx="100" cy="100" r="19" fill={fg} />
        </>
      );
    case 'dots':
      return range(49).map((i) => {
        const x = i % 7;
        const y = Math.floor(i / 7);
        return <circle key={i} cx={10 + x * 30} cy={10 + y * 30} r={3 + ((x + y) / 12) * 13} fill={(x + y) % 5 === 0 ? b : a} />;
      });
    case 'door':
      return (
        <>
          <path d="M40 200 V92 a60 60 0 0 1 120 0 V200Z" fill={a} />
          <path d="M64 200 V96 a36 36 0 0 1 72 0 V200Z" fill={b} />
          <path d="M86 200 V100 a14 14 0 0 1 28 0 V200Z" fill={fg} />
        </>
      );
  }
}
