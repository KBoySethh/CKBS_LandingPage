import type { CSSProperties } from 'react';
import { type Fact, isPending } from '../../content/fact';
import type { Person } from '../../content/team';
import { Button } from '../ui/Button';
import { PendingBlock, PendingText } from '../ui/Pending';
import { Picture } from '../ui/Picture';
import { Shutter } from '../ui/Shutter';
import { EmptySeat } from './EmptySeat';
import styles from './PersonEntry.module.css';

/** Studio backdrops for the portraits that are still missing. */
const BACKDROPS = ['blue', 'hall', 'pedestal', 'hall'] as const;

const show = (value: Fact<string>) => (isPending(value) ? <PendingText value={value} /> : value);

export function PersonEntry({ person, index }: { person: Person; index: number }) {
  const { name, role, languages, photo, reach } = person;

  return (
    <li className={styles.person} style={{ '--row': index + 1 } as CSSProperties}>
      <div data-surface={BACKDROPS[index % BACKDROPS.length]}>
        <Shutter className={styles.portrait}>
          {isPending(photo) ? (
            <>
              <EmptySeat index={index} />
              <PendingBlock value={photo} className={styles.missing} />
            </>
          ) : (
            <Picture
              name={photo}
              alt={isPending(name) ? '' : `Portrait of ${name}`}
              sizes="(min-width: 64rem) 50vw, 88vw"
              priority={index === 0}
            />
          )}
        </Shutter>
      </div>
      <div className={styles.caption}>
        <h2 className={styles.name}>{show(name)}</h2>
        <p className={styles.role}>{show(role)}</p>
        <p>Speaks {isPending(languages) ? <PendingText value={languages} /> : languages.join(', ')}</p>
        {reach &&
          (isPending(reach) ? (
            <p>
              <PendingText value={reach} />
            </p>
          ) : (
            <Button href={reach.href} size="small">
              {reach.label}
            </Button>
          ))}
      </div>
    </li>
  );
}
