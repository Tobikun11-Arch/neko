import mongoose, {Schema} from 'mongoose';
import {BaseUserDocument, createBaseUserSchema} from './base/BaseUser.schema';
import {DEPARTMENTS, Department, STAFF_ROLES, StaffRole} from '../constants/roles';

/** Shelter accounts: Super Admin, Admin and Staff. They cannot sign up, only log in. */
export interface AdminDocument extends BaseUserDocument {
  role: StaffRole;
  /** Only for staff: the one department module they work in */
  department: Department | null;
  isActive: boolean;
  /** True for accounts created with a temporary password */
  mustChangePassword: boolean;
  createdBy: mongoose.Types.ObjectId | null;
}

const AdminSchema = createBaseUserSchema<AdminDocument>();

AdminSchema.add({
  role: {type: String, enum: STAFF_ROLES, default: 'staff'},
  department: {type: String, enum: [...DEPARTMENTS, null], default: null},
  isActive: {type: Boolean, default: true},
  mustChangePassword: {type: Boolean, default: false},
  createdBy: {type: Schema.Types.ObjectId, ref: 'Admin', default: null}
});

export const AdminModel = mongoose.model<AdminDocument>(
  'Admin',
  AdminSchema,
  'admins'
);
