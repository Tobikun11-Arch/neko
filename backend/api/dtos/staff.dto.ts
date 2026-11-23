import {z} from 'zod';
import {ASSIGNABLE_ROLES, DEPARTMENTS} from '../constants/roles';

const departmentSchema = z.enum(DEPARTMENTS);

/** Staff must belong to a department; Admins oversee all departments so they have none. */
export const createStaffDto = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required'),
    lastName: z.string().trim().min(1, 'Last name is required'),
    email: z.string().trim().email('Please enter a valid email'),
    role: z.enum(ASSIGNABLE_ROLES),
    department: departmentSchema.nullable().optional()
  })
  .refine(d => d.role !== 'staff' || !!d.department, {
    message: 'Staff accounts need a department',
    path: ['department']
  });

export const updateStaffDto = z
  .object({
    role: z.enum(ASSIGNABLE_ROLES).optional(),
    department: departmentSchema.nullable().optional(),
    isActive: z.boolean().optional()
  })
  .refine(d => Object.keys(d).length > 0, {message: 'Nothing to update'});

export type CreateStaffDto = z.infer<typeof createStaffDto>;
export type UpdateStaffDto = z.infer<typeof updateStaffDto>;
