'use client';

import {useState} from 'react';
import Link from 'next/link';
import {Textarea} from '@/components/ui/textarea';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {useApplyToAdopt, useMyApplications, useMyProfile, usePublicAnimal} from '@/lib/hooks/guardian/useGuardian';
import type {PublicAnimal} from '@/lib/api/guardianApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {APPLICATION_LABELS, SEX_LABELS, formatDate} from '@/lib/neko/labels';
import {AnimalPolaroid} from '@/components/neko/LiveAnimals';
import {NekoButton} from '@/components/admin/ui';
import {toast} from 'sonner';

const OPEN = ['submitted', 'under_review', 'interview_scheduled', 'recommended', 'approved'];

/** Public animal page: details, vaccines, and the adoption application for verified guardians */
export function AnimalProfile({id}: {id: string}) {
  const {data: animal, isLoading, error} = usePublicAnimal(id);

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading" className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
        <div className="neko-skeleton mx-auto aspect-[4/5] w-full max-w-sm" />
        <div className="space-y-4">
          <div className="neko-skeleton h-12 w-2/3 rounded-full" />
          <div className="neko-skeleton h-4 w-1/2 rounded-full" />
          <div className="neko-skeleton mt-8 h-40 rounded-xl" />
        </div>
      </div>
    );
  }
  if (error || !animal) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <h1 className="font-display text-4xl font-semibold">We couldn&apos;t find this animal</h1>
        <p className="mt-3 text-[17px] text-ink-soft">They may have already found a home.</p>
        <Link href="/#animals" className="mt-6 inline-block font-semibold text-ember underline-offset-4 hover:underline">
          See who&apos;s at the shelter
        </Link>
      </div>
    );
  }

  const facts = [
    ['Type', animal.type === 'cat' ? 'Cat' : 'Dog'],
    ['Breed', animal.breed],
    ['Sex', SEX_LABELS[animal.sex]],
    ['Age', animal.estimatedAge || 'Not sure'],
    ['Found in', `Brgy. ${animal.rescueBarangay}, ${formatDate(animal.rescuedOn)}`]
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
      <Link href="/#animals" className="text-[15px] text-ink-soft hover:text-ink">
        ← All animals
      </Link>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div className="mx-auto w-full max-w-sm">
          <AnimalPolaroid animal={animal} tilt={-1.5} large />
        </div>

        <div>
          <h1 className="font-display text-5xl font-semibold tracking-tight">{animal.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-[17px]">
            <span aria-hidden="true" className={`size-2.5 rounded-full ${animal.status === 'available' ? 'bg-leaf' : 'bg-ember-bright'}`} />
            {animal.status === 'available' ? 'Ready for adoption' : 'Still recovering — not ready for adoption yet'}
          </p>

          <dl className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-3">
                <dt className="text-[15px] text-ink-soft">{k}</dt>
                <dd className="text-[17px]">{v}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[8rem_1fr] gap-4 py-3">
              <dt className="text-[15px] text-ink-soft">Vaccines</dt>
              <dd className="text-[17px]">{animal.vaccines.length ? animal.vaccines.join(', ') : 'None yet'}</dd>
            </div>
          </dl>

          {animal.rescueStory ? (
            <div className="mt-8">
              <h2 className="font-hand text-2xl text-ember">Rescue story</h2>
              <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line">{animal.rescueStory}</p>
            </div>
          ) : null}

          <div className="mt-10">
            <ApplySection animal={animal} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Apply box for one animal: also used inside the Pet Guardian dashboard */
export function ApplySection({animal}: {animal: PublicAnimal}) {
  const {data: me, isLoading} = useMeQuery();
  const isGuardian = me?.user.role === 'pet_guardian';
  const {data: profile} = useMyProfile(isGuardian);
  const {data: applications} = useMyApplications(isGuardian);

  if (animal.status !== 'available') {
    return (
      <Box>
        <p className="text-[17px]">
          {animal.name} is still being treated by our vet. You can apply once they&apos;re cleared for adoption.
        </p>
      </Box>
    );
  }
  if (isLoading) return null;

  if (!me) {
    return (
      <Box>
        <p className="text-[17px]">Want to adopt {animal.name}? You need a verified Pet Guardian account first.</p>
        <div className="mt-4 flex flex-wrap gap-4">
          <Link href="/sign-up" className="rounded-full bg-ember px-6 py-3 text-[15px] font-semibold text-white hover:bg-ink">
            Become a Pet Guardian
          </Link>
          <Link href="/sign-in" className="self-center font-semibold text-ink underline decoration-ember decoration-2 underline-offset-4">
            I have an account
          </Link>
        </div>
      </Box>
    );
  }

  if (!isGuardian) {
    return (
      <Box>
        <p className="text-[17px]">You&apos;re signed in with a shelter account. Adoption applications come from Pet Guardian accounts.</p>
      </Box>
    );
  }

  const existing = applications?.find(a => a.animalId === animal.id && OPEN.includes(a.status));
  if (existing) {
    return (
      <Box>
        <p className="text-[17px]">
          You applied for {animal.name}. Status: <span className="font-semibold">{APPLICATION_LABELS[existing.status]}</span>.
        </p>
        <Link href="/dashboard?tab=applications" className="mt-3 inline-block font-semibold text-ember underline-offset-4 hover:underline">
          Track your application
        </Link>
      </Box>
    );
  }

  if (profile && profile.verificationStatus !== 'verified') {
    return (
      <Box>
        <p className="text-[17px]">
          {profile.verificationStatus === 'pending'
            ? 'Your documents are being checked. You can apply as soon as you are verified.'
            : 'Before you can apply, complete your profile and upload a valid ID and proof of income.'}
        </p>
        <Link href="/dashboard" className="mt-3 inline-block font-semibold text-ember underline-offset-4 hover:underline">
          Go to my dashboard
        </Link>
      </Box>
    );
  }

  return profile ? <ApplyForm animal={animal} /> : null;
}

function Box({children}: {children: React.ReactNode}) {
  return <div className="rounded-xl bg-cream px-6 py-5">{children}</div>;
}

const areaClass =
  'min-h-24 rounded-lg border-ink/20 bg-white px-3.5 py-2.5 text-[15px] text-ink md:text-[15px] focus-visible:border-ember focus-visible:ring-2 focus-visible:ring-ember/20';

function ApplyForm({animal}: {animal: PublicAnimal}) {
  const apply = useApplyToAdopt();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    apply.mutate(
      {
        animalId: animal.id,
        reason: String(f.get('reason') ?? ''),
        experience: String(f.get('experience') ?? ''),
        livingSituation: String(f.get('livingSituation') ?? ''),
        caretaker: String(f.get('caretaker') ?? '')
      },
      {
        onSuccess: () => {
          setSent(true);
          toast.success('Application sent', {description: `We'll review your application for ${animal.name}.`});
        },
        onError: err => setError(getFriendlyErrorMessage(err, 'Could not send your application.'))
      }
    );
  };

  if (sent) {
    return (
      <Box>
        <p className="font-display text-2xl font-semibold">Application sent</p>
        <p className="mt-2 text-[17px]">Our Adoption team will review it and may schedule an interview or home visit.</p>
        <Link href="/dashboard?tab=applications" className="mt-3 inline-block font-semibold text-ember underline-offset-4 hover:underline">
          Track your application
        </Link>
      </Box>
    );
  }

  const fields = [
    {name: 'reason', label: `Why do you want to adopt ${animal.name}?`, required: true},
    {name: 'experience', label: 'Have you cared for pets before? (optional)', required: false},
    {name: 'livingSituation', label: `Where will ${animal.name} live and sleep?`, required: true},
    {name: 'caretaker', label: 'Who will take care of them day to day?', required: true}
  ];

  return (
    <form onSubmit={submit} className="space-y-5">
      <h2 className="font-display text-3xl font-semibold">Apply to adopt {animal.name}</h2>
      {fields.map(f => (
        <div key={f.name} className="space-y-1.5">
          <label htmlFor={f.name} className="block text-[15px] font-medium">
            {f.label}
          </label>
          <Textarea id={f.name} name={f.name} required={f.required} className={areaClass} />
        </div>
      ))}
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-[15px] text-red-800">
          {error}
        </p>
      ) : null}
      <NekoButton type="submit" loading={apply.isPending} className="h-12 px-7 text-[15px]">
        Send application
      </NekoButton>
    </form>
  );
}
