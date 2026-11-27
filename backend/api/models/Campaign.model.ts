import mongoose, {Schema} from 'mongoose';

export const CAMPAIGN_STATUSES = ['active', 'closed'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

/** A fundraiser shown on the homepage (e.g. one animal's surgery). Totals only count paid donations. */
export interface CampaignDocument extends mongoose.Document {
  title: string;
  story: string;
  goal: number;
  raised: number;
  donorCount: number;
  /** null = a general fund for all the animals */
  animalId: mongoose.Types.ObjectId | null;
  /** uploaded cover photo; when empty, the linked animal's photo is used */
  photo: string | null;
  closesOn: Date | null;
  status: CampaignStatus;
  /** set when paid donations reach the goal; the fundraiser closes itself then */
  goalReachedAt: Date | null;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignSchema = new Schema<CampaignDocument>(
  {
    title: {type: String, required: true, trim: true},
    story: {type: String, default: '', trim: true},
    goal: {type: Number, required: true, min: 1},
    raised: {type: Number, default: 0, min: 0},
    donorCount: {type: Number, default: 0, min: 0},
    animalId: {type: Schema.Types.ObjectId, ref: 'Animal', default: null},
    photo: {type: String, default: null},
    closesOn: {type: Date, default: null},
    status: {type: String, enum: CAMPAIGN_STATUSES, default: 'active'},
    goalReachedAt: {type: Date, default: null},
    createdBy: {type: Schema.Types.ObjectId, ref: 'Admin', required: true}
  },
  {timestamps: true}
);

CampaignSchema.index({status: 1, createdAt: -1});

export const CampaignModel = mongoose.model<CampaignDocument>('Campaign', CampaignSchema, 'campaigns');
