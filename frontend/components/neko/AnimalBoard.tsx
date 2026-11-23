'use client';

import Link from 'next/link';
import {useState} from 'react';
import {Polaroid} from '@/components/neko/Polaroid';
import type {Animal, AnimalType} from '@/lib/mock/neko';
import {cn} from '@/lib/utils';

const FILTERS: {value: AnimalType | 'all'; label: string}[] = [
  {value: 'all', label: 'All'},
  {value: 'cat', label: 'Cats'},
  {value: 'dog', label: 'Dogs'}
];

const TILTS = [-1.6, 1.2, -0.6, 1.8, -1.2, 0.8, -1.8, 1.4];

export function AnimalBoard({animals}: {animals: Animal[]}) {
  const [filter, setFilter] = useState<AnimalType | 'all'>('all');
  const shown = filter === 'all' ? animals : animals.filter(a => a.type === filter);

  return (
    <>
      <div role="group" aria-label="Filter animals" className="flex gap-2">
        {FILTERS.map(f => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-[15px] transition-colors',
              filter === f.value
                ? 'border-ink bg-ink text-paper'
                : 'border-ink/20 text-ink-soft hover:border-ink/50 hover:text-ink'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((animal, i) => (
          <li key={animal.id}>
            <Polaroid
              src={animal.photo}
              alt={animal.alt}
              tilt={TILTS[i % TILTS.length]}
              className="hover:-translate-y-1 hover:rotate-0"
              caption={animal.note}
            >
              <div className="mt-3 border-t border-ink/10 pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold">{animal.name}</h3>
                  <span className="text-[13px] text-ink-soft">
                    {animal.sex} · {animal.age}
                  </span>
                </div>
                {animal.status === 'available' ? (
                  <Link
                    href="/sign-up"
                    className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold text-ember underline-offset-4 hover:underline"
                  >
                    <span aria-hidden="true" className="size-2 rounded-full bg-leaf" />
                    Apply for {animal.name}
                  </Link>
                ) : (
                  <p className="mt-2 flex items-center gap-1.5 text-[14px] text-ink-soft">
                    <span aria-hidden="true" className="size-2 rounded-full bg-ember-bright" />
                    Recovering · {animal.recoveryNote}
                  </p>
                )}
              </div>
            </Polaroid>
          </li>
        ))}
      </ul>
    </>
  );
}
