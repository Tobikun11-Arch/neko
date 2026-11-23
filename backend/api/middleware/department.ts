import {Request, Response, NextFunction} from 'express';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {Department} from '../constants/roles';
import {adminRepository} from '../repositories/admin.repository';

declare global {
  namespace Express {
    interface Request {
      /** The signed-in shelter account (set by requireDepartment) */
      staff?: {id: string; name: string; role: string; department: Department | null};
    }
  }
}

/**
 * Use after requireAuth. Super Admins and Admins can use every department;
 * Staff only the department they were assigned to.
 */
export function requireDepartment(...departments: Department[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.auth || req.auth.type !== 'admin') {
        throw new ApiError(403, ErrorCodes.FORBIDDEN, 'Shelter accounts only');
      }

      const account = await adminRepository.findById(req.auth.userId);
      if (!account || !account.isActive) {
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
      }

      const allowed =
        account.role === 'super_admin' ||
        account.role === 'admin' ||
        (account.department !== null && departments.includes(account.department));

      if (!allowed) {
        throw new ApiError(403, ErrorCodes.FORBIDDEN, 'Your department does not handle this');
      }

      req.staff = {
        id: account.id as string,
        name: `${account.firstName} ${account.lastName}`,
        role: account.role,
        department: account.department
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** Any active shelter account (used for read-only views every department needs) */
export const requireShelter = requireDepartment('rescue', 'veterinary', 'adoption', 'donations');
