import {httpClient} from './httpClient';
import type {Department} from './authApi';

/** Shelter account management (Super Admin only). Backend: /api/staff */

export type ShelterRole = 'super_admin' | 'admin' | 'staff';
export type AssignableRole = 'admin' | 'staff';

export type StaffAccount = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: ShelterRole;
  department: Department | null;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
};

export type CreateStaffRequest = {
  firstName: string;
  lastName: string;
  email: string;
  role: AssignableRole;
  department: Department | null;
};

export async function listStaff() {
  const res = await httpClient.get<{accounts: StaffAccount[]}>('/staff');
  return res.data.accounts;
}

export async function createStaff(data: CreateStaffRequest) {
  const res = await httpClient.post<{
    account: {id: string; email: string};
    temporaryPassword: string;
  }>('/staff', data);
  return res.data;
}

export async function updateStaff(
  id: string,
  data: Partial<{role: AssignableRole; department: Department | null; isActive: boolean}>
) {
  const res = await httpClient.patch<{account: StaffAccount}>(`/staff/${id}`, data);
  return res.data.account;
}

export async function resetStaffPassword(id: string) {
  const res = await httpClient.post<{temporaryPassword: string}>(
    `/staff/${id}/reset-password`
  );
  return res.data;
}
