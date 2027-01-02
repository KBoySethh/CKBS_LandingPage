import { useState } from 'react';
import { Link } from 'react-router';
import { telegramLink } from '../../content/company';
import { machineName, machines } from '../../content/equipment';
import { machinePage } from '../../content/equipmentPages';
import { isPending } from '../../content/fact';
import { homeCopy } from '../../content/home';
import { MachineStill } from '../equipment/MachineStill';
import { MachineViewer } from '../machine/MachineViewer';
import { Button } from '../ui/Button';
import { PendingText } from '../ui/Pending';
import styles from './EquipmentShowcase.module.css';

const { showcase } = homeCopy;

/**
 * Interactive 3D hardware switcher on a deep midnight-sapphire stage: visitors switch live between
 * machines, orbit them in 360 degrees, inspect hotspots, or jump straight to the dedicated page.
 */
export function EquipmentShowcase() {
  const [selectedSlug, setSelectedSlug] = useState(machines[0]?.slug ?? '');
  const active = machines.find(({ slug }) => slug === selectedSlug) ?? machines[0];
  if (!active) return null;

  const activeName = machineName(active);
  const hasCovers = machines.some(({ model }) => model?.kind === 'cover');

  return (
    <section className={`section ${styles.showcase}`} data-surface="navy">
      <div className="container">
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>{showcase.title}</h2>
            <p className={styles.intro}>
              {showcase.text}
              {hasCovers && ` ${showcase.covered}`}
            </p>
          </div>
          <Link className={`text-link ${styles.allLink}`} to={showcase.allLink.to}>
            {showcase.allLink.label}
          </Link>
        </div>

        <div className={styles.grid}>
          <div className={styles.selector} role="group" aria-label={showcase.title}>
            {machines.map((item) => (
              <button
                key={item.slug}
                type="button"
                className={styles.tab}
                aria-pressed={item.slug === active.slug}
                onClick={() => setSelectedSlug(item.slug)}
              >
                <span className={styles.tabName}>{machineName(item)}</span>
                {!isPending(item.uses) && <span className={styles.tabUse}>{item.uses[0]}</span>}
              </button>
            ))}
          </div>

          <div className={styles.details}>
            <h3 className={styles.machineTitle}>{activeName}</h3>
            <p className={styles.summary}>
              {isPending(active.summary) ? <PendingText value={active.summary} /> : active.summary}
            </p>
            <div className={styles.actions}>
              <Button to={`/equipment/${active.slug}`}>{showcase.detailLink}</Button>
              <Button className={styles.secondary} href={telegramLink(showcase.telegram(activeName))}>
                {showcase.askButton}
              </Button>
            </div>
          </div>

          <div className={styles.stage} data-surface="blue">
            {active.model ? (
              <MachineViewer
                key={active.slug}
                model={active.model}
                still={active.still}
                label={
                  active.model.kind === 'cover'
                    ? machinePage.coveredLabel(activeName)
                    : machinePage.viewerLabel(activeName)
                }
                hotspots={active.hotspots}
                className={styles.viewer}
              />
            ) : (
              <div className={styles.stillWrap}>
                <MachineStill machine={active} sizes="(min-width: 64rem) 50vw, 100vw" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
