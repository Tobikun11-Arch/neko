import {AdminModel, AdminDocument} from '../models/Admin.model';
import {Department, StaffRole} from '../constants/roles';

/** Fields that are safe to send to the frontend */
const PUBLIC_FIELDS =
  'firstName lastName email role department isActive mustChangePassword createdAt updatedAt';

export const adminRepository = {
  findByEmail: (email: string) =>
    AdminModel.findOne({email: email.toLowerCase()}).exec(),

  findByEmailOrUsername: (identifier: string) =>
    AdminModel.findOne({
      $or: [{email: identifier.toLowerCase()}, {username: identifier}]
    }).exec(),

  findById: (id: string) => AdminModel.findById(id).exec(),

  listAll: () => AdminModel.find({}).select(PUBLIC_FIELDS).sort({createdAt: -1}).exec(),

  /** Changing the password always clears the "must change password" flag */
  updatePassword: (userId: string, passwordHash: string) =>
    AdminModel.updateOne({_id: userId}, {passwordHash, mustChangePassword: false}).exec(),

  setTemporaryPassword: (userId: string, passwordHash: string) =>
    AdminModel.updateOne({_id: userId}, {passwordHash, mustChangePassword: true}).exec(),

  updateAccount: (
    userId: string,
    data: Partial<{role: StaffRole; department: Department | null; isActive: boolean}>
  ) =>
    AdminModel.findByIdAndUpdate(userId, data, {new: true}).select(PUBLIC_FIELDS).exec(),

  setAvatar: (userId: string, avatar: string | null) => AdminModel.updateOne({_id: userId}, {avatar}).exec(),

  create: (data: Partial<AdminDocument>) => AdminModel.create(data)
};
