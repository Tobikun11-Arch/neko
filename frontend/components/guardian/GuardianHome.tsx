'use client';

import Link from 'next/link';
import {Check} from 'lucide-react';
import {useMyApplications, useMyProfile} from '@/lib/hooks/guardian/useGuardian';
import {APPLICATION_LABELS, VERIFICATION_LABELS, formatDateTime} from '@/lib/neko/labels';
import {applicationTone} from '@/components/admin/ApplicationsPanel';
import {Notice, PageHeader, Panel, SkeletonPage, StatusDot, TextLink} from '@/components/admin/ui';
import {cn} from '@/lib/utils';

const CLOSED = ['completed', 'rejected', 'withdrawn', 'closed'];

/** Pet Guardian home: where they are in the adoption process and the one next thing to do */
export function GuardianHome() {
  const {data: profile, isLoading} = useMyProfile();
  const {data: applications} = useMyApplications();

  if (isLoading || !profile) return <SkeletonPage />;

  const verified = profile.verificationStatus === 'verified';
  const steps = [
    {
      done: profile.profileComplete,
      title: 'Complete your profile',
      body: 'Contact number, address and who lives with you',
      href: '/dashboard?tab=profile',
      action: 'Edit profile'
    },
    {
      done: profile.verificationStatus === 'pending' || verified,
      title: 'Upload your documents',
      body:
        profile.verificationStatus === 'rejected'
          ? `We need new documents: ${profile.verificationNote}`
          : 'A valid ID and proof of occupation or income',
      href: '/dashboard?tab=profile#verification',
      action: profile.verificationStatus === 'rejected' ? 'Upload again' : 'Upload'
    },
    {
      done: verified,
      title: 'Get verified by our Adoption team',
      body:
        profile.verificationStatus === 'pending'
          ? 'Your documents are being checked, usually within 1–2 days'
          : 'We check that you can care for an animal',
      href: null,
      action: null
    },
    {
      done: (applications?.length ?? 0) > 0,
      title: 'Choose an animal and apply',
      body: 'Only animals marked Available can be applied for',
      href: '/dashboard?tab=animals',
      action: 'Browse animals'
    }
  ];
  const next = steps.findIndex(s => !s.done);
  const doneCount = steps.filter(s => s.done).length;
  const open = applications?.filter(a => !CLOSED.includes(a.status)) ?? [];
  const adopted = applications?.filter(a => a.status === 'completed') ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your adoption"
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusDot tone={verified ? 'ok' : profile.verificationStatus === 'rejected' ? 'off' : 'warn'}>
              Verification: {VERIFICATION_LABELS[profile.verificationStatus].toLowerCase()}
            </StatusDot>
            <span className="text-ink-muted">
              {doneCount} of {steps.length} steps done
            </span>
          </span>
        }
      />

      {adopted.length ? (
        <Notice tone="success">
          {adopted.map(a => a.animal?.name).join(', ')} {adopted.length === 1 ? 'is' : 'are'} home with you. Thank you for
          adopting.
        </Notice>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Steps to adopt">
          <ol className="px-2 pb-2">
            {steps.map((s, i) => {
              const current = i === next;
              return (
                <li key={s.title} className={cn('flex gap-4 rounded-lg px-3 py-3', current && 'bg-cream')}>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums',
                      s.done ? 'bg-pine text-white' : current ? 'bg-ember text-white' : 'border border-ink/15 text-ink-muted'
                    )}
                  >
                    {s.done ? <Check size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-[15px]', s.done ? 'text-ink-muted' : 'font-medium text-ink')}>
                      {s.title}
                      <span className="sr-only">{s.done ? ' (done)' : current ? ' (next)' : ''}</span>
                    </p>
                    {!s.done ? <p className="text-[14px] text-ink-soft">{s.body}</p> : null}
                    {current && s.href && s.action ? (
                      <Link
                        href={s.href}
                        className="mt-2 inline-flex h-9 items-center rounded-full bg-ember px-4 text-[14px] font-semibold text-white transition-colors hover:bg-ink"
                      >
                        {s.action}
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </Panel>

        <Panel
          title="Open applications"
          action={applications?.length ? <TextLink href="/dashboard?tab=applications">All applications</TextLink> : undefined}
        >
          {open.length === 0 ? (
            <div className="px-5 pb-5">
              <p className="text-[15px] text-ink-soft">
                {verified ? 'You have no open applications.' : 'You can apply once you are verified.'}
              </p>
              {verified ? (
                <Link
                  href="/dashboard?tab=animals"
                  className="mt-3 inline-flex h-9 items-center rounded-full border border-ink/15 px-4 text-[14px] font-medium transition-colors hover:border-ink/40"
                >
                  Browse animals
                </Link>
              ) : null}
            </div>
          ) : (
            <ul className="px-5 pb-4">
              {open.map(a => (
                <li key={a.id} className="py-2">
                  <p className="text-[15px] font-medium">{a.animal?.name ?? 'Animal'}</p>
                  <StatusDot tone={applicationTone(a.status)}>{APPLICATION_LABELS[a.status]}</StatusDot>
                  {a.status === 'interview_scheduled' && a.interviewAt ? (
                    <p className="mt-0.5 text-[14px] text-ink-soft">Visit on {formatDateTime(a.interviewAt)}</p>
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
