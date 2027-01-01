import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { telegramLink } from '../../content/company';
import { machineHeight, machines } from '../../content/equipment';
import { hallMachines, homeCopy } from '../../content/home';
import { Button } from '../ui/Button';
import { MachineStill } from '../equipment/MachineStill';
import { FLOOR, METRES_HIGH, prefersStills } from '../machine/stills';
import { hasPicture, Picture } from '../ui/Picture';
import styles from './Story.module.css';

const { hero, equipment } = homeCopy;
const first = hallMachines[0] ?? machines[0];
const height = machineHeight(first);
/** Size of the first machine and of its picture, in metres. A photo is cut close, a still is not. */
const sizes = {
  '--tall': height,
  '--window': first.model ? METRES_HIGH : height,
  '--floor': first.model ? FLOOR : 0,
} as CSSProperties;

/** A page zoomed so far that the hall does not fit. Same query as in Story.module.css. */
const TINY = '(max-width: 39.99rem) and (max-height: 22rem)';

/**
 * The hall. Layers from back to front: the light wall and the shutter drawn with CSS, the headline,
 * the canvas with a hole where the light wall is, and the rest of the text. The canvas measures the
 * elements marked with a ref, so the composition is set in the CSS module for both.
 *
 * drawn: CSS only, until the canvas is ready. live: the canvas has taken over. still: a plain page
 * with pictures, for reduced motion, for data saver and when 3D does not work.
 */
export function Story() {
  const [view, setView] = useState<'drawn' | 'live' | 'still'>(hallMachines.length > 0 ? 'drawn' : 'still');
  const story = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const slats = useRef<HTMLDivElement>(null);
  const machine = useRef<HTMLDivElement>(null);
  const welcome = useRef<HTMLDivElement>(null);
  const lineup = useRef<HTMLDivElement>(null);
  const lineupScreen = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const push = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hallMachines.length === 0) return;
    if (prefersStills() || window.matchMedia(TINY).matches) {
      setView('still');
      return;
    }
    let left = false;
    let dispose: (() => void) | null = null;

    /** The page goes on without 3D. */
    const giveUp = () => {
      dispose?.();
      dispose = null;
      left = true;
      setView('still');
    };

    const mount = async () => {
      const { mountHall } = await import('../../three/hall/mountHall');
      if (left) return;
      const elements = {
        story: story.current!,
        stage: stage.current!,
        light: light.current!,
        machine: machine.current!,
        welcome: welcome.current!,
        lineup: lineup.current!,
        lineupScreen: lineupScreen.current!,
        row: row.current!,
        push: push.current!,
      };
      dispose = await mountHall(elements, giveUp);
      // Let the shutter finish: the canvas shows it open.
      await Promise.allSettled(slats.current?.getAnimations().map((animation) => animation.finished) ?? []);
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
  }, []);

  return (
    <section ref={story} className={styles.story} data-surface="hall" data-view={view} style={sizes}>
      <div className={`${styles.track} ${styles.back}`} aria-hidden="true">
        <div className={styles.stage}>
          <div className={styles.set}>
            <div ref={slats} className={styles.slats} />
            <div className={styles.floor} />
          </div>
          <div ref={light} className={styles.light} />
        </div>
      </div>
      <div className={`${styles.track} ${styles.front}`} aria-hidden="true">
        <div className={styles.stage}>
          <div ref={machine} className={styles.machine}>
            {hasPicture(first.still) && (
              <Picture name={first.still} className={styles.silhouette} alt="" sizes="(min-aspect-ratio: 1/1) 105svh, 112vw" priority />
            )}
          </div>
          <div ref={stage} className={styles.canvas} />
        </div>
      </div>

      <div className={`container ${styles.arrival}`}>
        <h1 className={styles.headline}>{hero.title}</h1>
        <div ref={welcome} className={styles.welcome}>
          <p className={styles.lead}>{hero.lead}</p>
          <div className={styles.actions}>
            <Button className={styles.first} href={telegramLink(hero.telegram)}>{hero.message}</Button>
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
              machines.slice(0, 3).map((machine) => (
                <div key={machine.slug} className={machine.model && styles.window}>
                  <MachineStill machine={machine} sizes="45vw" />
                </div>
              ))}
          </div>
          <div className={`container ${styles.caption}`}>
            <h2 className={styles.captionTitle}>{equipment.title}</h2>
            <div>
              <p className={styles.captionText}>
                {equipment.text}
                {hallMachines.some(({ model }) => model.kind === 'cover') && ` ${equipment.covered}`}
              </p>
              <Button to="/equipment">{equipment.link}</Button>
            </div>
          </div>
        </div>
        <div ref={push} className={styles.push} />
      </div>
    </section>
  );
}
