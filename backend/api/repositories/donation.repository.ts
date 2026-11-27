import mongoose from 'mongoose';
import {CampaignDocument, CampaignModel, CampaignStatus} from '../models/Campaign.model';
import {DonationDocument, DonationModel, DonationStatus} from '../models/Donation.model';

const validId = (id: string) => mongoose.isValidObjectId(id);

export const campaignRepository = {
  create: (data: Partial<CampaignDocument>) => CampaignModel.create(data),

  findById: (id: string) => (validId(id) ? CampaignModel.findById(id).exec() : Promise.resolve(null)),

  /** The newest open fundraiser (the one the homepage shows) */
  findCurrent: () => CampaignModel.findOne({status: 'active'}).sort({createdAt: -1}).exec(),

  list: (status?: CampaignStatus) =>
    CampaignModel.find(status ? {status} : {}).sort({createdAt: -1}).limit(100).exec(),

  update: (id: string, data: Partial<CampaignDocument>) =>
    CampaignModel.findByIdAndUpdate(id, data, {new: true}).exec(),

  addPaid: (id: mongoose.Types.ObjectId, amount: number) =>
    CampaignModel.updateOne({_id: id}, {$inc: {raised: amount, donorCount: 1}}).exec()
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

  listByCampaign: (campaignId: string, status?: DonationStatus) =>
    DonationModel.find({campaignId, ...(status ? {status} : {})})
      .sort({createdAt: -1})
      .limit(500)
      .exec()
};
