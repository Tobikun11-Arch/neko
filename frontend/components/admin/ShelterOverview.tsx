'use client';

import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import type {MeUser} from '@/lib/api/authApi';
import {useShelterDashboard, useShelterSummary} from '@/lib/hooks/shelter/useShelter';
import {canUse} from '@/lib/auth/permissions';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import {Notice, PageHeader, Panel, SkeletonPage} from '@/components/admin/ui';
import {AdoptionBlock, DonationsBlock, RescueBlock, TeamActivity, VeterinaryBlock, splitFollowUps} from '@/components/admin/DepartmentBlocks';

/** `flag`: a yes/no task, shown without a count and never listed as all clear */
type Task = {label: string; count: number; href: string; hint: string; flag?: boolean};

/**
 * Admin and Staff overview: the queue of work waiting on this person, then each
 * department's numbers. Staff see only their own department; Admins see all of it.
 */
export function ShelterOverview({user}: {user: MeUser}) {
  const summary = useShelterSummary();
  const dashboard = useShelterDashboard();

  if (summary.isLoading || dashboard.isLoading) return <SkeletonPage />;
  const data = summary.data;
  const board = dashboard.data;
  if (summary.error || dashboard.error || !data || !board) {
    return <Notice tone="error">{getFriendlyErrorMessage(summary.error ?? dashboard.error, 'Could not load the overview.')}</Notice>;
  }

  const apps = data.applications;
  const tasks: Task[] = [];

  if (canUse(user, 'admin')) {
    tasks.push({label: 'Waiting for your approval', count: apps.recommended ?? 0, href: '/admin/dashboard?tab=applications', hint: 'Recommended by Adoption staff'});
  }
  if (board.rescue) {
    tasks.push({
      label: 'Animals missing details',
      count: board.rescue.missingInfoTotal,
      href: '/admin/dashboard?tab=animals',
      hint: 'Photo, map pin or rescue story'
    });
  }
  if (board.veterinary) {
    const {overdue, thisWeek} = splitFollowUps(board.veterinary.followUps);
    tasks.push(
      {label: 'Overdue doses and check-ups', count: overdue.length, href: '/admin/dashboard?tab=schedule', hint: 'Past their due date'},
      {label: 'Due this week', count: thisWeek.length, href: '/admin/dashboard?tab=schedule', hint: 'Next doses and check-ups'},
      {label: 'In recovery', count: data.animals.in_recovery, href: '/admin/dashboard?tab=animals', hint: 'Check, vaccinate, then clear for adoption'}
    );
  }
  if (board.adoption) {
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
  if (board.donations) {
    const closing = board.donations.closingThisWeek;
    tasks.push(
      {label: 'No fundraiser is open', count: board.donations.active.length ? 0 : 1, href: '/admin/dashboard?tab=donations&mode=new', hint: 'Start one so the homepage can take gifts', flag: true},
      {label: 'Fundraisers closing this week', count: closing, href: '/admin/dashboard?tab=donations', hint: 'Extend the date or thank the donors'}
    );
  }

  const waiting = tasks.filter(t => t.count > 0);
  const clear = tasks.filter(t => t.count === 0 && !t.flag);
  const role = `${ROLE_LABELS[user.role]}${user.department ? ` · ${DEPARTMENT_LABELS[user.department]}` : ''}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={
          tasks.length === 0
            ? `${role}. You are not assigned to a department yet. Ask the Super Admin to set one.`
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
                        {t.flag ? null : <span className="text-[17px] font-semibold tabular-nums">{t.count}</span>}
                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          {board.rescue ? <RescueBlock data={board.rescue} /> : null}
          {board.veterinary ? <VeterinaryBlock data={board.veterinary} /> : null}
          {board.adoption ? <AdoptionBlock data={board.adoption} /> : null}
          {board.donations ? <DonationsBlock data={board.donations} /> : null}
        </div>

        <div className="space-y-6">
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

          {tasks.length ? <TeamActivity /> : null}
        </div>
      </div>
    </div>
  );
}
