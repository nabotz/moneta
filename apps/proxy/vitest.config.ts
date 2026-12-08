import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const sharedIndex = fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url).href);
const sharedFixtures = fileURLToPath(new URL('../../packages/shared/src/fixtures.ts', import.meta.url).href);

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Upstream is mocked, so nothing here should be slow; a hang means a bug.
    testTimeout: 10_000,
  },
  resolve: {
    // The proxy consumes the contract straight from source, exactly as the app does.
    // (Order matters: the more specific alias must come first.)
    alias: [
      { find: '@moneta/shared/fixtures', replacement: sharedFixtures },
      { find: /^@moneta\/shared$/, replacement: sharedIndex },
    ],
  },
});