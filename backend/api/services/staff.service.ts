import bcrypt from 'bcrypt';
import {randomBytes} from 'crypto';
import mongoose from 'mongoose';
import {adminRepository} from '../repositories/admin.repository';
import {userRepository} from '../repositories/user.repository';
import {refreshSessionRepository} from '../repositories/refreshSession.repository';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {CreateStaffDto, UpdateStaffDto} from '../dtos/staff.dto';
import {auditService} from './audit.service';

const labelOf = (a: {firstName: string; lastName: string; email: string}) =>
  `${a.firstName} ${a.lastName} (${a.email})`;

/**
 * A one-time password the Super Admin hands to the new person.
 * They are forced to replace it on first login (mustChangePassword).
 * Always meets the password policy: upper, lower, digit, symbol, 8+ chars.
 */
function generateTemporaryPassword() {
  return `Neko-${randomBytes(4).toString('hex')}-A9!`;
}

async function loadEditableAccount(targetId: string, actorId: string) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new ApiError(404, ErrorCodes.USER_NOT_FOUND, 'Account not found');
  }

  const account = await adminRepository.findById(targetId);
  if (!account) {
    throw new ApiError(404, ErrorCodes.USER_NOT_FOUND, 'Account not found');
  }

  // The Super Admin account(s) can't be changed from the dashboard,
  // which also stops a Super Admin from locking themselves out.
  if (account.role === 'super_admin' || account.id === actorId) {
    throw new ApiError(
      403,
      ErrorCodes.CANNOT_MODIFY_ACCOUNT,
      'This account cannot be changed here'
    );
  }

  return account;
}

export const staffService = {
  list: () => adminRepository.listAll(),

  async create(data: CreateStaffDto, createdBy: string, ip: string | null = null) {
    const [existingStaff, existingGuardian] = await Promise.all([
      adminRepository.findByEmail(data.email),
      userRepository.findByEmail(data.email)
    ]);

    if (existingStaff || existingGuardian) {
      throw new ApiError(409, ErrorCodes.EMAIL_EXISTS, 'Email already exists');
    }

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);

    const account = await adminRepository.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash,
      role: data.role,
      department: data.role === 'staff' ? (data.department ?? null) : null,
      isVerified: true, // created by the Super Admin, no email verification step
      isActive: true,
      mustChangePassword: true,
      createdBy: new mongoose.Types.ObjectId(createdBy)
    });

    await auditService.record({
      actorId: createdBy,
      action: 'account.created',
      target: {id: account.id as string, label: labelOf(account)},
      details: {role: account.role, department: account.department},
      ip
    });

    return {
      account: {
        id: account.id as string,
        firstName: account.firstName,
        lastName: account.lastName,
        email: account.email,
        role: account.role,
        department: account.department,
        isActive: account.isActive,
        mustChangePassword: account.mustChangePassword,
        createdAt: account.createdAt
      },
      // returned once, never stored in plain text
      temporaryPassword
    };
  },

  async update(targetId: string, data: UpdateStaffDto, actorId: string, ip: string | null = null) {
    const current = await loadEditableAccount(targetId, actorId);

    const role = data.role ?? current.role;
    let department = data.department !== undefined ? data.department : current.department;

    if (role === 'admin') department = null;
    if (role === 'staff' && !department) {
      throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Staff accounts need a department');
    }

    const updated = await adminRepository.updateAccount(targetId, {
      role,
      department,
      ...(data.isActive !== undefined ? {isActive: data.isActive} : {})
    });

    // a deactivated account is logged out everywhere
    if (data.isActive === false) {
      await refreshSessionRepository.revokeAllForUser(targetId);
    }

    const activeChanged = data.isActive !== undefined && data.isActive !== current.isActive;
    const changes: Record<string, unknown> = {};
    if (role !== current.role) changes.role = {from: current.role, to: role};
    if (department !== current.department) changes.department = {from: current.department, to: department};

    if (activeChanged) {
      await auditService.record({
        actorId,
        action: data.isActive ? 'account.reactivated' : 'account.deactivated',
        target: {id: targetId, label: labelOf(current)},
        ip
      });
    }
    if (Object.keys(changes).length > 0) {
      await auditService.record({
        actorId,
        action: 'account.updated',
        target: {id: targetId, label: labelOf(current)},
        details: changes,
        ip
      });
    }

    return updated;
  },

  async resetPassword(targetId: string, actorId: string, ip: string | null = null) {
    const account = await loadEditableAccount(targetId, actorId);

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);

    await adminRepository.setTemporaryPassword(targetId, passwordHash);
    await refreshSessionRepository.revokeAllForUser(targetId);

    await auditService.record({
      actorId,
      action: 'account.password_reset',
      target: {id: targetId, label: labelOf(account)},
      ip
    });

    return {temporaryPassword};
  }
};
