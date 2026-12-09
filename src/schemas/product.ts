import { z } from 'zod';
import { CATEGORIES } from '../core/types';

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  category: z.enum(CATEGORIES).optional(),
});
