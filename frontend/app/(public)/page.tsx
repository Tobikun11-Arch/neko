import Link from 'next/link';
import {LiveAnimalBoard, LiveRescueList, ReadyCount} from '@/components/neko/LiveAnimals';
import {HeroYarn} from '@/components/neko/HeroYarn';
import {NekoLogo} from '@/components/neko/Logo';
import {Polaroid} from '@/components/neko/Polaroid';
import {ScrollCat} from '@/components/neko/ScrollCat';
import {StoryTimeline} from '@/components/neko/StoryTimeline';
import {DonateSection} from '@/components/neko/DonateSection';
import {HERO_PHOTO, SHELTER, STORY} from '@/lib/mock/neko';

// Google Maps embed pinned on the CvSU Tanza Campus in Bagtas (no API key needed for a place search embed)
const MAP_SRC =
  'https://www.google.com/maps?q=Cavite+State+University+Tanza+Campus,+Bagtas,+Tanza,+Cavite&z=16&output=embed';

export default function HomePage() {
  return (
    <>
      <ScrollCat />

      {/* Hero */}
      <section className="flex min-h-[calc(100svh-4rem)] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <h1 className="font-display text-[44px] leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-[72px]">
              Tanza&apos;s strays, one name at a time.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              We pick up dogs and cats from the streets of Tanza, Cavite, get them healthy, and
              find them a home.<ReadyCount />
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href="/#animals"
                className="rounded-full bg-ember px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-ink"
              >
                Meet the animals
              </Link>
              <Link
                href="/#donate"
                className="text-base font-semibold text-ink underline decoration-ember decoration-2 underline-offset-[6px] hover:text-ember"
              >
                Give to a rescue
              </Link>
            </div>
            <p className="mt-10 max-w-md text-[15px] text-ink-soft">
              Adopting takes a verified account, an application, and one visit to the shelter in
              Bagtas.
            </p>
          </div>

          <div className="relative h-[380px] sm:h-[460px]">
            <HeroYarn className="absolute inset-0 -right-10 left-10 cursor-grab touch-pan-y active:cursor-grabbing" />
            <p
              aria-hidden="true"
              className="pointer-events-none absolute top-[14%] right-[18%] rotate-3 font-hand text-lg text-ink-soft"
            >
              go on, spin it ↓
            </p>
            <Polaroid
              src={HERO_PHOTO.src}
              alt={HERO_PHOTO.alt}
              caption={HERO_PHOTO.caption}
              tilt={-4}
              priority
              sizes="(min-width: 1024px) 240px, 45vw"
              className="absolute bottom-0 left-0 w-[46%] max-w-[240px]"
            />
          </div>
        </div>
      </section>

      {/* Animals */}
      <section id="animals" className="scroll-mt-16 bg-cream py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
                At the shelter right now
              </h2>
              <p className="mt-3 font-hand text-lg text-ink-soft">Straight from our shelter records</p>
            </div>
          </div>
          <div className="mt-8">
            <LiveAnimalBoard />
          </div>
        </div>
      </section>

      {/* Story */}
      <StoryTimeline story={STORY} />

      {/* Donate (live fundraiser, paid through Xendit) */}
      <DonateSection />

      {/* Where they came from */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto grid max-w-6xl items-start gap-12 px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="overflow-hidden rounded-sm border border-ink/15 bg-cream lg:sticky lg:top-24">
            <iframe
              title="Map of the Cavite State University Tanza Campus in Bagtas, Tanza"
              referrerPolicy="no-referrer-when-downgrade"
              src={MAP_SRC}
              loading="lazy"
              className="h-[360px] w-full sm:h-[440px]"
            />
          </div>
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              Where they came from
            </h2>
            <LiveRescueList />
          </div>
        </div>
      </section>

      {/* Visit + footer */}
      <footer id="visit" className="scroll-mt-16 bg-ink pt-20 pb-28 text-paper">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
                Come meet them in Bagtas.
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-paper/70">
                Create an account, get verified, then book a visit. Most adoptions are done within
                two weeks.
              </p>
              <Link
                href="/sign-up"
                className="mt-9 inline-block rounded-full bg-ember px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-paper hover:text-ink"
              >
                Create an account
              </Link>
            </div>
            <dl className="grid gap-6 text-[17px] sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <dt className="font-hand text-lg text-ember-bright">Address</dt>
                <dd className="mt-1 text-paper/85">{SHELTER.address}</dd>
              </div>
              <div>
                <dt className="font-hand text-lg text-ember-bright">Open</dt>
                <dd className="mt-1 text-paper/85">
                  {SHELTER.hours}
                  <br />
                  {SHELTER.visits}
                </dd>
              </div>
              <div>
                <dt className="font-hand text-lg text-ember-bright">Contact</dt>
                <dd className="mt-1 text-paper/85">
                  <a href={`tel:${SHELTER.phone.replace(/\s/g, '')}`} className="hover:text-paper">
                    {SHELTER.phone}
                  </a>
                  <br />
                  <a href={`mailto:${SHELTER.email}`} className="hover:text-paper">
                    {SHELTER.email}
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-20 flex flex-col gap-4 border-t border-paper/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <NekoLogo className="text-paper [&_span]:text-paper" />
            <p className="text-[14px] text-paper/60">
              © 2026 {SHELTER.fullName} · Tanza, Cavite
            </p>
            <div className="flex gap-6 text-[14px] text-paper/60">
              <Link href="/sign-in" className="hover:text-paper">
                Log in
              </Link>
              <Link href="/sign-up" className="hover:text-paper">
                Create account
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
