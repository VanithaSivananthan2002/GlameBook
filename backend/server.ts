import { createApp } from './src/app';
import { connectDatabase } from './src/config/db';
import { env } from './src/config/env';
import { startReminderScheduler } from './src/services/reminderScheduler';

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase(env.mongodbUri);
    console.log('Connected to MongoDB');

    const app = createApp();
    startReminderScheduler();

    app.listen(env.port, () => {
      console.log(`GlamBook API server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start GlamBook server:', err);
    process.exit(1);
  }
}

bootstrap();
