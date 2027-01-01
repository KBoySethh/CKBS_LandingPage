import type { CSSProperties } from 'react';
import { type Machine, machineHeight } from '../../content/equipment';
import { FLOOR, METRES_HIGH, METRES_WIDE } from '../machine/stills';
import { hasPicture, Picture } from '../ui/Picture';
import styles from './MachineStill.module.css';

/** A still from the 3D model shows a fixed window around the machine, with its feet above the edge. */
const WINDOW = { '--wide': METRES_WIDE, '--high': METRES_HIGH, '--floor': FLOOR } as CSSProperties;

/**
 * A machine standing on the bottom edge of its box, at true scale. The parent sets --metre, the
 * size of one metre on screen, so machines keep their real size next to each other.
 */
export function MachineStill({ machine, sizes }: { machine: Machine; sizes: string }) {
  const cutClose = { '--high': machineHeight(machine) } as CSSProperties;

  if (!hasPicture(machine.still)) return <div className={styles.shape} style={cutClose} />;
  return (
    <div
      className={machine.model ? styles.still : styles.photo}
      style={machine.model ? WINDOW : cutClose}
    >
      <Picture name={machine.still} alt="" sizes={sizes} />
    </div>
  );
}
