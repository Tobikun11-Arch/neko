import {z} from 'zod';

/** Xendit's PHP invoices accept ₱1 – ₱50,000,000; we cap small donations at a sane level */
export const createDonationDto = z.object({
  campaignId: z.string().min(1),
  amount: z.coerce.number().int('Whole pesos only').min(20, 'The smallest donation is ₱20').max(500000, 'For gifts above ₱500,000, please contact the shelter'),
  donorName: z.string().trim().max(80).optional().default(''),
  donorEmail: z.string().trim().email('Enter a valid email').max(254).optional().or(z.literal('')),
  message: z.string().trim().max(280).optional().default(''),
  anonymous: z.boolean().optional().default(false)
});
export type CreateDonationDto = z.infer<typeof createDonationDto>;

export const createCampaignDto = z.object({
  title: z.string().trim().min(3, 'Give the fundraiser a title').max(120),
  story: z.string().trim().max(1000).optional().default(''),
  goal: z.coerce.number().int().min(100, 'The goal must be at least ₱100').max(10000000),
  animalId: z.string().trim().optional().nullable(),
  closesOn: z.string().trim().optional().nullable()
});
export type CreateCampaignDto = z.infer<typeof createCampaignDto>;

export const updateCampaignDto = createCampaignDto.partial().extend({
  status: z.enum(['active', 'closed']).optional(),
  /** "true" (multipart sends strings) removes the uploaded photo */
  removePhoto: z.union([z.boolean(), z.enum(['true', 'false'])]).optional()
});
export type UpdateCampaignDto = z.infer<typeof updateCampaignDto>;
