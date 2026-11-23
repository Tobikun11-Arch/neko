'use client';

import Link from 'next/link';
import {Check} from 'lucide-react';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {useMyApplications, useMyProfile} from '@/lib/hooks/guardian/useGuardian';
import {APPLICATION_LABELS, VERIFICATION_LABELS, formatDateTime} from '@/lib/neko/labels';
import {applicationTone} from '@/components/admin/ApplicationsPanel';
import {Notice, PageHeader, Panel, StatusDot, TextLink, SkeletonPage} from '@/components/admin/ui';
import {cn} from '@/lib/utils';

/** Pet Guardian home: where they are in the adoption process and what to do next */
export function GuardianHome() {
  const {data: me} = useMeQuery();
  const {data: profile, isLoading} = useMyProfile();
  const {data: applications} = useMyApplications();

  if (!me || isLoading || !profile) return <SkeletonPage />;

  const steps = [
    {
      done: profile.profileComplete,
      title: 'Complete your profile',
      body: 'Contact number, address and who lives with you.',
      href: '/dashboard?tab=profile',
      action: 'Edit profile'
    },
    {
      done: profile.verificationStatus === 'pending' || profile.verificationStatus === 'verified',
      title: 'Upload your documents',
      body:
        profile.verificationStatus === 'rejected'
          ? `We need new documents: ${profile.verificationNote}`
          : 'A valid ID and proof of occupation or income.',
      href: '/dashboard?tab=profile#verification',
      action: profile.verificationStatus === 'rejected' ? 'Upload again' : 'Upload'
    },
    {
      done: profile.verificationStatus === 'verified',
      title: 'Get verified by our Adoption team',
      body:
        profile.verificationStatus === 'pending'
          ? 'Your documents are being checked. This usually takes 1–2 days.'
          : 'We check that you can care for an animal.',
      href: null,
      action: null
    },
    {
      done: (applications?.length ?? 0) > 0,
      title: 'Choose an animal and apply',
      body: 'Only animals marked Available can be applied for.',
      href: '/#animals',
      action: 'See the animals'
    }
  ];
  const next = steps.findIndex(s => !s.done);
  const open = applications?.filter(a => !['completed', 'rejected', 'withdrawn', 'closed'].includes(a.status)) ?? [];
  const adopted = applications?.filter(a => a.status === 'completed') ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Hi, ${me.user.firstName}`}
        description={
          <StatusDot tone={profile.verificationStatus === 'verified' ? 'ok' : profile.verificationStatus === 'rejected' ? 'off' : 'warn'}>
            {VERIFICATION_LABELS[profile.verificationStatus]}
          </StatusDot>
        }
      />

      {adopted.length ? (
        <Notice tone="success">
          {adopted.map(a => a.animal?.name).join(', ')} {adopted.length === 1 ? 'is' : 'are'} home with you. Thank you for adopting!
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Your way to adoption">
          <ol className="divide-y divide-ink/10">
            {steps.map((s, i) => (
              <li key={s.title} className={cn('flex gap-4 px-5 py-4', i === next && 'bg-cream/50')}>
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold',
                    s.done ? 'bg-leaf text-white' : i === next ? 'bg-ember text-white' : 'bg-cream text-ink-soft'
                  )}
                >
                  {s.done ? <Check size={15} strokeWidth={3} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold">
                    {s.title}
                    <span className="sr-only">{s.done ? ' (done)' : ''}</span>
                  </p>
                  <p className="text-[14px] text-ink-soft">{s.body}</p>
                  {!s.done && s.href && s.action && (i === next || i === 3) ? (
                    <div className="mt-2">
                      <TextLink href={s.href}>{s.action}</TextLink>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Open applications" action={<TextLink href="/dashboard?tab=applications">See all</TextLink>}>
          {open.length === 0 ? (
            <p className="px-5 py-5 text-[15px] text-ink-soft">
              None yet.{' '}
              {profile.verificationStatus === 'verified' ? (
                <Link href="/#animals" className="font-semibold text-ember hover:underline">
                  Meet the animals
                </Link>
              ) : null}
            </p>
          ) : (
            <ul className="divide-y divide-ink/10">
              {open.map(a => (
                <li key={a.id} className="px-5 py-3.5">
                  <p className="text-[15px] font-semibold">{a.animal?.name ?? 'Animal'}</p>
                  <StatusDot tone={applicationTone(a.status)}>{APPLICATION_LABELS[a.status]}</StatusDot>
                  {a.status === 'interview_scheduled' && a.interviewAt ? (
                    <p className="mt-1 text-[14px]">Visit on {formatDateTime(a.interviewAt)}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
