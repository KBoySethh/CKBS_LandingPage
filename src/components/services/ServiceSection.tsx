import { raiseShutters } from '../../animations/animationUtils';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { support, type SupportId } from '../../content/company';
import type { Pending } from '../../content/fact';
import { questions } from '../../content/services';
import { PendingBlock } from '../ui/Pending';
import { Shutter } from '../ui/Shutter';
import { Questions } from './Questions';
import styles from './ServiceSection.module.css';

interface ServiceSectionProps {
  id: SupportId;
  surface: 'hall' | 'navy' | 'pedestal' | 'blue';
  photo?: Pending;
}

/** One service across the whole page: its name and what is known in big type, then what is open. */
export function ServiceSection({ id, surface, photo }: ServiceSectionProps) {
  const ref = useSectionAnimation<HTMLElement>(({ section }) => raiseShutters(section));
  const service = support.find((item) => item.id === id);
  if (!service) return null;

  return (
    <section ref={ref} id={id} className={`container ${styles.service} ${styles[id]}`} data-surface={surface}>
      <h2 className={styles.title}>{service.title}</h2>
      <p className={styles.known}>{service.text}</p>
      {photo && (
        <Shutter className={styles.photo}>
          <PendingBlock value={photo} className={styles.fill} />
        </Shutter>
      )}
      <div className={styles.questions}>
        <Questions items={questions[id]} />
      </div>
    </section>
  );
}
