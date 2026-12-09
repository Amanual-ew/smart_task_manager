import cron, { ScheduledTask } from 'node-cron';
import { env } from '../config/env';
import { processUpcomingDeadlineReminders } from '../services/reminder.service';

let reminderJob: ScheduledTask | null = null;
let isExecutionRunning = false;

async function executeReminderCycle(): Promise<void> {
  if (isExecutionRunning) {
    return;
  }

  isExecutionRunning = true;
  try {
    const summary = await processUpcomingDeadlineReminders();
    if (summary.sent > 0 || summary.failed > 0) {
      console.log(
        `[Reminder Scheduler] Scanned: ${summary.scanned}, Sent: ${summary.sent}, Skipped Duplicates: ${summary.skippedDuplicate}, Failed: ${summary.failed}`
      );
    }
  } catch (error) {
    console.error('[Reminder Scheduler] Unexpected failure:', error);
  } finally {
    isExecutionRunning = false;
  }
}

export function startReminderScheduler(): void {
  if (!cron.validate(env.REMINDER_CRON_SCHEDULE)) {
    console.error(
      `Invalid REMINDER_CRON_SCHEDULE "${env.REMINDER_CRON_SCHEDULE}". Scheduler not started.`
    );
    return;
  }

  if (reminderJob) {
    return;
  }

  reminderJob = cron.schedule(
    env.REMINDER_CRON_SCHEDULE,
    () => {
      void executeReminderCycle();
    },
    {
      timezone: env.APP_TIMEZONE,
    }
  );

  console.log(
    `Automated deadline reminder scheduler active (${env.REMINDER_CRON_SCHEDULE} | ${env.APP_TIMEZONE})`
  );

  // Run an initial check on startup so recently due tasks don't wait for the next cron tick
  void executeReminderCycle();
}

export function stopReminderScheduler(): void {
  if (reminderJob) {
    reminderJob.stop();
    reminderJob = null;
    console.log('Automated deadline reminder scheduler stopped');
  }
}
