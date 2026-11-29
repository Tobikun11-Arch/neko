import {AuditLogDocument, AuditLogModel} from '../models/AuditLog.model';

export const auditRepository = {
  create: (data: Partial<AuditLogDocument>) => AuditLogModel.create(data),

  /** Newest first. `before` is the createdAt of the last entry already shown (for "Load more"). */
  list: (opts: {limit: number; before?: Date; exclude?: string[]; only?: readonly string[]}) =>
    AuditLogModel.find({
      ...(opts.before ? {createdAt: {$lt: opts.before}} : {}),
      ...(opts.only ? {action: {$in: opts.only}} : opts.exclude?.length ? {action: {$nin: opts.exclude}} : {})
    })
      .sort({createdAt: -1})
      .limit(opts.limit)
      .lean()
      .exec()
};
