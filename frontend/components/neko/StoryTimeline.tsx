'use client';

import {useEffect, useRef} from 'react';
import {Polaroid} from '@/components/neko/Polaroid';
import type {STORY} from '@/lib/mock/neko';

type Story = typeof STORY;

/**
 * Journal story told by scrolling.
 * Desktop: the section pins, the timeline line draws down, and each entry lights up
 * one by one; the "after" photo lands on top when the last entry is reached.
 * Phones: no pinning, entries light up as they pass the middle of the screen.
 */
export function StoryTimeline({story}: {story: Story}) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [{gsap}, {ScrollTrigger}] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger')
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);

      const q = gsap.utils.selector(section);
      const entries = q('[data-entry]');
      const dots = q('[data-dot]');
      const line = q('[data-line]');
      const after = q('[data-after]');

      const mm = gsap.matchMedia();

      const build = (pin: boolean) => {
        gsap.set(entries, {opacity: 0.2, y: 16});
        gsap.set(dots, {scale: 0.4, backgroundColor: '#d9cbb8'});
        gsap.set(line, {scaleY: 0, transformOrigin: 'top center'});
        gsap.set(after, {autoAlpha: 0, y: 60, rotate: 8});

        const tl = gsap.timeline({
          defaults: {ease: 'none'},
          scrollTrigger: pin
            ? {
                trigger: section,
                start: 'top top+=64', // below the sticky header
                end: `+=${entries.length * 70}%`,
                pin: true,
                scrub: 0.6
              }
            : {
                trigger: q('ol')[0],
                start: 'top 70%',
                end: 'bottom 55%',
                scrub: 0.6
              }
        });

        tl.to(line, {scaleY: 1, duration: entries.length}, 0);
        entries.forEach((entry, i) => {
          tl.to(entry, {opacity: 1, y: 0, duration: 0.4, ease: 'power2.out'}, i);
          tl.to(dots[i], {scale: 1, backgroundColor: '#c2410c', duration: 0.3}, i);
          // dim the previous entry a little so the current one leads
          if (i > 0) tl.to(entries[i - 1], {opacity: 0.55, duration: 0.4}, i);
        });
        tl.to(
          after,
          {autoAlpha: 1, y: 0, rotate: 2.5, duration: 0.6, ease: 'back.out(1.6)'},
          entries.length - 1
        );
      };

      mm.add(
        {
          desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
          mobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)'
        },
        ctx => build(Boolean(ctx.conditions?.desktop))
      );

      // other ScrollTriggers (the walking cat) must account for the pinned space
      ScrollTrigger.refresh();

      // Content above the story changes height after load (the animal grid loads its data and
      // photos, "Show all" adds rows). The pin's start is measured once, so without a refresh it
      // fires too early and the pinned journal covers the animals. Re-measure when the page grows.
      let lastHeight = document.documentElement.scrollHeight;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const resizeObserver = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const height = document.documentElement.scrollHeight;
          if (Math.abs(height - lastHeight) < 2) return;
          ScrollTrigger.refresh();
          // the refresh itself resizes the pin spacer; take the settled height so it doesn't loop
          lastHeight = document.documentElement.scrollHeight;
        }, 150);
      });
      resizeObserver.observe(document.body);

      cleanup = () => {
        clearTimeout(timer);
        resizeObserver.disconnect();
        mm.revert();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    // React owns this wrapper; GSAP's pin wraps the <section> inside it.
    // Without it, leaving the page crashes (React can't find the moved section).
    <div>
      <section
        ref={sectionRef}
        id="story"
        className="flex scroll-mt-16 items-center py-20 lg:min-h-[calc(100svh-4rem)] lg:py-16"
      >
        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div className="relative mx-auto h-[440px] w-full max-w-md sm:h-[520px]">
            <Polaroid
              src={story.before.src}
              alt={story.before.alt}
              caption={story.before.caption}
              tilt={-3}
              sizes="(min-width: 1024px) 260px, 55vw"
              className="absolute top-0 left-0 w-[58%]"
            />
            <div data-after className="absolute right-0 bottom-0 z-10 w-[58%]">
              <Polaroid
                src={story.after.src}
                alt={story.after.alt}
                caption={story.after.caption}
                sizes="(min-width: 1024px) 260px, 55vw"
              />
            </div>
          </div>

          <div>
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              From our journal: {story.name}
            </h2>
            <ol className="relative mt-10 space-y-7 pl-6">
              <span
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-0 border-l-2 border-dashed border-ink/20"
              />
              <span
                aria-hidden="true"
                data-line
                className="absolute top-2 bottom-2 -left-px w-[3px] rounded-full bg-ember"
              />
              {story.entries.map(entry => (
                <li key={entry.date} data-entry className="relative">
                  <span
                    aria-hidden="true"
                    data-dot
                    className="absolute top-2 -left-[30px] size-3 rounded-full bg-ember"
                  />
                  <p className="font-hand text-xl text-ember">{entry.date}</p>
                  <p className="mt-1 max-w-lg text-[17px] leading-relaxed">{entry.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
