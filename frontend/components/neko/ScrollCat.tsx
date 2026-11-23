'use client';

import {useEffect, useRef} from 'react';

/** Lottie file for the mascot. Replace with the team's own cat walk cycle (same path). */
const CAT_ANIMATION = '/animations/neko-cat-walk.json';
/** How many walk cycles play across the whole page */
const STEPS = 22;
/** Stops along the bottom of the screen, from top of page to bottom */
const STOPS = ['4vw', '70vw', '14vw', '76vw', '42vw'];

/**
 * The Neko mascot: walks along the bottom of the screen while the user scrolls,
 * turns around when it changes direction, and freezes mid-step when scrolling stops.
 */
export function ScrollCat() {
  const walkerRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const walker = walkerRef.current;
    const flip = flipRef.current;
    const host = hostRef.current;
    if (!walker || !flip || !host) return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [{default: lottie}, {gsap}, {ScrollTrigger}] = await Promise.all([
        import('lottie-web'),
        import('gsap'),
        import('gsap/ScrollTrigger')
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);

      const cat = lottie.loadAnimation({
        container: host,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        path: CAT_ANIMATION
      });

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let ctx: ReturnType<typeof gsap.context> | null = null;

      cat.addEventListener('DOMLoaded', () => {
        if (disposed) return;
        gsap.set(walker, {x: STOPS[0], autoAlpha: 1});
        if (reduceMotion) return; // stays still, first frame

        ctx = gsap.context(() => {
          let lastX = 0;
          const tl = gsap.timeline({
            defaults: {ease: 'none'},
            scrollTrigger: {
              // whole page scroll range (<html> is h-full, so it can't be the trigger)
              start: 0,
              end: 'max',
              scrub: 1,
              onUpdate: self => {
                const total = cat.totalFrames;
                cat.goToAndStop(Math.floor(self.progress * total * STEPS) % total, true);

                const x = Number(gsap.getProperty(walker, 'x'));
                if (Math.abs(x - lastX) > 0.5) {
                  gsap.set(flip, {scaleX: x > lastX ? 1 : -1});
                  lastX = x;
                }
              }
            }
          });
          STOPS.slice(1).forEach(stop => tl.to(walker, {x: stop}));        });
      });

      cleanup = () => {
        ctx?.revert();
        cat.destroy();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div
      ref={walkerRef}
      aria-hidden="true"
      className="pointer-events-none invisible fixed bottom-1 left-0 z-30 w-24 sm:w-32"
    >
      <div ref={flipRef}>
        <div ref={hostRef} />
      </div>
    </div>
  );
}
