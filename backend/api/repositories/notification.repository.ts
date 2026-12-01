import mongoose from 'mongoose';
import {NotificationDocument, NotificationModel} from '../models/Notification.model';

export type NotificationScope = {
  type: 'user' | 'admin';
  id: string;
  /** Shelter accounts: the audiences they belong to */
  audiences: string[];
};

const filterFor = (s: NotificationScope) => {
  const me = new mongoose.Types.ObjectId(s.id);
  return {
    recipientType: s.type,
    actorId: {$ne: me},
    $or: [{recipientId: me}, ...(s.audiences.length ? [{audience: {$in: s.audiences}}] : [])]
  };
};

export const notificationRepository = {
  create: (data: Partial<NotificationDocument>[]) => NotificationModel.insertMany(data),

  list: (s: NotificationScope, limit: number) =>
    NotificationModel.find(filterFor(s)).sort({createdAt: -1}).limit(limit).lean().exec(),

  unreadCount: (s: NotificationScope) =>
    NotificationModel.countDocuments({...filterFor(s), readBy: {$ne: new mongoose.Types.ObjectId(s.id)}}).exec(),

  /** ids omitted = mark everything read */
  markRead: (s: NotificationScope, ids?: string[]) =>
    NotificationModel.updateMany(
      {...filterFor(s), ...(ids ? {_id: {$in: ids.filter(id => mongoose.isValidObjectId(id))}} : {})},
      {$addToSet: {readBy: new mongoose.Types.ObjectId(s.id)}}
    ).exec()
};
