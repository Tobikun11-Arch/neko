'use client';

import type {ActivityEntry} from '@/lib/api/superAdminApi';
import {describeActivity, formatDay, formatTime} from '@/lib/admin/activity';
import {ROLE_LABELS} from '@/lib/auth/redirects';
import {useActivityQuery} from '@/lib/hooks/superAdmin/useSuperAdmin';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {NekoButton, Notice, PageHeader, Panel, SkeletonPage} from '@/components/admin/ui';

/** Compact list of activity entries (used on the Overview and the full log) */
export function ActivityList({entries}: {entries: ActivityEntry[]}) {
  return (
    <ul className="divide-y divide-ink/10">
      {entries.map(e => (
        <li key={e.id} className="flex items-baseline gap-4 px-5 py-3">
          <time dateTime={e.createdAt} className="w-20 shrink-0 text-[13px] text-ink-soft tabular-nums">
            {formatTime(e.createdAt)}
          </time>
          <p className="min-w-0 text-[15px]">
            <span className="font-semibold">{e.actorName}</span>{' '}
            <span className="text-ink-soft">({ROLE_LABELS[e.actorRole]})</span> {describeActivity(e)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Full activity log, grouped by day, newest first */
export function ActivityPanel() {
  const {data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage} =
    useActivityQuery();

  const entries = data?.pages.flatMap(p => p.entries) ?? [];
  const days: {day: string; entries: ActivityEntry[]}[] = [];
  for (const e of entries) {
    const day = formatDay(e.createdAt);
    const last = days[days.length - 1];
    if (last && last.day === day) last.entries.push(e);
    else days.push({day, entries: [e]});
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Activity log"
        description="Every sign-in, account change, rescue, vet record and adoption decision, newest first."
      />

      {isLoading ? (
        <SkeletonPage />
      ) : error ? (
        <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the activity log.')}</Notice>
      ) : days.length === 0 ? (
        <Panel>
          <p className="px-5 py-6 text-[15px] text-ink-soft">No activity yet.</p>
        </Panel>
      ) : (
        <div className="space-y-6">
          {days.map(group => (
            <Panel key={group.day} title={group.day}>
              <ActivityList entries={group.entries} />
            </Panel>
          ))}
          {hasNextPage ? (
            <NekoButton variant="secondary" onClick={() => fetchNextPage()} loading={isFetchingNextPage}>
              Load older activity
            </NekoButton>
          ) : null}
        </div>
      )}
    </div>
  );
}
