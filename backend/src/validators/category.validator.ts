import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const categoryIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid category ID'),
});

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(1, 'Category name cannot be empty')
    .max(50, 'Category name cannot exceed 50 characters'),
});

export const updateCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(1, 'Category name cannot be empty')
    .max(50, 'Category name cannot exceed 50 characters'),
});
