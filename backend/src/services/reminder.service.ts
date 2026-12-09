import { Category } from '../models/category.model';
import { ReminderLog } from '../models/reminderLog.model';
import { Task } from '../models/task.model';
import { User } from '../models/user.model';
import { sendTaskDeadlineReminderEmail } from './email.service';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export interface ReminderRunSummary {
  scanned: number;
  sent: number;
  skippedDuplicate: number;
  failed: number;
}

export async function processUpcomingDeadlineReminders(): Promise<ReminderRunSummary> {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + TWENTY_FOUR_HOURS_MS);

  // Only incomplete tasks due strictly in the future within the next 24 hours (skip completed & overdue)
  const eligibleTasks = await Task.find({
    status: { $ne: 'Completed' },
    deadline: { $gt: now, $lte: windowEnd },
  }).lean();

  const summary: ReminderRunSummary = {
    scanned: eligibleTasks.length,
    sent: 0,
    skippedDuplicate: 0,
    failed: 0,
  };

  if (eligibleTasks.length === 0) {
    return summary;
  }

  const userIds = Array.from(new Set(eligibleTasks.map((t) => String(t.userId))));
  const categoryIds = Array.from(
    new Set(eligibleTasks.map((t) => (t.categoryId ? String(t.categoryId) : null)).filter(Boolean))
  ) as string[];

  const [users, categories] = await Promise.all([
    User.find({ _id: { $in: userIds } }).select('_id name email').lean(),
    categoryIds.length > 0
      ? Category.find({ _id: { $in: categoryIds } }).select('_id name').lean()
      : Promise.resolve([]),
  ]);

  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const categoryMap = new Map(categories.map((c) => [String(c._id), c.name]));

  for (const task of eligibleTasks) {
    const owner = userMap.get(String(task.userId));
    if (!owner) {
      continue;
    }

    let lockId: string | null = null;
    try {
      // Unique compound index (taskId, deadlineSnapshot) prevents duplicate reminders even across overlapping runs
      const logEntry = await ReminderLog.create({
        taskId: task._id,
        userId: task.userId,
        deadlineSnapshot: task.deadline,
        status: 'processing',
        sentAt: null,
      });
      lockId = String(logEntry._id);
    } catch (error) {
      const mongoCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? (error as { code?: number }).code
          : undefined;
      if (mongoCode === 11000) {
        summary.skippedDuplicate += 1;
        continue;
      }
      summary.failed += 1;
      console.error(`Reminder lock error for task ${String(task._id)}:`, error);
      continue;
    }

    try {
      await sendTaskDeadlineReminderEmail({
        to: owner.email,
        name: owner.name,
        taskTitle: task.title,
        deadline: new Date(task.deadline),
        priority: task.priority,
        categoryName: task.categoryId ? categoryMap.get(String(task.categoryId)) ?? null : null,
      });

      await ReminderLog.updateOne(
        { _id: lockId },
        { $set: { status: 'sent', sentAt: new Date() } }
      );
      summary.sent += 1;
    } catch (error) {
      // Release lock on transient SMTP failure so a future run can retry
      await ReminderLog.deleteOne({ _id: lockId });
      summary.failed += 1;
      console.error(`Failed sending reminder for task ${String(task._id)}:`, error);
    }
  }

  return summary;
}
