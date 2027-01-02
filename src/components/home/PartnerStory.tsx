import { Link } from 'react-router';
import { gsap } from '../../animations/gsapConfig';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { homeCopy } from '../../content/home';
import styles from './PartnerStory.module.css';

const { title, lead, link, pillars } = homeCopy.partner;

/**
 * Editorial B2B storytelling chapter on calm Cloud Sky contrast: frames the gap between
 * purchasing equipment and keeping treatment rooms running every day after.
 */
export function PartnerStory() {
  const ref = useSectionAnimation<HTMLElement>(() => {
    gsap.from('[data-pillar]', {
      y: 28,
      opacity: 0,
      stagger: 0.12,
      scrollTrigger: { trigger: '[data-pillars]', start: 'top 80%', once: true },
    });
  });

  return (
    <section ref={ref} className={`section ${styles.partner}`} data-surface="light">
      <div className={`container ${styles.layout}`}>
        <div className={styles.narrative}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.lead}>{lead}</p>
          <Link className={`text-link ${styles.more}`} to={link.to}>
            {link.label}
          </Link>
        </div>

        <ul className={styles.pillars} data-pillars>
          {pillars.map((pillar) => (
            <li key={pillar.id} className={styles.pillar} data-pillar>
              <h3 className={styles.pillarTitle}>{pillar.title}</h3>
              <p className={styles.pillarText}>{pillar.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
