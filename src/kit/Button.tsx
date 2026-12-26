import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

interface Common {
  children: ReactNode;
  /** solid: --btn-bg on a hard shadow. outline: ruled box. text: underlined. */
  variant?: 'solid' | 'outline' | 'text';
  size?: 'm' | 'l';
}
export type ButtonProps = Common & ButtonHTMLAttributes<HTMLButtonElement>;
export type LinkButtonProps = Common & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

const cls = (variant = 'solid', size = 'm', extra?: string) =>
  `${styles.button} ${styles[variant]} ${styles[size]} ${extra ?? ''}`;

/** A letterpress block: hovering lifts it off its shadow, pressing pushes it flat. Colors: --btn-bg, --btn-fg, --btn-shadow. */
export function Button({ variant, size, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={cls(variant, size, className)} {...rest} />;
}

/** Same look, real link. */
export function LinkButton({ variant, size, className, ...rest }: LinkButtonProps) {
  return <a className={cls(variant, size, className)} {...rest} />;
}
