import {z} from 'zod';

/** ids omitted = mark all read */
export const markReadDto = z.object({ids: z.array(z.string().max(30)).max(100).optional()});
