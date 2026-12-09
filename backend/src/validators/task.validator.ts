import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const priorityEnum = z.enum(['Low', 'Medium', 'High']);
const statusEnum = z.enum(['Pending', 'In Progress', 'Completed']);

const subtaskInputSchema = z.object({
  title: z
    .string({ required_error: 'Subtask title is required' })
    .trim()
    .min(1, 'Subtask title cannot be empty')
    .max(150, 'Subtask title cannot exceed 150 characters'),
  completed: z.boolean().optional().default(false),
});

const deadlineField = z
  .string({ required_error: 'Deadline is required' })
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Deadline must be a valid date and time',
  });

export const taskIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid task ID'),
});

export const subtaskIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid task ID'),
  subtaskId: z.string().regex(objectIdRegex, 'Invalid subtask ID'),
});

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(1, 'Task title cannot be empty')
    .max(200, 'Task title cannot exceed 200 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),
  priority: priorityEnum.optional().default('Medium'),
  status: statusEnum.optional().default('Pending'),
  deadline: deadlineField,
  categoryId: z
    .union([z.string().regex(objectIdRegex, 'Invalid category ID'), z.literal(''), z.null()])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val)),
  subtasks: z.array(subtaskInputSchema).max(50, 'Maximum 50 subtasks per task').optional().default([]),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Task title cannot be empty')
      .max(200, 'Task title cannot exceed 200 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters')
      .optional(),
    priority: priorityEnum.optional(),
    status: statusEnum.optional(),
    deadline: deadlineField.optional(),
    categoryId: z
      .union([z.string().regex(objectIdRegex, 'Invalid category ID'), z.literal(''), z.null()])
      .optional()
      .transform((val) => (val === '' ? null : val)),
    subtasks: z.array(subtaskInputSchema).max(50, 'Maximum 50 subtasks per task').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const taskQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  categoryId: z
    .union([z.string().regex(objectIdRegex, 'Invalid category ID'), z.literal('uncategorized')])
    .optional(),
  sortBy: z.enum(['deadline', 'priority', 'createdAt']).optional().default('deadline'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const createSubtaskSchema = z.object({
  title: z
    .string({ required_error: 'Subtask title is required' })
    .trim()
    .min(1, 'Subtask title cannot be empty')
    .max(150, 'Subtask title cannot exceed 150 characters'),
});

export const updateSubtaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Subtask title cannot be empty')
      .max(150, 'Subtask title cannot exceed 150 characters')
      .optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => data.title !== undefined || data.completed !== undefined, {
    message: 'Provide title or completed status to update subtask',
  });
