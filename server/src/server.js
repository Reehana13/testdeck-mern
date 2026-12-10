import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

/** Starts the HTTP server; resolves with the server and a graceful shutdown hook. */
export async function start(mongoUri = env.mongoUri, port = env.port) {
  await connectDB(mongoUri);
  const server = createApp().listen(port, () => {
    console.log(`TestDeck API listening on http://localhost:${port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  start().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}
