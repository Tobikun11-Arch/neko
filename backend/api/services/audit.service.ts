import mongoose from 'mongoose';
import {auditRepository} from '../repositories/audit.repository';
import {adminRepository} from '../repositories/admin.repository';
import {AuditAction} from '../models/AuditLog.model';
import {logger} from '../logging/logger';

type RecordParams = {
  actorId: string;
  action: AuditAction;
  target?: {id: string; label: string} | null;
  details?: Record<string, unknown> | null;
  ip?: string | null;
};

export const auditService = {
  /**
   * Writes one activity-log entry. Never throws: a logging failure must not
   * break the action the user actually asked for.
   */
  async record(params: RecordParams) {
    try {
      const actor = await adminRepository.findById(params.actorId);
      if (!actor) return;

      await auditRepository.create({
        actorId: new mongoose.Types.ObjectId(params.actorId),
        actorName: `${actor.firstName} ${actor.lastName}`,
        actorRole: actor.role,
        action: params.action,
        targetId: params.target ? new mongoose.Types.ObjectId(params.target.id) : null,
        targetLabel: params.target?.label ?? null,
        details: params.details ?? null,
        ip: params.ip ?? null
      });
    } catch (err) {
      logger.error({err, action: params.action}, 'Failed to write audit log');
    }
  },

  /** `only` limits the log to these actions (a department's own work) */
  async list(opts: {limit?: number; before?: string; exclude?: string[]; only?: readonly AuditAction[]}) {
    const limit = Math.min(Math.max(opts.limit ?? 25, 1), 100);
    const before = opts.before ? new Date(opts.before) : undefined;
    const entries = await auditRepository.list({
      limit: limit + 1,
      before: before && !Number.isNaN(before.getTime()) ? before : undefined,
      exclude: opts.exclude,
      only: opts.only
    });

    return {
      entries: entries.slice(0, limit).map(e => ({
        id: String(e._id),
        actorName: e.actorName,
        actorRole: e.actorRole,
        action: e.action,
        targetLabel: e.targetLabel,
        details: e.details,
        createdAt: e.createdAt
      })),
      hasMore: entries.length > limit
    };
  }
};
