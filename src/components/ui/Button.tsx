import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './Button.module.css';

type ButtonProps = { children: ReactNode; className?: string; size?: 'normal' | 'small' } & (
  | ({ to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>)
  | ({ href: string; to?: undefined } & AnchorHTMLAttributes<HTMLAnchorElement>)
  | ({ href?: undefined; to?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
);

/**
 * `to` goes to a page of this site, `href` goes anywhere else, and neither makes a real button.
 * Links to other websites open in a new tab. Colours follow the surface it stands on.
 */
export function Button({ children, className = '', size = 'normal', ...props }: ButtonProps) {
  const classes = `${styles.button} ${size === 'small' ? styles.small : ''} ${className}`;

  if (props.to !== undefined) {
    return (
      <Link {...props} className={classes}>
        {children}
      </Link>
    );
  }
  if (props.href !== undefined) {
    const outside = /^https?:/.test(props.href);
    return (
      <a
        {...(outside ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...props}
        className={classes}
      >
        {children}
      </a>
    );
  }
  return (
    <button type="button" {...props} className={classes}>
      {children}
    </button>
  );
}
