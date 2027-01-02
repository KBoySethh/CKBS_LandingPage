import type { CSSProperties } from 'react';
import { longestWord, type Machine, machineName } from '../../content/equipment';
import { machinePage } from '../../content/equipmentPages';
import { isPending } from '../../content/fact';
import { MachineViewer } from '../machine/MachineViewer';
import { Button } from '../ui/Button';
import { DraftNote, PendingBlock, PendingText } from '../ui/Pending';
import { Picture } from '../ui/Picture';
import styles from './MachineHero.module.css';

/** The first screen of a machine page: its name on one side, the machine on the other. */
export function MachineHero({ machine }: { machine: Machine }) {
  const name = machineName(machine);

  return (
    <section className={styles.hero} data-surface="hall">
      <div className={styles.words}>
        <h1 className={styles.name} style={{ '--longest': longestWord(name) } as CSSProperties}>
          {name}
        </h1>
        {isPending(machine.name) && (
          <p>
            <DraftNote>{machinePage.workingName}</DraftNote>
          </p>
        )}
        <p className={styles.summary}>
          {isPending(machine.summary) ? <PendingText value={machine.summary} /> : machine.summary}
        </p>
        <Button href="#ask" className={styles.ask}>
          {machinePage.askButton}
        </Button>
      </div>
      <div className={styles.stage} data-surface="blue">
        <View machine={machine} />
      </div>
    </section>
  );
}

/** The machine in 3D or, without a model, its first photo. */
function View({ machine }: { machine: Machine }) {
  const { model, still, hotspots, photos } = machine;
  const { coveredLabel, viewerLabel } = machinePage;
  const name = machineName(machine);

  if (model) {
    return (
      <MachineViewer
        model={model}
        still={still}
        label={model.kind === 'cover' ? coveredLabel(name) : viewerLabel(name)}
        hotspots={hotspots}
        className={styles.view}
      />
    );
  }
  if (isPending(photos)) return <PendingBlock value={photos} className={styles.view} />;
  const [first] = photos;
  return (
    first && (
      <Picture
        name={first.name}
        alt={first.alt}
        sizes="(min-width: 64rem) 60vw, 100vw"
        className={`${styles.view} ${styles.photo}`}
        priority
      />
    )
  );
}
