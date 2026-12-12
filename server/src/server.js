import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, validateRequiredEnv } from './config/env.js';

let server;

const startServer = async () => {
  try {
    validateRequiredEnv();
    await connectDatabase(env.mongodbUri);

    server = app.listen(env.port, () => {
      console.log(`Mini CRM API running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
