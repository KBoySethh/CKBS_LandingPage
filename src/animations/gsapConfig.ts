import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Import GSAP and its plugins from this file only, so they are always registered. */
// The pages are also rendered at build time, where there is no window.
if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Seconds. `shutter` matches --duration-shutter in styles/tokens.css. */
export const DURATION = { base: 0.6, shutter: 0.95 } as const;

/** `out` matches --ease-out in styles/tokens.css. */
export const EASE = { out: 'power3.out', shutter: 'expo.inOut' } as const;

/** Seconds a layer takes to catch up with the scrollbar. Hides the steps of a mouse wheel. */
export const SCRUB = 0.6;

/** 64rem is the desktop breakpoint in styles/tokens.css. */
export const MEDIA = {
  isDesktop: '(min-width: 64rem)',
  isMobile: '(max-width: 63.99rem)',
  reduceMotion: '(prefers-reduced-motion: reduce)',
} as const;

gsap.defaults({ duration: DURATION.base, ease: EASE.out });

// Web fonts and lazy assets can change text height after mount, shifting trigger positions below.
if (typeof window !== 'undefined') {
  let refreshTimer: number | undefined;
  const scheduleRefresh = () => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 60);
  };

  if (document.fonts) {
    void document.fonts.ready.then(scheduleRefresh);
    document.fonts.addEventListener('loadingdone', scheduleRefresh);
  }
  window.addEventListener('load', scheduleRefresh, { once: true });
}

export { gsap, ScrollTrigger, useGSAP };
