import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { verifyMailerConnection } from './config/mailer';
import { startReminderScheduler, stopReminderScheduler } from './jobs/reminder.job';

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();
    await verifyMailerConnection();
    startReminderScheduler();

    const app = createApp();
    const server = app.listen(env.PORT, () => {
      console.log(
        `TradeEthiopia API running on port ${env.PORT} (${env.NODE_ENV}) | Timezone: ${env.APP_TIMEZONE}`
      );
    });

    const shutdown = async (signal: string) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      stopReminderScheduler();
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start backend server:', error);
    process.exit(1);
  }
}

void bootstrap();
