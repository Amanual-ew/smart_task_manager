import { Request, Response } from 'express';
import { TaskPriority, TaskStatus } from '../models/task.model';
import * as taskService from '../services/task.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getTasks = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const query = req.query as unknown as {
    search?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    categoryId?: string;
    sortBy?: 'deadline' | 'priority' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  };

  const { tasks, meta } = await taskService.listTasks(req.user.id, query);
  sendSuccess(res, 200, 'Tasks retrieved successfully.', { tasks }, meta);
});

export const getTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.getTaskById(req.user.id, req.params.id);
  sendSuccess(res, 200, 'Task retrieved successfully.', { task });
});

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.createTask(req.user.id, req.body);
  sendSuccess(res, 201, 'Task created successfully.', { task });
});

export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.updateTask(req.user.id, req.params.id, req.body);
  sendSuccess(res, 200, 'Task updated successfully.', { task });
});

export const completeTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.completeTask(req.user.id, req.params.id);
  sendSuccess(res, 200, 'Task marked as completed.', { task });
});

export const deleteTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  await taskService.deleteTask(req.user.id, req.params.id);
  sendSuccess(res, 200, 'Task deleted successfully.', null);
});

export const addSubtask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.addSubtask(req.user.id, req.params.id, req.body.title);
  sendSuccess(res, 201, 'Subtask added successfully.', { task });
});

export const updateSubtask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.updateSubtask(
    req.user.id,
    req.params.id,
    req.params.subtaskId,
    req.body
  );
  sendSuccess(res, 200, 'Subtask updated successfully.', { task });
});

export const deleteSubtask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const task = await taskService.deleteSubtask(
    req.user.id,
    req.params.id,
    req.params.subtaskId
  );
  sendSuccess(res, 200, 'Subtask deleted successfully.', { task });
});
