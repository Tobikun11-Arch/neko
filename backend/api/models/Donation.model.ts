import mongoose, {Schema} from 'mongoose';

/**
 * pending → paid (Xendit webhook) | expired | failed
 * Only the webhook moves a donation to "paid", never the donor's browser.
 */
export const DONATION_STATUSES = ['pending', 'paid', 'expired', 'failed'] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface DonationDocument extends mongoose.Document {
  campaignId: mongoose.Types.ObjectId;
  /** the Pet Guardian who gave, when they were signed in */
  userId: mongoose.Types.ObjectId | null;
  amount: number;
  donorName: string;
  donorEmail: string | null;
  message: string;
  anonymous: boolean;
  status: DonationStatus;
  /** Xendit invoice id and the hosted checkout page */
  invoiceId: string | null;
  invoiceUrl: string | null;
  paymentMethod: string | null;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const DonationSchema = new Schema<DonationDocument>(
  {
    campaignId: {type: Schema.Types.ObjectId, ref: 'Campaign', required: true},
    userId: {type: Schema.Types.ObjectId, ref: 'User', default: null},
    amount: {type: Number, required: true, min: 1},
    donorName: {type: String, default: '', trim: true},
    donorEmail: {type: String, default: null, trim: true, lowercase: true},
    message: {type: String, default: '', trim: true},
    anonymous: {type: Boolean, default: false},
    status: {type: String, enum: DONATION_STATUSES, default: 'pending'},
    invoiceId: {type: String, default: null},
    invoiceUrl: {type: String, default: null},
    paymentMethod: {type: String, default: null},
    paidAt: {type: Date, default: null}
  },
  {timestamps: true}
);

DonationSchema.index({campaignId: 1, status: 1, createdAt: -1});
DonationSchema.index({invoiceId: 1}, {sparse: true});
DonationSchema.index({userId: 1, createdAt: -1});

export const DonationModel = mongoose.model<DonationDocument>('Donation', DonationSchema, 'donations');
