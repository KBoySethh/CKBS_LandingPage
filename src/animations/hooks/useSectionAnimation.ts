import { useRef } from 'react';
import { gsap, MEDIA, useGSAP } from '../gsapConfig';

interface SectionAnimationContext<T extends HTMLElement> {
  section: T;
  isDesktop: boolean;
}

/**
 * Runs a section's animations and returns the ref to put on that section.
 *
 * - Selector strings inside `animate` only match elements within the section.
 * - Everything is reverted on unmount, and rebuilt when the breakpoint changes. Return a function
 *   from `animate` to undo anything GSAP did not do itself.
 * - `animate` does not run when the visitor prefers reduced motion.
 */
export function useSectionAnimation<T extends HTMLElement>(
  animate: (context: SectionAnimationContext<T>) => void | (() => void),
) {
  const ref = useRef<T>(null);

  useGSAP(
    () => {
      const section = ref.current;
      if (!section) return;

      gsap.matchMedia(section).add(MEDIA, ({ conditions }) => {
        if (conditions?.reduceMotion) return;
        return animate({ section, isDesktop: Boolean(conditions?.isDesktop) });
      });
    },
    { scope: ref },
  );

  return ref;
}
