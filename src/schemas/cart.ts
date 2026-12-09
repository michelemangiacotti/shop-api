import { z } from 'zod';

export const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(1),
});
