'use client';

import Link from 'next/link';
import type {ApplicationStatus, FollowUp, ShelterDashboard} from '@/lib/api/shelterApi';
import {APPLICATION_LABELS, MEDICAL_LABELS, formatDate, formatDateTime} from '@/lib/neko/labels';
import {peso} from '@/lib/mock/neko';
import {groupByDay} from '@/lib/admin/activity';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {useTeamActivity} from '@/lib/hooks/shelter/useShelter';
import {ActivityList} from '@/components/admin/ActivityPanel';
import {Panel, TextLink} from '@/components/admin/ui';
import {cn} from '@/lib/utils';

const ANIMALS = '/admin/dashboard?tab=animals';
const APPLICATIONS = '/admin/dashboard?tab=applications';
const DONATIONS = '/admin/dashboard?tab=donations';

const monthFmt = new Intl.DateTimeFormat('en-PH', {month: 'long'});
const monthName = (offset: number) => {
  const d = new Date();
  return monthFmt.format(new Date(d.getFullYear(), d.getMonth() + offset, 1));
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Labelled horizontal bars, longest first as given */
function BarList({rows}: {rows: {key: string; label: React.ReactNode; value: number; display?: string}[]}) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return (
    <ul className="space-y-2.5 px-5 pb-4">
      {rows.map(r => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate text-ink-soft">{r.label}</span>
            <span className="font-medium tabular-nums">{r.display ?? r.value}</span>
          </div>
          <div aria-hidden className="mt-1 h-1.5 rounded-full bg-ink/8">
            <div className="h-full rounded-full bg-ember" style={{width: `${(r.value / max) * 100}%`}} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Meter({value, max, label}: {value: number; max: number; label: string}) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2 rounded-full bg-ink/8">
      <div className="h-full rounded-full bg-pine" style={{width: `${pct}%`}} />
    </div>
  );
}

/** One row in a list of things to open */
function Row({href, title, detail, aside, urgent}: {href: string; title: React.ReactNode; detail?: React.ReactNode; aside?: React.ReactNode; urgent?: boolean}) {
  return (
    <li>
      <Link href={href} className="flex items-baseline justify-between gap-4 rounded-lg px-3 py-2 hover:bg-cream">
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{title}</span>
          {detail ? <span className="block truncate text-[13px] text-ink-soft">{detail}</span> : null}
        </span>
        {aside ? (
          <span className={cn('shrink-0 text-[13px] tabular-nums', urgent ? 'font-medium text-red-700' : 'text-ink-muted')}>{aside}</span>
        ) : null}
      </Link>
    </li>
  );
}

// ---------- Rescue ----------

const MISSING_LABELS = {photo: 'No photo', pin: 'No map pin', story: 'No rescue story'} as const;

export function RescueBlock({data}: {data: NonNullable<ShelterDashboard['rescue']>}) {
  return (
    <>
      <Panel title="Rescues" action={<TextLink href="/admin/dashboard?tab=map">Rescue map</TextLink>}>
        <p className="px-5 pb-3 text-[15px] text-ink-soft">
          <span className="font-medium text-ink">{plural(data.rescuedThisMonth, 'animal')}</span> rescued so far in {monthName(0)},{' '}
          {data.rescuedLastMonth} in {monthName(-1)}.
        </p>
        {data.topBarangays.length ? (
          <>
            <p className="px-5 pb-2 text-[13px] text-ink-muted">Where they were found, last 90 days</p>
            <BarList rows={data.topBarangays.map(b => ({key: b.barangay, label: `Brgy. ${b.barangay}`, value: b.count}))} />
          </>
        ) : null}
      </Panel>

      {data.missingInfoTotal ? (
        <Panel title="Missing details">
          <p className="px-5 pb-2 text-[13px] text-ink-soft">The public site and the rescue map need these. Open one to fill it in.</p>
          <ul className="px-2 pb-2">
            {data.missingInfo.map(a => (
              <Row key={a.id} href={`${ANIMALS}&id=${a.id}&mode=edit`} title={a.name} detail={a.missing.map(m => MISSING_LABELS[m]).join(' · ')} />
            ))}
          </ul>
          {data.missingInfoTotal > data.missingInfo.length ? (
            <p className="px-5 pb-4 text-[13px] text-ink-muted">and {data.missingInfoTotal - data.missingInfo.length} more</p>
          ) : null}
        </Panel>
      ) : null}
    </>
  );
}

// ---------- Veterinary ----------

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Splits open follow-ups into overdue, due within 7 days, and later */
export function splitFollowUps(followUps: FollowUp[]) {
  const today = startOfToday();
  const week = today + 8 * 24 * 60 * 60 * 1000;
  const due = (f: FollowUp) => new Date(f.nextDueOn).getTime();
  return {
    overdue: followUps.filter(f => due(f) < today),
    thisWeek: followUps.filter(f => due(f) >= today && due(f) < week),
    later: followUps.filter(f => due(f) >= week)
  };
}

export function FollowUpRow({f, urgent}: {f: FollowUp; urgent?: boolean}) {
  return (
    <Row
      href={`${ANIMALS}&id=${f.animalId}`}
      title={f.animalName}
      detail={`${MEDICAL_LABELS[f.type]} · ${f.title}`}
      aside={formatDate(f.nextDueOn)}
      urgent={urgent}
    />
  );
}

export function VeterinaryBlock({data}: {data: NonNullable<ShelterDashboard['veterinary']>}) {
  const {overdue, thisWeek} = splitFollowUps(data.followUps);
  const {vaccinated, total} = data.coverage;
  return (
    <>
      {overdue.length || thisWeek.length ? (
        <Panel title="Doses and check-ups" action={<TextLink href="/admin/dashboard?tab=schedule">Full schedule</TextLink>}>
          {overdue.length ? (
            <>
              <p className="px-5 pb-1 text-[13px] font-medium text-red-700">Overdue</p>
              <ul className="px-2 pb-2">
                {overdue.map(f => (
                  <FollowUpRow key={f.id} f={f} urgent />
                ))}
              </ul>
            </>
          ) : null}
          {thisWeek.length ? (
            <>
              <p className="px-5 pb-1 text-[13px] text-ink-muted">Due in the next 7 days</p>
              <ul className="px-2 pb-2">
                {thisWeek.map(f => (
                  <FollowUpRow key={f.id} f={f} />
                ))}
              </ul>
            </>
          ) : null}
        </Panel>
      ) : null}

      <Panel title="Vaccination">
        <div className="space-y-2 px-5 pb-4">
          <p className="text-[15px] text-ink-soft">
            {total ? (
              <>
                <span className="font-medium text-ink">
                  {vaccinated} of {total}
                </span>{' '}
                animals in care have at least one vaccination on record.
              </>
            ) : (
              'No animals in care right now.'
            )}
          </p>
          {total ? <Meter value={vaccinated} max={total} label="Animals in care with a vaccination" /> : null}
        </div>
      </Panel>

      {data.longestInRecovery.length ? (
        <Panel title="Longest in recovery">
          <ul className="px-2 pb-2">
            {data.longestInRecovery.map(a => (
              <Row key={a.id} href={`${ANIMALS}&id=${a.id}`} title={a.name} detail={`Rescued ${formatDate(a.rescuedOn)}`} aside={plural(a.days, 'day')} />
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}

// ---------- Adoption ----------

const PIPELINE: ApplicationStatus[] = ['submitted', 'under_review', 'interview_scheduled', 'recommended', 'approved', 'completed'];

export function AdoptionBlock({data}: {data: NonNullable<ShelterDashboard['adoption']>}) {
  return (
    <>
      <Panel title="Adoption pipeline" action={<TextLink href={APPLICATIONS}>Applications</TextLink>}>
        <BarList rows={PIPELINE.map(s => ({key: s, label: APPLICATION_LABELS[s], value: data.pipeline[s] ?? 0}))} />
      </Panel>

      {data.interviews.length ? (
        <Panel title="Interviews and visits this week">
          <ul className="px-2 pb-2">
            {data.interviews.map(a => (
              <Row key={a.id} href={`${APPLICATIONS}&id=${a.id}`} title={a.guardianName} detail={`For ${a.animalName}`} aside={formatDateTime(a.interviewAt)} />
            ))}
          </ul>
        </Panel>
      ) : null}

      {data.staleTotal ? (
        <Panel title="Waiting over 7 days">
          <ul className="px-2 pb-2">
            {data.stale.map(a => (
              <Row
                key={a.id}
                href={`${APPLICATIONS}&id=${a.id}`}
                title={a.guardianName}
                detail={`For ${a.animalName} · ${APPLICATION_LABELS[a.status]}`}
                aside={`since ${formatDate(a.updatedAt)}`}
                urgent
              />
            ))}
          </ul>
          {data.staleTotal > data.stale.length ? (
            <p className="px-5 pb-4 text-[13px] text-ink-muted">and {data.staleTotal - data.stale.length} more</p>
          ) : null}
        </Panel>
      ) : null}
    </>
  );
}

// ---------- Donations ----------

const shortDay = new Intl.DateTimeFormat('en-PH', {month: 'short', day: 'numeric'});

/** Paid total per day for the last 30 days */
function DayBars({days}: {days: {date: string; total: number}[]}) {
  const max = Math.max(1, ...days.map(d => d.total));
  const sum = days.reduce((s, d) => s + d.total, 0);
  const label = (d: {date: string; total: number}) => `${shortDay.format(new Date(`${d.date}T00:00:00`))}: ${peso(d.total)}`;
  return (
    <figure className="px-5 pb-4">
      <div role="img" aria-label={`Donations per day, last 30 days: ${peso(sum)} in total`} className="flex h-24 items-end gap-[3px]">
        {days.map(d => (
          <div
            key={d.date}
            title={label(d)}
            className={cn('flex-1 rounded-t-sm', d.total ? 'bg-ember' : 'bg-ink/8')}
            style={{height: d.total ? `${Math.max(6, (d.total / max) * 100)}%` : '3px'}}
          />
        ))}
      </div>
      <figcaption className="mt-1.5 flex justify-between text-[12px] text-ink-muted tabular-nums">
        <span>{shortDay.format(new Date(`${days[0].date}T00:00:00`))}</span>
        <span>{peso(sum)} in 30 days</span>
        <span>Today</span>
      </figcaption>
    </figure>
  );
}

export function DonationsBlock({data}: {data: NonNullable<ShelterDashboard['donations']>}) {
  return (
    <>
      <Panel title="Donations">
        <p className="px-5 pb-3 text-[15px] text-ink-soft">
          <span className="font-medium text-ink">{peso(data.thisMonth.total)}</span> raised so far in {monthName(0)} from{' '}
          {plural(data.thisMonth.count, 'gift')}, {peso(data.lastMonth.total)} in {monthName(-1)}.
          {data.pending ? ` ${plural(data.pending, 'payment')} still waiting on the donor.` : ''}
        </p>
        <DayBars days={data.perDay} />
      </Panel>

      <Panel title="Open fundraisers" action={<TextLink href={`${DONATIONS}&mode=new`}>New fundraiser</TextLink>}>
        {data.active.length ? (
          <ul className="space-y-4 px-5 pb-4">
            {data.active.map(c => (
              <li key={c.id}>
                <Link href={`${DONATIONS}&id=${c.id}`} className="block space-y-1.5 hover:text-ember">
                  <span className="block text-[15px] font-medium">{c.title}</span>
                  <Meter value={c.raised} max={c.goal} label={`${c.title}: raised of goal`} />
                  <span className="block text-[13px] text-ink-soft tabular-nums">
                    {peso(c.raised)} of {peso(c.goal)} · {plural(c.donorCount, 'donor')}
                    {c.closesOn ? ` · closes ${formatDate(c.closesOn)}` : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 pb-4 text-[15px] text-ink-soft">No fundraiser is open, so the homepage has nothing to give to.</p>
        )}
      </Panel>

      {data.recent.length ? (
        <Panel title="Recent gifts">
          <ul className="divide-y divide-ink/10">
            {data.recent.map(d => (
              <li key={d.id} className="flex items-baseline justify-between gap-4 px-5 py-2.5">
                <span className="min-w-0 text-[15px]">
                  <span className="font-medium">{d.donorName}</span> <span className="text-ink-soft">to {d.campaignTitle}</span>
                </span>
                <span className="shrink-0 text-right text-[13px] tabular-nums">
                  <span className="block font-medium text-ink">{peso(d.amount)}</span>
                  <span className="text-ink-muted">{formatDate(d.paidAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}

// ---------- Team activity (every department) ----------

export function TeamActivity() {
  const {data, isLoading, error} = useTeamActivity(10);
  return (
    <Panel title="Team activity">
      {isLoading ? (
        <p className="px-5 pb-4 text-[14px] text-ink-muted">Loading…</p>
      ) : error ? (
        <p className="px-5 pb-4 text-[14px] text-red-700">{getFriendlyErrorMessage(error, 'Could not load team activity.')}</p>
      ) : !data?.entries.length ? (
        <p className="px-5 pb-4 text-[15px] text-ink-soft">Nothing yet. Your team&apos;s work shows up here.</p>
      ) : (
        groupByDay(data.entries).map(g => (
          <div key={g.day}>
            <p className="px-5 pt-2 text-[13px] text-ink-muted">{g.day}</p>
            <ActivityList entries={g.entries} />
          </div>
        ))
      )}
    </Panel>
  );
}
