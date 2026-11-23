import mongoose, {Schema} from 'mongoose';

export const MEDICAL_TYPES = ['checkup', 'vaccination', 'deworming', 'treatment', 'surgery'] as const;
export type MedicalType = (typeof MEDICAL_TYPES)[number];

/** One entry in an animal's medical history, written by the Veterinary department. */
export interface MedicalRecordDocument extends mongoose.Document {
  animalId: mongoose.Types.ObjectId;
  type: MedicalType;
  /** e.g. "Anti-rabies", "5-in-1", "Leg fracture check" */
  title: string;
  notes: string;
  performedOn: Date;
  /** next dose / follow-up, used for reminders */
  nextDueOn: Date | null;
  recordedBy: mongoose.Types.ObjectId;
  recordedByName: string;
  createdAt: Date;
}

const MedicalRecordSchema = new Schema<MedicalRecordDocument>(
  {
    animalId: {type: Schema.Types.ObjectId, ref: 'Animal', required: true, index: true},
    type: {type: String, enum: MEDICAL_TYPES, required: true},
    title: {type: String, required: true, trim: true},
    notes: {type: String, default: '', trim: true},
    performedOn: {type: Date, required: true},
    nextDueOn: {type: Date, default: null},
    recordedBy: {type: Schema.Types.ObjectId, ref: 'Admin', required: true},
    recordedByName: {type: String, required: true}
  },
  {timestamps: {createdAt: true, updatedAt: false}}
);

export const MedicalRecordModel = mongoose.model<MedicalRecordDocument>(
  'MedicalRecord',
  MedicalRecordSchema,
  'medical_records'
);
