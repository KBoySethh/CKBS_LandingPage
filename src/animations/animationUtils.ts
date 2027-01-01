import { DURATION, EASE, gsap, SCRUB } from './gsapConfig';

/**
 * Parallax. Moves every [data-depth] layer as it crosses the screen, so near and far separate.
 *
 * The value is the share of the screen height a layer travels. Positive layers lag behind the page
 * and look further away; negative layers run ahead and look closer. Each layer needs a parent that
 * stays still, because the parent's position drives the movement.
 */
export function driftLayers(section: Element) {
  gsap.utils.toArray<HTMLElement>('[data-depth]', section).forEach((layer) => {
    const depth = Number(layer.dataset.depth);
    if (!Number.isFinite(depth) || depth === 0) return;
    const travel = () => (depth * window.innerHeight) / 2;

    gsap.fromTo(
      layer,
      { y: () => -travel() },
      {
        y: () => travel(),
        ease: 'none',
        scrollTrigger: {
          trigger: layer.parentElement ?? section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: SCRUB,
          invalidateOnRefresh: true,
        },
      },
    );
  });
}

/**
 * Raises the shutter on every <Shutter> in a section, once, when it comes into view. The slats roll
 * up and the content settles behind them.
 */
export function raiseShutters(section: Element) {
  gsap.utils.toArray<HTMLElement>('[data-shutter]', section).forEach((frame) => {
    const slats = frame.querySelector('[data-shutter-slats]');
    const content = frame.querySelector('[data-shutter-content]');
    gsap
      .timeline({
        defaults: { duration: DURATION.shutter, ease: EASE.shutter },
        scrollTrigger: { trigger: frame, start: 'top 78%', once: true },
      })
      // GSAP reads the open position from the CSS in pixels. y: 0 takes that out again.
      .fromTo(slats, { y: 0, yPercent: 0 }, { y: 0, yPercent: -101 }, 0)
      .from(content, { scale: 1.08 }, 0);
  });
}
