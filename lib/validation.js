import { z } from 'zod';

export const ReceiptSchema = z.object({
  merchantName: z.string(),
  address: z.string().optional(),
  contact: z.string().optional(),
  totalAmount: z.number(),
  items: z.array(z.object({
    name: z.string(),
    quantity: z.number(),
    price: z.number(),
  })),
  summary: z.string(),
});

export const FileSchema = z.object({
  name: z.string(),
  size: z.number().max(10 * 1024 * 1024, 'File size must be less than 10MB'),
  type: z.enum(['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']),
});