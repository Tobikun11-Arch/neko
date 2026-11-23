'use client';

import Link from 'next/link';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {useOverviewQuery} from '@/lib/hooks/superAdmin/useSuperAdmin';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import type {Department} from '@/lib/api/authApi';
import type {Overview} from '@/lib/api/superAdminApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {ActivityList} from '@/components/admin/ActivityPanel';
import {Notice, PageHeader, Panel, TextLink, SkeletonPage} from '@/components/admin/ui';
import {ShelterOverview} from '@/components/admin/ShelterOverview';

const DEPARTMENTS = Object.keys(DEPARTMENT_LABELS) as Department[];
const ACCOUNTS_HREF = '/admin/dashboard?tab=accounts';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const today = new Intl.DateTimeFormat('en-PH', {
  weekday: 'long',
  month: 'long',
  day: 'numeric'
});

export function OverviewPanel() {
  const {data: me} = useMeQuery();
  if (!me) return null;

  const header = (
    <PageHeader
      title={`${greeting()}, ${me.user.firstName}`}
      description={today.format(new Date())}
    />
  );

  if (me.user.role !== 'super_admin') {
    return (
      <div className="space-y-8">
        {header}
        <ShelterOverview user={me.user} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {header}
      <SuperAdminOverview />
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold tracking-tight">Shelter work</h2>
        <ShelterOverview user={me.user} />
      </section>
    </div>
  );
}

function SuperAdminOverview() {
  const {data, isLoading, error} = useOverviewQuery();

  if (isLoading) return <SkeletonPage />;
  if (error || !data) {
    return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the overview.')}</Notice>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <TeamPanel data={data} />
      <div className="space-y-6">
        <AttentionPanel data={data} />
        <GuardiansPanel data={data} />
      </div>
      <Panel
        title="Recent activity"
        action={<TextLink href="/admin/dashboard?tab=activity">See full log</TextLink>}
        className="lg:col-span-2"
      >
        {data.recentActivity.length ? (
          <ActivityList entries={data.recentActivity} />
        ) : (
          <p className="px-5 py-6 text-[15px] text-ink-soft">No activity yet.</p>
        )}
      </Panel>
    </div>
  );
}

function TeamPanel({data}: {data: Overview}) {
  const {team} = data;
  const max = Math.max(1, ...DEPARTMENTS.map(d => team.byDepartment[d]));

  return (
    <Panel title="Your team" action={<TextLink href={ACCOUNTS_HREF}>Manage accounts</TextLink>}>
      <div className="px-5 pt-5 pb-2">
        <p className="font-display text-5xl font-semibold tracking-tight">{team.active}</p>
        <p className="mt-1 text-[15px] text-ink-soft">
          {team.active === 1 ? 'person' : 'people'} working at Neko · {team.admins}{' '}
          {team.admins === 1 ? 'Admin' : 'Admins'}, {team.staff} Staff
        </p>
      </div>

      <ul className="px-5 py-3">
        {DEPARTMENTS.map(d => {
          const count = team.byDepartment[d];
          return (
            <li key={d} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 py-2.5">
              <span className="text-[15px]">{DEPARTMENT_LABELS[d]}</span>
              {count > 0 ? (
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-cream">
                  <span
                    className="block h-full rounded-full bg-ember-bright"
                    style={{width: `${(count / max) * 100}%`}}
                  />
                </span>
              ) : (
                <span className="text-[13px] text-ember">No staff yet</span>
              )}
              <span className="text-right text-[15px] font-semibold tabular-nums">{count}</span>
            </li>
          );
        })}
      </ul>

      {team.deactivated > 0 ? (
        <p className="border-t border-ink/10 px-5 py-3 text-[14px] text-ink-soft">
          {team.deactivated} deactivated {team.deactivated === 1 ? 'account' : 'accounts'} not
          counted.
        </p>
      ) : null}
    </Panel>
  );
}

function AttentionPanel({data}: {data: Overview}) {
  const emptyDepartments = DEPARTMENTS.filter(d => data.team.byDepartment[d] === 0);
  const items = data.awaitingFirstLogin.length + emptyDepartments.length;

  return (
    <Panel title="Needs your attention">
      {items === 0 ? (
        <p className="px-5 py-5 text-[15px] text-ink-soft">Nothing needs you right now.</p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {data.awaitingFirstLogin.map(p => (
            <li key={p.id} className="px-5 py-3.5">
              <p className="text-[15px]">
                <span className="font-semibold">{p.name}</span> hasn&apos;t logged in yet
              </p>
              <p className="text-[13px] text-ink-soft">
                {ROLE_LABELS[p.role]}
                {p.department ? ` · ${DEPARTMENT_LABELS[p.department]}` : ''} · still on the
                temporary password
              </p>
            </li>
          ))}
          {emptyDepartments.length ? (
            <li className="px-5 py-3.5">
              <p className="text-[15px]">
                <span className="font-semibold">
                  {emptyDepartments.map(d => DEPARTMENT_LABELS[d]).join(', ')}
                </span>{' '}
                {emptyDepartments.length === 1 ? 'has' : 'have'} no staff
              </p>
              <Link
                href={ACCOUNTS_HREF}
                className="text-[13px] font-semibold text-ember underline-offset-4 hover:underline"
              >
                Create a staff account
              </Link>
            </li>
          ) : null}
        </ul>
      )}
    </Panel>
  );
}

function GuardiansPanel({data}: {data: Overview}) {
  const {total, verified} = data.guardians;
  return (
    <Panel title="Pet Guardians">
      <div className="flex items-baseline gap-3 px-5 py-5">
        <p className="font-display text-4xl font-semibold tabular-nums">{total}</p>
        <p className="text-[15px] text-ink-soft">
          signed up · {verified} confirmed their email
        </p>
      </div>
    </Panel>
  );
}
