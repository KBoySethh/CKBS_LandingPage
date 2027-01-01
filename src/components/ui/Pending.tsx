import type { ReactNode } from 'react';
import type { Pending as PendingValue } from '../../content/fact';
import styles from './Pending.module.css';

interface PendingProps {
  value: PendingValue;
  className?: string;
}

/** Inline stand-in for a missing word or sentence. */
export function PendingText({ value, className = '' }: PendingProps) {
  return (
    <span className={`${styles.text} ${className}`}>
      <span className="visually-hidden">CKBS to supply: </span>
      {value.pending}
    </span>
  );
}

/** A note about the draft itself, with the same stripes. */
export function DraftNote({ children }: { children: ReactNode }) {
  return <span className={styles.text}>{children}</span>;
}

/** Stand-in for a missing photo, video or list. Give it a size with `className`. */
export function PendingBlock({ value, className = '' }: PendingProps) {
  return (
    <div className={`${styles.block} ${className}`}>
      <p className={styles.note}>
        <strong>CKBS to supply</strong>
        {value.pending}
      </p>
    </div>
  );
}
