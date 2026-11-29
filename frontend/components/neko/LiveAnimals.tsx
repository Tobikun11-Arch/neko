'use client';

import {useState} from 'react';
import Link from 'next/link';
import {Polaroid} from '@/components/neko/Polaroid';
import {usePublicAnimals} from '@/lib/hooks/guardian/useGuardian';
import type {PublicAnimal} from '@/lib/api/guardianApi';
import {SEX_LABELS, assetUrl, formatDate} from '@/lib/neko/labels';
import {cn} from '@/lib/utils';

const TILTS = [-1.6, 1.2, -0.6, 1.8, -1.2, 0.8, -1.8, 1.4];

/** Live animal list on the homepage (from /api/animals) */
/** Two rows of the grid at each width: 2 columns on phones, 3 from md, 4 from lg */
const ROWS_OF = {sm: 4, md: 6, lg: 8};

/** Hides a card that would fall past the second row at the current width */
function beyondTwoRows(i: number) {
  if (i >= ROWS_OF.lg) return 'hidden';
  if (i >= ROWS_OF.md) return 'hidden lg:block';
  if (i >= ROWS_OF.sm) return 'hidden md:block';
  return undefined;
}

export function LiveAnimalBoard() {
  const {data, isLoading, error} = usePublicAnimals();
  const [filter, setFilter] = useState<'all' | 'cat' | 'dog'>('all');
  const [expanded, setExpanded] = useState(false);
  // ready-for-adoption first, so the two visible rows are animals people can apply for
  const animals = (data ?? [])
    .filter(a => filter === 'all' || a.type === filter)
    .sort((a, b) => Number(b.status === 'available') - Number(a.status === 'available'));

  return (
    <>
      <div role="group" aria-label="Filter animals" className="flex gap-2">
        {(['all', 'cat', 'dog'] as const).map(f => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f);
              setExpanded(false);
            }}
            className={cn(
              'rounded-full border px-4 py-1.5 text-[15px] transition-colors',
              filter === f ? 'border-ink bg-ink text-paper' : 'border-ink/20 text-ink-soft hover:border-ink/50 hover:text-ink'
            )}
          >
            {f === 'all' ? 'All' : f === 'cat' ? 'Cats' : 'Dogs'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <ul role="status" aria-label="Loading animals" className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 lg:grid-cols-4">
          {TILTS.slice(0, 4).map(t => (
            <li key={t} className="bg-white p-2.5 pb-4 shadow-[0_1px_2px_rgba(42,36,32,0.12)]" style={{rotate: `${t}deg`}}>
              <div className="neko-skeleton aspect-[4/5]" />
              <div className="neko-skeleton mt-4 h-4 w-2/3 rounded-full" />
              <div className="neko-skeleton mt-2 h-3 w-1/2 rounded-full" />
            </li>
          ))}
        </ul>
      ) : error ? (
        <p className="mt-12 text-[17px] text-ink-soft">We couldn&apos;t load the animals right now. Please try again later.</p>
      ) : animals.length === 0 ? (
        <p className="mt-12 font-hand text-2xl text-ink-soft">
          {filter === 'all' ? 'Everyone has found a home. Check back soon.' : `No ${filter}s right now.`}
        </p>
      ) : (
        <>
          <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 lg:grid-cols-4">
            {animals.map((a, i) => (
              <li key={a.id} className={expanded ? undefined : beyondTwoRows(i)}>
                <Link href={`/animals/${a.id}`} className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ember">
                  <AnimalPolaroid animal={a} tilt={TILTS[i % TILTS.length]} />
                </Link>
              </li>
            ))}
          </ul>
          {!expanded && animals.length > ROWS_OF.sm ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className={cn(
                'mt-12 rounded-full border border-ink/20 px-5 py-2.5 text-[15px] font-semibold transition-colors hover:border-ink/50',
                // only show the button at widths where some animals are actually hidden
                animals.length <= ROWS_OF.md && 'md:hidden',
                animals.length > ROWS_OF.md && animals.length <= ROWS_OF.lg && 'lg:hidden'
              )}
            >
              Show all {animals.length} {filter === 'cat' ? 'cats' : filter === 'dog' ? 'dogs' : 'animals'}
            </button>
          ) : null}
        </>
      )}
    </>
  );
}

export function AnimalPolaroid({animal: a, tilt = 0, large}: {animal: PublicAnimal; tilt?: number; large?: boolean}) {
  const photo = assetUrl(a.photo);
  return (
    <Polaroid
      src={photo ?? '/neko-logo.png'}
      alt={`${a.name}, a ${a.type}`}
      unoptimized
      tilt={tilt}
      sizes={large ? '(min-width: 1024px) 420px, 90vw' : '(min-width: 1024px) 25vw, 50vw'}
      className="group-hover:-translate-y-1 group-hover:rotate-0"
      caption={a.rescueStory ? a.rescueStory.slice(0, 80) + (a.rescueStory.length > 80 ? '…' : '') : undefined}
    >
      <div className="mt-3 border-t border-ink/10 pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-semibold">{a.name}</h3>
          <span className="text-[13px] text-ink-soft">
            {SEX_LABELS[a.sex]}
            {a.estimatedAge ? ` · ${a.estimatedAge}` : ''}
          </span>
        </div>
        {a.status === 'available' ? (
          <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-ember">
            <span aria-hidden="true" className="size-2 rounded-full bg-leaf" />
            Meet {a.name}
          </p>
        ) : (
          <p className="mt-2 flex items-center gap-1.5 text-[14px] text-ink-soft">
            <span aria-hidden="true" className="size-2 rounded-full bg-ember-bright" />
            Still recovering
          </p>
        )}
      </div>
    </Polaroid>
  );
}

/** "N are ready to meet you" in the hero */
export function ReadyCount() {
  const {data} = usePublicAnimals();
  if (!data) return null;
  const ready = data.filter(a => a.status === 'available').length;
  if (ready === 0) return null;
  return (
    <span className="text-ink">
      {' '}
      {ready} {ready === 1 ? 'is' : 'are'} ready to meet you.
    </span>
  );
}

/** "Where they came from" list */
export function LiveRescueList() {
  const {data} = usePublicAnimals();
  if (!data?.length) return <p className="mt-8 text-[17px] text-ink-soft">No rescues listed right now.</p>;
  return (
    <ul className="mt-8 divide-y divide-ink/10">
      {data.slice(0, 10).map(a => (
        <li key={a.id} className="flex items-baseline justify-between gap-4 py-3">
          <span className="text-[17px]">
            <span className="font-semibold">{a.name}</span>
            <span className="text-ink-soft"> · Brgy. {a.rescueBarangay}</span>
          </span>
          <span className="font-hand text-lg text-ink-soft">{formatDate(a.rescuedOn)}</span>
        </li>
      ))}
    </ul>
  );
}
