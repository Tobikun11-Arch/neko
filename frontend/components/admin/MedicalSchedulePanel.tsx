'use client';

import type {FollowUp} from '@/lib/api/shelterApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {useShelterDashboard} from '@/lib/hooks/shelter/useShelter';
import {FollowUpRow, splitFollowUps} from '@/components/admin/DepartmentBlocks';
import {Notice, PageHeader, Panel, SkeletonPage} from '@/components/admin/ui';

const weekFmt = new Intl.DateTimeFormat('en-PH', {month: 'short', day: 'numeric'});

/** Monday of the week a date falls in, as a label: "Week of Dec 14" */
function weekOf(iso: string) {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `Week of ${weekFmt.format(d)}`;
}

/** Consecutive follow-ups (sorted by due date) grouped by week */
function byWeek(followUps: FollowUp[]) {
  const weeks: {label: string; items: FollowUp[]}[] = [];
  for (const f of followUps) {
    const label = weekOf(f.nextDueOn);
    const last = weeks[weeks.length - 1];
    if (last?.label === label) last.items.push(f);
    else weeks.push({label, items: [f]});
  }
  return weeks;
}

/** Veterinary: every open next dose and check-up, overdue first, then the next 60 days */
export function MedicalSchedulePanel() {
  const {data, isLoading, error} = useShelterDashboard();

  if (isLoading) return <SkeletonPage />;
  if (error || !data?.veterinary) {
    return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the medical schedule.')}</Notice>;
  }

  const {overdue, thisWeek, later} = splitFollowUps(data.veterinary.followUps);
  const total = data.veterinary.followUps.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical schedule"
        description={
          total
            ? `${total} open ${total === 1 ? 'dose or check-up' : 'doses and check-ups'} for the next 60 days. Open an animal to record it once it is done.`
            : 'Nothing is due in the next 60 days. Set a next due date when you record a dose and it shows up here.'
        }
      />

      {overdue.length ? (
        <Panel title={`Overdue (${overdue.length})`} tone="attention">
          <ul className="px-2 pb-2">
            {overdue.map(f => (
              <FollowUpRow key={f.id} f={f} urgent />
            ))}
          </ul>
        </Panel>
      ) : null}

      {thisWeek.length ? (
        <Panel title="Next 7 days">
          <ul className="px-2 pb-2">
            {thisWeek.map(f => (
              <FollowUpRow key={f.id} f={f} />
            ))}
          </ul>
        </Panel>
      ) : null}

      {byWeek(later).map(w => (
        <Panel key={w.label} title={w.label}>
          <ul className="px-2 pb-2">
            {w.items.map(f => (
              <FollowUpRow key={f.id} f={f} />
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
