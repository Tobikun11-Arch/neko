'use client';

import Link from 'next/link';
import type {MeUser} from '@/lib/api/authApi';
import {useShelterSummary} from '@/lib/hooks/shelter/useShelter';
import {canUse} from '@/lib/auth/permissions';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {formatDate} from '@/lib/neko/labels';
import {Notice, Panel, SkeletonPage} from '@/components/admin/ui';

type Task = {label: string; count: number; href: string; hint: string};

/**
 * "What needs doing" for Admin and Staff, built from live shelter numbers.
 * Each department only sees its own work; Admins see all of it.
 */
export function ShelterOverview({user}: {user: MeUser}) {
  const {data, isLoading, error} = useShelterSummary();

  if (isLoading) return <SkeletonPage />;
  if (error || !data) {
    return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the overview.')}</Notice>;
  }

  const apps = data.applications;
  const tasks: Task[] = [];

  if (canUse(user, 'rescue') || canUse(user, 'veterinary')) {
    tasks.push({
      label: 'In recovery',
      count: data.animals.in_recovery,
      href: '/admin/dashboard?tab=animals',
      hint: canUse(user, 'veterinary') ? 'Check, vaccinate and clear for adoption' : 'Rescued animals being treated'
    });
  }
  if (canUse(user, 'adoption')) {
    tasks.push(
      {label: 'Guardians to verify', count: data.guardians.pending, href: '/admin/dashboard?tab=guardians', hint: 'Check ID and proof of income'},
      {label: 'New applications', count: apps.submitted ?? 0, href: '/admin/dashboard?tab=applications', hint: 'Start the review'},
      {
        label: 'In review',
        count: (apps.under_review ?? 0) + (apps.interview_scheduled ?? 0),
        href: '/admin/dashboard?tab=applications',
        hint: 'Interview, visit, then recommend'
      },
      {label: 'Ready for handover', count: apps.approved ?? 0, href: '/admin/dashboard?tab=applications', hint: 'Approved — mark adopted after the visit'}
    );
  }
  if (canUse(user, 'admin')) {
    tasks.push({
      label: 'Waiting for your approval',
      count: apps.recommended ?? 0,
      href: '/admin/dashboard?tab=applications',
      hint: 'Recommended by Adoption staff'
    });
  }

  const showFollowUps = canUse(user, 'veterinary');

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Panel title="Your work">
        {tasks.length === 0 ? (
          <p className="px-5 py-6 text-[15px] text-ink-soft">
            Your department&apos;s tools will appear here as they are built.
          </p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {tasks.map(t => (
              <li key={t.label}>
                <Link href={t.href} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-cream/50">
                  <div>
                    <p className="text-[15px] font-semibold">{t.label}</p>
                    <p className="text-[13px] text-ink-soft">{t.hint}</p>
                  </div>
                  <span
                    className={`font-display text-3xl font-semibold tabular-nums ${t.count > 0 ? 'text-ember' : 'text-ink-soft/50'}`}
                  >
                    {t.count}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="space-y-6">
        <Panel title="The shelter right now">
          <ul className="divide-y divide-ink/10 text-[15px]">
            <li className="flex justify-between px-5 py-3">
              <span>Available for adoption</span>
              <span className="font-semibold tabular-nums">{data.animals.available}</span>
            </li>
            <li className="flex justify-between px-5 py-3">
              <span>In recovery</span>
              <span className="font-semibold tabular-nums">{data.animals.in_recovery}</span>
            </li>
            <li className="flex justify-between px-5 py-3">
              <span>Adopted so far</span>
              <span className="font-semibold tabular-nums">{data.animals.adopted}</span>
            </li>
          </ul>
        </Panel>

        {showFollowUps ? (
          <Panel title="Follow-ups due this week">
            {data.followUps.length === 0 ? (
              <p className="px-5 py-5 text-[15px] text-ink-soft">No doses or follow-ups due.</p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {data.followUps.map(f => (
                  <li key={f.id}>
                    <Link href={`/admin/dashboard?tab=animals&id=${f.animalId}`} className="flex justify-between gap-3 px-5 py-3 hover:bg-cream/50">
                      <span className="text-[15px]">
                        <span className="font-semibold">{f.animalName}</span> · {f.title}
                      </span>
                      <span className="text-[13px] text-ink-soft">{formatDate(f.nextDueOn)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
