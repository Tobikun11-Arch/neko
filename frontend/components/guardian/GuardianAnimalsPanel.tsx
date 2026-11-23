'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {usePublicAnimal, usePublicAnimals} from '@/lib/hooks/guardian/useGuardian';
import type {PublicAnimal} from '@/lib/api/guardianApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {SEX_LABELS, assetUrl, formatDate} from '@/lib/neko/labels';
import {ApplySection} from '@/components/neko/AnimalProfile';
import {DetailList, Notice, PageHeader, Panel, SkeletonPage} from '@/components/admin/ui';
import {cn} from '@/lib/utils';

const BASE = '/dashboard?tab=animals';

/** Pet Guardian "Animals" tab: browse and apply without leaving the dashboard */
export function GuardianAnimalsPanel() {
  const id = useSearchParams().get('id');
  return id ? <AnimalDetail id={id} /> : <AnimalList />;
}

function AnimalList() {
  const {data, isLoading, error} = usePublicAnimals();
  const [filter, setFilter] = useState<'all' | 'cat' | 'dog'>('all');

  if (isLoading) return <SkeletonPage media />;
  if (error || !data) return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the animals.')}</Notice>;

  // ready animals first, recovering ones after
  const animals = data
    .filter(a => filter === 'all' || a.type === filter)
    .sort((a, b) => Number(b.status === 'available') - Number(a.status === 'available'));
  const ready = data.filter(a => a.status === 'available').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Animals"
        description={ready ? `${ready} ${ready === 1 ? 'is' : 'are'} ready for adoption.` : 'No one is ready for adoption right now.'}
      />

      <div role="group" aria-label="Filter animals" className="flex gap-2">
        {(['all', 'cat', 'dog'] as const).map(f => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'h-9 rounded-full border px-4 text-[14px] transition-colors',
              filter === f ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white text-ink-soft hover:border-ink/40 hover:text-ink'
            )}
          >
            {f === 'all' ? 'All' : f === 'cat' ? 'Cats' : 'Dogs'}
          </button>
        ))}
      </div>

      {animals.length === 0 ? (
        <p className="text-[15px] text-ink-soft">No {filter === 'all' ? 'animals' : `${filter}s`} right now.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {animals.map(a => (
            <li key={a.id}>
              <AnimalCard animal={a} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AnimalCard({animal: a}: {animal: Omit<PublicAnimal, 'vaccines'>}) {
  const photo = assetUrl(a.photo);
  const available = a.status === 'available';
  return (
    <Link
      href={`${BASE}&id=${a.id}`}
      className="group block overflow-hidden rounded-xl border border-ink/10 bg-white transition-colors hover:border-ink/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={`${a.name}, a ${a.type}`} loading="lazy" className="aspect-square w-full object-cover" />
      ) : (
        <div className="flex aspect-square items-center justify-center bg-ink/5 text-[13px] text-ink-muted">No photo yet</div>
      )}
      <div className="px-3.5 py-3">
        <p className="text-[15px] font-semibold">{a.name}</p>
        <p className="text-[13px] text-ink-soft">
          {a.type === 'cat' ? 'Cat' : 'Dog'} · {SEX_LABELS[a.sex]}
          {a.estimatedAge ? ` · ${a.estimatedAge}` : ''}
        </p>
        <p className={cn('mt-1.5 flex items-center gap-1.5 text-[13px]', available ? 'text-ink' : 'text-ink-muted')}>
          <span aria-hidden="true" className={cn('size-2 rounded-full', available ? 'bg-leaf' : 'bg-amber-500')} />
          {available ? 'Ready for adoption' : 'Still recovering'}
        </p>
      </div>
    </Link>
  );
}

function AnimalDetail({id}: {id: string}) {
  const {data: animal, isLoading, error} = usePublicAnimal(id);

  if (isLoading) return <SkeletonPage media />;
  if (error || !animal) {
    return (
      <div className="space-y-4">
        <BackLink />
        <Notice tone="error">{getFriendlyErrorMessage(error, 'This animal may have already found a home.')}</Notice>
      </div>
    );
  }

  const photo = assetUrl(animal.photo);
  const available = animal.status === 'available';

  return (
    <div className="space-y-6">
      <BackLink />
      <PageHeader title={animal.name} description={available ? 'Ready for adoption' : 'Still recovering. You can apply once the vet clears them.'} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
        <Panel>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={`${animal.name}, a ${animal.type}`} className="aspect-[4/3] w-full rounded-t-xl object-cover" />
          ) : null}
          <DetailList
            rows={[
              {label: 'Type', value: animal.type === 'cat' ? 'Cat' : 'Dog'},
              {label: 'Breed', value: animal.breed},
              {label: 'Sex', value: SEX_LABELS[animal.sex]},
              {label: 'Age', value: animal.estimatedAge || 'Not sure'},
              {label: 'Found in', value: `Brgy. ${animal.rescueBarangay}, ${formatDate(animal.rescuedOn)}`},
              {label: 'Vaccines', value: animal.vaccines.length ? animal.vaccines.join(', ') : 'None yet'},
              {label: 'Rescue story', value: animal.rescueStory}
            ]}
          />
        </Panel>

        <Panel title={available ? `Adopt ${animal.name}` : 'Adoption'}>
          <div className="px-5 pb-5">
            <ApplySection animal={animal} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href={BASE} className="inline-block text-[14px] text-ink-soft hover:text-ink">
      ← All animals
    </Link>
  );
}
