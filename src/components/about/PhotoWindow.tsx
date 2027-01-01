import type { Photo } from '../../content/about';
import { type Fact, isPending } from '../../content/fact';
import { PendingBlock } from '../ui/Pending';
import { Picture } from '../ui/Picture';
import { Shutter } from '../ui/Shutter';
import styles from './PhotoWindow.module.css';

interface PhotoWindowProps {
  photo: Fact<Photo>;
  /** Width on screen, for the browser to pick a file. */
  sizes: string;
  /** Colour of the block that stands in for a missing photo. */
  surface: 'hall' | 'navy' | 'pedestal' | 'blue';
  /** Set the size here. */
  className: string;
}

export function PhotoWindow({ photo, sizes, surface, className }: PhotoWindowProps) {
  return (
    <div className={`${styles.window} ${className}`} data-surface={surface}>
      <Shutter className={styles.fill}>
        {isPending(photo) ? (
          <PendingBlock value={photo} className={styles.fill} />
        ) : (
          <Picture name={photo.name} alt={photo.alt} sizes={sizes} />
        )}
      </Shutter>
    </div>
  );
}
