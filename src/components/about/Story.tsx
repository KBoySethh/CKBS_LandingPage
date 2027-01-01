import { driftLayers, raiseShutters } from '../../animations/animationUtils';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { about } from '../../content/about';
import { isPending } from '../../content/fact';
import { PendingText } from '../ui/Pending';
import { PhotoWindow } from './PhotoWindow';
import styles from './Story.module.css';

export function Story() {
  const { photos, story } = about;
  const ref = useSectionAnimation<HTMLElement>(({ section, isDesktop }) => {
    raiseShutters(section);
    if (isDesktop) driftLayers(section);
  });

  return (
    <section ref={ref} className={styles.section} data-surface="hall">
      <PhotoWindow
        photo={photos.showroom}
        sizes="(min-width: 64rem) 66vw, 100vw"
        surface="blue"
        className={styles.showroom}
      />
      <div className={styles.text}>
        <h2 className={styles.title}>{story.title}</h2>
        <p className={styles.founded}>{story.founded}</p>
        {isPending(story.text) ? (
          <p>
            <PendingText value={story.text} />
          </p>
        ) : (
          story.text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
        )}
      </div>
      <div className={styles.workshop}>
        <div data-depth="-0.12">
          <PhotoWindow
            photo={photos.workshop}
            sizes="(min-width: 64rem) 30vw, 70vw"
            surface="pedestal"
            className={styles.upright}
          />
        </div>
      </div>
      <PhotoWindow
        photo={photos.delivery}
        sizes="(min-width: 64rem) 52vw, 100vw"
        surface="pedestal"
        className={styles.delivery}
      />
      <div className={styles.mission}>
        <h3>{story.missionTitle}</h3>
        <p className={styles.quote}>
          {isPending(story.mission) ? <PendingText value={story.mission} /> : story.mission}
        </p>
      </div>
    </section>
  );
}
