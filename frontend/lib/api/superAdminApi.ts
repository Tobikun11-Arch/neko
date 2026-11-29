import {httpClient} from './httpClient';
import type {Department} from './authApi';
import type {ShelterRole} from './staffApi';

/** Super Admin dashboard data. Backend: /api/super-admin */

export type AuditAction =
  | 'auth.login'
  | 'auth.password_changed'
  | 'account.created'
  | 'account.updated'
  | 'account.deactivated'
  | 'account.reactivated'
  | 'account.password_reset'
  | 'animal.created'
  | 'animal.updated'
  | 'animal.cleared'
  | 'animal.uncleared'
  | 'animal.deceased'
  | 'medical.recorded'
  | 'guardian.verified'
  | 'guardian.rejected'
  | 'application.status_changed'
  | 'application.approved'
  | 'application.rejected'
  | 'application.completed'
  | 'campaign.created'
  | 'campaign.updated'
  | 'campaign.closed';

export type ActivityEntry = {
  id: string;
  actorName: string;
  actorRole: ShelterRole;
  action: AuditAction;
  targetLabel: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
};

export type Overview = {
  team: {
    active: number;
    admins: number;
    staff: number;
    byDepartment: Record<Department, number>;
    deactivated: number;
  };
  guardians: {total: number; verified: number};
  awaitingFirstLogin: {
    id: string;
    name: string;
    email: string;
    role: ShelterRole;
    department: Department | null;
  }[];
  recentActivity: ActivityEntry[];
};

export async function getOverview() {
  const res = await httpClient.get<Overview>('/super-admin/overview');
  return res.data;
}

export async function listActivity(params: {before?: string; limit?: number; exclude?: string} = {}) {
  const res = await httpClient.get<{entries: ActivityEntry[]; hasMore: boolean}>(
    '/super-admin/activity',
    {params}
  );
  return res.data;
}
