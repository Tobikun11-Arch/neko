import {DEPARTMENTS, Department} from '../constants/roles';
import {AuditAction} from '../models/AuditLog.model';
import {OPEN_STATUSES} from '../models/AdoptionApplication.model';
import {animalRepository} from '../repositories/animal.repository';
import {applicationRepository} from '../repositories/application.repository';
import {campaignRepository, donationRepository} from '../repositories/donation.repository';
import {animalService} from './animal.service';
import {applicationService} from './application.service';
import {auditService} from './audit.service';
import {reportService} from './report.service';

type Staff = {role: string; department: Department | null};

const DAY = 24 * 60 * 60 * 1000;
// Neko runs in the Philippines (UTC+8, no daylight saving), whatever the server's timezone
const MANILA = 8 * 60 * 60 * 1000;

/** Start of a Manila calendar month, `offset` months from this one */
export function manilaMonthStart(now: Date, offset = 0) {
  const local = new Date(now.getTime() + MANILA);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + offset, 1) - MANILA);
}

/** Manila calendar date (YYYY-MM-DD) of an instant */
export const manilaDay = (d: Date) => new Date(d.getTime() + MANILA).toISOString().slice(0, 10);

/** What each department's team activity feed shows */
export const DEPARTMENT_ACTIONS: Record<Department, readonly AuditAction[]> = {
  rescue: ['animal.created', 'animal.updated'],
  veterinary: ['medical.recorded', 'animal.cleared', 'animal.uncleared', 'animal.deceased'],
  adoption: [
    'guardian.verified',
    'guardian.rejected',
    'application.status_changed',
    'application.approved',
    'application.rejected',
    'application.completed'
  ],
  donations: ['campaign.created', 'campaign.updated', 'campaign.closed']
};

/** Departments whose data this account may see: Admins all of them, Staff their own */
export const departmentsOf = (s: Staff): Department[] =>
  s.role === 'admin' || s.role === 'super_admin' ? [...DEPARTMENTS] : s.department ? [s.department] : [];

async function rescueBlock(now: Date, active: Awaited<ReturnType<typeof animalService.list>>) {
  const [monthly, barangays] = await Promise.all([
    animalRepository.rescuedPerMonth(manilaMonthStart(now, -5)),
    animalRepository.topBarangays(new Date(now.getTime() - 90 * DAY), 5)
  ]);
  const counts = new Map(monthly.map(m => [m._id, m.n]));
  // the last 6 Manila months, this one last
  const perMonth = Array.from({length: 6}, (_, i) => {
    const month = manilaDay(manilaMonthStart(now, i - 5)).slice(0, 7);
    return {month, count: counts.get(month) ?? 0};
  });
  const missing = active
    .map(a => ({
      id: a.id,
      name: a.name,
      photo: a.photo,
      missing: [
        !a.photo && 'photo',
        (a.rescueLat === null || a.rescueLng === null) && 'pin',
        !a.rescueStory && 'story'
      ].filter(Boolean) as ('photo' | 'pin' | 'story')[]
    }))
    .filter(a => a.missing.length);
  return {
    perMonth,
    topBarangays: barangays.map(b => ({barangay: b._id, count: b.n})),
    missingInfo: missing.slice(0, 8),
    missingInfoTotal: missing.length
  };
}

async function veterinaryBlock(now: Date, active: Awaited<ReturnType<typeof animalService.list>>) {
  const followUps = await reportService.upcomingFollowUps(60, active);
  const inRecovery = active
    .filter(a => a.status === 'in_recovery')
    .sort((a, b) => +new Date(a.rescuedOn) - +new Date(b.rescuedOn));
  return {
    followUps,
    coverage: {vaccinated: active.filter(a => a.vaccinated).length, total: active.length},
    longestInRecovery: inRecovery.slice(0, 5).map(a => ({
      id: a.id,
      name: a.name,
      photo: a.photo,
      rescuedOn: a.rescuedOn,
      days: Math.floor((now.getTime() - new Date(a.rescuedOn).getTime()) / DAY)
    }))
  };
}

async function adoptionBlock(now: Date, isAdmin: boolean) {
  const [pipeline, open] = await Promise.all([
    applicationRepository.countByStatus(),
    applicationService.list(OPEN_STATUSES)
  ]);
  const staleBefore = now.getTime() - 7 * DAY;
  // approved ones wait on the handover visit, not a review; recommended ones wait on an Admin,
  // so Staff only see what they can move themselves
  const stale = open
    .filter(a => a.status !== 'approved' && (isAdmin || a.status !== 'recommended'))
    .filter(a => new Date(a.updatedAt).getTime() < staleBefore)
    .sort((a, b) => +new Date(a.updatedAt) - +new Date(b.updatedAt));
  const interviews = open
    .filter(a => a.status === 'interview_scheduled' && a.interviewAt)
    .filter(a => {
      const t = new Date(a.interviewAt!).getTime();
      return t >= now.getTime() - DAY && t <= now.getTime() + 7 * DAY;
    })
    .sort((a, b) => +new Date(a.interviewAt!) - +new Date(b.interviewAt!));
  const row = (a: (typeof open)[number]) => ({
    id: a.id,
    guardianName: a.guardianName,
    animalName: a.animal?.name ?? 'Unknown',
    status: a.status,
    updatedAt: a.updatedAt,
    interviewAt: a.interviewAt
  });
  return {
    pipeline,
    stale: stale.slice(0, 8).map(row),
    staleTotal: stale.length,
    interviews: interviews.map(row)
  };
}

async function donationsBlock(now: Date) {
  const monthStart = manilaMonthStart(now);
  // the last 30 Manila days, today included
  const days = Array.from({length: 30}, (_, i) => manilaDay(new Date(now.getTime() - (29 - i) * DAY)));
  const from = new Date(Date.parse(`${days[0]}T00:00:00+08:00`));
  const [thisMonth, lastMonth, perDay, campaigns, pending, recent] = await Promise.all([
    donationRepository.paidBetween(monthStart, now),
    donationRepository.paidBetween(manilaMonthStart(now, -1), new Date(monthStart.getTime() - 1)),
    donationRepository.paidPerDay(from),
    campaignRepository.list('active'),
    donationRepository.countPending(),
    donationRepository.recentPaid(6)
  ]);
  const totals = new Map(perDay.map(d => [d._id, d.total]));
  return {
    thisMonth,
    lastMonth,
    perDay: days.map(date => ({date, total: totals.get(date) ?? 0})),
    active: campaigns.map(c => ({
      id: c.id as string,
      title: c.title,
      goal: c.goal,
      raised: c.raised,
      donorCount: c.donorCount,
      closesOn: c.closesOn
    })),
    closingThisWeek: campaigns.filter(c => c.closesOn && c.closesOn.getTime() - now.getTime() < 7 * DAY).length,
    pending,
    recent: recent.map(d => ({
      id: d.id as string,
      donorName: d.anonymous || !d.donorName ? 'Anonymous' : d.donorName,
      amount: d.amount,
      campaignTitle: d.campaignId?.title ?? 'A fundraiser',
      paidAt: d.paidAt
    }))
  };
}

export const dashboardService = {
  /** One block per department the account works in */
  async get(staff: Staff, now = new Date()) {
    const depts = departmentsOf(staff);
    const has = (d: Department) => depts.includes(d);
    const active =
      has('rescue') || has('veterinary')
        ? await animalService.list({status: ['in_recovery', 'available'], limit: 1000})
        : [];
    const [rescue, veterinary, adoption, donations] = await Promise.all([
      has('rescue') ? rescueBlock(now, active) : null,
      has('veterinary') ? veterinaryBlock(now, active) : null,
      has('adoption') ? adoptionBlock(now, staff.role !== 'staff') : null,
      has('donations') ? donationsBlock(now) : null
    ]);
    return {rescue, veterinary, adoption, donations};
  },

  /** The team feed: only the actions of the departments this account works in */
  activity(staff: Staff, limit?: number) {
    const only = departmentsOf(staff).flatMap(d => DEPARTMENT_ACTIONS[d]);
    return auditService.list({limit, only});
  }
};
