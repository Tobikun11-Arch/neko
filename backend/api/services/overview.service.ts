import {adminRepository} from '../repositories/admin.repository';
import {userRepository} from '../repositories/user.repository';
import {DEPARTMENTS, Department} from '../constants/roles';
import {auditService} from './audit.service';

/** Numbers for the Super Admin's Overview screen. All counts come straight from the database. */
export const overviewService = {
  async get() {
    const [accounts, guardiansTotal, guardiansVerified, activity] = await Promise.all([
      adminRepository.listAll(),
      userRepository.countAll(),
      userRepository.countVerified(),
      // sign-ins are noise on the overview; they stay in the full log
      auditService.list({limit: 6, exclude: ['auth.login', 'auth.password_changed']})
    ]);

    const team = accounts.filter(a => a.role !== 'super_admin');
    const active = team.filter(a => a.isActive);

    const byDepartment = Object.fromEntries(DEPARTMENTS.map(d => [d, 0])) as Record<
      Department,
      number
    >;
    for (const a of active) {
      if (a.role === 'staff' && a.department) byDepartment[a.department] += 1;
    }

    const person = (a: (typeof team)[number]) => ({
      id: String(a._id),
      name: `${a.firstName} ${a.lastName}`,
      email: a.email,
      role: a.role,
      department: a.department
    });

    return {
      team: {
        active: active.length,
        admins: active.filter(a => a.role === 'admin').length,
        staff: active.filter(a => a.role === 'staff').length,
        byDepartment,
        deactivated: team.length - active.length
      },
      guardians: {
        total: guardiansTotal,
        verified: guardiansVerified
      },
      /** created by the Super Admin but never logged in to set their own password */
      awaitingFirstLogin: active.filter(a => a.mustChangePassword).map(person),
      recentActivity: activity.entries
    };
  }
};
