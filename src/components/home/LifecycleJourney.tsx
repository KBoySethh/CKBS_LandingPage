import { gsap, SCRUB } from '../../animations/gsapConfig';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { homeCopy } from '../../content/home';
import { Button } from '../ui/Button';
import styles from './LifecycleJourney.module.css';

const { title, intro, link, steps } = homeCopy.journey;

/**
 * Four-phase partnership and first-year support journey on Arctic Sky contrast, with a
 * scroll-scrubbed Deep Sky to Pure Sky progress rail tracking each stage.
 */
export function LifecycleJourney() {
  const ref = useSectionAnimation<HTMLElement>(() => {
    gsap.fromTo(
      '[data-beam]',
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-timeline]',
          start: 'top 68%',
          end: 'bottom 68%',
          scrub: SCRUB,
        },
      },
    );
  });

  return (
    <section ref={ref} className={`section ${styles.journey}`} data-surface="mist">
      <div className="container">
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.intro}>{intro}</p>
          </div>
          <Button className={styles.cta} to={link.to}>
            {link.label}
          </Button>
        </div>

        <div className={styles.timeline} data-timeline>
          <div className={styles.rail} aria-hidden="true">
            <span className={styles.beam} data-beam />
          </div>
          <ol className={styles.list}>
            {steps.map((step) => (
              <li key={step.id} className={styles.step}>
                <span className={styles.node} aria-hidden="true" />
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
