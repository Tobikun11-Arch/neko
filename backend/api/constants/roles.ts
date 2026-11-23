/**
 * Neko roles.
 * - Pet Guardians live in the `users` collection (public sign-up).
 * - Super Admin, Admin and Staff live in the `admins` collection and can only log in.
 *   Their accounts are created by the Super Admin.
 */
export const STAFF_ROLES = ['super_admin', 'admin', 'staff'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

/** Roles the Super Admin is allowed to create or assign */
export const ASSIGNABLE_ROLES = ['admin', 'staff'] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export type Role = StaffRole | 'pet_guardian';

export const DEPARTMENTS = ['rescue', 'veterinary', 'adoption', 'donations'] as const;
export type Department = (typeof DEPARTMENTS)[number];

/** Account collection the token belongs to */
export type AccountType = 'user' | 'admin';
