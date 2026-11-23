import mongoose from 'mongoose';
import {
  AdoptionApplicationDocument,
  AdoptionApplicationModel,
  ApplicationHistoryEntry,
  ApplicationStatus,
  OPEN_STATUSES
} from '../models/AdoptionApplication.model';

export const applicationRepository = {
  create: (data: Partial<AdoptionApplicationDocument>) => AdoptionApplicationModel.create(data),

  findById: (id: string) =>
    mongoose.isValidObjectId(id)
      ? AdoptionApplicationModel.findById(id).exec()
      : Promise.resolve(null),

  list: (filter: {status?: ApplicationStatus[]; guardianId?: string; animalId?: string}) => {
    const query: Record<string, unknown> = {};
    if (filter.status?.length) query.status = {$in: filter.status};
    if (filter.guardianId) query.guardianId = filter.guardianId;
    if (filter.animalId) query.animalId = filter.animalId;
    return AdoptionApplicationModel.find(query).sort({createdAt: -1}).lean().exec();
  },

  findOpenFor: (guardianId: string, animalId: string) =>
    AdoptionApplicationModel.findOne({guardianId, animalId, status: {$in: OPEN_STATUSES}}).exec(),

  countOpenForAnimal: (animalId: string) =>
    AdoptionApplicationModel.countDocuments({animalId, status: {$in: OPEN_STATUSES}}).exec(),

  countByStatus: async () => {
    const rows = await AdoptionApplicationModel.aggregate<{_id: ApplicationStatus; n: number}>([
      {$group: {_id: '$status', n: {$sum: 1}}}
    ]);
    return Object.fromEntries(rows.map(r => [r._id, r.n])) as Partial<
      Record<ApplicationStatus, number>
    >;
  },

  setStatus: (
    id: string,
    status: ApplicationStatus,
    entry: ApplicationHistoryEntry,
    extra: Partial<AdoptionApplicationDocument> = {}
  ) =>
    AdoptionApplicationModel.findByIdAndUpdate(
      id,
      {status, statusNote: entry.note, ...extra, $push: {history: entry}},
      {new: true}
    ).exec(),

  /** When an adoption completes, every other open application for that animal is closed */
  closeOthersForAnimal: (animalId: string, exceptId: string, entry: ApplicationHistoryEntry) =>
    AdoptionApplicationModel.updateMany(
      {animalId, _id: {$ne: exceptId}, status: {$in: OPEN_STATUSES}},
      {status: 'closed', statusNote: entry.note, $push: {history: entry}}
    ).exec()
};
