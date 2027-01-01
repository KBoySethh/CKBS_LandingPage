import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, because the React Router plugin only works for the site itself.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'] } });
