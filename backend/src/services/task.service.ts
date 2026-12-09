import mongoose, { PipelineStage } from 'mongoose';
import { Category } from '../models/category.model';
import { ReminderLog } from '../models/reminderLog.model';
import { ISubtask, ITask, Task, TaskPriority, TaskStatus } from '../models/task.model';
import { ApiError } from '../utils/apiError';
import { PaginationMeta } from '../utils/apiResponse';

export interface SubtaskDto {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskDto {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: Date;
  isOverdue: boolean;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  subtasks: SubtaskDto[];
  subtaskStats: {
    completed: number;
    total: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function serializeTask(
  task: Pick<
    ITask,
    | '_id'
    | 'title'
    | 'description'
    | 'priority'
    | 'status'
    | 'deadline'
    | 'categoryId'
    | 'subtasks'
    | 'createdAt'
    | 'updatedAt'
  >,
  categoryMap: Map<string, string>,
  now: Date = new Date()
): TaskDto {
  const categoryIdStr = task.categoryId ? String(task.categoryId) : null;
  const categoryName = categoryIdStr ? categoryMap.get(categoryIdStr) ?? null : null;

  const subtasks: SubtaskDto[] = (task.subtasks ?? []).map((sub: ISubtask) => ({
    id: String(sub._id),
    title: sub.title,
    completed: Boolean(sub.completed),
  }));

  const completedCount = subtasks.filter((sub) => sub.completed).length;

  return {
    id: String(task._id),
    title: task.title,
    description: task.description ?? '',
    priority: task.priority,
    status: task.status,
    deadline: task.deadline,
    isOverdue: task.status !== 'Completed' && new Date(task.deadline).getTime() < now.getTime(),
    categoryId: categoryIdStr,
    category:
      categoryIdStr && categoryName ? { id: categoryIdStr, name: categoryName } : null,
    subtasks,
    subtaskStats: {
      completed: completedCount,
      total: subtasks.length,
    },
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

export async function getUserCategoryMap(userId: string): Promise<Map<string, string>> {
  const categories = await Category.find({ userId }).select('_id name').lean();
  const map = new Map<string, string>();
  for (const cat of categories) {
    map.set(String(cat._id), cat.name);
  }
  return map;
}

async function assertUserOwnsCategory(
  userId: string,
  categoryId: string | null | undefined
): Promise<mongoose.Types.ObjectId | null> {
  if (!categoryId) {
    return null;
  }
  const category = await Category.findOne({ _id: categoryId, userId }).select('_id');
  if (!category) {
    throw ApiError.badRequest('Selected category does not exist or does not belong to you.');
  }
  return category._id;
}

export async function listTasks(
  userId: string,
  query: {
    search?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    categoryId?: string;
    sortBy?: 'deadline' | 'priority' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }
): Promise<{ tasks: TaskDto[]; meta: PaginationMeta }> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const sortBy = query.sortBy ?? 'deadline';
  const sortDirection = query.sortOrder === 'desc' ? -1 : 1;

  const matchFilter: Record<string, unknown> = {
    userId: new mongoose.Types.ObjectId(userId),
  };

  if (query.search) {
    matchFilter.title = { $regex: escapeRegex(query.search), $options: 'i' };
  }

  if (query.status) {
    matchFilter.status = query.status;
  }

  if (query.priority) {
    matchFilter.priority = query.priority;
  }

  if (query.categoryId === 'uncategorized') {
    matchFilter.categoryId = null;
  } else if (query.categoryId) {
    matchFilter.categoryId = new mongoose.Types.ObjectId(query.categoryId);
  }

  const pipeline: PipelineStage[] = [{ $match: matchFilter }];

  if (sortBy === 'priority') {
    pipeline.push({
      $addFields: {
        priorityWeight: {
          $switch: {
            branches: [
              { case: { $eq: ['$priority', 'High'] }, then: 3 },
              { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
              { case: { $eq: ['$priority', 'Low'] }, then: 1 },
            ],
            default: 0,
          },
        },
      },
    });
    pipeline.push({ $sort: { priorityWeight: sortDirection, deadline: 1, _id: 1 } });
  } else if (sortBy === 'createdAt') {
    pipeline.push({ $sort: { createdAt: sortDirection, _id: 1 } });
  } else {
    pipeline.push({ $sort: { deadline: sortDirection, _id: 1 } });
  }

  pipeline.push({
    $facet: {
      items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      totalCount: [{ $count: 'count' }],
    },
  });

  const [result] = await Task.aggregate<{
    items: ITask[];
    totalCount: Array<{ count: number }>;
  }>(pipeline);

  const total = result?.totalCount?.[0]?.count ?? 0;
  const totalPages = total === 0 ? 1 : Math.ceil(total / limit);
  const categoryMap = await getUserCategoryMap(userId);
  const now = new Date();

  const tasks = (result?.items ?? []).map((task) => serializeTask(task, categoryMap, now));

  return {
    tasks,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getTaskById(userId: string, taskId: string): Promise<TaskDto> {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw ApiError.notFound('Task not found.');
  }

  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}

export async function createTask(
  userId: string,
  input: {
    title: string;
    description?: string;
    priority?: TaskPriority;
    status?: TaskStatus;
    deadline: string;
    categoryId?: string | null;
    subtasks?: Array<{ title: string; completed?: boolean }>;
  }
): Promise<TaskDto> {
  const resolvedCategoryId = await assertUserOwnsCategory(userId, input.categoryId);

  const task = await Task.create({
    userId,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    priority: input.priority ?? 'Medium',
    status: input.status ?? 'Pending',
    deadline: new Date(input.deadline),
    categoryId: resolvedCategoryId,
    subtasks: (input.subtasks ?? []).map((sub) => ({
      title: sub.title.trim(),
      completed: Boolean(sub.completed),
    })),
  });

  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: {
    title?: string;
    description?: string;
    priority?: TaskPriority;
    status?: TaskStatus;
    deadline?: string;
    categoryId?: string | null;
    subtasks?: Array<{ title: string; completed?: boolean }>;
  }
): Promise<TaskDto> {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw ApiError.notFound('Task not found.');
  }

  if (input.categoryId !== undefined) {
    task.categoryId = await assertUserOwnsCategory(userId, input.categoryId);
  }

  if (input.title !== undefined) {
    task.title = input.title.trim();
  }
  if (input.description !== undefined) {
    task.description = input.description.trim();
  }
  if (input.priority !== undefined) {
    task.priority = input.priority;
  }
  if (input.status !== undefined) {
    task.status = input.status;
  }
  if (input.deadline !== undefined) {
    const nextDeadline = new Date(input.deadline);
    if (nextDeadline.getTime() !== task.deadline.getTime()) {
      task.deadline = nextDeadline;
      // Clear any stale 'processing' lock if deadline changed; unique deadlineSnapshot handles eligibility reset
      await ReminderLog.deleteMany({ taskId: task._id, status: 'processing' });
    }
  }
  if (input.subtasks !== undefined) {
    task.set(
      'subtasks',
      input.subtasks.map((sub) => ({
        title: sub.title.trim(),
        completed: Boolean(sub.completed),
      }))
    );
  }

  await task.save();

  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}

export async function completeTask(userId: string, taskId: string): Promise<TaskDto> {
  const task = await Task.findOneAndUpdate(
    { _id: taskId, userId },
    { $set: { status: 'Completed' } },
    { new: true }
  );

  if (!task) {
    throw ApiError.notFound('Task not found.');
  }

  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const deleted = await Task.findOneAndDelete({ _id: taskId, userId });
  if (!deleted) {
    throw ApiError.notFound('Task not found.');
  }

  await ReminderLog.deleteMany({ taskId: deleted._id });
}

export async function addSubtask(
  userId: string,
  taskId: string,
  title: string
): Promise<TaskDto> {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw ApiError.notFound('Task not found.');
  }

  if (task.subtasks.length >= 50) {
    throw ApiError.badRequest('Maximum 50 subtasks allowed per task.');
  }

  task.subtasks.push({
    _id: new mongoose.Types.ObjectId(),
    title: title.trim(),
    completed: false,
  });

  await task.save();
  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}

export async function updateSubtask(
  userId: string,
  taskId: string,
  subtaskId: string,
  input: { title?: string; completed?: boolean }
): Promise<TaskDto> {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw ApiError.notFound('Task not found.');
  }

  const subtask = task.subtasks.find((item) => String(item._id) === subtaskId);
  if (!subtask) {
    throw ApiError.notFound('Subtask not found.');
  }

  if (input.title !== undefined) {
    subtask.title = input.title.trim();
  }
  if (input.completed !== undefined) {
    subtask.completed = input.completed;
  }

  await task.save();
  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}

export async function deleteSubtask(
  userId: string,
  taskId: string,
  subtaskId: string
): Promise<TaskDto> {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw ApiError.notFound('Task not found.');
  }

  const initialLength = task.subtasks.length;
  task.subtasks = task.subtasks.filter((item) => String(item._id) !== subtaskId);

  if (task.subtasks.length === initialLength) {
    throw ApiError.notFound('Subtask not found.');
  }

  await task.save();
  const categoryMap = await getUserCategoryMap(userId);
  return serializeTask(task, categoryMap);
}
