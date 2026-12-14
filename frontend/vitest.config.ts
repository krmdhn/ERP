import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Service tests exercise the mock adapters; force mock mode in tests.
    env: {
      VITE_USE_MOCK: 'true',
      VITE_API_BASE_URL: '',
    },
  },
})
