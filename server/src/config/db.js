import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import env from './env.js';

const DB_NAME = 'stockpilot';
let embeddedServer = null;

async function startEmbeddedServer() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = fileURLToPath(new URL('../../.mongo-data', import.meta.url));
  fs.mkdirSync(dbPath, { recursive: true });

  try {
    embeddedServer = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger' },
    });
  } catch (err) {
    if (/DBPathInUse|lock/i.test(err.message)) {
      throw new Error(
        'The embedded database is already in use by another process (is the dev server running?). Stop it and try again.',
      );
    }
    throw err;
  }

  console.log(`Embedded MongoDB started (data directory: ${dbPath})`);
  return embeddedServer.getUri(DB_NAME);
}

export async function connectDB() {
  const uri = env.useEmbeddedDb ? await startEmbeddedServer() : env.mongoUri;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (embeddedServer) {
    // Keep the data directory so records survive restarts.
    await embeddedServer.stop({ doCleanup: false });
    embeddedServer = null;
  }
}
