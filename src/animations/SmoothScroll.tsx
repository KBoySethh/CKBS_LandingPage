import Lenis from 'lenis';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { gsap, MEDIA, ScrollTrigger } from './gsapConfig';

let lenis: Lenis | null = null;

/** Keeps the page still while something covers it. */
export function lockScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? 'hidden' : '';
  if (locked) lenis?.stop();
  else lenis?.start();
}

/** Moves the reading position of keyboards and screen readers to a heading or a section. */
function moveFocus(target: HTMLElement) {
  if (!target.hasAttribute('tabindex')) {
    target.tabIndex = -1;
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
  target.focus({ preventScroll: true });
}

/**
 * Smooth scrolling for the whole site, in step with ScrollTrigger, and what happens to scroll and
 * focus on a page change. Rendered once, in root.tsx, before the page itself. Scrolling is not
 * smoothed when the visitor prefers reduced motion.
 */
export function SmoothScroll() {
  const location = useLocation();
  const navigate = useNavigate();
  const shownPath = useRef(location.pathname);
  /** Where a #link on this page leads, from the click until the address has changed. */
  const glideTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (window.matchMedia(MEDIA.reduceMotion).matches) return;

    const scroller = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis = scroller;
    scroller.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => scroller.raf(time * 1000);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // The router changes the address, so Back works. The glide starts in the effect below.
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const hash = link?.getAttribute('href');
      if (!hash || hash.length < 2) return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();
      glideTo.current = target;
      void navigate(window.location.search + hash, { preventScrollReset: true });
    };
    document.addEventListener('click', onAnchorClick);

    return () => {
      document.removeEventListener('click', onAnchorClick);
      gsap.ticker.remove(onTick);
      scroller.destroy();
      lenis = null;
    };
  }, [navigate]);

  // Runs before the layout effects of the new page, so its ScrollTriggers start from the top.
  // ScrollRestoration runs after them and puts a visitor who went back where they were.
  useLayoutEffect(() => {
    const anchor = glideTo.current;
    glideTo.current = null;
    if (anchor?.isConnected) {
      moveFocus(anchor);
      lenis?.scrollTo(anchor);
      return;
    }
    lenis?.reset();
    if (shownPath.current === location.pathname) return;
    shownPath.current = location.pathname;

    window.scrollTo(0, 0);
    lenis?.resize();
    ScrollTrigger.clearScrollMemory();

    const target =
      document.getElementById(location.hash.slice(1)) ??
      document.querySelector<HTMLElement>('main h1') ??
      document.getElementById('main');
    if (target) moveFocus(target);
  }, [location]);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [location.pathname]);

  return null;
}
