'use client';

import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import type {MeUser} from '@/lib/api/authApi';
import {useShelterSummary} from '@/lib/hooks/shelter/useShelter';
import {canUse} from '@/lib/auth/permissions';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {formatDate} from '@/lib/neko/labels';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import {Notice, PageHeader, Panel, SkeletonPage} from '@/components/admin/ui';

type Task = {label: string; count: number; href: string; hint: string};

/**
 * Admin and Staff overview: the queue of work waiting on this person.
 * Each department sees only its own queue; Admins see all of it.
 */
export function ShelterOverview({user}: {user: MeUser}) {
  const {data, isLoading, error} = useShelterSummary();

  if (isLoading) return <SkeletonPage />;
  if (error || !data) {
    return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the overview.')}</Notice>;
  }

  const apps = data.applications;
  const tasks: Task[] = [];

  if (canUse(user, 'admin')) {
    tasks.push({label: 'Waiting for your approval', count: apps.recommended ?? 0, href: '/admin/dashboard?tab=applications', hint: 'Recommended by Adoption staff'});
  }
  if (canUse(user, 'veterinary') || canUse(user, 'rescue')) {
    tasks.push({
      label: 'In recovery',
      count: data.animals.in_recovery,
      href: '/admin/dashboard?tab=animals',
      hint: canUse(user, 'veterinary') ? 'Check, vaccinate, then clear for adoption' : 'Rescued animals being treated'
    });
  }
  if (canUse(user, 'veterinary')) {
    tasks.push({label: 'Follow-ups due this week', count: data.followUps.length, href: '/admin/dashboard?tab=animals', hint: 'Next doses and check-ups'});
  }
  if (canUse(user, 'adoption')) {
    tasks.push(
      {label: 'Guardians to verify', count: data.guardians.pending, href: '/admin/dashboard?tab=guardians', hint: 'Valid ID and proof of income'},
      {label: 'New applications', count: apps.submitted ?? 0, href: '/admin/dashboard?tab=applications', hint: 'Start the review'},
      {
        label: 'In review',
        count: (apps.under_review ?? 0) + (apps.interview_scheduled ?? 0),
        href: '/admin/dashboard?tab=applications',
        hint: 'Interview or visit, then recommend'
      },
      {label: 'Ready for handover', count: apps.approved ?? 0, href: '/admin/dashboard?tab=applications', hint: 'Mark adopted after the visit'}
    );
  }

  const waiting = tasks.filter(t => t.count > 0);
  const clear = tasks.filter(t => t.count === 0);
  const role = `${ROLE_LABELS[user.role]}${user.department ? ` · ${DEPARTMENT_LABELS[user.department]}` : ''}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={
          tasks.length === 0
            ? `${role}. Your department's tools will appear here as they are built.`
            : waiting.length === 0
              ? 'Nothing is waiting on you.'
              : `${waiting.length} ${waiting.length === 1 ? 'thing is' : 'things are'} waiting on you.`
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {waiting.length ? (
            <Panel title="Waiting on you" tone="attention">
              <ul className="px-2 pb-2">
                {waiting.map(t => (
                  <li key={t.label}>
                    <Link
                      href={t.href}
                      className="group flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 transition-colors hover:bg-amber-100/70"
                    >
                      <span>
                        <span className="block text-[15px] font-medium text-amber-950">{t.label}</span>
                        <span className="block text-[13px] text-amber-900/80">{t.hint}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-amber-950">
                        <span className="text-[17px] font-semibold tabular-nums">{t.count}</span>
                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          {clear.length ? (
            <Panel title={waiting.length ? 'All clear' : 'Your queues'}>
              <ul className="px-5 pb-3">
                {clear.map(t => (
                  <li key={t.label} className="flex items-baseline justify-between gap-4 py-1.5">
                    <Link href={t.href} className="text-[15px] text-ink-soft hover:text-ink">
                      {t.label}
                    </Link>
                    <span className="text-[15px] text-ink-muted">—</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>

        <div className="space-y-6">
          <Panel title="Shelter">
            <dl className="px-5 pb-3">
              {(
                [
                  ['Available for adoption', data.animals.available],
                  ['In recovery', data.animals.in_recovery],
                  ['Adopted', data.animals.adopted]
                ] as [string, number][]
              ).map(([label, n]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 py-1.5">
                  <dt className="text-[15px] text-ink-soft">{label}</dt>
                  <dd className={`text-[15px] font-medium tabular-nums ${n ? 'text-ink' : 'text-ink-muted'}`}>{n || '—'}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          {canUse(user, 'veterinary') && data.followUps.length ? (
            <Panel title="Follow-ups this week">
              <ul className="px-2 pb-2">
                {data.followUps.map(f => (
                  <li key={f.id}>
                    <Link
                      href={`/admin/dashboard?tab=animals&id=${f.animalId}`}
                      className="flex items-baseline justify-between gap-3 rounded-lg px-3 py-2 hover:bg-cream"
                    >
                      <span className="text-[15px]">
                        <span className="font-medium">{f.animalName}</span> · {f.title}
                      </span>
                      <span className="text-[13px] text-ink-muted tabular-nums">{formatDate(f.nextDueOn)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
