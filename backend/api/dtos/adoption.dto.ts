import {z} from 'zod';
import {LIVING_SPACES} from '../models/User.model';

export const guardianProfileDto = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z
    .string()
    .trim()
    .regex(/^(\+63|0)9\d{9}$/, 'Enter a PH mobile number like 09171234567'),
  address: z.string().trim().min(5, 'Enter your full address').max(200),
  livingSpace: z.enum(LIVING_SPACES),
  hasOtherPets: z.boolean(),
  hasChildren: z.boolean(),
  householdNotes: z.string().trim().max(500).optional().default('')
});

export const verificationDecisionDto = z
  .object({
    decision: z.enum(['approve', 'reject']),
    note: z.string().trim().max(500).optional().default('')
  })
  .refine(d => d.decision === 'approve' || d.note.length > 0, {
    message: 'Tell the guardian why so they can fix it',
    path: ['note']
  });

export const applyDto = z.object({
  animalId: z.string().min(1),
  reason: z.string().trim().min(10, 'Tell us a little more about why (10+ characters)').max(1000),
  experience: z.string().trim().max(1000).optional().default(''),
  livingSituation: z.string().trim().min(5, 'Describe where the animal will live').max(1000),
  caretaker: z.string().trim().min(2, 'Who will take care of the animal?').max(200)
});

/** Steps the Adoption staff can move an application through */
export const STAFF_STEPS = ['under_review', 'interview_scheduled', 'recommended', 'rejected'] as const;

export const applicationStepDto = z
  .object({
    status: z.enum(STAFF_STEPS),
    note: z.string().trim().max(500).optional().default(''),
    interviewAt: z.coerce.date().optional()
  })
  .refine(d => d.status !== 'rejected' || d.note.length > 0, {
    message: 'Give the guardian a reason',
    path: ['note']
  })
  .refine(d => d.status !== 'interview_scheduled' || !!d.interviewAt, {
    message: 'Pick the interview or visit date',
    path: ['interviewAt']
  });

export const applicationDecisionDto = z
  .object({
    decision: z.enum(['approve', 'reject']),
    note: z.string().trim().max(500).optional().default('')
  })
  .refine(d => d.decision === 'approve' || d.note.length > 0, {
    message: 'Give the guardian a reason',
    path: ['note']
  });

export type GuardianProfileDto = z.infer<typeof guardianProfileDto>;
export type ApplyDto = z.infer<typeof applyDto>;
export type ApplicationStepDto = z.infer<typeof applicationStepDto>;
