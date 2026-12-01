import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import path from 'path';

// Load .env / .env.local (symlink → ~/.secrets/mirashaq.env) so live-key tests
// can run locally and skip cleanly in CI (no env file → skipIf).
const env = loadEnv('', process.cwd(), '');
Object.assign(process.env, env);

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src'), '@k': path.resolve(__dirname, 'knowledge') }
  }
});
