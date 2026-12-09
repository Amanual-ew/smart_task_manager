import mongoose from 'mongoose';
import { env } from '../config/env';
import { Task } from '../models/task.model';
import {
  getDayBoundsInUtc,
  getLocalDateString,
  getWeekBoundsInUtc,
  getYearBoundsInUtc,
} from '../utils/timezone';
import { getUserCategoryMap, serializeTask, TaskDto } from './task.service';

export interface DashboardStatsDto {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueNext24Hours: number;
  completionPercentage: number;
  timezone: string;
}

export async function getDashboardStats(userId: string): Promise<DashboardStatsDto> {
  const now = new Date();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [agg] = await Task.aggregate<{
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
    dueNext24Hours: number;
  }>([
    { $match: { userId: userObjectId } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: {
          $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
        },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
        },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
        overdue: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$status', 'Completed'] },
                  { $lt: ['$deadline', now] },
                ],
              },
              1,
              0,
            ],
          },
        },
        dueNext24Hours: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$status', 'Completed'] },
                  { $gt: ['$deadline', now] },
                  { $lte: ['$deadline', next24h] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const total = agg?.total ?? 0;
  const completed = agg?.completed ?? 0;
  const completionPercentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    pending: agg?.pending ?? 0,
    inProgress: agg?.inProgress ?? 0,
    completed,
    overdue: agg?.overdue ?? 0,
    dueNext24Hours: agg?.dueNext24Hours ?? 0,
    completionPercentage,
    timezone: env.APP_TIMEZONE,
  };
}

export async function getWeeklyTasks(
  userId: string,
  referenceDate?: string
): Promise<{
  weekStartDate: string;
  weekEndDate: string;
  timezone: string;
  tasks: TaskDto[];
}> {
  const bounds = getWeekBoundsInUtc(referenceDate);
  const [tasks, categoryMap] = await Promise.all([
    Task.find({
      userId,
      deadline: { $gte: bounds.startUtc, $lte: bounds.endUtc },
    })
      .sort({ deadline: 1 })
      .lean(),
    getUserCategoryMap(userId),
  ]);

  const now = new Date();
  return {
    weekStartDate: bounds.weekStartDate,
    weekEndDate: bounds.weekEndDate,
    timezone: env.APP_TIMEZONE,
    tasks: tasks.map((task) => serializeTask(task, categoryMap, now)),
  };
}

export async function getYearlyTasks(
  userId: string,
  year?: number
): Promise<{
  year: number;
  timezone: string;
  tasks: TaskDto[];
  monthlySummary: Array<{ month: number; total: number; completed: number }>;
}> {
  const bounds = getYearBoundsInUtc(year);
  const [tasks, categoryMap] = await Promise.all([
    Task.find({
      userId,
      deadline: { $gte: bounds.startUtc, $lte: bounds.endUtc },
    })
      .sort({ deadline: 1 })
      .lean(),
    getUserCategoryMap(userId),
  ]);

  const now = new Date();
  const serialized = tasks.map((task) => serializeTask(task, categoryMap, now));

  const monthlySummary = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    total: 0,
    completed: 0,
  }));

  for (const task of serialized) {
    const localDate = getLocalDateString(new Date(task.deadline));
    const monthIndex = Number(localDate.slice(5, 7)) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      monthlySummary[monthIndex].total += 1;
      if (task.status === 'Completed') {
        monthlySummary[monthIndex].completed += 1;
      }
    }
  }

  return {
    year: bounds.year,
    timezone: env.APP_TIMEZONE,
    tasks: serialized,
    monthlySummary,
  };
}

export async function getTasksByDate(
  userId: string,
  date?: string
): Promise<{
  date: string;
  timezone: string;
  tasks: TaskDto[];
}> {
  const bounds = getDayBoundsInUtc(date);
  const [tasks, categoryMap] = await Promise.all([
    Task.find({
      userId,
      deadline: { $gte: bounds.startUtc, $lte: bounds.endUtc },
    })
      .sort({ deadline: 1 })
      .lean(),
    getUserCategoryMap(userId),
  ]);

  const now = new Date();
  return {
    date: bounds.date,
    timezone: env.APP_TIMEZONE,
    tasks: tasks.map((task) => serializeTask(task, categoryMap, now)),
  };
}
