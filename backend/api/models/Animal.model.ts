import mongoose, {Schema} from 'mongoose';

export const ANIMAL_TYPES = ['cat', 'dog'] as const;
export type AnimalType = (typeof ANIMAL_TYPES)[number];

/**
 * in_recovery → (Vet clears) → available → (adoption finalized) → adopted
 */
export const ANIMAL_STATUSES = ['in_recovery', 'available', 'adopted', 'deceased'] as const;
export type AnimalStatus = (typeof ANIMAL_STATUSES)[number];

export const SEXES = ['male', 'female', 'unknown'] as const;

export interface AnimalDocument extends mongoose.Document {
  name: string;
  type: AnimalType;
  breed: string;
  sex: (typeof SEXES)[number];
  estimatedAge: string;
  condition: string;
  rescueStory: string;
  rescueBarangay: string;
  rescueAddress: string;
  rescueLat: number | null;
  rescueLng: number | null;
  rescuedOn: Date;
  photo: string | null;
  status: AnimalStatus;
  clearedAt: Date | null;
  clearedBy: mongoose.Types.ObjectId | null;
  adoptedBy: mongoose.Types.ObjectId | null;
  adoptedAt: Date | null;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AnimalSchema = new Schema<AnimalDocument>(
  {
    name: {type: String, required: true, trim: true},
    type: {type: String, enum: ANIMAL_TYPES, required: true},
    breed: {type: String, default: 'Aspin / Puspin', trim: true},
    sex: {type: String, enum: SEXES, default: 'unknown'},
    estimatedAge: {type: String, default: '', trim: true},
    condition: {type: String, default: '', trim: true},
    rescueStory: {type: String, default: '', trim: true},
    rescueBarangay: {type: String, default: '', trim: true},
    rescueAddress: {type: String, default: '', trim: true},
    rescueLat: {type: Number, default: null},
    rescueLng: {type: Number, default: null},
    rescuedOn: {type: Date, required: true},
    photo: {type: String, default: null},
    status: {type: String, enum: ANIMAL_STATUSES, default: 'in_recovery'},
    clearedAt: {type: Date, default: null},
    clearedBy: {type: Schema.Types.ObjectId, ref: 'Admin', default: null},
    adoptedBy: {type: Schema.Types.ObjectId, ref: 'User', default: null},
    adoptedAt: {type: Date, default: null},
    createdBy: {type: Schema.Types.ObjectId, ref: 'Admin', required: true}
  },
  {timestamps: true}
);

AnimalSchema.index({status: 1, createdAt: -1});
AnimalSchema.index({name: 'text', breed: 'text', rescueBarangay: 'text'});

export const AnimalModel = mongoose.model<AnimalDocument>('Animal', AnimalSchema, 'animals');
