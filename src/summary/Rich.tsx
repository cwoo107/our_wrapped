import type { ElementType } from 'react';

/** `*word*` to <em>. */
export function Rich({ text, as: Tag = 'p', className }: { text: string; as?: ElementType; className?: string }) {
  return <Tag className={className}>{text.split('*').map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t))}</Tag>;
}
