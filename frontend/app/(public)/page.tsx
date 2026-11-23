import Link from 'next/link';
import {AnimalBoard} from '@/components/neko/AnimalBoard';
import {HeroYarn} from '@/components/neko/HeroYarn';
import {NekoLogo} from '@/components/neko/Logo';
import {Polaroid} from '@/components/neko/Polaroid';
import {ScrollCat} from '@/components/neko/ScrollCat';
import {ANIMALS, CAMPAIGN, HERO_PHOTO, SHELTER, STORY, peso} from '@/lib/mock/neko';

// Tanza, Cavite on OpenStreetMap — placeholder until the Maps API integration
const MAP_SRC =
  'https://www.openstreetmap.org/export/embed.html?bbox=120.815%2C14.355%2C120.905%2C14.420&layer=mapnik&marker=14.3944%2C120.8531';

export default function HomePage() {
  const ready = ANIMALS.filter(a => a.status === 'available').length;
  const mochi = ANIMALS.find(a => a.id === CAMPAIGN.animalId)!;
  const percent = Math.round((CAMPAIGN.raised / CAMPAIGN.goal) * 100);

  return (
    <>
      <ScrollCat />

      {/* Hero */}
      <section className="overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-28">
          <div>
            <h1 className="font-display text-[44px] leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-[72px]">
              Tanza&apos;s strays, one name at a time.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              We pick up dogs and cats from the streets of Tanza, Cavite, get them healthy, and
              find them a home. <span className="text-ink">{ready} are ready to meet you this week.</span>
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
                Help pay for Mochi&apos;s surgery
              </Link>
            </div>
            <p className="mt-10 max-w-md text-[15px] text-ink-soft">
              Adopting takes a verified account, an application, and one visit to the shelter in
              Bagtas.
            </p>
          </div>

          <div className="relative h-[380px] sm:h-[460px]">
            <HeroYarn className="absolute inset-0 -right-10 left-10" />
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
              <p className="mt-3 font-hand text-lg text-ink-soft">Updated {SHELTER.updatedOn}</p>
            </div>
          </div>
          <div className="mt-8">
            <AnimalBoard animals={ANIMALS} />
          </div>
        </div>
      </section>

      {/* Story */}
      <section id="story" className="scroll-mt-16 py-20 lg:py-28">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div className="relative mx-auto h-[420px] w-full max-w-md sm:h-[480px]">
            <Polaroid
              src={STORY.before.src}
              alt={STORY.before.alt}
              caption={STORY.before.caption}
              tilt={-3}
              sizes="(min-width: 1024px) 260px, 55vw"
              className="absolute top-0 left-0 w-[62%]"
            />
            <Polaroid
              src={STORY.after.src}
              alt={STORY.after.alt}
              caption={STORY.after.caption}
              tilt={2.5}
              sizes="(min-width: 1024px) 260px, 55vw"
              className="absolute right-0 bottom-0 w-[62%]"
            />
          </div>

          <div>
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              From our journal: {STORY.name}
            </h2>
            <ol className="mt-10 space-y-7 border-l-2 border-dashed border-ink/20 pl-6">
              {STORY.entries.map(entry => (
                <li key={entry.date} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-2 -left-[31px] size-2.5 rounded-full bg-ember"
                  />
                  <p className="font-hand text-xl text-ember">{entry.date}</p>
                  <p className="mt-1 max-w-lg text-[17px] leading-relaxed">{entry.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Donate */}
      <section id="donate" className="scroll-mt-16 bg-cream py-20 lg:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div className="lg:order-2">
            <Polaroid
              src={mochi.photo}
              alt={mochi.alt}
              caption="Mochi, the night before her vet visit"
              tilt={1.5}
              sizes="(min-width: 1024px) 380px, 80vw"
              className="mx-auto max-w-sm"
            />
          </div>
          <div className="lg:order-1">
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              {CAMPAIGN.title}
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">{CAMPAIGN.story}</p>

            <div className="mt-10 max-w-lg">
              <div className="flex items-baseline justify-between">
                <p className="font-display text-3xl font-semibold">{peso(CAMPAIGN.raised)}</p>
                <p className="text-[15px] text-ink-soft">of {peso(CAMPAIGN.goal)}</p>
              </div>
              <div
                role="progressbar"
                aria-label="Mochi's surgery fund"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-3 h-3 overflow-hidden rounded-full bg-paper"
              >
                <div className="h-full rounded-full bg-ember" style={{width: `${percent}%`}} />
              </div>
              <p className="mt-3 text-[15px] text-ink-soft">
                {CAMPAIGN.donors} people have given · closes {CAMPAIGN.closesOn}
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              {/* TODO: open Xendit checkout for this campaign */}
              <Link
                href="/sign-up"
                className="rounded-full bg-ember px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-ink"
              >
                Give to Mochi&apos;s fund
              </Link>
              <p className="text-[15px] text-ink-soft">GCash, Maya, or card</p>
            </div>
          </div>
        </div>
      </section>

      {/* Where they came from */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="overflow-hidden rounded-sm border border-ink/15 bg-cream">
            <iframe
              title="Map of Tanza, Cavite where Neko's animals were found"
              src={MAP_SRC}
              loading="lazy"
              className="h-[360px] w-full sm:h-[440px]"
            />
          </div>
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              Where they came from
            </h2>
            <ul className="mt-8 divide-y divide-ink/10">
              {ANIMALS.map(a => (
                <li key={a.id} className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-[17px]">
                    <span className="font-semibold">{a.name}</span>
                    <span className="text-ink-soft"> · Brgy. {a.foundIn}</span>
                  </span>
                  <span className="font-hand text-lg text-ink-soft">{a.foundOn}</span>
                </li>
              ))}
            </ul>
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
