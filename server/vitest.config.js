import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    env: { NODE_ENV: 'test' },
    // The first run downloads a MongoDB binary for mongodb-memory-server.
    hookTimeout: 120000,
    testTimeout: 20000,
  },
});
