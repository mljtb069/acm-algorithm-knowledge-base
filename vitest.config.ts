import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    include: [
      'server/src/**/*.test.ts',
      'client/src/**/*.test.{ts,tsx}',
    ],
    environment: 'node',
    setupFiles: ['client/src/test-setup.ts'],
    // jsdom environment is configured per-file via @vitest-environment comments in client tests
  },
  resolve: {
    alias: {
      'shared': path.resolve(__dirname, 'shared/src'),
    },
  },
});
