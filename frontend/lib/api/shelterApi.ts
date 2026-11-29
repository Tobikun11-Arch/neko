import {httpClient} from './httpClient';
import type {ActivityEntry} from './superAdminApi';

/** Shelter modules: Rescue/Intake, Veterinary, Adoption, Reports. Backend: /api/shelter */

export type AnimalType = 'cat' | 'dog';
export type AnimalStatus = 'in_recovery' | 'available' | 'adopted' | 'deceased';
export type Sex = 'male' | 'female' | 'unknown';
export type MedicalType = 'checkup' | 'vaccination' | 'deworming' | 'treatment' | 'surgery';

export type ShelterAnimal = {
  id: string;
  name: string;
  type: AnimalType;
  breed: string;
  sex: Sex;
  estimatedAge: string;
  condition: string;
  rescueStory: string;
  rescueBarangay: string;
  rescueAddress: string;
  rescueLat: number | null;
  rescueLng: number | null;
  rescuedOn: string;
  photo: string | null;
  status: AnimalStatus;
  clearedAt: string | null;
  adoptedAt: string | null;
  createdAt: string;
  updatedAt: string;
  vaccinated?: boolean;
  recordCount?: number;
};

export type MedicalRecord = {
  id: string;
  type: MedicalType;
  title: string;
  notes: string;
  performedOn: string;
  nextDueOn: string | null;
  recordedByName: string;
};

export type AnimalDetail = {
  animal: ShelterAnimal;
  medicalRecords: MedicalRecord[];
  openApplications: number;
};

export type VerificationStatus = 'not_submitted' | 'pending' | 'verified' | 'rejected';
export type LivingSpace = 'house' | 'apartment' | 'condo' | 'boarding_house' | 'other';

export type GuardianProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  livingSpace: LivingSpace | null;
  hasOtherPets: boolean;
  hasChildren: boolean;
  householdNotes: string;
  profileComplete: boolean;
  verificationStatus: VerificationStatus;
  verificationNote: string;
  verificationSubmittedAt: string | null;
  verifiedAt: string | null;
  documents: {
    id: {name: string; type: string} | null;
    income: {name: string; type: string} | null;
  };
};

export type GuardianListItem = {
  id: string;
  name: string;
  email: string;
  phone: string;
  verificationStatus: VerificationStatus;
  submittedAt: string | null;
  joinedAt: string;
};

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'interview_scheduled'
  | 'recommended'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'withdrawn'
  | 'closed';

export type Application = {
  id: string;
  animalId: string;
  guardianId: string;
  reason: string;
  experience: string;
  livingSituation: string;
  caretaker: string;
  status: ApplicationStatus;
  statusNote: string;
  interviewAt: string | null;
  history: {status: ApplicationStatus; note: string; byName: string; at: string}[];
  createdAt: string;
  updatedAt: string;
};

export type ApplicationListItem = Application & {
  animal: {id: string; name: string; type: AnimalType; photo: string | null; status: AnimalStatus} | null;
  guardianName: string;
};

export type ApplicationDetail = {
  application: Application;
  guardian: GuardianProfile | null;
  animal: ShelterAnimal | null;
};

export type ShelterSummary = {
  range: {from: string; to: string};
  inRange: {rescued: number; adopted: number; vaccinations: number};
  animals: Record<AnimalStatus, number>;
  applications: Partial<Record<ApplicationStatus, number>>;
  guardians: {pending: number; verified: number; rejected: number};
};

/** An open next dose or check-up (overdue ones included) */
export type FollowUp = {id: string; animalId: string; animalName: string; title: string; type: MedicalType; nextDueOn: string};

type BoardApplication = {
  id: string;
  guardianName: string;
  animalName: string;
  status: ApplicationStatus;
  updatedAt: string;
  interviewAt: string | null;
};

/** Overview blocks; each is null unless the account works in that department */
export type ShelterDashboard = {
  rescue: {
    /** the last 6 months, this month last; month is "YYYY-MM" */
    perMonth: {month: string; count: number}[];
    topBarangays: {barangay: string; count: number}[];
    missingInfo: {id: string; name: string; photo: string | null; missing: ('photo' | 'pin' | 'story')[]}[];
    missingInfoTotal: number;
  } | null;
  veterinary: {
    followUps: FollowUp[];
    coverage: {vaccinated: number; total: number};
    longestInRecovery: {id: string; name: string; photo: string | null; rescuedOn: string; days: number}[];
  } | null;
  adoption: {
    pipeline: Partial<Record<ApplicationStatus, number>>;
    stale: BoardApplication[];
    staleTotal: number;
    interviews: BoardApplication[];
  } | null;
  donations: {
    thisMonth: {total: number; count: number};
    lastMonth: {total: number; count: number};
    perDay: {date: string; total: number}[];
    active: {id: string; title: string; goal: number; raised: number; donorCount: number; closesOn: string | null}[];
    closingThisWeek: number;
    pending: number;
    recent: {id: string; donorName: string; amount: number; campaignTitle: string; paidAt: string}[];
  } | null;
};

export async function getShelterDashboard() {
  return (await httpClient.get<ShelterDashboard>('/shelter/dashboard')).data;
}
export async function listTeamActivity(params: {before?: string; limit?: number} = {}) {
  return (await httpClient.get<{entries: ActivityEntry[]; hasMore: boolean}>('/shelter/activity', {params})).data;
}

// ----- animals -----
export async function listShelterAnimals(params: {status?: AnimalStatus; type?: AnimalType; q?: string}) {
  return (await httpClient.get<{animals: ShelterAnimal[]}>('/shelter/animals', {params})).data.animals;
}
export async function getShelterAnimal(id: string) {
  return (await httpClient.get<AnimalDetail>(`/shelter/animals/${id}`)).data;
}
/** `onProgress` reports the upload percentage (0–100) for the photo */
export async function createAnimal(form: FormData, onProgress?: (pct: number) => void) {
  return (await httpClient.post<{animal: ShelterAnimal}>('/shelter/animals', form, {
    // multipart, not the client's JSON default (axios would turn FormData into JSON and drop the file)
    headers: {'Content-Type': 'multipart/form-data'},
    onUploadProgress: e => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0)
  })).data.animal;
}
export async function updateAnimal(id: string, form: FormData, onProgress?: (pct: number) => void) {
  return (await httpClient.patch<{animal: ShelterAnimal}>(`/shelter/animals/${id}`, form, {
    // multipart, not the client's JSON default (axios would turn FormData into JSON and drop the file)
    headers: {'Content-Type': 'multipart/form-data'},
    onUploadProgress: e => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0)
  })).data.animal;
}
export async function addMedicalRecord(
  id: string,
  data: {type: MedicalType; title: string; notes?: string; performedOn: string; nextDueOn?: string}
) {
  return (await httpClient.post<AnimalDetail>(`/shelter/animals/${id}/medical`, data)).data;
}
export async function clearAnimal(id: string) {
  return (await httpClient.post<AnimalDetail>(`/shelter/animals/${id}/clearance`)).data;
}
export async function unclearAnimal(id: string) {
  return (await httpClient.delete<AnimalDetail>(`/shelter/animals/${id}/clearance`)).data;
}
export async function markAnimalDeceased(id: string) {
  return (await httpClient.post<AnimalDetail>(`/shelter/animals/${id}/deceased`)).data;
}

// ----- guardians -----
export async function listGuardians(status?: VerificationStatus) {
  return (await httpClient.get<{guardians: GuardianListItem[]}>('/shelter/guardians', {params: {status}})).data
    .guardians;
}
export async function getGuardian(id: string) {
  return (await httpClient.get<{guardian: GuardianProfile; applicationCount: number}>(`/shelter/guardians/${id}`))
    .data;
}
export async function decideGuardian(id: string, decision: 'approve' | 'reject', note: string) {
  return (
    await httpClient.post<{guardian: GuardianProfile}>(`/shelter/guardians/${id}/verification`, {decision, note})
  ).data.guardian;
}
/** Documents are private: fetched with the session cookie and shown as a blob URL */
export async function fetchGuardianDocument(id: string, kind: 'id' | 'income') {
  const res = await httpClient.get<Blob>(`/shelter/guardians/${id}/documents/${kind}`, {responseType: 'blob'});
  return res.data;
}

// ----- applications -----
export async function listApplications(status?: ApplicationStatus[]) {
  return (
    await httpClient.get<{applications: ApplicationListItem[]}>('/shelter/applications', {
      params: {status: status?.join(',')}
    })
  ).data.applications;
}
export async function getApplication(id: string) {
  return (await httpClient.get<ApplicationDetail>(`/shelter/applications/${id}`)).data;
}
export async function stepApplication(
  id: string,
  data: {status: 'under_review' | 'interview_scheduled' | 'recommended' | 'rejected'; note?: string; interviewAt?: string}
) {
  return (await httpClient.post<ApplicationDetail>(`/shelter/applications/${id}/step`, data)).data;
}
export async function decideApplication(id: string, decision: 'approve' | 'reject', note: string) {
  return (await httpClient.post<ApplicationDetail>(`/shelter/applications/${id}/decision`, {decision, note})).data;
}
export async function completeApplication(id: string) {
  return (await httpClient.post<ApplicationDetail>(`/shelter/applications/${id}/complete`)).data;
}

// ----- summary & reports -----
export async function getShelterSummary(params: {from?: string; to?: string} = {}) {
  return (await httpClient.get<ShelterSummary>('/shelter/summary', {params})).data;
}
export async function downloadReport(kind: 'adoptions' | 'vaccinations' | 'schema-adoptions' | 'schema-vaccinations', params: {from?: string; to?: string}) {
  const url = kind.startsWith('schema-')
    ? `/shelter/reports/schema/${kind.replace('schema-', '')}.xsd`
    : `/shelter/reports/${kind}.xml`;
  return (await httpClient.get<Blob>(url, {params, responseType: 'blob'})).data;
}
