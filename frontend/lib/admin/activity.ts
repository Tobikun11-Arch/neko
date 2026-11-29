import type {ActivityEntry} from '@/lib/api/superAdminApi';
import type {Department} from '@/lib/api/authApi';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import {APPLICATION_LABELS, MEDICAL_LABELS} from '@/lib/neko/labels';
import type {ApplicationStatus, MedicalType} from '@/lib/api/shelterApi';

/** Strips the "(email)" part of a target label for shorter sentences */
const nameOnly = (label: string | null) => (label ?? 'an account').replace(/\s*\(.*\)$/, '');

const roleText = (role: unknown, department: unknown) => {
  const r = ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? String(role);
  const d = department ? DEPARTMENT_LABELS[department as Department] : null;
  return d ? `${r} · ${d}` : r;
};

/** Turns one activity-log entry into a plain sentence (the actor's name is shown separately) */
export function describeActivity(entry: ActivityEntry): string {
  const target = nameOnly(entry.targetLabel);
  const details = entry.details ?? {};

  switch (entry.action) {
    case 'auth.login':
      return 'logged in';
    case 'auth.password_changed':
      return 'changed their password';
    case 'account.created':
      return `created ${target} as ${roleText(details.role, details.department)}`;
    case 'account.deactivated':
      return `deactivated ${target}`;
    case 'account.reactivated':
      return `reactivated ${target}`;
    case 'account.password_reset':
      return `reset the password of ${target}`;
    case 'account.updated': {
      const parts: string[] = [];
      const role = details.role as {to?: unknown} | undefined;
      const dept = details.department as {to?: unknown} | undefined;
      if (role?.to) parts.push(`role to ${ROLE_LABELS[role.to as keyof typeof ROLE_LABELS]}`);
      if (dept && dept.to) parts.push(`department to ${DEPARTMENT_LABELS[dept.to as Department]}`);
      return parts.length ? `changed ${target}'s ${parts.join(' and ')}` : `updated ${target}`;
    }
    case 'animal.created':
      return `registered ${target}${details.barangay ? ` (found in Brgy. ${details.barangay})` : ''}`;
    case 'animal.updated':
      return `updated ${target}'s details`;
    case 'animal.cleared':
      return `cleared ${target} for adoption`;
    case 'animal.uncleared':
      return `moved ${target} back to recovery`;
    case 'animal.deceased':
      return `marked ${target} as deceased`;
    case 'medical.recorded': {
      const kind = MEDICAL_LABELS[details.type as MedicalType]?.toLowerCase() ?? 'medical record';
      return `recorded a ${kind} for ${target}${details.title ? `: ${details.title}` : ''}`;
    }
    case 'guardian.verified':
      return `verified Pet Guardian ${target}`;
    case 'guardian.rejected':
      return `asked ${target} for new documents`;
    case 'application.status_changed': {
      const status = APPLICATION_LABELS[details.status as ApplicationStatus] ?? 'updated';
      return `moved the application of ${target} to "${status}"`;
    }
    case 'application.approved':
      return `approved the adoption of ${target}`;
    case 'application.rejected':
      return `rejected the application of ${target}`;
    case 'application.completed':
      return `completed the adoption: ${entry.targetLabel ?? 'an animal'}`;
    case 'campaign.created':
      return `started the fundraiser "${entry.targetLabel ?? 'a fundraiser'}"`;
    case 'campaign.updated':
      return `updated the fundraiser "${entry.targetLabel ?? 'a fundraiser'}"`;
    case 'campaign.closed':
      return `closed the fundraiser "${entry.targetLabel ?? 'a fundraiser'}"`;
    default:
      return 'made a change';
  }
}

const timeFmt = new Intl.DateTimeFormat('en-PH', {hour: 'numeric', minute: '2-digit'});
const dayFmt = new Intl.DateTimeFormat('en-PH', {weekday: 'long', month: 'short', day: 'numeric'});

export function formatTime(iso: string) {
  return timeFmt.format(new Date(iso));
}

/** Consecutive entries grouped under their day label (entries come newest first) */
export function groupByDay(entries: ActivityEntry[]) {
  const days: {day: string; entries: ActivityEntry[]}[] = [];
  for (const e of entries) {
    const day = formatDay(e.createdAt);
    const last = days[days.length - 1];
    if (last && last.day === day) last.entries.push(e);
    else days.push({day, entries: [e]});
  }
  return days;
}

/** "Today", "Yesterday" or "Monday, Nov 23" */
export function formatDay(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return dayFmt.format(d);
}
