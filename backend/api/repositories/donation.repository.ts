import mongoose from 'mongoose';
import {CampaignDocument, CampaignModel, CampaignStatus} from '../models/Campaign.model';
import {DonationDocument, DonationModel, DonationStatus} from '../models/Donation.model';

const validId = (id: string) => mongoose.isValidObjectId(id);

export const campaignRepository = {
  create: (data: Partial<CampaignDocument>) => CampaignModel.create(data),

  findById: (id: string) => (validId(id) ? CampaignModel.findById(id).exec() : Promise.resolve(null)),

  /**
   * What the homepage shows: the newest open fundraiser, else one that reached its
   * goal in the last 14 days (so visitors see the "we did it" message for a while).
   */
  findCurrent: async () =>
    (await CampaignModel.findOne({status: 'active'}).sort({createdAt: -1}).exec()) ??
    CampaignModel.findOne({goalReachedAt: {$gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)}})
      .sort({goalReachedAt: -1})
      .exec(),

  list: (status?: CampaignStatus) =>
    CampaignModel.find(status ? {status} : {}).sort({createdAt: -1}).limit(100).exec(),

  update: (id: string, data: Partial<CampaignDocument>) =>
    CampaignModel.findByIdAndUpdate(id, data, {new: true}).exec(),

  addPaid: (id: mongoose.Types.ObjectId, amount: number) =>
    CampaignModel.updateOne({_id: id}, {$inc: {raised: amount, donorCount: 1}}).exec(),

  /**
   * Closes the fundraiser if paid donations now cover the goal. Returns the
   * campaign only for the one call that closed it, so thank-you emails go out once.
   */
  /** Open fundraisers whose paid total already covers the goal (e.g. funded before auto-close existed) */
  listFundedButOpen: () =>
    CampaignModel.find({status: 'active', goalReachedAt: null, $expr: {$gte: ['$raised', '$goal']}})
      .select('_id')
      .limit(20)
      .exec(),

  closeIfGoalReached: (id: mongoose.Types.ObjectId) =>
    CampaignModel.findOneAndUpdate(
      {_id: id, goalReachedAt: null, $expr: {$gte: ['$raised', '$goal']}},
      {status: 'closed', goalReachedAt: new Date()},
      {new: true}
    ).exec()
};

export const donationRepository = {
  create: (data: Partial<DonationDocument>) => DonationModel.create(data),

  update: (id: string, data: Partial<DonationDocument>) =>
    DonationModel.findByIdAndUpdate(id, data, {new: true}).exec(),

  findById: (id: string) => (validId(id) ? DonationModel.findById(id).exec() : Promise.resolve(null)),

  /**
   * Moves a pending donation to a final status. Returns null when it was already
   * settled, so a webhook Xendit sends twice is only counted once.
   */
  settle: (id: string, status: DonationStatus, extra: Partial<DonationDocument>) =>
    validId(id)
      ? DonationModel.findOneAndUpdate({_id: id, status: 'pending'}, {status, ...extra}, {new: true}).exec()
      : Promise.resolve(null),

  /** A guardian's own donations (newest first), with the fundraiser title */
  listByUser: (userId: string) =>
    validId(userId)
      ? DonationModel.find({userId, status: {$in: ['pending', 'paid']}})
          .sort({createdAt: -1})
          .limit(200)
          .populate<{campaignId: {_id: mongoose.Types.ObjectId; title: string} | null}>('campaignId', 'title')
          .exec()
      : Promise.resolve([]),

  /** One row per donor email with what they gave in total (paid only), for thank-you emails */
  paidDonorsOf: (campaignId: mongoose.Types.ObjectId) =>
    DonationModel.aggregate<{_id: string; name: string; total: number}>([
      {$match: {campaignId, status: 'paid', donorEmail: {$nin: [null, '']}}},
      {$sort: {createdAt: 1}},
      {$group: {_id: '$donorEmail', name: {$last: '$donorName'}, total: {$sum: '$amount'}}}
    ]).exec(),

  listByCampaign: (campaignId: string, status?: DonationStatus) =>
    DonationModel.find({campaignId, ...(status ? {status} : {})})
      .sort({createdAt: -1})
      .limit(500)
      .exec()
};
