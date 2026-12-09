import { Request, Response } from 'express';
import * as dashboardService from '../services/dashboard.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getStats = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const stats = await dashboardService.getDashboardStats(req.user.id);
  sendSuccess(res, 200, 'Dashboard statistics retrieved successfully.', { stats });
});

export const getWeekly = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const { date } = req.query as unknown as { date?: string };
  const result = await dashboardService.getWeeklyTasks(req.user.id, date);
  sendSuccess(res, 200, 'Weekly tasks retrieved successfully.', result);
});

export const getYearly = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const { year } = req.query as unknown as { year?: number };
  const result = await dashboardService.getYearlyTasks(req.user.id, year);
  sendSuccess(res, 200, 'Yearly tasks retrieved successfully.', result);
});

export const getByDate = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const { date } = req.query as unknown as { date?: string };
  const result = await dashboardService.getTasksByDate(req.user.id, date);
  sendSuccess(res, 200, 'Tasks for selected date retrieved successfully.', result);
});
