import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { type Machine, machineHeight, machineName } from '../../content/equipment';
import { machinePage } from '../../content/equipmentPages';
import { MachineStill } from './MachineStill';
import styles from './NextMachine.module.css';

/** A large link to the next machine. The light comes on behind it when it is pointed at. */
export function NextMachine({ machine }: { machine: Machine }) {
  return (
    <section data-surface="hall">
      <Link
        to={`/equipment/${machine.slug}`}
        className={styles.next}
        style={{ '--tallest': machineHeight(machine) } as CSSProperties}
      >
        <h2 className={styles.name}>{machinePage.next(machineName(machine))}</h2>
        <div className={styles.stand}>
          <MachineStill machine={machine} sizes="(min-width: 64rem) 60vw, 120vw" />
        </div>
        <div className={styles.floor} />
      </Link>
    </section>
  );
}
