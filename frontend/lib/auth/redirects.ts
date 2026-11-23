import type {AccountType, Department, Role} from '@/lib/api/authApi';

export type UserType = AccountType;

/** Pet Guardians use /dashboard; every shelter account uses /admin/dashboard */
export function getDashboardPath(userType: UserType) {
  return userType === 'admin' ? '/admin/dashboard' : '/dashboard';
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  staff: 'Staff',
  pet_guardian: 'Pet Guardian'
};

export const DEPARTMENT_LABELS: Record<Department, string> = {
  rescue: 'Rescue / Intake',
  veterinary: 'Veterinary',
  adoption: 'Adoption',
  donations: 'Donations'
};
