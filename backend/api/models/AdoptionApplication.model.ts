import mongoose, {Schema} from 'mongoose';

/**
 * submitted → under_review → interview_scheduled → recommended (Staff)
 *   → approved / rejected (Admin) → completed (animal handed over)
 * Also: withdrawn (by the guardian), closed (another application for the animal completed)
 */
export const APPLICATION_STATUSES = [
  'submitted',
  'under_review',
  'interview_scheduled',
  'recommended',
  'approved',
  'rejected',
  'completed',
  'withdrawn',
  'closed'
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** Statuses that still block the guardian/animal from a new application */
export const OPEN_STATUSES: ApplicationStatus[] = [
  'submitted',
  'under_review',
  'interview_scheduled',
  'recommended',
  'approved'
];

export interface ApplicationHistoryEntry {
  status: ApplicationStatus;
  note: string;
  byName: string;
  at: Date;
}

export interface AdoptionApplicationDocument extends mongoose.Document {
  animalId: mongoose.Types.ObjectId;
  guardianId: mongoose.Types.ObjectId;
  reason: string;
  experience: string;
  livingSituation: string;
  caretaker: string;
  status: ApplicationStatus;
  /** latest note shown to the guardian (e.g. rejection reason) */
  statusNote: string;
  interviewAt: Date | null;
  history: ApplicationHistoryEntry[];
  decidedBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<AdoptionApplicationDocument>(
  {
    animalId: {type: Schema.Types.ObjectId, ref: 'Animal', required: true, index: true},
    guardianId: {type: Schema.Types.ObjectId, ref: 'User', required: true, index: true},
    reason: {type: String, required: true, trim: true},
    experience: {type: String, default: '', trim: true},
    livingSituation: {type: String, required: true, trim: true},
    caretaker: {type: String, required: true, trim: true},
    status: {type: String, enum: APPLICATION_STATUSES, default: 'submitted'},
    statusNote: {type: String, default: ''},
    interviewAt: {type: Date, default: null},
    history: [
      {
        _id: false,
        status: {type: String, enum: APPLICATION_STATUSES, required: true},
        note: {type: String, default: ''},
        byName: {type: String, required: true},
        at: {type: Date, required: true}
      }
    ],
    decidedBy: {type: Schema.Types.ObjectId, ref: 'Admin', default: null}
  },
  {timestamps: true}
);

ApplicationSchema.index({status: 1, createdAt: -1});

export const AdoptionApplicationModel = mongoose.model<AdoptionApplicationDocument>(
  'AdoptionApplication',
  ApplicationSchema,
  'adoption_applications'
);
