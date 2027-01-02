import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import type { Hotspot, MachineModel } from '../../content/equipment';
import { type Fact, isPending } from '../../content/fact';
import { viewer as words } from '../../content/viewer';
import type { Viewer } from '../../three/viewer/createViewer';
import { PendingText } from '../ui/Pending';
import { hasPicture, Picture } from '../ui/Picture';
import styles from './MachineViewer.module.css';
import { FLOOR, METRES_HIGH, METRES_WIDE, placeOnStill, prefersStills } from './stills';

export interface MachineViewerProps {
  model: MachineModel;
  /** Picture shown before the model loads, on failure, with reduced motion and with data saver. */
  still: string;
  /** Describes the machine for people who cannot see it. */
  label: string;
  hotspots?: readonly Hotspot[];
  /** Set the size here. */
  className?: string;
}

const NONE: readonly Hotspot[] = [];
const plain = (value: Fact<string>) => (isPending(value) ? value.pending : value);
const show = (value: Fact<string>) => (isPending(value) ? <PendingText value={value} /> : value);
const percent = (share: number) => `${(share * 100).toFixed(3)}%`;

/**
 * A machine on a turntable. The still is there from the start and the 3D view replaces it once it is
 * ready. Without 3D the still stays, and its hotspots work the same way.
 */
export function MachineViewer({ model, still, label, hotspots = NONE, className = '' }: MachineViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const turntable = useRef<HTMLDivElement>(null);
  const markers = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const engine = useRef<Viewer | null>(null);

  const [live, setLive] = useState(false);
  const [touched, setTouched] = useState(false);
  const [turned, setTurned] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const area = host.current;
    if (!area || prefersStills()) return;

    let left = false;
    const stop = () => {
      engine.current?.dispose();
      engine.current = null;
      setLive(false);
      setTurned(false);
    };
    const load = async () => {
      const { createViewer } = await import('../../three/viewer/createViewer');
      if (left || !frame.current || !turntable.current) return;
      engine.current = createViewer(
        { host: area, frame: frame.current, turntable: turntable.current, markers: markers.current },
        model,
        hotspots,
        {
          onReady: () => setLive(true),
          onFail: stop,
          onGrab() {
            setTouched(true);
            setOpen(null);
          },
          onTurned: setTurned,
        },
      );
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        // Without the 3D view the still simply stays.
        load().catch(console.error);
      },
      { rootMargin: '50% 0px' },
    );
    near.observe(area);

    return () => {
      left = true;
      near.disconnect();
      stop();
    };
  }, [model, hotspots]);

  useEffect(() => {
    if (live) engine.current?.focus(open);
  }, [live, open]);

  useEffect(() => {
    if (open !== null) panel.current?.focus();
  }, [open]);

  const close = () => {
    if (open !== null) markers.current[open]?.focus({ preventScroll: true });
    setOpen(null);
  };

  const spot = open === null ? undefined : hotspots[open];

  const sizes = {
    '--tall': model.height,
    '--wide': METRES_WIDE,
    '--high': METRES_HIGH,
    '--floor': FLOOR,
    '--part-height': spot && spot.at[1] / model.height,
  } as CSSProperties;

  return (
    <div
      className={`${styles.viewer} ${className}`}
      style={sizes}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || open === null) return;
        event.stopPropagation();
        close();
      }}
    >
      <div className={styles.stage} data-live={live || undefined} data-open={spot ? true : undefined}>
        <div
          ref={frame}
          className={styles.frame}
          {...(hasPicture(still) ? {} : { role: 'img', 'aria-label': label })}
        >
          {hasPicture(still) && <Picture name={still} alt={label} sizes="(min-width: 64rem) 46rem, 100vw" priority />}
        </div>
        <div ref={host} className={styles.canvas} aria-hidden="true" />
        <div
          ref={turntable}
          className={styles.turntable}
          {...(live
            ? {
                role: 'slider',
                tabIndex: 0,
                'aria-label': words.turntable,
                'aria-valuemin': -180,
                'aria-valuemax': 180,
                'aria-valuenow': 0,
                'aria-valuetext': words.degrees(0),
              }
            : {})}
        />
        {spot && live && <span className={styles.leader} />}
        <div className={styles.markers}>
          {hotspots.map(({ id, at, title }, i) => {
            const place = placeOnStill(at);
            return (
              <button
                key={id}
                ref={(element) => {
                  markers.current[i] = element;
                }}
                type="button"
                className={styles.marker}
                style={{ left: percent(place.left), top: percent(place.top) }}
                aria-label={words.part(i + 1, plain(title))}
                aria-haspopup="dialog"
                aria-expanded={open === i}
                onClick={() => (open === i ? close() : setOpen(i))}
              />
            );
          })}
        </div>
      </div>

      <div className={styles.foot}>
        {live && !spot && (
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.turn}
              aria-label={words.turnLeft}
              onClick={() => engine.current?.turn(-1)}
            />
            <div className={styles.middle}>
              {!touched && !turned && <p className={styles.hint}>{words.hint}</p>}
              {turned && (
                <button
                  type="button"
                  className={`text-link ${styles.reset}`}
                  onClick={() => {
                    turntable.current?.focus({ preventScroll: true });
                    engine.current?.reset();
                  }}
                >
                  {words.reset}
                </button>
              )}
            </div>
            <button
              type="button"
              className={`${styles.turn} ${styles.right}`}
              aria-label={words.turnRight}
              onClick={() => engine.current?.turn(1)}
            />
          </div>
        )}
        {!spot && model.kind === 'cover' && <p className={styles.note}>{words.covered}</p>}
        {!spot && model.fromPhotos && <p className={styles.note}>{words.fromPhotos}</p>}
      </div>

      {spot && (
        <div
          key={spot.id}
          ref={panel}
          className={styles.panel}
          data-surface="navy"
          // The still does not move aside, so the panel does.
          data-left={(!live && placeOnStill(spot.at).left > 0.5) || undefined}
          role="dialog"
          data-lenis-prevent
          aria-labelledby={titleId}
          tabIndex={-1}
        >
          <h2 id={titleId} className={styles.title}>
            {show(spot.title)}
          </h2>
          <p>{show(spot.text)}</p>
          <button type="button" className={`text-link ${styles.close}`} onClick={close}>
            {words.close}
          </button>
        </div>
      )}
    </div>
  );
}
