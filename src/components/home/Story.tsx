import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { telegramLink } from '../../content/company';
import { machineHeight, machines } from '../../content/equipment';
import { hallMachines, homeCopy } from '../../content/home';
import { MachineStill } from '../equipment/MachineStill';
import { FLOOR, METRES_HIGH, prefersStills } from '../machine/stills';
import { Button } from '../ui/Button';
import { hasPicture, Picture } from '../ui/Picture';
import styles from './Story.module.css';

const { hero } = homeCopy;
const { lineup: lineupCopy } = hero;
const first = hallMachines[0] ?? machines[0];
const height = machineHeight(first);
/** Size of the first machine and of its picture, in metres. A photo is cut close, a still is not. */
const sizes = {
  '--tall': height,
  '--window': first.model ? METRES_HIGH : height,
  '--floor': first.model ? FLOOR : 0,
} as CSSProperties;

/** A page zoomed so far that the stage does not fit. Same query as in Story.module.css. */
const TINY = '(max-width: 39.99rem) and (max-height: 22rem)';

/**
 * The Sky Blue 3D horizon stage. Scroll drives the camera from an angled flagship hero shot
 * across a smooth reflective floor to the full three-machine lineup.
 */
export function Story() {
  const [view, setView] = useState<'drawn' | 'live' | 'still'>(hallMachines.length > 0 ? 'drawn' : 'still');
  const story = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const machine = useRef<HTMLDivElement>(null);
  const welcome = useRef<HTMLDivElement>(null);
  const lineup = useRef<HTMLDivElement>(null);
  const lineupScreen = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hallMachines.length === 0) return;
    if (prefersStills() || window.matchMedia(TINY).matches) {
      setView('still');
      return;
    }
    let left = false;
    let dispose: (() => void) | null = null;

    /** The page falls back gracefully without WebGL. */
    const giveUp = () => {
      dispose?.();
      dispose = null;
      left = true;
      setView('still');
    };

    const mount = async () => {
      const { mountHall } = await import('../../three/hall/mountHall');
      if (left || !story.current) return;
      const elements = {
        story: story.current,
        stage: stage.current!,
        light: light.current!,
        machine: machine.current!,
        welcome: welcome.current!,
        lineup: lineup.current!,
        lineupScreen: lineupScreen.current!,
        row: row.current!,
      };
      dispose = await mountHall(elements, giveUp);
      if (left) dispose?.();
      else setView(dispose ? 'live' : 'still');
    };
    mount().catch((error: unknown) => {
      console.error(error);
      if (!left) giveUp();
    });

    return () => {
      left = true;
      dispose?.();
    };
  }, [story]);

  return (
    <section ref={story} className={styles.story} data-surface="hall" data-view={view} style={sizes}>
      <div className={`${styles.track} ${styles.back}`} aria-hidden="true">
        <div className={styles.stage}>
          <div className={styles.set}>
            <div className={styles.canopy} />
            <div className={styles.floor} />
          </div>
          <div ref={light} className={styles.light} />
        </div>
      </div>
      <div className={`${styles.track} ${styles.front}`} aria-hidden="true">
        <div className={styles.stage}>
          <div ref={machine} className={styles.machine}>
            {hasPicture(first.still) && (
              <Picture
                name={first.still}
                className={styles.silhouette}
                alt=""
                sizes="(min-aspect-ratio: 1/1) 105svh, 112vw"
                priority
              />
            )}
          </div>
          <div ref={stage} className={styles.canvas} />
        </div>
      </div>

      <div className={`container ${styles.arrival}`}>
        <h1 className={styles.headline}>{hero.title}</h1>
        <div ref={welcome} className={styles.welcome}>
          <p className={styles.lead}>{hero.lead}</p>
          <p className={styles.sublead}>{hero.sublead}</p>
          <div className={styles.actions}>
            <Button className={styles.first} href={telegramLink(hero.telegram)}>
              {hero.message}
            </Button>
            <Button className={styles.second} to="/equipment">
              {hero.equipment}
            </Button>
          </div>
        </div>
      </div>

      <div ref={lineup} className={styles.lineup}>
        <div ref={lineupScreen} className={styles.lineupScreen}>
          <div ref={row} className={styles.row}>
            {view === 'still' &&
              machines.slice(0, 3).map((item) => (
                <div key={item.slug} className={item.model && styles.window}>
                  <MachineStill machine={item} sizes="45vw" />
                </div>
              ))}
          </div>
          <div className={`container ${styles.caption}`}>
            <h2 className={styles.captionTitle}>{lineupCopy.title}</h2>
            <div>
              <p className={styles.captionText}>
                {lineupCopy.text}
                {hallMachines.some(({ model }) => model.kind === 'cover') && ` ${lineupCopy.covered}`}
              </p>
              <Button to="/equipment">{lineupCopy.link}</Button>
            </div>
          </div>
        </div>
        <div className={styles.hold} aria-hidden="true" />
      </div>
    </section>
  );
}
