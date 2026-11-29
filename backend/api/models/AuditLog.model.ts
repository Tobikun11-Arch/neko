import mongoose, {Schema} from 'mongoose';

/** Every action the activity log understands */
export const AUDIT_ACTIONS = [
  'auth.login',
  'auth.password_changed',
  'account.created',
  'account.updated',
  'account.deactivated',
  'account.reactivated',
  'account.password_reset',
  'animal.created',
  'animal.updated',
  'animal.cleared',
  'animal.uncleared',
  'animal.deceased',
  'medical.recorded',
  'guardian.verified',
  'guardian.rejected',
  'application.status_changed',
  'application.approved',
  'application.rejected',
  'application.completed',
  'campaign.created',
  'campaign.updated',
  'campaign.closed'
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** One line in the Super Admin's activity log: who did what, to whom, when. */
export interface AuditLogDocument extends mongoose.Document {
  actorId: mongoose.Types.ObjectId;
  /** Snapshot so the log still reads correctly if the account is renamed or removed */
  actorName: string;
  actorRole: string;
  action: AuditAction;
  targetId: mongoose.Types.ObjectId | null;
  targetLabel: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  createdAt: Date;
}

const AuditLogSchema = new Schema<AuditLogDocument>(
  {
    actorId: {type: Schema.Types.ObjectId, ref: 'Admin', required: true},
    actorName: {type: String, required: true},
    actorRole: {type: String, required: true},
    action: {type: String, enum: AUDIT_ACTIONS, required: true},
    targetId: {type: Schema.Types.ObjectId, default: null},
    targetLabel: {type: String, default: null},
    details: {type: Schema.Types.Mixed, default: null},
    ip: {type: String, default: null}
  },
  {timestamps: {createdAt: true, updatedAt: false}}
);

AuditLogSchema.index({createdAt: -1});

export const AuditLogModel = mongoose.model<AuditLogDocument>(
  'AuditLog',
  AuditLogSchema,
  'audit_logs'
);
