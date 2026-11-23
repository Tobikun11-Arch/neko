import {z} from 'zod';
import {ANIMAL_TYPES, SEXES} from '../models/Animal.model';
import {MEDICAL_TYPES} from '../models/MedicalRecord.model';

/** Multipart forms send everything as strings; empty fields mean "not given". */
const blankToUndefined = (v: unknown) => (v === '' || v === 'null' ? undefined : v);
const optionalText = z.preprocess(blankToUndefined, z.string().trim().max(2000).optional());
const optionalCoord = (min: number, max: number) =>
  z.preprocess(blankToUndefined, z.coerce.number().min(min).max(max).optional());

export const createAnimalDto = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60),
  type: z.enum(ANIMAL_TYPES),
  breed: optionalText,
  sex: z.preprocess(blankToUndefined, z.enum(SEXES).optional()),
  estimatedAge: optionalText,
  condition: optionalText,
  rescueStory: optionalText,
  rescueBarangay: z.string().trim().min(1, 'Barangay is required').max(80),
  rescueAddress: optionalText,
  rescueLat: optionalCoord(-90, 90),
  rescueLng: optionalCoord(-180, 180),
  rescuedOn: z.coerce.date({message: 'Rescue date is required'})
});

export const updateAnimalDto = createAnimalDto.partial();

export const medicalRecordDto = z.object({
  type: z.enum(MEDICAL_TYPES),
  title: z.string().trim().min(1, 'What was given or done?').max(120),
  notes: optionalText,
  performedOn: z.coerce.date({message: 'Date is required'}),
  nextDueOn: z.preprocess(blankToUndefined, z.coerce.date().optional())
});

export type CreateAnimalDto = z.infer<typeof createAnimalDto>;
export type UpdateAnimalDto = z.infer<typeof updateAnimalDto>;
export type MedicalRecordDto = z.infer<typeof medicalRecordDto>;
