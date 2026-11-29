'use client';

import {useEffect, useRef} from 'react';
import {SHEETS} from '@/components/neko/NekoLoader';

/** The team's hand-drawn cat (faces left in the drawing) */
const CAT = SHEETS.play;
/** How many animation cycles play across the whole page */
const STEPS = 22;
/** Stops along the bottom of the screen, from top of page to bottom */
const STOPS = ['4vw', '70vw', '14vw', '76vw', '42vw'];

/**
 * The Neko mascot: moves along the bottom of the screen while the user scrolls,
 * turns around when it changes direction, and freezes on a frame when scrolling stops.
 */
export function ScrollCat() {
  const walkerRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const walker = walkerRef.current;
    const flip = flipRef.current;
    const sprite = spriteRef.current;
    if (!walker || !flip || !sprite) return;

    let disposed = false;
    let ctx: {revert: () => void} | null = null;

    (async () => {
      const [{gsap}, {ScrollTrigger}] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);

      gsap.set(walker, {x: STOPS[0], autoAlpha: 1});
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // stays still, first frame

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
              const frame = Math.floor(self.progress * CAT.frames * STEPS) % CAT.frames;
              sprite.style.backgroundPosition = `${(frame / (CAT.frames - 1)) * 100}% 0`;

              const x = Number(gsap.getProperty(walker, 'x'));
              if (Math.abs(x - lastX) > 0.5) {
                gsap.set(flip, {scaleX: x > lastX ? -1 : 1});
                lastX = x;
              }
            }
          }
        });
        STOPS.slice(1).forEach(stop => tl.to(walker, {x: stop}));
      });
    })();

    return () => {
      disposed = true;
      ctx?.revert();
    };
  }, []);

  return (
    <div
      ref={walkerRef}
      aria-hidden="true"
      className="pointer-events-none invisible fixed bottom-0 left-0 z-30 w-24 sm:w-32"
    >
      <div ref={flipRef}>
        <div
          ref={spriteRef}
          className="aspect-square translate-y-[10%] bg-no-repeat" /* frames have ~10% empty space under the cat */
          style={{backgroundImage: `url(${CAT.src})`, backgroundSize: `${CAT.frames * 100}% 100%`}}
        />
      </div>
    </div>
  );
}
