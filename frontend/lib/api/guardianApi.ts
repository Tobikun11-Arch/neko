import {httpClient} from './httpClient';
import type {ApplicationListItem, GuardianProfile, LivingSpace, Application, AnimalType, AnimalStatus, Sex} from './shelterApi';

/** The signed-in Pet Guardian's own data (backend: /api/guardian) and the public animal list (/api/animals) */

export type GuardianProfileInput = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  livingSpace: LivingSpace;
  hasOtherPets: boolean;
  hasChildren: boolean;
  householdNotes: string;
};

export async function getMyProfile() {
  return (await httpClient.get<{profile: GuardianProfile}>('/guardian/profile')).data.profile;
}
export async function updateMyProfile(data: GuardianProfileInput) {
  return (await httpClient.put<{profile: GuardianProfile}>('/guardian/profile', data)).data.profile;
}
export async function submitVerification(vars: {form: FormData; onProgress?: (pct: number) => void}) {
  const {form, onProgress} = vars;
  return (await httpClient.post<{profile: GuardianProfile}>('/guardian/verification', form, {
    // multipart, not the client's JSON default (axios would turn FormData into JSON and drop the file)
    headers: {'Content-Type': 'multipart/form-data'},
    onUploadProgress: e => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0)
  })).data.profile;
}
export async function fetchMyDocument(kind: 'id' | 'income') {
  return (await httpClient.get<Blob>(`/guardian/documents/${kind}`, {responseType: 'blob'})).data;
}
export async function listMyApplications() {
  return (await httpClient.get<{applications: ApplicationListItem[]}>('/guardian/applications')).data.applications;
}
export async function applyToAdopt(data: {
  animalId: string;
  reason: string;
  experience: string;
  livingSituation: string;
  caretaker: string;
}) {
  return (await httpClient.post<{application: Application}>('/guardian/applications', data)).data.application;
}
export async function withdrawApplication(id: string) {
  return (await httpClient.post<{application: Application}>(`/guardian/applications/${id}/withdraw`)).data
    .application;
}

// ----- public -----
export type PublicAnimal = {
  id: string;
  name: string;
  type: AnimalType;
  breed: string;
  sex: Sex;
  estimatedAge: string;
  rescueStory: string;
  rescueBarangay: string;
  rescueLat: number | null;
  rescueLng: number | null;
  rescuedOn: string;
  photo: string | null;
  status: AnimalStatus;
  vaccines: string[];
};

export async function listPublicAnimals(type?: AnimalType) {
  return (await httpClient.get<{animals: PublicAnimal[]}>('/animals', {params: {type}})).data.animals;
}
export async function getPublicAnimal(id: string) {
  return (await httpClient.get<{animal: PublicAnimal}>(`/animals/${id}`)).data.animal;
}
