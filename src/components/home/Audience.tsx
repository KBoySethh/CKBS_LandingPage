import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { machineHeight, machines } from '../../content/equipment';
import { homeCopy } from '../../content/home';
import { MachineStill } from '../equipment/MachineStill';
import styles from './Audience.module.css';

const { title, text, link } = homeCopy.audience;
const machine = machines[1] ?? machines[0];

export function Audience() {
  return (
    <section
      className={styles.audience}
      data-surface="navy"
      style={{ '--tall': machineHeight(machine) } as CSSProperties}
    >
      <div className="container">
        <h2 className={styles.title}>
          {title.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </h2>
        <p className={styles.text}>{text}</p>
        <Link className="text-link" to="/about">
          {link}
        </Link>
      </div>
      <div className={styles.machine} aria-hidden="true">
        <MachineStill machine={machine} sizes="(min-width: 64rem) 48vw, 110vw" />
      </div>
    </section>
  );
}
