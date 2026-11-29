'use client';

import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {useDonationStatus} from '@/lib/hooks/donations/useDonations';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {peso} from '@/lib/mock/neko';
import {NekoLoader} from '@/components/neko/NekoLoader';

/** Where Xendit sends the donor back to after paying (or cancelling) */
export function DonationThanks() {
  const params = useSearchParams();
  const id = params.get('donation');
  const cancelled = params.get('failed') === '1';
  const {data, isLoading, error} = useDonationStatus(id);
  // Pet Guardians go back to their dashboard; visitors without an account to the homepage
  const {data: me} = useMeQuery();
  const isGuardian = me?.user.type === 'user';
  const back = isGuardian
    ? {href: '/dashboard?tab=donations', label: 'Back to my donations'}
    : {href: '/#donate', label: 'Back to the fundraiser'};

  let heading: string;
  let body: string;
  let waiting = false;

  if (!id || error) {
    heading = 'We couldn’t find that donation';
    body = 'If you were charged, the shelter will still receive it. Email us and we’ll check.';
  } else if (isLoading || !data) {
    heading = 'Checking your payment…';
    body = 'This only takes a moment.';
    waiting = true;
  } else if (data.status === 'paid') {
    heading = 'Thank you.';
    body = `Your ${peso(data.amount)}${data.campaignTitle ? ` for “${data.campaignTitle}”` : ''} went through. It’s already on the fundraiser total.`;
  } else if (data.status === 'pending' && !cancelled) {
    heading = 'Almost there…';
    body = 'We’re waiting for the payment provider to confirm. Some payments (like bank transfers) take a few minutes; this page will update.';
    waiting = true;
  } else {
    heading = 'The payment didn’t go through';
    body = 'You were not charged. You can try again whenever you like.';
  }

  return (
    <section className="flex min-h-[calc(100svh-4rem)] items-center">
      <div className="mx-auto w-full max-w-2xl px-5 py-20 sm:px-8" role="status" aria-live="polite">
        {waiting && <NekoLoader variant="play" label="Checking payment" className="mb-6 size-32" />}
        <h1 className="font-display text-5xl font-semibold tracking-tight sm:text-6xl">{heading}</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">{body}</p>
        <Link
          href={back.href}
          className="mt-10 inline-block rounded-full bg-ember px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-ink"
        >
          {back.label}
        </Link>
      </div>
    </section>
  );
}
