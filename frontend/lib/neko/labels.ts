import type {
  AnimalStatus,
  ApplicationStatus,
  LivingSpace,
  MedicalType,
  Sex,
  VerificationStatus
} from '@/lib/api/shelterApi';

/** Human labels shared by the dashboards and the public site */

export const ANIMAL_STATUS_LABELS: Record<AnimalStatus, string> = {
  in_recovery: 'In recovery',
  available: 'Available',
  adopted: 'Adopted',
  deceased: 'Deceased'
};

export const SEX_LABELS: Record<Sex, string> = {male: 'Male', female: 'Female', unknown: 'Unknown'};

export const MEDICAL_LABELS: Record<MedicalType, string> = {
  checkup: 'Check-up',
  vaccination: 'Vaccination',
  deworming: 'Deworming',
  treatment: 'Treatment',
  surgery: 'Surgery'
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  not_submitted: 'Not submitted',
  pending: 'Waiting for review',
  verified: 'Verified',
  rejected: 'Needs new documents'
};

export const APPLICATION_LABELS: Record<ApplicationStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  interview_scheduled: 'Interview / visit scheduled',
  recommended: 'Recommended — waiting for Admin',
  approved: 'Approved',
  rejected: 'Rejected',
  completed: 'Adopted',
  withdrawn: 'Withdrawn',
  closed: 'Closed'
};

export const LIVING_SPACE_LABELS: Record<LivingSpace, string> = {
  house: 'House',
  apartment: 'Apartment',
  condo: 'Condominium',
  boarding_house: 'Boarding house / dorm',
  other: 'Other'
};

/** Backend origin for uploaded photos (NEXT_PUBLIC_API_URL without the /api suffix) */
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/api\/?$/, '');

export function assetUrl(path: string | null | undefined) {
  if (!path) return null;
  return path.startsWith('http') ? path : `${API_ORIGIN}${path}`;
}

const dateFmt = new Intl.DateTimeFormat('en-PH', {month: 'short', day: 'numeric', year: 'numeric'});
const dateTimeFmt = new Intl.DateTimeFormat('en-PH', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit'
});

export const formatDate = (iso: string | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : '—');
export const formatDateTime = (iso: string | null | undefined) => (iso ? dateTimeFmt.format(new Date(iso)) : '—');

/** yyyy-mm-dd for <input type="date"> */
export const toDateInput = (d: Date | string) => new Date(d).toISOString().slice(0, 10);
