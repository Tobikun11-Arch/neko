import mongoose, {Schema} from 'mongoose';
import {BaseUserDocument, createBaseUserSchema} from './base/BaseUser.schema';

/** Pet Guardian verification: only `verified` guardians can apply to adopt */
export const VERIFICATION_STATUSES = ['not_submitted', 'pending', 'verified', 'rejected'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const LIVING_SPACES = ['house', 'apartment', 'condo', 'boarding_house', 'other'] as const;
export type LivingSpace = (typeof LIVING_SPACES)[number];

export type StoredFile = {path: string; mimeType: string; originalName: string};

/** Pet Guardians (public accounts) */
export interface UserDocument extends BaseUserDocument {
  phone: string;
  address: string;
  livingSpace: LivingSpace | null;
  hasOtherPets: boolean;
  hasChildren: boolean;
  householdNotes: string;
  verificationStatus: VerificationStatus;
  idDocument: StoredFile | null;
  incomeDocument: StoredFile | null;
  verificationSubmittedAt: Date | null;
  verificationNote: string;
  verifiedAt: Date | null;
  verifiedBy: mongoose.Types.ObjectId | null;
  /** Google account id ("sub"), set when the guardian signs in with Google */
  googleId: string | null;
}

const fileSchema = new Schema<StoredFile>(
  {path: String, mimeType: String, originalName: String},
  {_id: false}
);

const UserSchema = createBaseUserSchema<UserDocument>();

UserSchema.add({
  phone: {type: String, default: '', trim: true},
  address: {type: String, default: '', trim: true},
  livingSpace: {type: String, enum: [...LIVING_SPACES, null], default: null},
  hasOtherPets: {type: Boolean, default: false},
  hasChildren: {type: Boolean, default: false},
  householdNotes: {type: String, default: '', trim: true},
  verificationStatus: {type: String, enum: VERIFICATION_STATUSES, default: 'not_submitted'},
  idDocument: {type: fileSchema, default: null},
  incomeDocument: {type: fileSchema, default: null},
  verificationSubmittedAt: {type: Date, default: null},
  verificationNote: {type: String, default: ''},
  verifiedAt: {type: Date, default: null},
  verifiedBy: {type: Schema.Types.ObjectId, ref: 'Admin', default: null},
  googleId: {type: String, default: null}
});

UserSchema.index({googleId: 1}, {unique: true, partialFilterExpression: {googleId: {$type: 'string'}}});

export const UserModel = mongoose.model<UserDocument>('User', UserSchema, 'users');
