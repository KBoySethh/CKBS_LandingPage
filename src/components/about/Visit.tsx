import { raiseShutters } from '../../animations/animationUtils';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { about } from '../../content/about';
import { contact } from '../../content/company';
import { isPending } from '../../content/fact';
import { Button } from '../ui/Button';
import { PendingText } from '../ui/Pending';
import { PhotoWindow } from './PhotoWindow';
import styles from './Visit.module.css';

export function Visit() {
  const { photos, visit } = about;
  const ref = useSectionAnimation<HTMLElement>(({ section }) => raiseShutters(section));

  return (
    <section ref={ref} className={styles.section} data-surface="pedestal">
      <div className={styles.text}>
        <h2>{visit.title}</h2>
        <address className={styles.address}>{contact.address}</address>
        <p>{isPending(contact.hours) ? <PendingText value={contact.hours} /> : contact.hours}</p>
        <div className={styles.actions}>
          <Button href={contact.map}>{visit.map}</Button>
          <a className="text-link" href={contact.telegram} target="_blank" rel="noopener noreferrer">
            {visit.telegram}
          </a>
        </div>
      </div>
      <PhotoWindow
        photo={photos.street}
        sizes="(min-width: 64rem) 40vw, 100vw"
        surface="blue"
        className={styles.street}
      />
    </section>
  );
}
