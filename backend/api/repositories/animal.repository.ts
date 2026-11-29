import mongoose from 'mongoose';
import {AnimalDocument, AnimalModel, AnimalStatus, AnimalType} from '../models/Animal.model';
import {MedicalRecordDocument, MedicalRecordModel} from '../models/MedicalRecord.model';

export type AnimalFilters = {
  status?: AnimalStatus | AnimalStatus[];
  type?: AnimalType;
  q?: string;
  limit?: number;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const animalRepository = {
  create: (data: Partial<AnimalDocument>) => AnimalModel.create(data),

  findById: (id: string) =>
    mongoose.isValidObjectId(id) ? AnimalModel.findById(id).exec() : Promise.resolve(null),

  list: (f: AnimalFilters) => {
    const query: Record<string, unknown> = {};
    if (f.status) query.status = Array.isArray(f.status) ? {$in: f.status} : f.status;
    if (f.type) query.type = f.type;
    if (f.q) {
      const rx = new RegExp(escapeRegex(f.q), 'i');
      query.$or = [{name: rx}, {breed: rx}, {rescueBarangay: rx}];
    }
    return AnimalModel.find(query)
      .sort({createdAt: -1})
      .limit(f.limit ?? 200)
      .lean()
      .exec();
  },

  update: (id: string, data: Partial<AnimalDocument>) =>
    AnimalModel.findByIdAndUpdate(id, data, {new: true}).exec(),

  countByStatus: async () => {
    const rows = await AnimalModel.aggregate<{_id: AnimalStatus; n: number}>([
      {$group: {_id: '$status', n: {$sum: 1}}}
    ]);
    return Object.fromEntries(rows.map(r => [r._id, r.n])) as Partial<Record<AnimalStatus, number>>;
  },

  listAdopted: (from: Date, to: Date) =>
    AnimalModel.find({status: 'adopted', adoptedAt: {$gte: from, $lte: to}})
      .sort({adoptedAt: -1})
      .lean()
      .exec(),

  countRescued: (from: Date, to: Date) =>
    AnimalModel.countDocuments({rescuedOn: {$gte: from, $lte: to}}).exec(),

  /** Barangays with the most rescues since a date */
  topBarangays: (from: Date, limit: number) =>
    AnimalModel.aggregate<{_id: string; n: number}>([
      {$match: {rescuedOn: {$gte: from}, rescueBarangay: {$ne: ''}}},
      {$group: {_id: '$rescueBarangay', n: {$sum: 1}}},
      {$sort: {n: -1, _id: 1}},
      {$limit: limit}
    ]).exec()
};

export const medicalRepository = {
  create: (data: Partial<MedicalRecordDocument>) => MedicalRecordModel.create(data),

  listByAnimal: (animalId: string) =>
    MedicalRecordModel.find({animalId}).sort({performedOn: -1, createdAt: -1}).lean().exec(),

  listByAnimals: (animalIds: string[]) =>
    MedicalRecordModel.find({animalId: {$in: animalIds}}).lean().exec(),

  countVaccinations: (animalId: string) =>
    MedicalRecordModel.countDocuments({animalId, type: 'vaccination'}).exec(),

  listVaccinationsBetween: (from: Date, to: Date) =>
    MedicalRecordModel.find({type: 'vaccination', performedOn: {$gte: from, $lte: to}})
      .sort({performedOn: -1})
      .lean()
      .exec(),

  /** follow-ups due on or before a date (for vet reminders); older than 180 days are history, not reminders */
  listDueBy: (date: Date) =>
    MedicalRecordModel.find({nextDueOn: {$ne: null, $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000), $lte: date}})
      .sort({nextDueOn: 1})
      .lean()
      .exec()
};
