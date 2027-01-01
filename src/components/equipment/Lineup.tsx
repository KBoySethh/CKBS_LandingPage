import { type CSSProperties, type FocusEvent, type UIEvent, useState } from 'react';
import { Link } from 'react-router';
import { type Machine, machineHeight, machineName } from '../../content/equipment';
import { overview } from '../../content/equipmentPages';
import { isPending } from '../../content/fact';
import { DraftNote, PendingText } from '../ui/Pending';
import styles from './Lineup.module.css';
import { MachineStill } from './MachineStill';

/**
 * The machines on one floor line, at their real size next to each other. The light wall is on
 * behind one of them: the last one pointed at or, on phones, the one in the middle of the row.
 */
export function Lineup({ machines }: { machines: readonly Machine[] }) {
  const [lit, setLit] = useState(0);

  // One row up to four machines, then rows of four, or of three when four would leave one alone.
  const perRow = machines.length <= 4 ? machines.length : machines.length % 4 === 1 ? 3 : 4;
  const tallest = Math.max(...machines.map(machineHeight));

  const lightMiddle = ({ currentTarget: row }: UIEvent<HTMLUListElement>) => {
    const middle = row.scrollLeft + row.clientWidth / 2;
    const bays = [...row.children] as HTMLElement[];
    setLit(bays.findIndex((bay) => bay.offsetLeft + bay.offsetWidth > middle));
  };

  const lightFocused = ({ currentTarget: link }: FocusEvent<HTMLAnchorElement>, i: number) => {
    setLit(i);
    // Only for the keyboard: a click would lose the machine under the pointer.
    if (link.matches(':focus-visible')) link.scrollIntoView({ inline: 'center', block: 'nearest' });
  };

  return (
    <section
      className={styles.hall}
      data-surface="hall"
      data-one-row={machines.length <= 4 || undefined}
      style={{ '--per-row': perRow, '--tallest': tallest } as CSSProperties}
    >
      <div className={`container ${styles.head}`}>
        <h1 className={styles.title}>{overview.title}</h1>
        <div className={styles.intro}>
          <p>{overview.intro}</p>
          {machines.some(({ model }) => model?.kind === 'cover') && (
            <p>
              <DraftNote>{overview.covered}</DraftNote>
            </p>
          )}
        </div>
      </div>

      <ul className={styles.row} onScroll={lightMiddle}>
        {machines.map((machine, i) => (
          <li
            key={machine.slug}
            className={styles.bay}
            data-lit={i === lit || undefined}
          >
            <Link
              to={`/equipment/${machine.slug}`}
              className={styles.link}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setLit(i)}
              onFocus={(event) => lightFocused(event, i)}
            >
              <div className={styles.stand}>
                <span className={styles.wall} />
                <div className={styles.machine}>
                  <MachineStill machine={machine} sizes="(min-width: 64rem) 40vw, 27rem" />
                </div>
              </div>
              <div className={styles.plate}>
                <h2 className={styles.name}>{machineName(machine)}</h2>
                <p className={styles.summary}>
                  {isPending(machine.summary) ? (
                    <PendingText value={machine.summary} />
                  ) : (
                    machine.summary
                  )}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
