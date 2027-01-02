import type { CSSProperties } from 'react';
import { driftLayers } from '../../animations/animationUtils';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { machineHeight, machines } from '../../content/equipment';
import { homeCopy } from '../../content/home';
import { MachineStill } from '../equipment/MachineStill';
import { Button } from '../ui/Button';
import styles from './Audience.module.css';

const { title, intro, groups, link } = homeCopy.sectors;
const machine = machines[1] ?? machines[0];

/**
 * Environments we equip: deep dark-blue multi-plane parallax chapter separating background
 * blueprint lighting, architectural sector rows, and foreground hardware depth.
 */
export function Audience() {
  const ref = useSectionAnimation<HTMLElement>(({ section }) => {
    driftLayers(section);
  });

  return (
    <section
      ref={ref}
      className={`section ${styles.audience}`}
      data-surface="hall"
      style={{ '--tall': machineHeight(machine) } as CSSProperties}
    >
      <div className={styles.atmosphere} data-depth="0.14" aria-hidden="true" />
      <div className={`container ${styles.content}`}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            {title.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
          <p className={styles.intro}>{intro}</p>
        </div>

        <ul className={styles.groups}>
          {groups.map((group) => (
            <li key={group.id} className={styles.group}>
              <h3 className={styles.groupTitle}>{group.title}</h3>
              <p className={styles.groupText}>{group.text}</p>
            </li>
          ))}
        </ul>

        <div className={styles.more}>
          <Button to={link.to}>{link.label}</Button>
        </div>
      </div>

      <div className={styles.machineWrap} aria-hidden="true">
        <div className={styles.machine} data-depth="-0.1">
          <MachineStill machine={machine} sizes="(min-width: 64rem) 42vw, 95vw" />
        </div>
      </div>
    </section>
  );
}
