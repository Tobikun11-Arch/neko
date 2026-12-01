import mongoose, {Schema} from 'mongoose';

/**
 * A bell notification. Either sent to one Pet Guardian (recipientId), or to a group of
 * shelter accounts (audience: a department, or 'admin' for Admins and the Super Admin).
 * readBy works for both: a group notification is read per person.
 */
export interface NotificationDocument extends mongoose.Document {
  recipientType: 'user' | 'admin';
  recipientId: mongoose.Types.ObjectId | null;
  audience: string | null;
  /** Who caused it, so they are not notified about their own action */
  actorId: mongoose.Types.ObjectId | null;
  title: string;
  body: string;
  /** Dashboard tab to open when clicked (?tab=...), null = overview */
  tab: string | null;
  /** Row to highlight on that tab (application, animal, guardian... id) */
  targetId: string | null;
  readBy: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const NotificationSchema = new Schema<NotificationDocument>(
  {
    recipientType: {type: String, enum: ['user', 'admin'], required: true},
    recipientId: {type: Schema.Types.ObjectId, default: null},
    audience: {type: String, default: null},
    actorId: {type: Schema.Types.ObjectId, default: null},
    title: {type: String, required: true},
    body: {type: String, default: ''},
    tab: {type: String, default: null},
    targetId: {type: String, default: null},
    readBy: {type: [Schema.Types.ObjectId], default: []}
  },
  {timestamps: {createdAt: true, updatedAt: false}}
);

NotificationSchema.index({recipientType: 1, recipientId: 1, createdAt: -1});
NotificationSchema.index({recipientType: 1, audience: 1, createdAt: -1});
// old notifications clean themselves up after 60 days
NotificationSchema.index({createdAt: 1}, {expireAfterSeconds: 60 * 24 * 60 * 60});

export const NotificationModel = mongoose.model<NotificationDocument>(
  'Notification',
  NotificationSchema,
  'notifications'
);
