import type { Machine } from '../../content/equipment';
import { draft, machinePage } from '../../content/equipmentPages';
import { isPending } from '../../content/fact';
import { PendingBlock, PendingText } from '../ui/Pending';
import { Picture } from '../ui/Picture';
import styles from './MachineDetails.module.css';

/** Empty photo places stand on blocks of brand colour. */
const SLOTS = ['pedestal', 'hall', 'blue', 'navy'] as const;

/** What CKBS supplies about a machine. Every part has the layout of the real content while it waits. */
export function MachineDetails({ machine }: { machine: Machine }) {
  const { model, photos } = machine;
  // Without a 3D model the first photo is already at the top of the page.
  const rest = model || isPending(photos) ? photos : photos.slice(1);

  return (
    <>
      <Uses uses={machine.uses} />
      {(isPending(rest) || rest.length > 0) && <Photos photos={rest} />}
      <Video video={machine.video} />
      <section className={`section container ${styles.facts}`} data-surface="pedestal">
        <Specs specs={machine.specs} />
        <Included included={machine.included} />
      </section>
    </>
  );
}

function Uses({ uses }: Pick<Machine, 'uses'>) {
  return (
    <section className={`section container ${styles.uses}`} data-surface="navy">
      <h2 className={styles.title}>{machinePage.uses}</h2>
      {isPending(uses) ? (
        <p className={styles.use}>
          <PendingText value={uses} />
        </p>
      ) : (
        <ul>
          {uses.map((use) => (
            <li key={use} className={styles.use}>
              {use}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Photos({ photos }: Pick<Machine, 'photos'>) {
  return (
    <section data-surface="navy">
      <h2 className="visually-hidden">{machinePage.photos}</h2>
      {isPending(photos) ? (
        <ul className={styles.slots}>
          {draft.photos.map((subject, i) => (
            <li key={subject} data-surface={SLOTS[i]}>
              <PendingBlock value={{ pending: subject }} className={styles.slot} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={photos.every(({ cutout }) => cutout) ? styles.cutouts : styles.photos}>
          {photos.map(({ name, alt }) => (
            <li key={name}>
              <Picture
                name={name}
                alt={alt}
                sizes="(min-width: 64rem) 58vw, 100vw"
                className={styles.photo}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Video({ video }: Pick<Machine, 'video'>) {
  return (
    <section className={`section container ${styles.video}`} data-surface="hall">
      <h2 className={styles.title}>{machinePage.video}</h2>
      {isPending(video) ? (
        <PendingBlock value={video} className={styles.screen} />
      ) : (
        <video
          className={styles.screen}
          src={video.src}
          poster={video.poster}
          aria-label={video.title}
          controls
          playsInline
          preload="none"
        />
      )}
    </section>
  );
}

function Specs({ specs }: Pick<Machine, 'specs'>) {
  const waiting = isPending(specs);

  return (
    <div>
      <h2 className={styles.title} id="specs">
        {machinePage.specs}
      </h2>
      {waiting && (
        <p className={styles.waiting}>
          <PendingText value={specs} />
        </p>
      )}
      <table className={styles.table} aria-labelledby="specs">
        <tbody>
          {(waiting ? draft.specs : specs).map(({ label, value }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{waiting ? <PendingText value={{ pending: value }} /> : value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Included({ included }: Pick<Machine, 'included'>) {
  return (
    <div className={styles.box}>
      <h2 className={styles.title}>{machinePage.included}</h2>
      {isPending(included) ? (
        <PendingBlock value={included} className={styles.boxList} />
      ) : (
        <ul className={styles.boxList}>
          {included.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
