import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

let memoryServer = null;

async function startServer() {
  let mongoUri = env.mongoUri;

  if (!mongoUri && !env.isProd) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    mongoUri = memoryServer.getUri();
    console.warn(
      '[ExpenseFlow] MONGODB_URI not set — running with ephemeral in-memory MongoDB for local development.'
    );
  }

  await connectDatabase(mongoUri);
  console.log('[ExpenseFlow] Connected to MongoDB');

  const server = app.listen(env.port, () => {
    console.log(`[ExpenseFlow] API server listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[ExpenseFlow] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      if (memoryServer) {
        await memoryServer.stop();
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[ExpenseFlow] Failed to start server:', err);
  process.exit(1);
});
