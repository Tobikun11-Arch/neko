import mongoose from 'mongoose';
import {notificationRepository, NotificationScope} from '../repositories/notification.repository';
import {adminRepository} from '../repositories/admin.repository';
import {Department, DEPARTMENTS} from '../constants/roles';
import {JwtPayload} from '../middleware/auth';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {logger} from '../logging/logger';

type Message = {title: string; body?: string; tab: string | null; targetId?: string | null; actorId?: string | null};
/** A department's staff, or 'admin' = Admins and the Super Admin */
type Audience = Department | 'admin';

const oid = (id?: string | null) => (id ? new mongoose.Types.ObjectId(id) : null);

/** Awaited so serverless does not drop it, but a failure never breaks the action that caused it */
async function save(rows: Parameters<typeof notificationRepository.create>[0]) {
  try {
    await notificationRepository.create(rows);
  } catch (err) {
    logger.warn({err}, 'Notification not saved');
  }
}

async function scopeOf(auth: JwtPayload): Promise<NotificationScope> {
  if (auth.type !== 'admin') return {type: 'user', id: auth.userId, audiences: []};
  const account = await adminRepository.findById(auth.userId);
  if (!account || !account.isActive) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
  // same rule as requireDepartment: Admins and the Super Admin see every department
  const audiences =
    account.role === 'staff' ? (account.department ? [account.department] : []) : [...DEPARTMENTS, 'admin'];
  return {type: 'admin', id: auth.userId, audiences};
}

export const notificationService = {
  /** To one Pet Guardian; tabs are the guardian dashboard's */
  toGuardian(guardianId: string, m: Message) {
    return save([
      {recipientType: 'user', recipientId: oid(guardianId), title: m.title, body: m.body ?? '', tab: m.tab, targetId: m.targetId ?? null, actorId: oid(m.actorId)}
    ]);
  },

  /** To shelter accounts; tabs are the admin dashboard's */
  toShelter(audiences: Audience[], m: Message) {
    return save(
      audiences.map(audience => ({
        recipientType: 'admin' as const,
        audience,
        title: m.title,
        body: m.body ?? '',
        tab: m.tab,
        targetId: m.targetId ?? null,
        actorId: oid(m.actorId)
      }))
    );
  },

  async list(auth: JwtPayload) {
    const scope = await scopeOf(auth);
    const [rows, unread] = await Promise.all([
      notificationRepository.list(scope, 30),
      notificationRepository.unreadCount(scope)
    ]);
    return {
      unread,
      items: rows.map(n => ({
        id: String(n._id),
        title: n.title,
        body: n.body,
        tab: n.tab,
        targetId: n.targetId ?? null,
        read: n.readBy.some(r => String(r) === auth.userId),
        createdAt: n.createdAt
      }))
    };
  },

  async markRead(auth: JwtPayload, ids?: string[]) {
    await notificationRepository.markRead(await scopeOf(auth), ids);
  }
};
