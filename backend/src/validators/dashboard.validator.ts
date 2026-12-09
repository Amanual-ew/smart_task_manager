import { z } from 'zod';

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

export const weeklyQuerySchema = z.object({
  date: z.string().regex(dateStringRegex, 'Date must be in YYYY-MM-DD format').optional(),
});

export const yearlyQuerySchema = z.object({
  year: z.coerce.number().int().min(1970).max(2100).optional(),
});

export const byDateQuerySchema = z.object({
  date: z.string().regex(dateStringRegex, 'Date must be in YYYY-MM-DD format').optional(),
});
