import type {Department, MeUser} from '@/lib/api/authApi';

/**
 * Same rule as the backend's requireDepartment: Super Admin and Admin can use every
 * department, Staff only their own. (The backend enforces it; this only hides buttons.)
 */
export function canUse(user: MeUser | undefined, department: Department | 'admin') {
  if (!user) return false;
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (department === 'admin') return false;
  return user.role === 'staff' && user.department === department;
}

export const isAdminLevel = (user: MeUser | undefined) =>
  user?.role === 'admin' || user?.role === 'super_admin';
