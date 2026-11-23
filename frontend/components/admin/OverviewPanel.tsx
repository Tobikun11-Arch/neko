'use client';

import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {useOverviewQuery} from '@/lib/hooks/superAdmin/useSuperAdmin';
import {useShelterSummary} from '@/lib/hooks/shelter/useShelter';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import type {Department} from '@/lib/api/authApi';
import type {Overview} from '@/lib/api/superAdminApi';
import type {ShelterSummary} from '@/lib/api/shelterApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {ActivityList} from '@/components/admin/ActivityPanel';
import {ShelterOverview} from '@/components/admin/ShelterOverview';
import {Notice, PageHeader, Panel, SkeletonPage, TextLink} from '@/components/admin/ui';

const DEPARTMENTS = Object.keys(DEPARTMENT_LABELS) as Department[];
const ACCOUNTS_HREF = '/admin/dashboard?tab=accounts';

export function OverviewPanel() {
  const {data: me} = useMeQuery();
  if (!me) return null;
  return me.user.role === 'super_admin' ? <SuperAdminOverview /> : <ShelterOverview user={me.user} />;
}

type Item = {key: string; label: React.ReactNode; detail?: string; href: string; action: string};

/** Everything waiting on the Super Admin, people first, then shelter work */
function attentionItems(data: Overview, shelter: ShelterSummary | undefined): Item[] {
  const items: Item[] = data.awaitingFirstLogin.map(p => ({
    key: `login-${p.id}`,
    label: (
      <>
        <span className="font-medium">{p.name}</span> hasn&apos;t logged in yet
      </>
    ),
    detail: `${ROLE_LABELS[p.role]}${p.department ? ` · ${DEPARTMENT_LABELS[p.department]}` : ''} · still on the temporary password`,
    href: ACCOUNTS_HREF,
    action: 'Accounts'
  }));

  const empty = DEPARTMENTS.filter(d => data.team.byDepartment[d] === 0);
  if (data.team.active > 0 && empty.length) {
    items.push({
      key: 'empty-departments',
      label: (
        <>
          <span className="font-medium">{empty.map(d => DEPARTMENT_LABELS[d]).join(', ')}</span>{' '}
          {empty.length === 1 ? 'has' : 'have'} no staff
        </>
      ),
      href: ACCOUNTS_HREF,
      action: 'Add staff'
    });
  }

  if (shelter) {
    const a = shelter.applications;
    const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
    const rec = a.recommended ?? 0;
    const pend = shelter.guardians.pending;
    const sub = a.submitted ?? 0;
    const appr = a.approved ?? 0;
    const queue: [number, string, string, string][] = [
      [rec, plural(rec, 'adoption waiting for your approval', 'adoptions waiting for your approval'), 'Review', 'applications'],
      [pend, plural(pend, 'Pet Guardian to verify', 'Pet Guardians to verify'), 'Verify', 'guardians'],
      [sub, plural(sub, 'new adoption application', 'new adoption applications'), 'Open', 'applications'],
      [appr, plural(appr, 'approved adoption ready for handover', 'approved adoptions ready for handover'), 'Open', 'applications']
    ];
    for (const [n, text, action, tab] of queue) {
      if (n > 0) {
        items.push({
          key: text,
          label: (
            <>
              <span className="font-medium tabular-nums">{n}</span> {text}
            </>
          ),
          href: `/admin/dashboard?tab=${tab}`,
          action
        });
      }
    }
  }
  return items;
}

function SuperAdminOverview() {
  const {data, isLoading, error} = useOverviewQuery();
  const {data: shelter} = useShelterSummary();

  if (isLoading) return <SkeletonPage />;
  if (error || !data) {
    return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the overview.')}</Notice>;
  }

  const items = attentionItems(data, shelter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={
          items.length === 0
            ? 'Nothing is waiting on you.'
            : `${items.length} ${items.length === 1 ? 'thing needs' : 'things need'} your attention.`
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {items.length ? (
            <Panel title="Needs your attention" tone="attention">
              <ul className="px-2 pb-2">
                {items.map(item => (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      className="group flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 transition-colors hover:bg-amber-100/70"
                    >
                      <span className="min-w-0">
                        <span className="block text-[15px] text-amber-950">{item.label}</span>
                        {item.detail ? <span className="block text-[13px] text-amber-900/80">{item.detail}</span> : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-amber-950">
                        {item.action}
                        <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <Panel title="Recent activity" action={<TextLink href="/admin/dashboard?tab=activity">Full log</TextLink>}>
            {data.recentActivity.length ? (
              <ActivityList entries={data.recentActivity} />
            ) : (
              <p className="px-5 pb-5 text-[15px] text-ink-soft">No changes yet. Sign-ins are in the full log.</p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {shelter ? (
            <Panel title="Shelter">
              <Rows
                rows={[
                  ['Available for adoption', shelter.animals.available],
                  ['In recovery', shelter.animals.in_recovery],
                  ['Adopted', shelter.animals.adopted]
                ]}
              />
            </Panel>
          ) : null}
          <TeamPanel data={data} />
          <Panel title="Pet Guardians">
            <Rows
              rows={[
                ['Signed up', data.guardians.total],
                ['Email confirmed', data.guardians.verified],
                ['Verified by Adoption', shelter?.guardians.verified ?? 0]
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}

/** Label / number rows. Zero is shown quietly as a dash, never as a big number. */
function Rows({rows}: {rows: [string, number][]}) {
  return (
    <dl className="px-5 pb-3">
      {rows.map(([label, n]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="text-[15px] text-ink-soft">{label}</dt>
          <dd className={`text-[15px] font-medium tabular-nums ${n === 0 ? 'text-ink-muted' : 'text-ink'}`}>
            {n === 0 ? '—' : n.toLocaleString('en-PH')}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TeamPanel({data}: {data: Overview}) {
  const {team} = data;

  if (team.active === 0) {
    return (
      <Panel title="Team">
        <div className="px-5 pb-5">
          <p className="text-[15px] text-ink-soft">No Admin or Staff accounts yet.</p>
          <Link
            href={ACCOUNTS_HREF}
            className="mt-3 inline-flex h-9 items-center rounded-full bg-ember px-4 text-[14px] font-semibold text-white transition-colors hover:bg-ink"
          >
            Create the first account
          </Link>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title="Team" action={<TextLink href={ACCOUNTS_HREF}>Accounts</TextLink>}>
      <Rows
        rows={[
          ['Admins', team.admins],
          ...DEPARTMENTS.map(d => [DEPARTMENT_LABELS[d], team.byDepartment[d]] as [string, number])
        ]}
      />
      {team.deactivated > 0 ? (
        <p className="px-5 pb-4 text-[13px] text-ink-muted">
          {team.deactivated} deactivated {team.deactivated === 1 ? 'account' : 'accounts'} not counted
        </p>
      ) : null}
    </Panel>
  );
}
