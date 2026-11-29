import mongoose from 'mongoose';
import {CampaignDocument, CampaignModel, CampaignStatus} from '../models/Campaign.model';
import {DonationDocument, DonationModel, DonationStatus} from '../models/Donation.model';

const validId = (id: string) => mongoose.isValidObjectId(id);

export const campaignRepository = {
  create: (data: Partial<CampaignDocument>) => CampaignModel.create(data),

  findById: (id: string) => (validId(id) ? CampaignModel.findById(id).exec() : Promise.resolve(null)),

  /**
   * What the homepage shows: every active fundraiser, plus ones that reached their goal
   * or passed their closing date in the last 14 days (so visitors see how it ended for a while).
   */
  listPublic: () => {
    const recent = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    return CampaignModel.find({
      $or: [
        {status: 'active', $or: [{closesOn: null}, {closesOn: {$gte: recent}}]},
        {goalReachedAt: {$gte: recent}}
      ]
    })
      .sort({createdAt: -1})
      .limit(20)
      .exec();
  },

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

  /** Paid total and count between two dates (by when the payment landed) */
  paidBetween: async (from: Date, to: Date) => {
    const [row] = await DonationModel.aggregate<{total: number; count: number}>([
      {$match: {status: 'paid', paidAt: {$gte: from, $lte: to}}},
      {$group: {_id: null, total: {$sum: '$amount'}, count: {$sum: 1}}}
    ]).exec();
    return {total: row?.total ?? 0, count: row?.count ?? 0};
  },

  /** Paid total per day (Asia/Manila calendar days) since a date, for the donations chart */
  paidPerDay: (from: Date) =>
    DonationModel.aggregate<{_id: string; total: number}>([
      {$match: {status: 'paid', paidAt: {$gte: from}}},
      {$group: {_id: {$dateToString: {format: '%Y-%m-%d', date: '$paidAt', timezone: 'Asia/Manila'}}, total: {$sum: '$amount'}}}
    ]).exec(),

  recentPaid: (limit: number) =>
    DonationModel.find({status: 'paid'})
      .sort({paidAt: -1})
      .limit(limit)
      .populate<{campaignId: {_id: mongoose.Types.ObjectId; title: string} | null}>('campaignId', 'title')
      .exec(),

  countPending: () => DonationModel.countDocuments({status: 'pending'}).exec(),

  listByCampaign: (campaignId: string, status?: DonationStatus) =>
    DonationModel.find({campaignId, ...(status ? {status} : {})})
      .sort({createdAt: -1})
      .limit(500)
      .exec()
};
