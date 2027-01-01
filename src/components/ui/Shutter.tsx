import type { ReactNode } from 'react';
import styles from './Shutter.module.css';

interface ShutterProps {
  children: ReactNode;
  /** Set the size here, with a width and an aspect-ratio. */
  className?: string;
}

/** A window with a roller shutter. `raiseShutters` rolls it up the first time it is seen. */
export function Shutter({ children, className = '' }: ShutterProps) {
  return (
    <div className={`${styles.frame} ${className}`} data-shutter>
      <div className={styles.content} data-shutter-content>
        {children}
      </div>
      <span className={styles.slats} data-shutter-slats aria-hidden="true" />
    </div>
  );
}
